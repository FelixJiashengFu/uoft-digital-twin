// Build to the actual game bay. No stretching of columns, stairs, furniture or people.
function galleryShell(k, style) {
  const { room, root, box, group, panel } = k;
  const { width: w, depth: d, venue } = room;
  const { h, wall, wood, accent, edge, roof, window: glass, historic, metal } = style;
  const plate = venueFloor(k, style);
  panel(root, plate, 0, 0, -d / 2, w, d, [-Math.PI / 2, 0, 0], true);
  const trim = (g, c, x, y, z, a, b, l) => box(g, c, x, y, z, a, b, l, null, 'shell');
  const pi = Math.PI;
  const sides = [-1, 1];
  // The original sliding door provides a 2.9 m clear opening.
  const back = group(root, 0, 0, -0.134, pi),
    front = group(root, 0, 0, -d);
  trim(back, wall, 0, (h + 4.52) / 2, 0, w + 0.06, h - 4.52, 0.084);
  for (const s of sides) {
    const half = (w / 2 - 1.576) / 2;
    trim(back, wall, s * (1.576 + half), 2.282, 0, 2 * half, 4.565, 0.071);
    trim(back, edge, s * (1.576 + half), 0.123, 0.061, 2 * half, 0.244, 0.082);
    const wayfinding = gallerySign(k, room, historic ? wood : accent);
    panel(back, wayfinding, s * (1.58 + half), 2.13, 0.061, Math.min(3.39, 1.64 * half), 0.95);
    trim(back, wood, s * (1.58 + half), 1.492, 0.068, Math.min(3.47, 1.73 * half), 0.088, 0.079);
  }
  for (const [s, g, len] of [
    [-1, group(root, -w / 2, 0, -d / 2, pi / 2), d],
    [1, group(root, w / 2, 0, -d / 2, -pi / 2), d],
    [0, front, w],
  ]) {
    const surface = roomFinish(k, style, s);
    trim(g, wall, 0, h / 2, -0.075, len + 0.127, h, 0.162);
    panel(g, surface, 0, h / 2, 0.011, len, h, null, true);
    trim(g, edge, 0, 0.105, 0.084, len, 0.21, 0.126);
    trim(g, historic ? wood : edge, 0, h - 0.164, 0.088, len, 0.314, 0.161);
    if (historic) {
      trim(g, wood, 0, 0.724, 0.071, len, 1.162, 0.083);
      const count = Math.ceil(len / 0.69),
        run = len / count;
      for (let i = 0; i < count; i++) {
        const x = (i + 0.5 - count * 0.5) * run;
        trim(g, edge, x, 0.75, 0.124, run - 0.068, 0.93, 0.046);
        trim(g, wood, x, 0.746, 0.154, run - 0.123, 0.843, 0.031);
      }
      trim(g, metal, 0, 1.339, 0.114, len, 0.057, 0.203);
      trim(g, edge, 0, 1.272, 0.129, len, 0.075, 0.183);
    }
    const outer = s !== 0;
    const openEnd = [
      'whiteStair',
      'cascade',
      'sunLounge',
      'running',
      'weights',
      'studyBar',
      'palms',
      'courtGarden',
      'terrace',
    ].includes(venue.focus);
    if ((outer || openEnd) && !(s === -1 && ['brickLane', 'physicsPod', 'curveGallery'].includes(venue.focus))) {
      galleryWindows(k, g, style, len, s);
    }
    if (!outer && !openEnd && venue.focus !== 'podBridge') galleryEnd(k, g, style);
  }
  if (roof !== 'planet')
    trim(
      root,
      ['truss', 'loft', 'stage'].includes(roof)
        ? '#37404a'
        : style.id === 'victoria'
          ? '#f1e2c8'
          : historic
            ? wood
            : '#e8e5dc',
      0,
      h + 0.057,
      -d / 2,
      w + 0.151,
      0.129,
      d + 0.179,
    );
  galleryCeiling(k, style);
  galleryLandmark(k, style);
}

function gallerySign(k, room, color) {
  return k.texture('room-sign', 640, 196, (c, w, h) => {
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#ecd598';
    c.fillRect(0, 0, 10, h);
    c.font = '600 25px system-ui';
    c.fillText(room.building.name.toUpperCase(), 31, 40, 575);
    c.fillStyle = '#fff';
    c.font = 'bold 47px system-ui';
    c.fillText(room.venue.en, 29, 105, 586);
    c.font = '500 31px system-ui';
    c.fillText(room.venue.zh, 31, 161, 580);
  });
}

