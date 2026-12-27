// Athletic training, Varsity team spaces and student games rooms.
function gallerySport(k, g, f, st) {
  const { group, box, rod, post, ring, ball, beam, panel } = k,
    { w, l, kind, variant } = f;
  const { wood, edge, metal, accent } = st;
  const sides = [-1, 1],
    pi = Math.PI,
    ink = '#202a34',
    blue = '#184c88',
    red = '#a23229',
    snow = '#ececde';
  switch (kind) {
    case 'bike':
    case 'running':
    case 'yoga':
    case 'ballet': {
      const n = Math.max(2, Math.floor(w / (kind === 'ballet' ? 2.41 : 1.579)));
      for (let i = 0; i < n; i++) {
        const dx = w / n;
        const a = group(g, (i + 0.5 - n / 2) * dx, 0, 0);
        if (kind === 'yoga') {
          const color = ['#52889a', '#29416a', '#7e4049', '#377369'][(i + variant) % 4];
          box(a, color, 0, 0.025, 0, 0.936, 0.045, 2.166);
          rod(a, color, [-0.463, 0.137, -0.936], [0.463, 0.137, -0.936], 0.123, 'solid', 1, 18);
          rod(a, ink, [-0.472, 0.137, -0.936], [0.472, 0.137, -0.936], 0.045);
          for (const s of sides) box(a, '#c98c53', s * 0.311, 0.122, 0.781, 0.164, 0.155, 0.224);
        } else if (kind === 'ballet') {
          for (const s of sides) {
            box(a, ink, s * dx * 0.363, 0.051, 0, 0.109, 0.101, 1.057);
            post(a, metal, s * dx * 0.363, 0, 0, 0.04, 1.19, 'metal');
          }
          for (const y of [0.84, 1.177]) rod(a, wood, [-dx * 0.49, y, 0], [dx * 0.49, y, 0], 0.056);
        } else if (kind === 'running') {
          box(a, ink, 0, 0.137, 0, 1.111, 0.268, 2.266);
          box(a, '#43515a', 0, 0.271, 0, 0.889, 0.032, 2.118);
          for (const s of sides) {
            box(a, metal, s * 0.508, 0.262, 0, 0.114, 0.063, 2.251);
            rod(a, ink, [s * 0.519, 0.242, -0.669], [s * 0.519, 1.371, -0.941], 0.063);
            rod(a, edge, [s * 0.522, 1.174, -0.881], [s * 0.522, 1.161, 0.055], 0.043);
            box(a, blue, s * 0.519, 0.812, -0.81, 0.141, 0.374, 0.143, [0.241, 0, 0]);
          }
          box(a, ink, 0, 1.408, -0.904, 1.214, 0.473, 0.17, [-0.316, 0, 0]);
          panel(a, venueDiagram(k, 'ticker'), 0, 1.427, -0.806, 0.643, 0.371, [-0.316, 0, 0]);
          box(a, red, 0.422, 1.372, -0.778, 0.101, 0.098, 0.037);
        } else {
          const tone = (i + variant) % 2 ? blue : red;
          for (const s of sides) {
            box(a, edge, 0, 0.046, 0.66 * s, 0.846, 0.092, 0.112);
            beam(a, ink, [0, 0.078, 0.652 * s], [0, 0.529, 0.111], 0.098, 0.084);
          }
          rod(a, metal, [-0.079, 0.436, -0.459], [0.079, 0.436, -0.459], 0.363, 'metal', 1, 32);
          ring(a, tone, 0, 0.436, -0.459, 0.328, 0.031, [0, pi / 2, 0]);
          rod(a, tone, [0, 0.114, -0.676], [0, 1.207, -0.433], 0.056);
          rod(a, edge, [0, 0.436, 0.12], [0, 1.108, 0.42], 0.046);
          rod(a, tone, [0, 0.769, 0.279], [0, 0.861, -0.51], 0.053);
          ball(a, ink, 0, 1.112, 0.422, 0.154, 0.058, 0.201);
          rod(a, ink, [-0.352, 1.203, -0.444], [0.352, 1.203, -0.444], 0.051);
          for (const s of sides) {
            box(a, edge, 0.171 * s, 0.552, 0.151, 0.271, 0.057, 0.193);
            rod(a, ink, [0.332 * s, 1.203, -0.444], [0.332 * s, 1.349, -0.629], 0.044);
          }
        }
      }
      break;
    }
    case 'weights': {
      const dx = w / 7;
      for (const s of sides) {
        const a = group(g, 0, 0, 0.652 * s, s === -1 ? pi : 0);
        for (const t of sides) {
          box(a, ink, t * w * 0.479, 0.076, 0, 0.103, 0.155, 1.031);
          box(a, ink, t * w * 0.479, 0.586, 0, 0.119, 1.03, 0.107, [0.238, 0, 0]);
        }
        for (const y of [0.57, 1.042]) {
          const z = 0.237 - y * 0.43;
          box(a, edge, 0, y - 0.101, z, w, 0.071, 0.552);
          for (let j = -3; j <= 3; j++) {
            const x = j * dx,
              r = 0.116 + (j + 3) * 0.01;
            rod(a, metal, [x - 0.266, y + r - 0.06, z], [x + 0.266, y + r - 0.06, z], 0.024, 'metal');
            for (const t of sides) {
              rod(a, ink, [x + 0.169 * t, y + r - 0.06, z], [x + 0.293 * t, y + r - 0.06, z], r, 'solid', 1, 8);
              rod(
                a,
                accent,
                [x + 0.294 * t, y + r - 0.06, z],
                [x + 0.304 * t, y + r - 0.06, z],
                r * 0.591,
                'solid',
                1,
                8,
              );
            }
          }
        }
      }
      break;
    }
    case 'pool':
    case 'foosball': {
      const foot = kind === 'foosball';
      const width = foot ? 2.311 : 3.572,
        depth = foot ? 1.187 : 1.896;
      venueTable(k, g, width, depth, 0.932, '#563223', edge);
      box(g, foot ? '#45925a' : '#256451', 0, 0.942, 0, width - 0.19, 0.026, depth - 0.18);
      for (const s of sides) {
        box(g, wood, 0, 1.036, s * (depth / 2 - 0.055), width, 0.223, 0.136);
        box(g, wood, s * (width / 2 - 0.055), 1.036, 0, 0.136, 0.223, depth);
      }
      if (foot) {
        for (let j = 0; j < 8; j++) {
          const x = (j - 3.5) * 0.25;
          rod(g, metal, [x, 1.182, -1.013], [x, 1.182, 1.013], 0.024, 'metal');
          const dir = j % 2 ? 1 : -1;
          rod(g, ink, [x, 1.182, dir * 0.84], [x, 1.182, dir * 1.147], 0.046);
          const n = [1, 2, 3, 4, 4, 3, 2, 1][j];
          for (let p = 0; p < n; p++) {
            const z = (p + 0.5 - n / 2) * 0.254;
            ball(g, snow, x, 1.268, z, 0.049);
            box(g, j % 2 ? red : blue, x, 1.115, z, 0.077, 0.243, 0.117, [0, 0, -0.153 * dir]);
          }
        }
        ball(g, snow, 0, 1.004, 0, 0.052);
      } else {
        for (const s of sides)
          for (const j of [-1, 0, 1])
            post(g, ink, j * (width / 2 - 0.136), 1.12, s * (depth / 2 - 0.068), 0.083, 0.038);
        for (let j = 0; j < 5; j++)
          for (let t = 0; t <= j; t++)
            ball(
              g,
              [snow, red, blue, '#ecb74b', ink][(j + t) % 5],
              0.312 + j * 0.131,
              1.029,
              (t - j / 2) * 0.152,
              0.073,
            );
        ball(g, snow, -0.585, 1.031, 0.096, 0.073);
        rod(g, '#c49253', [-1.362, 1.159, 0.904], [0.199, 1.159, 0.904], 0.023, 'solid', 0.394);
      }
      break;
    }
    case 'skateShop':
    case 'hockey': {
      const shop = kind === 'skateShop',
        n = Math.floor(w / (shop ? 0.598 : 0.95)),
        dx = (w - 0.109) / n;
      const depth = Math.min(l * 0.945, 0.927);
      box(g, blue, 0, 1.182, 0, w, 2.364, depth);
      for (let j = 0; j < n; j++) {
        const a = group(g, (j + 0.5 - n / 2) * dx, 0, depth / 2);
        box(a, ink, 0, 1.227, 0.018, dx - 0.038, 2.19, 0.017);
        if (shop) {
          for (let r = 0; r < 4; r++) {
            const y = 0.214 + r * 0.537;
            const b = group(a, 0, y, 0.221, j % 2 ? 0.26 : -0.26);
            box(a, wood, 0, y, 0.151, dx, 0.047, 0.413);
            const color = (r + j) % 3 ? snow : '#313646';
            box(b, color, -0.057, 0.306, 0, 0.196, 0.349, 0.19, [0, 0, 0.121]);
            box(b, color, 0.034, 0.191, 0, 0.329, 0.141, 0.19);
            for (const s of sides) box(b, snow, s * 0.101, 0.106, 0, 0.043, 0.056, 0.067);
            box(b, metal, 0.01, 0.056, 0, 0.414, 0.041, 0.031);
            for (let t = 0; t < 4; t++)
              box(b, '#af8466', 0.063, 0.274 + t * 0.046, 0, 0.027, 0.016, 0.154, [0, 0, 0.158]);
          }
        } else {
          const color = (j + variant) % 2 ? snow : blue;
          box(a, color, 0, 1.324, 0.082, 0.486, 0.813, 0.154);
          for (const s of sides) box(a, color, s * 0.289, 1.454, 0.081, 0.19, 0.571, 0.15, [0, 0, s * 0.43]);
          box(a, red, 0, 1.016, 0.165, 0.477, 0.057, 0.021);
          const badge = k.texture('squad' + j, 128, 128, (c, w, h) => {
            c.fillStyle = (j + variant) % 2 ? blue : snow;
            c.textAlign = 'center';
            c.font = 'bold 86px system-ui';
            c.fillText(String(10 + j), w / 2, 93);
          });
          panel(a, badge, 0, 1.386, 0.163, 0.32, 0.32, null, false, true);
          ball(a, blue, 0, 1.95, 0.075, 0.224, 0.208, 0.115);
          for (let r = 0; r < 3; r++) box(a, snow, 0, 1.813 + r * 0.035, 0.186, 0.311, 0.011, 0.019);
          box(a, wood, 0, 0.409, 0.061, dx, 0.084, 0.117);
        }
      }
      break;
    }
    case 'rinkView': {
      box(g, '#cde5eb', 0, 0.153, 0, w, 0.293, l);
      for (const s of sides) {
        box(g, blue, s * w * 0.243, 0.305, 0, 0.069, 0.033, l - 0.137);
        for (const t of sides) ring(g, red, s * w * 0.358, 0.335, t * 1.16, 0.711, 0.03);
        box(g, snow, 0, 0.787, s * (l / 2 - 0.092), w, 0.981, 0.155);
        box(g, red, 0, 1.309, s * (l / 2 - 0.092), w, 0.083, 0.158);
        box(g, '#a5d5e5', 0, 1.931, s * (l / 2 - 0.092), w, 1.181, 0.054, null, 'glass');
        for (let i = -4; i <= 4; i++) post(g, metal, i * w * 0.123, 1.332, s * (l / 2 - 0.092), 0.021, 1.241);
        for (const j of [-1, 1]) {
          post(g, red, s * w * 0.42, 0.324, j * 0.72, 0.049, 0.935);
          rod(g, red, [s * w * 0.42, 1.259, j * 0.72], [s * w * 0.435, 0.315, j * 0.72], 0.041);
        }
        rod(g, red, [s * w * 0.42, 1.259, -0.72], [s * w * 0.42, 1.259, 0.72], 0.049);
      }
      ring(g, blue, 0, 0.344, 0, 0.947, 0.036);
      box(g, red, 0, 0.31, 0, 0.057, 0.044, l);
      const score = k.texture('match', 768, 256, (c, w, h) => {
        c.fillStyle = '#142235';
        c.fillRect(0, 0, w, h);
        c.textAlign = 'center';
        c.font = 'bold 29px system-ui';
        c.fillStyle = snow;
        c.fillText('HOME', 122, 66);
        c.fillText('GUEST', 646, 66);
        c.fillText('VARSITY', 384, 66);
        c.font = 'bold 99px monospace';
        c.fillStyle = '#ffbc67';
        c.fillText('02   08:31   01', 384, 189);
      });
      for (const s of sides) post(g, ink, s * 1.642, 4.421, 0, 0.031, st.h - 4.421);
      box(g, ink, 0, 3.837, 0, 4.647, 1.584, 0.685);
      panel(g, score, 0, 3.837, 0.348, 4.531, 1.481);
      break;
    }
    default:
      return false;
  }
  return true;
}
