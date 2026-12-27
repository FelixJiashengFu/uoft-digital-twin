// Wall treatments are independent of furniture. Only shallow, fixed features
// fit this reserved 0.40 m strip along the far wall.
function galleryBackdrop(k, g, st) {
  const { room, box, panel, group, rod, post, ring } = k;
  const { width: w, venue: v, key } = room,
    code = room.building.code;
  const { wood, metal, edge, h, accent, lamp } = st;
  const sides = [-1, 1],
    pi = Math.PI;
  const base = (c, x, y, z, b, r, d, angle) => box(g, c, x, y, z, b, r, d, angle, 'shell');
  function bookWall() {
    const n = Math.ceil(w / 2.573),
      span = (w - 0.85) / n;
    const y = st.historic ? 0.244 : 0.139;
    const high = Math.min(3.642, h * 0.579);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5 - n / 2) * span;
      bookBay(k, group(g, x, y, 0.148), span - 0.008, high, j % 2);
      base(wood, x - span / 2, high / 2, 0.158, 0.122, high + 0.421, 0.368);
      box(g, lamp, x, high + 0.14, 0.294, span - 0.11, 0.045, 0.097, null, 'lit');
    }
    for (const v of [0.134, high + 0.253]) base(wood, 0, v, 0.167, w - 0.671, 0.216, 0.366);
  }
  function featureWindow(arch, shade) {
    const n = arch ? 4 : 6,
      span = (w - 0.946) / n,
      low = arch ? 1.621 : 0.748;
    const height = h - (arch ? 3.727 : 1.357);
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5 - n / 2) * span;
      const wid = span - (arch ? 0.497 : 0.127);
      const a = group(g, x, 0, 0.094);
      panel(a, arch ? hallGlass(k) : venueDaylight(k, (j + 2) % 4), 0, low + height / 2, 0.057, wid, height);
      for (const t of [-0.5, 0, 0.5])
        box(a, arch ? wood : edge, t * wid, low + height / 2, 0.102, 0.066, height, 0.086, null, 'shell');
      for (let t = 0; t < 4; t++)
        box(a, arch ? wood : edge, 0, low + (height * t) / 3, 0.109, wid, 0.059, 0.079, null, 'shell');
      if (arch) venueArch(k, a, 0, low + height, 0.077, wid / 2, 0.164, 0.162);
      if (shade)
        for (let t = 0; t < 8 + ((j * 7) % 11); t++)
          box(a, '#dbd1bc', 0, low + height - t * 0.074, 0.187, wid - 0.024, 0.041, 0.103, [0.147, 0, 0], 'shell');
    }
    base(wood, 0, low - 0.102, 0.143, w - 0.697, 0.128, 0.351);
  }
  function studyStrip() {
    const total = Math.floor((w - 0.583) / 0.873),
      pitch = (w - 0.824) / total;
    for (let j = 0; j < total; j++) {
      const x = (j + 0.5 - total / 2) * pitch;
      const tone = [wood, '#b58550', '#bc8b54', '#c39762', '#ae7e49'][j % 5];
      base(tone, x, h * 0.446, 0.11, pitch - 0.016, h * 0.89, 0.189);
      for (let r = 0; r < 3; r++) base('#57381c', x, 1.359 * r + 1.37, 0.224, pitch - 0.029, 0.016, 0.031);
      if (j % 3 === 1) {
        base(edge, x, h * 0.492, 0.236, 0.173, h * 0.654, 0.119);
        box(g, '#fbe5b1', x, h * 0.492, 0.308, 0.098, h * 0.631, 0.027, null, 'lit');
      }
    }
    for (const v of [0.11, h * 0.89]) base(edge, 0, v, 0.14, w - 0.651, 0.169, 0.224);
  }
  function hallDoors(color) {
    const high = 3.041;
    base(edge, 0, high / 2, 0.119, 3.417, high, 0.179);
    for (const s of sides) {
      const x = s * 0.801;
      base(color, x, 1.469, 0.224, 1.577, 2.875, 0.104);
      base('#274552', x, 1.947, 0.293, 0.892, 1.639, 0.047);
      base('#a1aaa8', x, 0.224, 0.289, 1.521, 0.416, 0.042);
      base(metal, x, 1.046, 0.325, 1.269, 0.068, 0.076);
      base('#8f9ca1', s * 0.281, 1.505, 0.332, 0.057, 0.69, 0.047);
      for (let j = 0; j < 4; j++) {
        base(wood, s * (w * 0.247 + j * 0.378), h * 0.456, 0.133, 0.076, h * 0.853, 0.229);
      }
    }
    base(edge, 0, 3.403, 0.132, 2.19, 0.521, 0.089);
    const txt = k.texture('door-label', 480, 112, (c, W, H) => {
      c.fillStyle = '#172e3a';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#faf2db';
      c.textAlign = 'center';
      c.font = 'bold 54px system-ui';
      c.fillText(code + '    /    ' + room.space.split(':')[1] + 'F', W / 2, 76);
    });
    panel(g, txt, 0, 3.403, 0.184, 2.138, 0.49);
  }
  function ribs() {
    const n = 64,
      pitch = (w - 0.729) / n;
    for (let j = 0; j < n; j++) {
      const x = (j + 0.5 - n / 2) * pitch;
      const a = 0.31 + 0.19 * Math.sin(j * 0.33 + code.charCodeAt(1)) + 0.28 * Math.cos(j * 0.143);
      const rise = h * (0.528 + a * 0.436);
      base(
        j % 3 === 0 ? wood : j % 3 === 1 ? '#9e6841' : '#ad8053',
        x,
        h * 0.516,
        0.106,
        pitch - 0.034,
        rise,
        0.152 + 0.113 * Math.abs(a),
      );
      if (j % 11 === 6) box(g, lamp, x, h * 0.516, 0.257, 0.044, rise * 0.912, 0.026, null, 'lit');
    }
  }
  function posterRow(type, number) {
    for (let j = 0; j < number; j++) {
      const x = ((j + 0.5 - number / 2) * (w - 1.52)) / number;
      const width = Math.min(1.98, w / (number + 1.3));
      venuePrint(
        k,
        g,
        galleryArtwork(k, type, j),
        x,
        2.59,
        0.164,
        width,
        width * 1.314,
        st.historic ? metal : edge,
      );
    }
  }
  if (key === 'ABHALL' || key === 'LMFOYER' || key === 'INLOBBY' || key === 'EXGREEN' || key === 'MSFOYER') {
    if (key === 'LMFOYER') {
      for (let i = 0; i < 7; i++) base('#8b8c84', (w * (i - 3)) / 7, h / 2, 0.033, 0.019, h, 0.029);
    }
    hallDoors(key === 'ABHALL' ? '#243f39' : key === 'INLOBBY' ? '#995830' : '#9ba0a1');
    return true;
  }
  if (code === 'ES' && v.layout !== 'green') {
    if (key === 'ESFIELD') hallDoors('#8c3a28');
    else if (v.group === 'science') {
      for (let j = 0; j < 5; j++) {
        const x = w * (j - 2) * 0.157;
        venuePrint(k, g, collectionCover(k, 'herbCase', j), x, 2.68, 0.208, w * 0.145, w * 0.195, wood);
      }
    } else featureWindow(false, true);
    return true;
  }
  if (code === 'RL') {
    if (['RLBOOTHS', 'RLGROUP', 'RLELECTRONIC'].includes(key)) featureWindow(false, key !== 'RLBOOTHS');
    else if (key === 'RLMATERIAL' || key === 'RLSTACKS') bookWall();
    else studyStrip();
    return true;
  }
  if (code === 'LW') {
    if (key === 'LWHALL' || key === 'LWFORUM') galleryLimestone(k, g, w, h);
    else if (v.group === 'read') bookWall();
    else studyStrip();
    return true;
  }
  if (code === 'HH') {
    if (key === 'HHEAST') return false;
    if (key === 'HHDEBATES') {
      for (const s of sides) {
        venuePrint(k, g, galleryArtwork(k, 'portrait', 2 + s), s * 3.284, 2.97, 0.152, 1.472, 1.867, metal);
        for (const u of [1.523, 4.499]) base(wood, u * s, h * 0.351, 0.123, 0.16, h * 0.706, 0.168);
      }
      base(wood, 0, 2.009, 0.118, 2.485, 4.018, 0.163);
      for (const s of sides) base('#62361f', s * 0.59, 1.863, 0.243, 1.101, 3.493, 0.112);
      venueArch(k, g, 0, 3.586, 0.212, 1.229, 0.162, 0.147);
    } else if (key === 'HHMUSIC') featureWindow(true, false);
    else if (key === 'HHLIBRARY') bookWall();
    else if (key === 'HHPRINT') posterRow('poster', 4);
    else ribs();
    return true;
  }
  if (code === 'EJ' || code === 'BT' || code === 'IN') {
    if (v.layout === 'practice') ribs();
    else if (v.layout === 'media') posterRow('poster', 3);
    else if (key === 'BTHOUSE') {
      for (const s of sides)
        for (let i = 0; i < 17; i++)
          post(
            g,
            i % 2 ? '#752333' : '#8d1d32',
            s * (w / 2 - 0.16 - 0.162 * i),
            0.095,
            0.147,
            0.123,
            h - 0.214,
            'shell',
            1,
            10,
          );
    } else if (!['lounge', 'team'].includes(v.layout)) posterRow('poster', 4);
    else featureWindow(false, true);
    return true;
  }
  if (code === 'SM' || code === 'PR' || code === 'RB' || code === 'UC') {
    if (v.layout === 'archive' || v.layout === 'library' || v.layout === 'stacks') bookWall();
    else if (v.layout === 'study' || v.layout === 'commons') featureWindow(false, code === 'PR');
    else if (code === 'RB') posterRow('timeline', 3);
    else return false;
    return true;
  }
  if (code === 'MP') {
    for (let j = 0; j < 11; j++) {
      const tint = ['#8c211d', '#da5632', '#c0271f', '#c44d29', '#8f2825'][j % 5];
      base(tint, ((j - 5) * w) / 11, h * 0.478, 0.106, w / 11 - 0.026, h * 0.916, 0.143);
    }
    if (v.group === 'science') venuePrint(k, g, venueDiagram(k, 'wave'), 0, 2.768, 0.228, 5.141, 2.683, edge);
    else venueDial(k, g, 0, 3.71, 0.291, 0.637, metal);
    return true;
  }
  if (code === 'GO' || code === 'VA') {
    if (v.focus === 'rinkView') base('#1b3357', 0, h * 0.45, 0.098, w, h * 0.89, 0.153);
    for (let j = -2; j <= 2; j++) {
      const x = w * j * 0.176;
      const y = Math.min(h - 1.73, 3.669);
      const tone = j % 2 ? '#e7e7d9' : '#163d72';
      const ink = j % 2 ? '#173156' : '#e6e3d6';
      base(tone, x, y, 0.216, 1.126, 2.523, 0.154);
      for (const a of [-1, 1]) base(ink, x, y + a * 1.049, 0.307, 1.109, 0.081, 0.031);
      const pennant = k.texture('sport' + j, 224, 288, (c, W, H) => {
        c.fillStyle = tone;
        c.fillRect(0, 0, W, H);
        c.fillStyle = ink;
        c.textAlign = 'center';
        c.font = 'bold 142px Georgia';
        c.fillText(j === 0 ? 'T' : 'U', W / 2, 152);
        c.font = 'bold 21px system-ui';
        c.fillText(j === 0 ? 'TORONTO' : 'VARSITY', W / 2, 218);
      });
      panel(g, pennant, x, y, 0.303, 1.066, 1.438);
    }
    return true;
  }
  if (v.group === 'arts' || code === 'DA') {
    posterRow('timeline', 4);
    return true;
  }
  if (v.group === 'read' && v.layout !== 'media') {
    bookWall();
    return true;
  }
  if (code === 'FI' || code === 'AB' || v.layout === 'examination') return false;
  if (['life', 'design'].includes(v.group) && !st.historic) {
    if (key === 'RTHALL' || key === 'SSCOMMONS' || key === 'MSSTUDENT' || key === 'GBCIVIL')
      featureWindow(false, true);
    else if (key === 'EXWAIT' || key === 'DALOCKERS' || key === 'RTVIEW') studyStrip();
    else if (code === 'SU' || code === 'BA' || code === 'SF') posterRow('poster', 3);
    else if (code === 'GB' || code === 'MY')
      venuePrint(k, g, venueDiagram(k, 'drawing'), 0, 3.124, 0.128, 6.14, 3.174, edge);
    else return false;
    return true;
  }
  return false;
}

