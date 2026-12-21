// Explicit opt-in. Reading the map, previewing a character and solo walks
// never open a network connection. Invitations carry no player name or pose.
const walkRoomPattern = /^(PLAZA|[A-HJ-NP-Z2-9]{10})$/;
const walkPublicURL = 'https://felixjiashengfu.github.io/uoft-digital-twin/';
const walkLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const walkServer = walkLocal
  ? 'ws://127.0.0.1:8787/v2/walk'
  : 'wss://uoft-campus-walk.molastria.workers.dev/v2/walk';
function newWalkRoom() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => alphabet[n % 32]).join('');
}
function walkInvite(code) {
  const url = new URL(walkLocal ? location.href : walkPublicURL);
  url.search = lang === 'zh' ? '?walk=1&lang=zh' : '?walk=1';
  url.hash = 'room=' + code;
  return url.href;
}
function roomPose(p) {
  return {
    space: zoneOf(p),
    x: +p.x.toFixed(3),
    z: +p.z.toFixed(3),
    speed: +p.speed.toFixed(2),
    yaw: +turnDelta(0, p.yaw).toFixed(4),
  };
}
function openWalkRoom(code, profile, receive, status) {
  if (!walkRoomPattern.test(code)) throw new Error('Invalid room');
  const session = crypto.randomUUID();
  const pending = new Map();
  let sequence = 0,
    rtt = 0;
  function delayed() {
    if (!online || !pending.size) return false;
    const elapsed = performance.now() - pending.values().next().value;
    if (elapsed > 9200 && ws?.readyState === WebSocket.OPEN) ws.close(4011, 'Reconnect');
    return elapsed > 1050;
  }
  let ws,
    stopped = false,
    online = false,
    tries = 0,
    last = 0,
    old;
  let reconnectTimer,
    timeout,
    heartbeat,
    heartbeatSent = 0,
    suspended = false;
  function send(packet) {
    if (!online || ws?.readyState !== WebSocket.OPEN || ws.bufferedAmount > 65536) return false;
    ws.send(JSON.stringify(packet));
    return true;
  }
  function move(p, now, force = false, guide = null) {
    if (!online || (!force && (now - last < 105 || pending.size >= 6))) return;
    const pose = roomPose(p);
    if (guide) pose.guide = roomPose(guide);
    const key = JSON.stringify(pose);
    if ((force || key !== old) && send({ type: 'move', seq: ++sequence, ...pose })) {
      old = key;
      pending.set(sequence, performance.now());
    }
    last = now;
  }
  function clear() {
    clearTimeout(reconnectTimer);
    clearTimeout(timeout);
    clearInterval(heartbeat);
    online = false;
    old = null;
    pending.clear();
    rtt = 0;
  }
  function connect() {
    if (stopped || suspended) return;
    clear();
    status(tries ? 'retry' : 'connecting');
    const link = new WebSocket(walkServer, ['campus-v2', 'room-' + code, 'member-' + session]);
    ws = link;
    const expired = () => link !== ws || stopped;
    timeout = setTimeout(() => {
      if (!expired() && !online) link.close();
    }, 9500);
    link.onopen = () => {
      if (expired()) {
        link.close();
        return;
      }
      link.send(JSON.stringify({ type: 'join', ...profile() }));
    };
    link.onmessage = (e) => {
      if (expired()) return;
      if (e.data === 'pong') {
        heartbeatSent = 0;
        return;
      }
      let packet;
      try {
        packet = JSON.parse(e.data);
      } catch {
        return;
      }
      if (packet.type === 'ack') {
        const t = pending.get(packet.seq);
        if (t !== undefined) {
          const sample = Math.max(0, performance.now() - t);
          rtt = rtt ? 0.8 * rtt + 0.2 * sample : sample;
          pending.delete(packet.seq);
        }
        if (packet.skip) old = null;
        return;
      }
      if (packet.type === 'full') {
        clear();
        ws = null;
        link.close();
        status('full');
        return;
      }
      if (packet.type === 'welcome') {
        clearTimeout(timeout);
        online = true;
        tries = heartbeatSent = 0;
        status('online');
        heartbeat = setInterval(() => {
          if (expired() || link.readyState !== WebSocket.OPEN) return;
          if (heartbeatSent && Date.now() - heartbeatSent > 22000) {
            link.close();
            return;
          }
          heartbeatSent = Date.now();
          link.send('ping');
        }, 25000);
      }
      if (online) receive(packet);
    };
    link.onclose = (e) => {
      if (expired()) return;
      clear();
      if (stopped || suspended) return;
      if ([4002, 4004, 4008, 1008, 1009].includes(e.code) || tries >= 5) {
        status(e.code === 4004 ? 'full' : e.code === 4002 ? 'invalid' : 'offline');
        return;
      }
      tries++;
      status('retry');
      reconnectTimer = setTimeout(connect, Math.min(12000, 900 * 2 ** (tries - 1)) + Math.random() * 400);
    };
  }
  function retry() {
    if (stopped || online) return;
    clear();
    const previous = ws;
    ws = null;
    previous?.close();
    tries = 0;
    connect();
  }
  function hide() {
    suspended = true;
    clear();
    ws?.close(1000, 'Page hidden');
  }
  function show() {
    if (suspended) {
      suspended = false;
      retry();
    }
  }
  function offline() {
    if (stopped || suspended) return;
    clear();
    const previous = ws;
    ws = null;
    previous?.close();
    status('offline');
  }
  function close() {
    stopped = true;
    clear();
    ws?.close(1000, 'Left campus');
    window.removeEventListener('pagehide', hide);
    window.removeEventListener('pageshow', show);
    window.removeEventListener('online', retry);
    window.removeEventListener('offline', offline);
  }
  window.addEventListener('pagehide', hide);
  window.addEventListener('pageshow', show);
  window.addEventListener('online', retry);
  window.addEventListener('offline', offline);
  connect();
  return {
    move,
    send,
    close,
    retry,
    delayed,
    get latency() {
      return Math.round(rtt);
    },
    get online() {
      return online;
    },
    code,
  };
}
