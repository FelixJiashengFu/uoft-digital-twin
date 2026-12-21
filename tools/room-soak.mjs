// Local relay only. Keep millions of individual frames out of the browser
// debugger. This test opens independent sockets and no audio devices.
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import { freemem } from 'node:os';
const duration = Number(process.argv[2] || 120);
assert(duration >= 30 && duration <= 3600);
async function run(seconds) {
  const pause = (ms) => new Promise((done) => setTimeout(done, ms));
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const room = Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => alphabet[n % 32]).join('');
  let sent = 0,
    received = 0,
    errors = 0,
    chat = 0,
    pongs = 0,
    checks = 0,
    closed = 0,
    rejoins = 0,
    signals = 0;
  const start = performance.now(),
    members = [];
  let ack = 0,
    skip = 0,
    backpressure = 0,
    maxDelay = 0;
  async function open(i, token = crypto.randomUUID(), n = i) {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket('ws://127.0.0.1:8787/v2/walk', ['campus-v2', 'room-' + room, 'member-' + token], {
        origin: 'http://127.0.0.1:8787',
        perMessageDeflate: false,
      });
      const timer = setTimeout(() => reject(Error('Upgrade timed out')), 8000);
      const peer = {
        ws,
        token,
        send: (packet) => ws.send(JSON.stringify(packet)),
        close: () => {
          peer.leaving = true;
          ws.close(1000, 'done');
        },
      };
      const home = {
        x: -8.1 + 2 * ((i % 6) - 2.5),
        z: 174.4 + 2 * (Math.floor(i / 6) - 1.5),
        speed: 0,
        yaw: 0,
        space: '',
      };
      peer.home = home;
      peer.seq = 0;
      peer.waiting = new Map();
      ws.onopen = () => {
        if (n < 24) peer.send({ ...home, type: 'join', name: 'Player' + i, avatar: i % 4, badge: i % 8 });
      };
      ws.onerror = (event) => {
        errors++;
        console.log('Socket error', i, event.message);
        reject(Error(event.message));
      };
      ws.onclose = (event) => {
        if (!peer.leaving && n < 24) {
          closed++;
          console.log('Unexpected disconnect', i, event.code, event.reason);
        }
      };
      ws.onmessage = (event) => {
        if (event.data === 'pong') {
          pongs++;
          return;
        }
        const p = JSON.parse(event.data);
        if (p.type === 'welcome' || p.type === 'full') {
          clearTimeout(timer);
          if (n === 24 ? p.type !== 'full' : p.type !== 'welcome' || p.others.length !== n)
            reject(Error('Unexpected membership count for ' + n));
          peer.id = p.you?.id;
          resolve(peer);
        }
        if (p.type === 'ack') {
          const previous = peer.waiting.get(p.seq);
          if (previous == null) errors++;
          else maxDelay = Math.max(maxDelay, Math.round(performance.now() - previous));
          peer.waiting.delete(p.seq);
          ack++;
          if (p.skip) skip++;
        }
        if (p.type === 'move') {
          received++;
          if (p.id === peer.id) errors++;
        }
        if (['correct', 'slow', 'miss'].includes(p.type)) errors++;
        if (p.type === 'chat') chat++;
        if (p.type === 'passport') checks++;
        if (p.type === 'voiceFull') signals++;
      };
    });
  }
  try {
    for (let i = 0; i < 24; i++) members.push(await open(i));
    const extra = await open(24);
    extra.close();
    for (let i = 0; i < 7; i++) {
      members[i].send({ type: 'voice', active: true, mic: false });
      await pause(70);
    }
    for (const m of members.slice(0, 7)) m.send({ type: 'voice', active: false });
    members[0].send({ type: 'stamp', to: 'CIRCLE' });
    let frames = 0,
      lastLog = 0,
      next = seconds / 3;
    while (performance.now() - start < seconds * 1000) {
      if (closed || errors > 5) break;
      const t = (performance.now() - start) / 1000;
      if (t > next && rejoins < 2 && members.every((m) => !m.waiting.size)) {
        const i = 23 - rejoins;
        const before = members[i];
        before.close();
        await pause(300);
        members[i] = await open(i, before.token, 23);
        if (members[i].id !== before.id) errors++;
        rejoins++;
        next += seconds / 3;
      }
      if (frames % 100 === 0) {
        members[(frames / 100) % 24].send({ type: 'chat', text: 'Frame ' + frames });
        for (const m of members) m.ws.send('ping');
      }
      if (t / seconds < 0.42 || t / seconds > 0.52) {
        for (let i = 0; i < 24; i++) {
          const member = members[i],
            angle = t * 1.6 + i * 0.3;
          const { x, z } = member.home;
          if (member.waiting.size >= 6) {
            backpressure++;
            continue;
          }
          member.waiting.set(++member.seq, performance.now());
          member.send({
            type: 'move',
            seq: member.seq,
            space: '',
            x: x + 0.72 * Math.sin(angle),
            z: z - 0.72 * Math.cos(angle),
            speed: 1.152,
            yaw: Math.atan2(Math.cos(angle), -Math.sin(angle)),
          });
          sent++;
        }
      }
      if (t - lastLog > 30) {
        console.log(
          JSON.stringify({
            sec: Math.floor(t),
            sent,
            received,
            ack,
            skip,
            backpressure,
            maxDelay,
            errors,
            closed,
            rejoins,
            checks,
            pongs,
            signals,
            memMiB: Math.round(process.memoryUsage().rss / 1048576),
            freeMiB: Math.round(freemem() / 1048576),
          }),
        );
        lastLog = t;
      }
      frames++;
      await pause(155);
    }
    for (let i = 0; i < 100 && received < (sent - skip) * 23; i++) await pause(100);
    return {
      sec: Math.floor((performance.now() - start) / 1000),
      sent,
      received,
      ack,
      skip,
      backpressure,
      maxDelay,
      expected: (sent - skip) * 23,
      errors,
      closed,
      rejoins,
      chat,
      checks,
      pongs,
      signals,
    };
  } finally {
    for (const m of members) m.close();
  }
}
const summary = await run(duration);
console.log(summary);
assert.equal(summary.closed, 0);
assert.equal(summary.errors, 0);
assert.equal(summary.ack, summary.sent);
assert.equal(summary.checks, 24);
assert.equal(summary.signals, 1);
assert.equal(summary.rejoins, 2);
assert(summary.pongs >= 24 && summary.chat >= 24);
assert(summary.received >= summary.expected * 0.999 && summary.received <= summary.expected);
console.log(
  'PASS local 24-client room, overflow, two resumed identities, fanout, chat, stamp, voice ceiling and ping',
);
