// All effects are synthesised locally and off by default. No audio input or
// file downloads. Voice connections use separate WebRTC audio elements.
function campusSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx,
    master,
    bed,
    tone,
    noise,
    wet,
    muted = false;
  let step = 0,
    chime = 0,
    last = '',
    nextBird = 0;
  function open() {
    ctx = new Audio();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const delay = ctx.createDelay(0.2);
    delay.delayTime.value = 0.078;
    wet = ctx.createGain();
    wet.gain.value = 0;
    wet.connect(delay).connect(master);
    noise = ctx.createBuffer(2, ctx.sampleRate * 3, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const a = noise.getChannelData(c);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.Q.value = 0.28;
    bed = ctx.createGain();
    bed.gain.value = 0;
    src.connect(tone).connect(bed).connect(master);
    src.start();
  }
  function pulse(start, duration, f0, f1, power, noisy = false, pan = 0) {
    const s = noisy ? ctx.createBufferSource() : ctx.createOscillator();
    let target = s;
    if (noisy) {
      s.buffer = noise;
      target = ctx.createBiquadFilter();
      target.type = 'lowpass';
      target.Q.value = 0.44;
      s.connect(target);
    } else s.type = 'sine';
    target.frequency.setValueAtTime(f0, start);
    target.frequency.exponentialRampToValueAtTime(f1, start + duration);
    const g = ctx.createGain(),
      p = ctx.createStereoPanner();
    p.pan.value = pan;
    target.connect(g).connect(p).connect(master);
    g.connect(wet);
    g.gain.setValueAtTime(0.00001, start);
    g.gain.exponentialRampToValueAtTime(power, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.00001, start + duration);
    if (noisy) s.start(start, Math.random() * (3 - duration));
    else s.start(start);
    s.stop(start + duration + 0.01);
  }
  function bell(n = 698) {
    if (!ctx || muted || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    for (const [i, f] of [n, n * 1.5].entries()) {
      pulse(t + i * 0.145, 0.9, f, f - 0.7, 0.108);
      pulse(t + i * 0.145, 0.43, f * 2.03, f * 2.02, 0.026);
    }
  }
  let foot = 1;
  return {
    get enabled() {
      return !!ctx && !muted;
    },
    get supported() {
      return !!Audio;
    },
    async toggle() {
      if (!ctx) open();
      else muted = !muted;
      if (ctx.state !== 'running' && !muted) await ctx.resume();
      const t = ctx.currentTime;
      master.gain.setTargetAtTime(muted ? 0 : 0.37, t, 0.038);
      if (!muted) bell();
    },
    close() {
      muted = true;
      ctx?.close();
    },
    bell,
    update(p, weather, space, tram) {
      if (!ctx || muted || ctx.state !== 'running') return;
      const t = ctx.currentTime,
        room = !!space,
        rain = weather === 'rain',
        snow = weather === 'snow';
      const key = document.hidden ? 'sleep' : room ? 'inside' : weather;
      if (last !== key) {
        master.gain.setTargetAtTime(document.hidden ? 0 : 0.37, t, 0.08);
        bed.gain.setTargetAtTime(room ? 0.024 : rain ? 0.151 : snow ? 0.044 : 0.072, t, 0.25);
        tone.frequency.setTargetAtTime(room ? 285 : rain ? 4900 : snow ? 442 : 680, t, 0.25);
        wet.gain.setTargetAtTime(room ? 0.19 : 0, t, 0.12);
        if (last && last !== 'sleep' && !document.hidden && room && last !== 'inside') bell(523.25);
        last = key;
      }
      if (document.hidden) return;
      if (p.speed > 0.35 && t > step) {
        const fast = p.speed > 3.1;
        step = t + (fast ? 0.295 : 0.447);
        foot = -foot;
        pulse(t, 0.165, room ? 155 : 133, 58, fast ? 0.17 : 0.12, false, foot * 0.17);
        pulse(
          t + 0.012,
          snow && !room ? 0.31 : 0.203,
          room ? 1530 : rain ? 4500 : 1890,
          457,
          room ? 0.092 : 0.103,
          true,
          foot * 0.22,
        );
      }
      if (!room && t > nextBird && !rain && !snow && weather !== 'night') {
        nextBird = t + 5.3 + Math.random() * 7.2;
        const pan = Math.random() * 1.6 - 0.8;
        pulse(t + 0.25, 0.136, 2350, 3400, 0.023, false, pan);
        pulse(t + 0.418, 0.164, 3170, 2260, 0.016, false, pan);
      }
      if (!room && tram < 15 && t > chime) {
        chime = t + 16;
        bell(860);
      }
    },
  };
}
