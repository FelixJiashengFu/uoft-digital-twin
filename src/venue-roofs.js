function heritageRoof(k, style) {
  const { root, group, box, beam, rod, post, ring, ball, panel } = k;
  const { h, roof, metal, wood, edge, lamp } = style;
  const pi = Math.PI;
  const timber = (x, y, z, w, t, d, c = edge) => box(root, c, x, y, z, w, t, d, null, 'shell');
  const sides = [-1, 1];
  function chandelier(x, y, z, r) {
    const mount = group(root, x, y, z);
    post(mount, metal, 0, r * 0.89, 0, 0.027, h - y - r * 0.89, 'shell');
    ring(mount, metal, 0, 0, 0, r, 0.073, undefined, 'shell');
    ring(mount, metal, 0, 0.72 * r, 0, r * 0.45, 0.049, undefined, 'shell');
    ball(mount, metal, 0, r * 0.89, 0, 0.122, 0.22, 0.122, 'shell');
    for (let j = 0; j < 12; j++) {
      const a = (pi * j) / 6,
        u = Math.cos(a) * r,
        v = Math.sin(a) * r;
      if (j % 2 === 0) rod(mount, metal, [u, 0, v], [0, r * 0.93, 0], 0.022, 'shell');
      post(mount, metal, u, -0.06, v, 0.088, 0.27, 'shell');
      ball(mount, lamp, u, 0.33, v, 0.095, 0.183, 0.095, 'lit');
    }
  }
  if (roof === 'hammer') {
    // A solid pair of pitched ceiling planes sits above the exposed ties.
    for (const s of sides) {
      box(root, wood, s * 3.5, h - 1.02, -8.25, 7.41, 0.21, 16.5, [0, 0, -s * 0.27], 'shell');
      for (let j = 1; j <= 6; j++) timber(s * j, h - 0.34 - j * 0.275, -8.25, 0.14, 0.19, 16.5);
    }
    for (let j = 0; j < 6; j++) {
      const z = -0.29 - j * 3.18;
      timber(0, h - 2.39, z, 13.95, 0.28, 0.31);
      timber(0, h - 1.31, z, 0.24, 2.42, 0.31);
      for (const s of sides) {
        beam(root, edge, [0, h - 0.32, z], [s * 6.89, h - 2.21, z], 0.29, 0.39, 'shell');
        beam(root, edge, [s * 4.08, h - 2.39, z], [s * 6.77, h - 5.02, z], 0.28, 0.28, 'shell');
        beam(root, wood, [s * 2.88, h - 2.28, z], [s * 0.14, h - 0.65, z], 0.15, 0.235, 'shell');
        timber(s * 6.75, h - 3.6, z, 0.28, 3.11, 0.41);
        for (let p = 1; p <= 4; p++)
          timber(s * p * 1.23, h - 1.38 - p * 0.17, z, 0.109, 2.02 - p * 0.34, 0.18, wood);
      }
    }
    for (const d of [4.85, 11.42]) chandelier(0, h - 4.72, -d, 1.06);
  } else if (roof === 'stacks') {
    for (let j = 0; j < 3; j++) {
      const y = 2.71 + j * 2.55;
      for (const [x, z, turn, span] of [
        [0, -16.4, 0, 13.8],
        [-6.89, -8.25, 1, 16.33],
        [6.89, -8.25, -1, 16.33],
      ]) {
        const rail = group(root, x, y, z, (turn * pi) / 2);
        const run = span / 5;
        for (let t = 0; t < 5; t++) bookBay(k, group(rail, (t - 2) * run, 0.02, 0.026), run, 2.38, (t + j) % 2);
        box(rail, edge, 0, -0.08, 0.48, span, 0.25, 1.15, null, 'shell');
        box(rail, lamp, 0, -0.215, 0.82, span, 0.023, 0.17, null, 'lit');
        for (const band of [0.1, 0.8]) box(rail, metal, 0, band, 0.97, span, 0.063, 0.075, null, 'shell');
        for (let t = 0; t < 34; t++) post(rail, metal, (t / 33 - 0.5) * span, 0, 0.97, 0.022, 0.81, 'shell');
      }
    }
    for (const x of [-3.9, 0, 3.9]) chandelier(x, 6.33, -8.26, 0.66);
  } else if (roof === 'rotunda') {
    const drum = group(root, 0, h - 2.03, -8.67);
    for (const r of [1.2, 4.77, 6.57]) ring(drum, metal, 0, 1.79 - r * 0.279, 0, r, 0.119, undefined, 'shell');
    for (let j = 0; j < 32; j++) {
      const t = (j * pi) / 16,
        x = Math.cos(t),
        z = Math.sin(t);
      beam(drum, wood, [x * 1.23, 1.5, z * 1.23], [x * 6.61, -0.09, z * 6.61], 0.13, 0.149, 'shell');
    }
    chandelier(0, 5.58, -8.67, 1.65);
  } else if (roof === 'vault' || roof === 'court') {
    const court = roof === 'court',
      span = court ? 4.91 : 4.4;
    if (court) {
      const sky = k.texture('sky', 64, 64, (c, w, h, _, weather) => {
        const gradient = c.createLinearGradient(0, 0, w, h);
        gradient.addColorStop(0, campusWeather[weather].sky);
        gradient.addColorStop(1, campusWeather[weather].horizon);
        c.fillStyle = gradient;
        c.fillRect(0, 0, w, h);
      });
      panel(root, sky, 0, h + 0.03, -8.25, 14.3, 16.68, [pi / 2, 0, 0]);
      for (const s of sides) timber(s * 5.95, 5.66, -8.25, 2.14, 0.37, 16.5, wood);
    }
    if (k.room.key !== 'SMQUIET') {
      const gap = court ? 3.23 : 3.39;
      for (const s of sides) {
        const wall = group(root, span * s, 0, -(court ? 4.51 : 4.76), (-s * pi) / 2);
        for (let j = 0; j < 3; j++) venueArch(k, wall, -s * (j + 0.5) * gap, 3.82, 0, gap / 2, 0.37, 0.5);
        timber(span * s, 5.63, -8.25, 0.53, 0.51, 16.5, '#b99a70');
      }
    }
    if (!court)
      for (let j = 0; j < 5; j++) {
        const z = -1.29 - j * 3.48;
        for (const s of sides) {
          for (let n = 0; n < 12; n++) {
            const point = (i) => [s * 6.88 * Math.cos((i * pi) / 24), h - 3.48 + 3.24 * Math.sin((i * pi) / 24), z];
            beam(root, wood, point(n), point(n + 1), 0.19, 0.29, 'shell');
          }
        }
        if (j % 2) chandelier(0, 4.78, z, 0.8);
      }
  } else {
    for (let j = 0; j < 6; j++) timber(0, h - 0.25, -j * 3.25 - 0.12, 14.04, 0.44, 0.29);
    for (let j = 0; j < 6; j++) timber(j * 2.74 - 6.85, h - 0.26, -8.25, 0.28, 0.46, 16.48);
    for (const d of [5.07, 11.49]) chandelier(0, h - 2.21, -d, 0.82);
  }
}