function roomFinish(k, style, side) {
  const exposed = ['brick', 'daniels', 'pit', 'ba'].includes(style.id);
  const ashlar = ['knox', 'gothic', 'trinity', 'norman', 'sandstone'].includes(style.id);
  const id = style.id;
  return k.texture('wall-finish' + Number(side === 0), 1024, 640, (c, w, h, rand) => {
    c.fillStyle = style.wall;
    c.fillRect(0, 0, w, h);
    if (exposed || ashlar || id === 'tile' || id === 'law') {
      const step = exposed ? 12 : ashlar ? 32 : 26,
        run = exposed ? 36 : ashlar ? 67 : 43;
      for (let j = 0; j < h / step; j++)
        for (let i = -1; i < w / run + 1; i++) {
          const x = i * run + (j % 2 && id !== 'tile' ? run * 0.5 : 0),
            y = j * step;
          c.fillStyle = rand() > 0.4 ? '#351d1016' : '#ffffef22';
          c.fillRect(x, y, run - 1, step - 1);
          c.fillStyle = exposed ? '#fbedd95a' : '#53453140';
          c.fillRect(x, y, run, 1.2);
          c.fillRect(x, y, 0.98, step);
        }
    } else if (id === 'marble') {
      for (let j = 0; j < 225; j++) {
        c.lineWidth = rand() * 9;
        c.strokeStyle = rand() > 0.5 ? '#263b461b' : '#f6f7ef32';
        c.beginPath();
        const x = rand() * w;
        for (let i = 0; i <= 60; i++) c.lineTo(x + Math.sin(i * 0.16 + j) * 4 + rand() * 2, (i * h) / 60);
        c.stroke();
      }
    } else if (['concrete', 'rl', 'medical', 'my', 'grey', 'steel', 'fields'].includes(id)) {
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 10; i++) {
          c.strokeStyle = '#3e453c46';
          c.lineWidth = 1;
          c.strokeRect(i * 106, j * 133, 106, 133);
          c.fillStyle = rand() > 0.5 ? '#ffffff0a' : '#241a0d0b';
          c.fillRect(i * 106, j * 133, 106, 133);
          c.fillStyle = '#36444359';
          for (const x of [9, 97])
            for (const y of [12, 121]) {
              c.beginPath();
              c.arc(i * 106 + x, j * 133 + y, 1.21, 0, 7);
              c.fill();
            }
        }
    } else if (['acoustic', 'stage', 'bader', 'dusk', 'graphite', 'tory'].includes(id)) {
      for (let j = 0; j < 128; j++) {
        c.fillStyle = j % 7 === 0 ? '#1013224a' : '#0b152631';
        c.fillRect(j * 8, 0, 2, h);
        c.fillStyle = '#fdce8d13';
        c.fillRect(j * 8 + 2, 0, 1.6, h);
      }
    }
    for (let i = 0; i < 14300; i++) {
      c.fillStyle = i % 2 ? '#ffffff1c' : '#382c1912';
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 1.6, 1.46);
    }
    const shading = c.createLinearGradient(0, 0, 0, h);
    for (const [v, colour] of [
      [0, '#130f2470'],
      [0.18, '#130f2400'],
      [0.85, '#130f2400'],
      [1, '#130f2452'],
    ])
      shading.addColorStop(v, colour);
    c.fillStyle = shading;
    c.fillRect(0, 0, w, h);
  });
}

