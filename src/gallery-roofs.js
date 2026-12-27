// Ceiling systems are constructed in room coordinates; top chords, clerestories,
// suspension points and the lighting grid all follow the width of their bay.
function galleryCeiling(k, st) {
  const { root, room, group, box, beam, post, ball, ring, panel, rod } = k;
  const { width: w, depth: d } = room,
    { roof, h, metal, edge, wood, lamp } = st;
  const pi = Math.PI,
    sides = [-1, 1];
  const part = (x, y, z, a, t, l, c = edge, rot) => box(root, c, x, y, z, a, t, l, rot, 'shell');
  const shine = (x, y, z, a, t, l, c = lamp) => box(root, c, x, y, z, a, t, l, null, 'lit');
  const spar = (p, q, t, c = edge) => beam(root, c, p, q, t, t * 1.1, 'shell');
  const nx = Math.ceil(w / 1.62),
    nz = Math.ceil(d / 1.67);
  const pitch = w / nx,
    span = d / nz;
  if (roof === 'planet') {
    const sky = k.texture('dome-stars', 1536, 768, (c, W, H, rand) => {
      const dusk = c.createLinearGradient(0, 0, 0, H);
      dusk.addColorStop(0, '#050c27');
      dusk.addColorStop(1, '#293e75');
      c.fillStyle = dusk;
      c.fillRect(0, 0, W, H);
      for (let i = 0; i < 4900; i++) {
        const x = rand() * W,
          y = i % 3 ? rand() * H : (0.28 + 0.33 * Math.sin(x * 0.004) + rand() * 0.24) * H;
        const r = rand() ** 5 * 2.01 + 0.28;
        c.globalAlpha = rand() * 0.59 + 0.362;
        c.fillStyle = i % 8 ? '#e0f2ff' : '#ffe3b2';
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
      }
    });
    const dome = k.object(
      root,
      new THREE.SphereGeometry(1, 64, 28, 0, 2 * pi, 0, pi / 2),
      new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, toneMapped: false }),
      0,
      2.977,
      -d / 2,
    );
    dome.scale.set(w * 0.72, h - 2.98, d * 0.72);
    return;
  }
  if (['grid', 'waffle', 'disks', 'coffer', 'cubes'].includes(roof)) {
    const thin = roof === 'grid',
      relief = thin ? 0.067 : roof === 'waffle' ? 0.45 : 0.242;
    const rib = thin ? 0.031 : 0.105,
      color = roof === 'coffer' ? edge : thin ? '#a2a39f' : '#c0bcad';
    for (let i = 0; i <= nx; i++) part(i * pitch - w / 2, h - relief / 2, -d / 2, rib, relief, d, color);
    for (let j = 0; j <= nz; j++) part(0, h - relief / 2, -j * span, w, relief, rib, color);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = (i + 0.5) * pitch - w / 2,
          z = -(j + 0.5) * span;
        if (roof === 'disks') post(root, '#e3e1d4', x, h - 0.314, z, pitch * 0.44, 0.16, 'shell', 1, 24);
        if (st.id === 'rl')
          spar([x - pitch / 2, h - 0.231, z - span / 2], [x + pitch / 2, h - 0.231, z + span / 2], 0.18, '#afa99c');
        if (roof === 'cubes' && i % 2 && j % 3 === 1) {
          part(x, h - 0.46, z, pitch * 0.886, 0.82, span * 0.81, '#747870');
          shine(x, h - 0.889, z, pitch * 0.829, 0.034, span * 0.767);
        }
      }
  } else if (roof === 'timber' || roof === 'vault') {
    const vaulted = roof === 'vault';
    const count = Math.max(4, Math.round(d / 3.09));
    const slope = Math.atan2(2.34, w / 2),
      beamY = h - 2.72;
    if (!vaulted)
      for (const s of sides) {
        part((s * w) / 4, h - 1.19, -d / 2, Math.hypot(w / 2, 2.34) + 0.13, 0.147, d, wood, [0, 0, -s * slope]);
        for (let i = 0; i < 12; i++) {
          const t = (i + 0.35) / 12;
          part(((s * w) / 2) * t, h - 0.151 - t * 2.34, -d / 2, 0.06, 0.141, d, edge);
        }
      }
    for (let i = 0; i < count; i++) {
      const z = -0.421 - ((d - 0.842) * i) / (count - 1);
      if (!vaulted) part(0, beamY, z, w, 0.211, 0.276, edge);
      for (const s of sides) {
        if (vaulted) {
          const line = (t) => [
            s * w * 0.488 * Math.cos((t * pi) / 2),
            h - 3.671 + 3.468 * Math.sin((t * pi) / 2),
            z,
          ];
          for (let j = 0; j < 14; j++)
            spar(line(j / 14), line((j + 1) / 14), 0.194, st.id === 'victoria' ? '#946138' : '#bd996c');
        } else {
          spar([0, h - 0.23, z], [s * (w / 2 - 0.088), h - 2.53, z], 0.26, edge);
          spar([s * w * 0.463, beamY - 1.761, z], [s * w * 0.329, beamY, z], 0.211, edge);
          spar([s * 0.06, h - 0.272, z], [s * w * 0.252, beamY, z], 0.138, edge);
          for (let q = 1; q < 5; q++)
            part(s * w * 0.082 * q, beamY + 1.141 - q * 0.181, z, 0.091, 2.282 - q * 0.362, 0.157, edge);
        }
      }
    }
  } else if (roof === 'fins' || roof === 'baffle' || roof === 'stacks') {
    const count = Math.ceil(w / (roof === 'baffle' ? 0.432 : 0.221));
    for (let j = 0; j < count; j++) {
      const drop = roof === 'baffle' ? 0.618 + 0.19 * Math.sin(j * 0.644) : 0.351;
      part(((j + 0.5) * w) / count - w / 2, h - drop / 2, -d / 2, 0.115, drop, d, j % 4 === 1 ? edge : wood);
    }
  } else if (roof === 'folded' || roof === 'lantern') {
    const span = w / (roof === 'lantern' ? 2 : 6);
    const gain = roof === 'lantern' ? 1.74 : 1.24;
    const n = roof === 'lantern' ? 2 : 6;
    const light = k.texture('sky', 128, 192, (c, W, H, r, season) => {
      const sky = campusWeather[season] || campusWeather.autumn;
      const glow = c.createLinearGradient(0, 0, W, H);
      glow.addColorStop(0, sky.sky);
      glow.addColorStop(1, sky.horizon);
      c.fillStyle = glow;
      c.fillRect(0, 0, W, H);
    });
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * span - w / 2,
        angle = Math.atan2(gain, span) * (i % 2 ? -1 : 1);
      const glazed = roof === 'lantern' || i % 2;
      const pitchSlope = Math.hypot(span, gain);
      const bay = group(root, x, h - 0.09 - gain / 2, -d / 2);
      bay.rotation.z = angle;
      if (glazed) panel(bay, light, 0, 0, 0, pitchSlope, d, [pi / 2, 0, 0]);
      else box(bay, '#f4f1e7', 0, 0, 0, pitchSlope, 0.14, d, null, 'shell');
      for (const s of sides) box(bay, edge, s * pitchSlope * 0.499, -0.12, 0, 0.074, 0.196, d, null, 'shell');
      for (let j = 0; j < 10; j++)
        box(bay, metal, 0, -0.144, ((j - 4.5) * d) / 10, pitchSlope, 0.089, 0.089, null, 'shell');
    }
  } else if (roof === 'truss' || roof === 'loft' || roof === 'stage') {
    const height = roof === 'truss' ? 1.148 : 0.621;
    const number = Math.round(d / 3.31);
    for (let i = 0; i < number; i++) {
      const z = (-(i + 0.5) * d) / number;
      for (const offset of [0, height]) part(0, h - 0.215 - offset, z, w, 0.176, 0.186, metal);
      for (let j = 0; j < 12; j++) {
        const at = (t) => [(t * w) / 12 - w / 2, h - 0.212 - height * (t % 2), z];
        spar(at(j), at(j + 1), 0.093, metal);
      }
    }
    if (roof === 'loft')
      for (const s of sides) {
        const x = s * w * 0.349,
          y = h - 1.21;
        rod(root, '#a3b1b8', [x, y, -0.21], [x, y, -d + 0.119], 0.22, 'shell');
        for (let i = 0; i < 9; i++) {
          const z = (-d * (i + 0.5)) / 9;
          rod(root, edge, [x, y, z], [x, y, z + 0.083], 0.245, 'shell');
        }
        rod(root, s < 0 ? '#aa411e' : '#286986', [x + 0.45, y, -0.24], [x + 0.45, y, -d + 0.14], 0.083, 'shell');
      }
  }
  if (roof === 'rotunda') {
    convocationCeiling(k, w, h, d);
    return;
  }
  if (roof === 'cubes' || room.key === 'VCCHAPEL') return;
  if (st.historic) {
    const y = Math.max(3.433, h - 4.25);
    for (const z of [-0.324 * d, -0.733 * d]) {
      for (const x of w < 11 || roof === 'timber' ? [0] : [-w * 0.234, w * 0.234]) {
        const r = roof === 'coffer' ? 0.64 : 0.883;
        post(root, metal, x, y + 0.721, z, 0.021, h - y - 0.721, 'shell');
        ring(root, metal, x, y, z, r, 0.046, undefined, 'shell');
        for (let j = 0; j < 9; j++) {
          const a = (j * pi * 2) / 9,
            u = x + r * Math.sin(a),
            v = z + r * Math.cos(a);
          if (j % 3 === 0) rod(root, metal, [x, y + 0.766, z], [u, y, v], 0.018, 'shell');
          post(root, metal, u, y - 0.054, v, 0.077, 0.216, 'shell');
          ball(root, lamp, u, y + 0.223, v, 0.093, 0.146, 0.093, 'lit');
        }
      }
    }
    return;
  }
  const y =
    h -
    (roof === 'truss' || roof === 'lantern' || roof === 'folded'
      ? 2.11
      : roof === 'grid'
        ? 0.137
        : roof === 'loft'
          ? 1.473
          : 0.941);
  for (const x of [-w * 0.292, 0, w * 0.292])
    for (let j = 0; j < 4; j++) {
      const z = (-d * (j + 0.5)) / 4;
      if (roof === 'stage' || roof === 'track') {
        part(x, y + 0.37, z, 0.093, 0.11, d / 4);
        for (const s of sides) {
          post(root, edge, x, y, z + s * 0.848, 0.153, 0.431, 'shell');
          post(root, lamp, x, y - 0.017, z + s * 0.848, 0.12, 0.022, 'lit');
        }
      } else if (roof === 'disks' || roof === 'smooth') {
        post(root, metal, x, y, z, 0.344, 0.201, 'shell');
        post(root, lamp, x, y - 0.017, z, 0.332, 0.051, 'lit', 1, 24);
        post(root, metal, x, y + 0.169, z, 0.014, h - y - 0.161, 'shell');
      } else {
        const half = d * 0.089;
        for (const s of sides) post(root, edge, x, y + 0.078, z + s * half * 0.866, 0.014, h - y - 0.077, 'shell');
        part(x, y + 0.058, z, 0.258, 0.119, half * 2, edge);
        shine(x, y - 0.016, z, 0.217, 0.034, half * 1.98);
      }
    }
}