// Rough limestone cladding in the Law atrium. Each panel has its own joint
// depth, fissures and strata. A staggered bond avoids a repeating checkerboard.
function galleryLimestone(k, g, w, h) {
  const { group, box, panel, rand } = k;
  const level = h > 9 ? h - 0.54 : h * 0.93;
  const width = w * 0.691,
    rows = Math.round(level / 0.315);
  const face = (i) =>
    k.texture('split-stone' + i, 384, 96, (c, W, H, rnd) => {
      c.fillStyle = ['#a2998f', '#b6ab9b', '#bdb6a9', '#a69e92', '#948d84', '#b1a99d'][i];
      c.fillRect(0, 0, W, H);
      for (let j = 0; j < 92; j++) {
        const x = W * rnd(),
          y = H * rnd();
        c.beginPath();
        c.moveTo(x - 48, y);
        for (let n = 0; n < 8; n++) c.lineTo(x - 48 + n * 22, y + Math.sin(n * 0.79 + j) * 5.075 + rnd() * 5);
        c.lineWidth = rnd() * 4.1;
        c.strokeStyle = j % 2 ? '#4a3d2c27' : '#fff9e148';
        c.stroke();
      }
      for (let j = 0; j < 1058; j++) {
        c.fillStyle = j % 2 ? '#170d0020' : '#fffff340';
        c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 5, 1 + rnd() * 2.5);
      }
    });
  const host = group(g, 0, 0, 0.021);
  for (let j = 0; j < rows; j++) {
    let x = -width / 2;
    while (x < width / 2 - 0.001) {
      let span = Math.min(width / 2 - x, 0.898 + rand() * 1.398);
      if (width / 2 - x - span < 0.527) span = width / 2 - x;
      const t = x + span / 2,
        y = ((j + 0.5) * level) / rows,
        rise = level / rows;
      const depth = 0.161 + rand() * 0.124;
      box(host, '#6d6a65', t, y, 0.069, span - 0.012, rise - 0.008, depth, null, 'shell');
      panel(host, face(Math.floor(rand() * 6)), t, y, 0.07 + depth / 2, span - 0.021, rise - 0.019, null, true);
      x += span;
    }
  }
  for (const s of [-1, 1]) {
    const strip = w * 0.124;
    const x = width / 2 + strip * 0.643;
    panel(host, venueDaylight(k, s === 1 ? 2 : 1), s * x, level / 2, 0.031, strip, level);
    for (let j = 0; j < 6; j++)
      box(host, '#b1bec1', s * x, (level * j) / 6, 0.101, strip, 0.068, 0.059, null, 'shell');
    box(host, '#e3ddd1', s * (width / 2 + 0.088), level / 2, 0.124, 0.214, level, 0.27, null, 'shell');
    box(host, '#ffeccc', s * (width / 2 - 0.038), level / 2, 0.259, 0.044, level, 0.037, null, 'lit');
  }
}