function modernRoof(k, style) {
  const { root, group, box, beam, rod, post, ball, panel } = k;
  const { h, roof, metal, wood, edge, lamp } = style;
  const pi = Math.PI;
  const strut = (a, b, d, c = edge) => beam(root, c, a, b, d, d, 'shell');
  const slab = (x, y, z, w, t, d, c, angle = 0) => box(root, c, x, y, z, w, t, d, [0, 0, angle], 'shell');
  const lit = (x, y, z, w, d, color = lamp) => box(root, color, x, y, z, w, 0.06, d, null, 'lit');
  if (roof === 'dome') {
    const sky = k.texture('stars', 1536, 768, (c, w, h, rand) => {
      const grad = c.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#070d25');
      grad.addColorStop(0.62, '#192854');
      grad.addColorStop(1, '#406099');
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);
      for (let j = 0; j < 6000; j++) {
        const x = rand() * w,
          a = (2 * pi * x) / w;
        const y = j % 3 ? h * (0.53 + Math.sin(a) * 0.19 + (rand() + rand() - 1) * 0.21) : rand() * h;
        const r = 0.24 + rand() ** 8 * 1.64;
        c.fillStyle = j % 5 ? '#d1e7ff' : '#ffe6cf';
        c.globalAlpha = rand() * 0.7 + 0.27;
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
      }
      c.globalAlpha = 0.33;
      c.lineWidth = 1;
      c.strokeStyle = '#83c7fc';
      for (let t = 0; t < 12; t++) {
        c.beginPath();
        for (let j = 0; j < 7; j++) {
          const x = ((t + 0.16 + j * 0.12) * w) / 12,
            y = 378 + 218 * Math.sin(t) + rand() * 94;
          c.lineTo(x, y);
          c.fillRect(x - 3, y - 3, 6, 6);
        }
        c.stroke();
      }
    });
    const dome = k.object(
      root,
      new THREE.SphereGeometry(1, 64, 32, 0, 2 * pi, 0, pi / 2),
      new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, toneMapped: false }),
      0,
      3.46,
      -8.25,
    );
    dome.scale.set(10.94, 6.54, 10.94);
    for (let i = 0; i < 82; i++)
      ball(root, '#d2e6ff', (k.rand() - 0.5) * 13.81, 4.27 + k.rand() * 3.2, -16.21, 0.022, 0.022, 0.022, 'lit');
    return;
  }
  if (roof === 'concrete') {
    for (let j = 0; j <= 5; j++) {
      const z = -0.35 - 3.16 * j;
      slab(0, h - 0.34, z, 14, 0.57, 0.24, '#998f82');
      if (j === 5) continue;
      for (let p = 0; p < 4; p++) {
        const x = -6.91 + p * 3.46;
        const a = [x, h - 0.34, z],
          b = [x + 3.46, h - 0.34, z - 3.16];
        strut(a, b, 0.34, '#afa698');
        strut([x, h - 0.29, z - 3.16], [x + 3.46, h - 0.29, z], 0.32, '#afa698');
      }
    }
  } else if (roof === 'folded') {
    for (let j = -2; j <= 2; j++) {
      const x = j * 2.78;
      slab(x, h - 0.94, -8.25, 3.19, 0.15, 16.5, '#f1ecdd', 0.48);
      box(root, '#c7edff', x - 1.38, h - 0.94, -8.25, 0.07, 1.29, 16.5, null, 'lit');
      for (let i = 0; i < 5; i++) {
        strut([x - 1.38, h - 1.73, -1.59 - i * 3.29], [x + 1.38, h - 0.31, -1.59 - i * 3.29], 0.119);
        strut([x - 1.38, h - 1.73, -1.59 - i * 3.29], [x - 1.38, h - 0.3, -1.59 - i * 3.29], 0.082);
      }
    }
  } else if (roof === 'arena' || roof === 'works') {
    const span = roof === 'arena' ? 1.22 : 0.64;
    for (let j = 0; j < 5; j++) {
      const z = -1.69 - j * 3.24;
      const c = roof === 'arena' ? '#c2cdd0' : '#72858a';
      for (const y of [h - 0.21, h - span - 0.21]) slab(0, y, z, 13.97, 0.16, 0.17, c);
      for (let t = 0; t < 12; t++) {
        const at = (i) => [(-6 + i) * 1.15, h - 0.21 - (i % 2) * span, z];
        strut(at(t), at(t + 1), 0.098, c);
      }
    }
    if (roof === 'works')
      for (let i = 0; i < 4; i++) {
        const x = [-5.48, -4.88, 4.68, 5.13][i],
          r = i === 0 ? 0.28 : 0.096;
        rod(
          root,
          ['#a7b6bc', '#a95230', '#357586', '#d6a54b'][i],
          [x, h - 1.05, -0.21],
          [x, h - 1.05, -16.35],
          r,
          'shell',
        );
        for (let j = 0; j < 10; j++)
          rod(root, edge, [x, h - 1.05, -1 - j * 1.53], [x, h - 1.05, -1.084 - j * 1.53], r + 0.018, 'shell');
      }
  } else if (roof === 'grid') {
    for (let i = 0; i < 12; i++) slab(-6.91 + i * 1.25, h - 0.046, -8.25, 0.029, 0.084, 16.5, metal);
    for (let i = 0; i < 14; i++) slab(0, h - 0.046, -0.18 - i * 1.25, 14, 0.084, 0.032, metal);
  } else if (roof === 'fins' || roof === 'acoustic') {
    for (let i = 0; i < 51; i++)
      slab((i - 25) * 0.27, h - 0.34, -8.25, 0.116, 0.64, 16.5, i % 2 ? wood : '#ae7441');
    if (roof === 'acoustic')
      for (let j = 0; j < 5; j++)
        box(
          root,
          '#c18a58',
          0,
          h - 1.33 - Math.sin(j) * 0.362,
          -2.17 - j * 3.09,
          10.65,
          0.144,
          2.27,
          [0.18 * (j - 2), 0, 0],
          'shell',
        );
  } else if (roof === 'pods') {
    for (const s of [-1, 1]) {
      const g = group(root, s * 2.79, s > 0 ? 7.97 : 5.98, s > 0 ? -11.47 : -8.04, s * 0.23);
      ball(g, s > 0 ? '#437aca' : '#ae5786', 0, 0, 0, 2.61, 1.75, 3.94, 'metal');
      for (let j = 0; j < 13; j++) {
        const a = (Math.PI * 2 * j) / 13;
        const x = Math.cos(a) * 2.11,
          z = Math.sin(a) * 3.14;
        post(g, '#a9bbbd', x, 0.77, z, 0.035, h - g.position.y - 0.79, 'shell');
      }
      const band = k.object(
        g,
        new THREE.TorusGeometry(1, 0.014, 6, 64),
        new THREE.MeshBasicMaterial({ color: s > 0 ? '#a9efff' : '#ffc3e8' }),
        0,
        -0.19,
        0,
        [pi / 2, 0, 0],
      );
      band.scale.set(2.607, 3.94, 1);
    }
    for (let j = 0; j < 7; j++) lit(j * 1.94 - 5.82, h - 0.17, -8.25, 1.72, 16.5, '#d6eeff');
    return;
  }
  if (roof === 'cinema' || roof === 'theatre') {
    for (let j = 0; j < 6; j++) {
      slab(0, h - 0.39, -1.71 - j * 2.7, 13.42, 0.2, 1.98, '#292d3a');
      for (const x of [-5.66, -4.23, 4.23, 5.66]) lit(x, h - 0.51, -1.71 - j * 2.7, 0.27, 0.21, '#ffa553');
    }
    return;
  }
  const y =
    h - ({ arena: 1.79, works: 1.29, folded: 2.15, acoustic: 2.33, grid: 0.13, concrete: 2.71 }[roof] || 1.04);
  for (const x of [-4.43, 0, 4.43])
    for (let j = 0; j < 4; j++) {
      const z = -2.03 - j * 4.08;
      if (roof === 'gallery') {
        slab(x, y + 0.27, z, 0.088, 0.12, 4.08, edge);
        for (const s of [-1, 1]) {
          post(root, edge, x, y - 0.14, z + s * 1.09, 0.14, 0.41, 'shell');
          post(root, lamp, x, y - 0.156, z + s * 1.09, 0.12, 0.024, 'lit');
        }
        continue;
      }
      for (const s of [-1, 1]) post(root, edge, x, y, z + s * 1.17, 0.015, h - y, 'shell');
      slab(x, y + 0.078, z, 0.3, 0.126, 2.98, edge);
      lit(x, y, z, 0.24, 2.86);
    }
}
