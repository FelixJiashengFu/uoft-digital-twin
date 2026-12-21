// Private-room audio. Both people must join explicitly. One immutable audio
// transceiver per link lets the lower id make the sole offer. Gather ICE into
// one SDP so that no candidates are delivered before the remote description.
function roomVoice({ key, localId, peers, muted, send, notify, online }) {
  const container = $('#wVoicePanel'),
    compact = $('#wMic');
  const links = new Map();
  let stream = null,
    active = false,
    pending = false,
    mic = false,
    epoch = 0,
    disposed = false;
  const supported = !!(navigator.mediaDevices?.getUserMedia && window.RTCPeerConnection && window.isSecureContext);
  const allowed = !!key && key !== 'PLAZA';
  const available = () => allowed && supported && online();
  function draw() {
    if (disposed) return;
    container.replaceChildren();
    compact.hidden = !active;
    compact.classList.toggle('broadcasting', active && mic);
    compact.querySelector('span').textContent = mic ? wt('Mic on', '麦克风开') : wt('Muted', '已静音');
    compact.title = mic ? wt('Mute mic', '关闭麦克风') : wt('Unmute', '打开麦克风');
    compact.setAttribute('aria-label', compact.title);
    compact.setAttribute('aria-pressed', String(mic));
    const row = document.createElement('div');
    row.className = 'w-voice-buttons';
    function control(label, fn) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = fn;
      row.append(button);
      return button;
    }
    const title = document.createElement('strong'),
      note = document.createElement('p');
    note.className = 'w-fine';
    const connected = [...links.values()].filter((v) => v.pc.connectionState === 'connected').length;
    title.textContent = wt('Voice • friend rooms', '好友房语音') + (active ? '   ' + (connected + 1) + '/6' : '');
    container.append(title, note);
    if (!allowed) {
      note.textContent = wt('Create or join a friend room for audio.', '创建或加入好友房间后可以开语音。');
      return;
    }
    if (!supported) {
      note.textContent = wt(
        'Audio requires a browser with microphone support on HTTPS.',
        '当前浏览器不支持语音，请在支持麦克风的 HTTPS 页面使用。',
      );
      return;
    }
    if (pending) {
      note.textContent = wt('Waiting for microphone permission…', '等待麦克风权限…');
      control(wt('Cancel', '取消'), () => leave());
    } else if (!active) {
      note.textContent = wt(
        'Opt-in audio for up to six people. A direct connection can reveal your network address to participants. Join muted. No recording.',
        '最多 6 人。点对点连接可能向语音参与者显示网络地址。加入时静音，应用不录音。',
      );
      const join = control(wt('Join voice muted', '静音加入语音'), connect);
      join.id = 'wJoinVoice';
      join.disabled = !available();
    } else {
      const failed = Array.from(links.values()).some((v) => v.pc.connectionState === 'failed');
      note.textContent = failed
        ? wt('Direct audio failed. Leave and rejoin, or use text chat.', '网络无法直连。可重新加入或改用文字聊天。')
        : connected
          ? wt(
              'In voice. Everyone who joined can hear you when your mic is on.',
              '已加入。开麦时，语音中的所有人都能听到你。',
            )
          : links.size
            ? wt('Connecting audio…', '正在建立语音连接…')
            : wt('Waiting for friends to join voice.', '等待好友加入语音。');
      control(compact.title, toggleMic).id = 'wToggleVoice';
      control(wt('Leave voice', '退出语音'), () => leave()).id = 'wLeaveVoice';
      if ([...links.values()].some((v) => v.blocked))
        control(wt('Play audio', '播放语音'), () => {
          for (const v of links.values()) play(v);
        });
    }
    container.append(row);
  }
  async function play(link) {
    try {
      await link.audio.play();
      link.blocked = false;
    } catch {
      link.blocked = true;
    }
    draw();
  }
  function end(id) {
    const v = links.get(id);
    if (!v) return;
    links.delete(id);
    v.pc.onconnectionstatechange = v.pc.ontrack = null;
    v.pc.close();
    v.audio.pause();
    v.audio.srcObject = null;
    v.audio.remove();
  }
  function syncMute() {
    for (const [id, v] of links) v.audio.muted = muted.has(id);
  }
  function leave(tell = true) {
    epoch++;
    if (tell && (active || stream)) send({ type: 'voice', active: false, mic: false });
    for (const id of [...links.keys()]) end(id);
    for (const track of stream?.getTracks() || []) {
      track.onended = null;
      track.stop();
    }
    stream = null;
    pending = active = mic = false;
    draw();
  }
  function toggleMic() {
    if (!active || !stream) return;
    mic = !mic;
    for (const tr of stream.getAudioTracks()) tr.enabled = mic;
    if (!send({ type: 'voice', active: true, mic })) {
      leave(false);
      return;
    }
    draw();
  }
  async function connect() {
    if (pending || stream || !available()) return;
    const id = ++epoch;
    pending = true;
    draw();
    try {
      const audio = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      if (disposed || epoch !== id || !available()) {
        audio.getTracks().forEach((t) => t.stop());
        return;
      }
      stream = audio;
      for (const t of stream.getAudioTracks()) {
        t.enabled = false;
        t.onended = () => {
          leave();
          notify(wt('Microphone disconnected', '麦克风已断开'));
        };
      }
      if (!send({ type: 'voice', active: true, mic: false })) leave(false);
    } catch {
      if (epoch !== id || disposed) return;
      pending = false;
      draw();
      notify(wt('Voice is off. Allow a microphone to join.', '语音未开启，需要允许麦克风权限才能加入。'));
    }
  }
  function gather(pc) {
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        pc.removeEventListener('icegatheringstatechange', changed);
        resolve();
      };
      const changed = () => {
        if (pc.iceGatheringState === 'complete') finish();
      };
      const timer = setTimeout(finish, 2600);
      pc.addEventListener('icegatheringstatechange', changed);
    });
  }
  async function describe(id, link, desc) {
    await link.pc.setLocalDescription(desc);
    await gather(link.pc);
    if (active && links.get(id) === link && link.pc.localDescription) {
      const d = link.pc.localDescription;
      send({ type: 'signal', id, action: d.type, sdp: d.sdp });
    }
  }
  async function linkTo(peer, incoming = null) {
    if (!active || !stream || !peer?.voice) return;
    const id = peer.id,
      caller = localId() < id;
    if (incoming && (caller ? incoming.action !== 'answer' : incoming.action !== 'offer')) return;
    if (!incoming && (!caller || links.has(id))) return;
    const failure = () => {
      if (active && !disposed) notify(wt('Voice could not connect to ', '语音暂时无法连接 ') + peer.name);
    };
    try {
      if (incoming?.action === 'answer') {
        const link = links.get(id);
        if (link?.pc.signalingState === 'have-local-offer')
          await link.pc.setRemoteDescription({ type: 'answer', sdp: incoming.sdp });
        return;
      }
      if (incoming) end(id);
      const pc = new RTCPeerConnection({
        iceServers: walkLocal ? [] : [{ urls: 'stun:stun.cloudflare.com:3478' }],
      });
      const audio = document.createElement('audio');
      audio.autoplay = true;
      audio.hidden = true;
      audio.muted = muted.has(id);
      audio.setAttribute('playsinline', '');
      document.body.append(audio);
      const link = { pc, audio, blocked: false };
      links.set(id, link);
      pc.ontrack = (e) => {
        if (links.get(id) !== link || e.track.kind !== 'audio') return;
        audio.srcObject = e.streams[0] || new MediaStream([e.track]);
        play(link);
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed') failure();
        draw();
      };
      pc.addTrack(stream.getAudioTracks()[0], stream);
      if (incoming) {
        await pc.setRemoteDescription({ type: 'offer', sdp: incoming.sdp });
        await describe(id, link, await pc.createAnswer());
      } else await describe(id, link, await pc.createOffer());
    } catch {
      end(id);
      failure();
    }
    draw();
  }
  function event(m, peer) {
    if (!allowed || disposed) return;
    if (m.type === 'voiceFull') {
      leave(false);
      notify(wt('Voice is full. Try again in a moment.', '语音已满或操作过快，稍后请重试。'));
      return;
    }
    if (m.type === 'leave') {
      end(m.id);
      draw();
      return;
    }
    if (m.type === 'signal') {
      if (active && peer?.voice) linkTo(peer, m);
      return;
    }
    if (m.type !== 'voice') return;
    if (m.id === localId()) {
      if (!m.active) {
        leave(false);
        return;
      }
      if (!stream) return;
      active = true;
      pending = false;
      for (const v of peers.values()) if (v.voice) linkTo(v);
    } else if (peer) {
      peer.voice = m.active;
      peer.mic = m.mic;
      peer.actor.tag.classList.toggle('speaking', m.active && m.mic && !muted.has(peer.id));
      if (!m.active) end(peer.id);
      else if (active) linkTo(peer);
    }
    draw();
  }
  compact.onclick = toggleMic;
  const onHide = () => leave();
  window.addEventListener('pagehide', onHide);
  draw();
  return {
    event,
    draw,
    syncMute,
    leave,
    dispose() {
      window.removeEventListener('pagehide', onHide);
      leave();
      disposed = true;
    },
    report: () => ({
      active,
      mic,
      connected: [...links.values()].filter((v) => v.pc.connectionState === 'connected').length,
    }),
  };
}