function galleryWindows(k, host, style, len, side) {
  const { box, group, panel, rod } = k;
  const { h, wood, edge, metal, window: glass, roof, historic } = style;
  const arched = ['arch', 'point', 'lead'].includes(glass);
  const n = Math.max(3, Math.round(len / (arched ? 3.42 : 3.15))),
    pitch = len / n;
  const open = glass === 'glass',
    high = glass === 'high',
    dark = glass === 'dark' || glass === 'books';
  const base = high ? h * 0.627 : open ? 0.273 : historic ? 1.584 : 1.07;
  const rise = arched ? Math.min(1.231, pitch * 0.431) : 0;
  const top = h - rise - (historic ? 1.33 : roof === 'truss' ? 1.33 : 0.753);
  const wide = pitch * (open ? 0.985 : arched ? 0.709 : 0.839);
  const mid = (base + top) / 2,
    span = top - base;
  const trim = (g, c, x, y, z, w, t, d) => box(g, c, x, y, z, w, t, d, null, 'shell');
  for (let j = 0; j < n; j++) {
    const pos = (j + 0.5 - n / 2) * pitch,
      g = group(host, pos, 0, 0.015);
    if (style.id === 'pods') {
      for (let r = 1; r < 7; r++) trim(g, '#475353', 0, r * 0.797, 0.036, pitch, 0.021, 0.047);
      trim(g, '#4a4f50', pitch / 2, 0.5 * h, 0.035, 0.026, h, 0.049);
      trim(g, '#bbc5bf', 0, 1.136, 0.107, pitch, 0.049, 0.063);
      continue;
    }
    if (dark || glass === 'marble') {
      if (!dark && j % 2 === 0) {
        const caseMap = gallerySign(k, k.room, style.accent);
        panel(g, caseMap, 0, 2.49, 0.087, wide, 0.769);
      }
      if (glass === 'books') bookBay(k, group(g, 0, 2.42, 0.151), pitch - 0.15, Math.min(3.69, h - 3.1), j % 2);
      else {
        trim(g, edge, 0, h * 0.528, 0.078, 0.217, h * 0.541, 0.129);
        box(g, dark ? '#feb778' : style.lamp, 0, h * 0.561, 0.163, 0.063, h * 0.438, 0.065, null, 'lit');
      }
      continue;
    }
    const material = ['hh', 'debate', 'plaster', 'daniels'].includes(style.id)
      ? hallGlass(k)
      : glass === 'lead'
        ? venueLeadedGlass(k, j % 3 === 1)
        : venueDaylight(k, (j + (side === 1 ? 1 : 0)) % 3);
    const frame = historic ? wood : edge;
    trim(g, frame, 0, mid, 0.039, wide + 0.126, span + 0.126, 0.061);
    panel(g, material, 0, mid, 0.082, wide, span);
    const bars = glass === 'block' ? 7 : glass === 'lead' ? 3 : high ? 2 : open ? 2 : 3;
    const count = glass === 'block' ? Math.round(span / 0.388) : Math.max(1, Math.round(span / 2.19));
    for (let i = 0; i <= bars; i++)
      trim(g, glass === 'block' ? metal : frame, (i / bars - 0.5) * wide, mid, 0.114, 0.049, span + 0.048, 0.071);
    for (let i = 0; i <= count; i++)
      trim(g, glass === 'block' ? metal : frame, 0, base + (span * i) / count, 0.128, wide + 0.066, 0.051, 0.081);
    trim(g, historic ? '#d3b780' : metal, 0, base - 0.071, 0.122, wide + 0.153, 0.1, 0.23);
    if (arched) {
      const r = wide / 2;
      const cap = k.texture('archTop', 384, 192, (c, w, h) => {
        c.beginPath();
        c.arc(w / 2, h, h, Math.PI, 2 * Math.PI);
        c.clip();
        c.drawImage(material.image, 0, 0, w, h * 1.87);
      });
      panel(g, cap, 0, top + r / 2, 0.087, wide, r, null, false, true);
      venueArch(k, g, 0, top, 0.137, r, 0.161, 0.189);
      for (let a = 1; a < 6; a++)
        rod(
          g,
          wood,
          [0, top, 0.173],
          [Math.cos((a * Math.PI) / 6) * r, top + Math.sin((a * Math.PI) / 6) * r, 0.173],
          0.028,
          'shell',
        );
      if (glass !== 'arch')
        for (const s of [-1, 1]) {
          venueArch(k, g, s * wide * 0.212, top - 0.719, 0.167, wide * 0.211, 0.064, 0.078);
          trim(g, wood, s * wide * 0.212, mid, 0.166, 0.046, span, 0.083);
        }
    }
    if (j < n - 1) {
      trim(g, historic ? wood : metal, pitch / 2, h / 2, 0.101, open ? 0.081 : 0.157, h, 0.172);
      if (style.id === 'goldring')
        k.beam(g, '#d7e0de', [pitch * 0.401, 0.09, 0.264], [-pitch * 0.45, h - 0.18, 0.264], 0.226, 0.29, 'shell');
    }
    if (glass === 'ember') box(g, j % 2 ? '#d53612' : '#ed732e', 0, mid, 0.21, wide, span, 0.04, null, 'glass');
  }
}
