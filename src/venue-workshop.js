function venueWorkshop(k, g, f, style) {
  const { box, post, group, rod, panel, ball, ring } = k;
  const { w, l, kind, variant } = f;
  const { accent, wood, metal, edge } = style;
  const steel = '#a5b5b8',
    glass = '#afe2e4',
    desk = '#24333e';
  const sides = [-1, 1],
    pi = Math.PI;
  function cabinet(node, x, z, width, depth, c) {
    const host = group(node, x, 0, z);
    box(host, '#43565a', 0, 0.093, 0, width - 0.089, 0.185, depth - 0.082);
    box(host, c, 0, 0.518, 0, width, 0.781, depth);
    for (const face of sides) {
      const front = group(host, 0, 0, depth * 0.5 * face, face < 0 ? pi : 0);
      for (let j = 0; j < 3; j++) {
        box(front, '#dee2d9', 0, 0.269 + j * 0.244, 0.013, width - 0.042, 0.224, 0.029);
        box(front, '#506773', 0, 0.301 + j * 0.244, 0.045, width * 0.28, 0.032, 0.046, null, 'metal');
      }
    }
  }
  function bottle(node, x, y, z, c, scale) {
    const b = group(node, x, y, z);
    b.scale.setScalar(scale);
    post(b, glass, 0, 0, 0, 0.081, 0.209, 'glass');
    post(b, c, 0, 0.009, 0, 0.075, 0.143);
    post(b, '#e1e5e0', 0, 0.072, 0, 0.082, 0.063);
    post(b, glass, 0, 0.207, 0, 0.082, 0.053, 'glass', 0.57);
    post(b, edge, 0, 0.258, 0, 0.046, 0.056);
  }
  function flask(node, x, y, z, c) {
    const host = group(node, x, y, z);
    post(host, glass, 0, 0, 0, 0.133, 0.259, 'glass', 0.278, 20);
    post(host, c, 0, 0.01, 0, 0.121, 0.117, 'solid', 0.66, 20);
    post(host, glass, 0, 0.255, 0, 0.039, 0.179, 'glass');
    ring(host, '#b7d6df', 0, 0.434, 0, 0.041, 0.007);
    rod(host, '#edf9fa', [0.11, 0.018, 0.044], [0.026, 0.247, 0.024], 0.006, 'lit');
  }
  function stool(x, z) {
    post(g, edge, x, 0.629, z, 0.218, 0.087);
    for (const s of sides)
      for (const t of sides)
        rod(g, steel, [x + s * 0.154, 0, z + t * 0.154], [x + s * 0.102, 0.649, z + t * 0.102], 0.021, 'metal');
    ring(g, metal, x, 0.243, z, 0.197, 0.019);
  }
  function display(node, type, x, y, z, width) {
    const screen = group(node, x, y, z);
    box(screen, '#15202d', 0, 0, 0, width, width * 0.6, 0.075);
    panel(screen, venueDiagram(k, type), 0, 0, 0.041, width - 0.055, width * 0.6 - 0.056);
    box(screen, '#64df92', width * 0.427, -width * 0.282, 0.043, 0.031, 0.009, 0.01, null, 'lit');
    box(screen, '#50616d', 0, -width * 0.34, 0, 0.069, width * 0.246, 0.066);
    box(screen, edge, 0, -width * 0.47, 0, 0.319, 0.025, 0.189);
  }
  switch (kind) {
    case 'labIsland': {
      for (const x of [-1.627, -0.542, 0.542, 1.627]) cabinet(g, x, 0, 1.043, 1.24, accent);
      box(g, desk, 0, 0.947, 0, w, 0.11, 1.423);
      for (const x of [-1.95, 0, 1.95]) box(g, steel, x, 1.41, 0, 0.067, 0.843, 0.067, null, 'metal');
      for (let j = 0; j < 2; j++) {
        const y = 1.41 + j * 0.38;
        box(g, edge, 0, y, 0, w - 0.46, 0.049, 0.319);
        for (let i = 0; i < 10; i++) {
          const x = (i - 4.5) * 0.357;
          if ((i + variant + j) % 5 === 0) continue;
          bottle(
            g,
            x,
            y + 0.026,
            0,
            ['#844126', '#13767c', '#b68d43', '#416890'][(i + j) % 4],
            0.74 + (i % 3) * 0.105,
          );
        }
      }
      for (const s of sides) {
        stool(s * 1.327, 0.934);
        flask(g, s * 0.733, 1.009, 0.439, s > 0 ? '#169ba9' : '#e6982e');
        box(g, steel, 1.597 * s, 1.002, -0.381, 0.627, 0.037, 0.493);
        box(g, desk, 1.597 * s, 1.026, -0.381, 0.539, 0.017, 0.404);
        post(g, steel, 1.934 * s, 1.011, -0.36, 0.027, 0.361, 'metal');
        rod(g, steel, [1.934 * s, 1.36, -0.36], [1.683 * s, 1.36, -0.36], 0.026, 'metal');
        post(g, steel, 1.683 * s, 1.263, -0.36, 0.027, 0.102, 'metal');
      }
      // A three-prong stand with a suspended glass bulb.
      post(g, steel, -1.81, 1.011, 0.467, 0.026, 0.841, 'metal');
      rod(g, steel, [-1.81, 1.669, 0.467], [-1.49, 1.669, 0.467], 0.022, 'metal');
      ball(g, glass, -1.49, 1.449, 0.467, 0.149, 0.154, 0.149, 'glass');
      post(g, glass, -1.49, 1.587, 0.467, 0.045, 0.208, 'glass');
      ball(g, '#51c1b8', -1.49, 1.408, 0.467, 0.121, 0.098, 0.121);
      break;
    }
    case 'hood':
      for (let j = -1; j <= 1; j++) cabinet(g, j * 1.42, 0, 1.39, 1.11, accent);
      box(g, desk, 0, 0.927, 0, w, 0.12, 1.24);
      box(g, '#9fb8ba', 0, 1.686, -0.517, w, 1.56, 0.154);
      for (const s of sides) box(g, '#c4cfc9', s * 2.137, 1.636, 0, 0.247, 1.476, 1.214);
      box(g, '#cedad7', 0, 2.498, 0, w, 0.429, 1.254);
      box(g, '#e4ffff', 0, 2.266, 0, w - 0.417, 0.035, 0.327, null, 'lit');
      box(g, glass, 0, 1.952, 0.472, w - 0.483, 0.623, 0.057, null, 'glass');
      box(g, edge, 0, 1.635, 0.47, w - 0.41, 0.057, 0.092);
      for (let i = -2; i <= 2; i++) flask(g, 0.683 * i, 0.99, -0.09, i % 2 ? '#bd842d' : '#218598');
      post(g, steel, 0, 2.719, -0.071, 0.288, 2.921, 'shell');
      break;
    case 'computer':
    case 'terminals': {
      const trade = kind === 'terminals';
      venueTable(k, g, w - 0.1, 1.07, 0.799, trade ? '#aa8152' : '#a8b2bb', edge);
      for (const j of [-1, 0, 1]) {
        const x = j * 1.38;
        venueChair(k, g, x, 0.815, 0, accent, edge, true);
        if (trade) {
          for (const s of sides) display(g, 'ticker', x + s * 0.329, 1.12, -0.155, 0.648);
        } else display(g, 'code', x, 1.244, -0.197, 0.931);
        box(g, desk, x, 0.826, 0.301, 0.621, 0.04, 0.224);
        for (let i = 0; i < 4; i++) box(g, '#8699a9', x, 0.85, 0.234 + i * 0.042, 0.569, 0.011, 0.025);
        ball(g, desk, x + 0.407, 0.844, 0.301, 0.055, 0.034, 0.084);
        if (!trade) {
          box(g, edge, x - 0.526, 0.482, 0, 0.212, 0.569, 0.466);
          for (let i = 0; i < 3; i++)
            box(g, '#41bad6', x - 0.526, 0.54 + i * 0.065, 0.241, 0.112, 0.021, 0.02, null, 'lit');
        }
      }
      break;
    }
    case 'server':
      for (let j = -1; j <= 1; j++) {
        const rack = group(g, j * 0.975, 0, 0);
        box(rack, desk, 0, 1.325, 0, 0.926, 2.65, 1.212);
        for (let i = 0; i < 16; i++) {
          const y = 0.194 + i * 0.148;
          box(rack, i % 2 ? '#485b6b' : '#3c4d5d', 0, y, 0.618, 0.837, 0.125, 0.067);
          for (let n = 0; n < 5; n++)
            box(
              rack,
              (i + n) % 5 ? '#6edac5' : '#ffbe64',
              -0.338 + n * 0.065,
              y,
              0.658,
              0.032,
              0.024,
              0.008,
              null,
              'lit',
            );
          box(rack, '#1c2731', 0.2, y, 0.661, 0.302, 0.076, 0.012);
        }
        box(rack, '#5295cd', 0.436, 1.302, 0.623, 0.021, 2.408, 0.017, null, 'lit');
      }
      break;
    case 'ticker':
      box(g, desk, 0, 2.398, 0, w, 3.659, 0.342);
      for (let i = -1; i <= 1; i++) panel(g, venueDiagram(k, 'ticker'), i * 3.56, 2.099, 0.184, 3.463, 2.121);
      const band = k.texture('band', 1024, 96, (c, w, h) => {
        c.fillStyle = '#0a2738';
        c.fillRect(0, 0, w, h);
        c.font = 'bold 32px monospace';
        for (let i = 0; i < 5; i++) {
          c.fillStyle = i % 2 ? '#ff956f' : '#87eab5';
          c.fillText('S0' + (i + 1) + (i % 2 ? '  −1.16' : '  +0.42'), 14 + i * 204, 58);
        }
      });
      panel(g, band, 0, 3.682, 0.186, 10.645, 0.854);
      break;
    case 'optics': {
      venueTable(k, g, w - 0.076, l - 0.188, 1.049, desk, metal);
      for (let i = -7; i <= 7; i++) box(g, '#566f80', 0, 1.052, i * 0.148, w - 0.18, 0.009, 0.017);
      for (const x of [-1.91, -0.74, 0.64, 1.74]) {
        post(g, steel, x, 1.062, 0, 0.038, 0.556, 'metal');
        ring(g, steel, x, 1.713, 0, 0.237, 0.033, [0, pi / 2, 0]);
        ball(g, '#8ecddd', x, 1.713, 0, 0.053, 0.229, 0.229, 'glass');
      }
      box(g, '#aebfc8', -2.72, 1.481, 0, 0.781, 0.872, 0.659);
      box(g, steel, 2.84, 1.743, 0, 0.087, 1.247, 1.667);
      const colors = ['#ff5448', '#ffb634', '#fcf664', '#6aff90', '#72c7ff', '#cc83ff'];
      colors.forEach((c, i) => rod(g, c, [-2.32, 1.713, 0], [2.779, 1.713 + (i - 2.5) * 0.123, 0], 0.012, 'lit'));
      break;
    }
    case 'scope':
      venueTable(k, g, w, l, 0.951, desk, metal);
      for (const s of sides) {
        const n = group(g, s * 1.077, 0.952, 0);
        box(n, '#97adb8', 0, 0.439, 0, 1.62, 0.87, 0.827);
        panel(n, venueDiagram(k, 'wave'), -0.196, 0.437, 0.419, 1.072, 0.7);
        for (const x of [0.492, 0.681])
          for (const y of [0.207, 0.443, 0.68]) rod(n, desk, [x, y, 0.41], [x, y, 0.497], 0.066);
      }
      break;
    default:
      return false;
  }
  return true;
}
