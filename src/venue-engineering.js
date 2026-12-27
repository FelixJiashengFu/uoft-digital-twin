function venueEngineering(k, g, f, style) {
  const { box, group, ball, post, panel, beam, rod, ring, rand } = k;
  const { accent, wood, edge, metal } = style;
  const { kind, w, l, variant } = f;
  const pi = Math.PI,
    sides = [-1, 1];
  const alloy = '#8e9ea4',
    rust = '#ad582c',
    white = '#f0eadd';
  function model(host, x, y, z, scale) {
    const m = group(host, x, y, z);
    m.scale.setScalar(scale);
    box(m, '#c8a36a', 0, 0.06, 0, 1.887, 0.12, 1.176);
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 0.403,
        h = 0.51 + (i % 3) * 0.244;
      box(m, white, u, h / 2 + 0.115, 0, 0.397, h, 0.747);
      for (let j = 0; j < 3; j++)
        box(m, '#65848c', u + (j - 1) * 0.116, h / 2 + 0.116, 0.376, 0.075, h - 0.108, 0.022);
      box(m, '#cfb28c', u, h + 0.14, 0, 0.437, 0.055, 0.837);
    }
    for (const side of sides) {
      post(m, wood, side * 0.778, 0.121, 0.461, 0.022, 0.248);
      ball(m, '#6f9058', side * 0.778, 0.408, 0.461, 0.116, 0.161, 0.116);
    }
  }
  function wheel(x, y, z, r, dir) {
    const parts = group(g, x, y, z);
    const c = dir === 1 ? rust : '#368480';
    // Dynamic wheels are a few meshes, separate from the stationary axles.
    const rim = k.object(
      parts,
      new THREE.TorusGeometry(r, 0.091 * r, 8, 48),
      new THREE.MeshPhongMaterial({ color: c, shininess: 22 }),
      0,
      0,
      0,
    );
    const spoke = k.own(new THREE.BoxGeometry(r * 1.89, 0.069 * r, 0.128 * r));
    for (let i = 0; i < 5; i++) {
      const mesh = new THREE.Mesh(spoke, rim.material);
      mesh.rotation.z = (i * pi) / 5;
      parts.add(mesh);
    }
    const teeth = k.own(
      new THREE.InstancedMesh(k.own(new THREE.BoxGeometry(0.145 * r, 0.154 * r, 0.173 * r)), rim.material, 24),
    );
    const m = new THREE.Matrix4();
    for (let i = 0; i < 24; i++) {
      const a = (i * pi) / 12;
      teeth.setMatrixAt(i, m.makeRotationZ(a).setPosition(Math.cos(a) * r * 1.103, Math.sin(a) * r * 1.103, 0));
    }
    parts.add(teeth);
    rod(g, '#ddab5f', [x, y, z - 0.272], [x, y, z + 0.177], r * 0.219, 'metal');
    k.animate((t) => {
      parts.rotation.z = dir * t * 0.38 + (dir === 1 ? 0 : pi / 24);
    });
  }
  switch (kind) {
    case 'pinup':
      box(g, edge, 0, 1.636, 0, w, 2.96, 0.174);
      for (let i = -1; i <= 1; i++) {
        const x = (i * w) / 3;
        const img = venueDiagram(k, i === 0 ? 'map' : 'drawing');
        panel(g, img, x, 1.464, 0.099, w / 3 - 0.096, 1.43);
        panel(g, landscapeArt(k, i + 1), x, 2.635, 0.1, w / 3 - 0.096, 0.848);
        for (const s of sides) post(g, metal, x + s * 0.676, 0, 0, 0.038, 0.309);
      }
      break;
    case 'drafting':
    case 'mapTable': {
      const maps = kind === 'mapTable';
      const width = w - 0.074,
        depth = maps ? l - 0.144 : 1.264;
      venueTable(k, g, width, depth, 0.902, wood, edge);
      if (maps) {
        panel(g, venueDiagram(k, 'map'), 0, 0.914, 0, width * 0.893, depth * 0.916, [-pi / 2, 0, 0]);
        for (let j = 0; j < 3; j++)
          rod(g, white, [0.573 + j * 0.263, 0.986, -1.44], [0.573 + j * 0.263, 0.986, 0.23], 0.08);
      } else {
        for (const s of sides) {
          const node = group(g, s * 0.957, 1.084, 0);
          node.rotation.x = 0.268;
          box(node, '#dcb381', 0, 0, 0, 1.779, 0.082, 1.218);
          panel(node, venueDiagram(k, 'drawing'), 0, 0.044, 0, 1.631, 1.097, [-pi / 2, 0, 0]);
          box(node, '#ad8058', 0, 0.065, 0.438, 1.598, 0.052, 0.055);
          if (s > 0 && variant !== 2) model(node, 0.146, 0.041, 0, 0.579);
          venueChair(k, g, s * 0.977, 0.915, 0, accent, edge);
          venueLamp(k, g, s * 1.819, 0.91, -0.469, false);
        }
      }
      break;
    }
    case 'buildingModel':
      venueTable(k, g, w, l, 0.937, wood, edge);
      model(g, 0, 0.94, 0, Math.min(w / 2.07, l / 1.327));
      break;
    case 'city': {
      box(g, white, 0, 0.469, 0, w, 0.94, l);
      box(g, '#9b927b', 0, 0.987, 0, w - 0.094, 0.134, l - 0.094);
      for (let i = -4; i <= 4; i++)
        for (let j = -3; j <= 3; j++) {
          const x = i * 0.728,
            z = j * 0.774;
          if (Math.abs(i) < 2 && Math.abs(j) < 2) {
            box(g, '#85a46c', x, 1.062, z, 0.738, 0.026, 0.787);
            continue;
          }
          const h = 0.123 + rand() ** 2 * 1.114;
          box(g, '#e8e0c9', x, 1.071, z, 0.612, 0.076, 0.659);
          box(g, i % 2 ? white : '#f3e7d5', x - 0.113, 1.093 + h / 2, z, 0.327, h, 0.516);
          box(g, white, x + 0.14, 1.09 + h * 0.235, z + 0.129, 0.237, h * 0.47, 0.251);
          for (let t = 0; t < h - 0.103; t += 0.136)
            box(g, '#7da3ab', x - 0.107, 1.194 + t, z + 0.262, 0.302, 0.042, 0.013);
        }
      model(g, 0, 1.076, 0, 0.957);
      break;
    }
    case 'flatFile':
      box(g, wood, 0, 0.566, 0, w, 1.136, l);
      for (const s of sides)
        for (let j = 0; j < 7; j++) {
          const x = (s * w) / 4,
            y = 0.134 + j * 0.144;
          box(g, '#ce9252', x, y, l / 2, w / 2 - 0.05, 0.122, 0.063);
          box(g, edge, x, y, l / 2 + 0.036, 0.245, 0.079, 0.057);
          box(g, white, x, y, l / 2 + 0.069, 0.19, 0.051, 0.009);
        }
      for (let i = 0; i < 6; i++)
        rod(g, '#e2d4b6', [-1.66, 1.246, i * 0.204 - 0.598], [0.548, 1.246, i * 0.204 - 0.598], 0.099);
      break;
    case 'bridge':
      for (const s of sides) {
        for (const x of [-4.01, 4.01]) {
          box(g, '#847b67', x, 0.631, s * 0.783, 0.733, 1.267, 0.472);
          box(g, '#b8a17e', x, 1.209, s * 0.783, 0.962, 0.212, 0.62);
        }
        for (const y of [1.423, 2.922]) box(g, accent, 0, y, s * 0.788, 9.33, 0.127, 0.164);
        for (let j = 0; j < 10; j++) {
          const x = (j - 5) * 0.923;
          const point = (i) => [x + i * 0.923, 1.421 + ((j + i) % 2) * 1.499, s * 0.788];
          beam(g, rust, point(0), point(1), 0.108, 0.112);
          if (j % 2) box(g, accent, x, 2.921, 0, 0.098, 0.095, 1.64);
          ball(g, '#dcb05e', x, point(0)[1], s * 0.887, 0.051);
        }
      }
      box(g, '#575d5e', 0, 1.37, 0, 9.409, 0.168, 1.67);
      for (let j = -9; j <= 9; j++) box(g, '#ffe293', j * 0.481, 1.463, 0, 0.307, 0.017, 0.048);
      break;
    case 'maker':
      venueTable(k, g, w - 0.054, 1.481, 0.941, wood, edge);
      for (const s of sides) {
        const frame = group(g, s * 1.12, 0.947, 0);
        box(frame, edge, 0, 0.068, 0, 1.41, 0.136, 1.17);
        for (const a of sides)
          for (const b of sides) box(frame, '#385366', a * 0.65, 0.826, b * 0.51, 0.071, 1.491, 0.061);
        box(frame, edge, 0, 1.541, 0, 1.402, 0.072, 1.133);
        box(frame, accent, 0, 1.159, 0, 1.281, 0.127, 0.158);
        box(frame, edge, 0.194, 1.013, 0, 0.257, 0.236, 0.258);
        post(frame, '#cc8d44', 0.194, 0.794, 0, 0.039, 0.116, 'metal', 2);
        for (let j = 0; j < 15; j++)
          post(
            frame,
            variant ? '#4aada7' : '#eb852c',
            0,
            0.139 + j * 0.041,
            0,
            0.22 + 0.132 * Math.cos(j * 0.315),
            0.04,
            'solid',
            1,
            20,
          );
        ring(frame, s > 0 ? '#e79845' : '#49b6be', 0, 1.859, 0, 0.236, 0.074, [0, 0, 0]);
        box(frame, '#65e6e1', 0.359, 0.079, 0.595, 0.31, 0.07, 0.014, null, 'lit');
        venueChair(k, g, s * 1.177, 0.983, 0, accent, edge);
      }
      break;
    case 'toolWall':
      venueTable(k, g, w, l, 0.974, wood, edge);
      box(g, '#3a4e59', 0, 2.063, -0.752, w, 2.324, 0.168);
      for (let j = -6; j <= 6; j++) {
        const x = j * 0.336,
          length = 0.386 + ((j + 6) % 4) * 0.169;
        box(g, j % 2 ? accent : '#4d99a1', x, 1.685, -0.569, 0.11, 0.395, 0.102);
        post(g, alloy, x, 1.847, -0.573, 0.038, length, 'metal');
        if (j % 2) box(g, alloy, x, 1.872 + length, -0.571, 0.278, 0.107, 0.124);
        else ring(g, alloy, x, 1.957 + length, -0.571, 0.076, 0.028, [0, 0, 0]);
      }
      break;
    case 'flywheel':
    case 'engine': {
      const large = kind === 'engine';
      box(g, edge, 0, 0.272, 0, w, 0.544, l * 0.812);
      for (const s of sides) {
        const r = large ? 1.386 : 0.79,
          x = s * r * 1.126;
        for (const t of sides) beam(g, accent, [x + t * 0.562, 0.546, 0], [x, r * 1.22 + 0.576, 0], 0.194, 0.293);
        wheel(x, 0.576 + r * 1.22, 0.315, r, s);
      }
      for (let j = -2; j <= 2; j++) {
        post(g, alloy, j * 0.648, 0.551, -0.754, 0.264, 1.69, 'metal');
        post(g, rust, j * 0.648, 2.131, -0.754, 0.31, 0.254);
      }
      rod(g, alloy, [-1.78, 2.451, -0.754], [1.78, 2.451, -0.754], 0.127, 'metal');
      break;
    }
    default:
      return false;
  }
  return true;
}
