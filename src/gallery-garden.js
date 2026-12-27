// Fan-shaped fronds with a bending midrib, paired leaflets and a crown.
// The low-poly leaves share one instanced mesh with the main stems.
function galleryPalm(k, parent, h, index) {
  const { group, rod, post, box, beam, rand } = k,
    pi = Math.PI;
  const plant = group(parent, 0, 0, 0, index * 2.38);
  const tall = h > 1.85;
  const bend = tall ? 0.265 : 0.099;
  let start = [0, 0, 0];
  const count = tall ? 14 : 6;
  for (let i = 1; i <= count; i++) {
    const t = i / count;
    const next = [bend * (1 - Math.cos(t * 2.69)), t * h, 0.131 * t];
    rod(plant, i % 2 ? '#79553c' : '#956d43', start, next, tall ? 0.131 : 0.084, 'solid', 0.891, 10);
    start = next;
  }
  const [x, y, z] = start;
  for (let j = 0; j < 10; j++) {
    const angle = j * pi * 0.764;
    const rib = group(plant, x, y, z, angle);
    const r = (tall ? 1.38 : 0.697) * (0.77 + 0.29 * rand());
    const rise = (j / 9) * 0.73 + 0.388;
    const point = (t) => [0, r * (rise * t * 1.967 - t * t * 1.541), r * t];
    const green = ['#527533', '#638a43', '#397046', '#35634c', '#77933d'][(j + index) % 5];
    for (let n = 0; n < 8; n++) {
      const t = (n + 1) / 8;
      rod(rib, '#556a2f', point(t - 0.125), point(t), 0.019, 'solid', 0.826, 6);
      for (const s of [-1, 1]) {
        const a = point(t - 0.088),
          len = 0.386 * r * Math.sin(0.14 + pi * (t - 0.127));
        const tip = [s * len, a[1] - len * 0.69, a[2] + 0.206 * r];
        beam(rib, green, a, tip, 0.095 * r, 0.023);
      }
    }
  }
}
function galleryGarden(k, g, f, st) {
  const { box, ball, post, rock, group, rand } = k;
  const { w, l, kind, variant } = f,
    { wood, metal, edge } = st;
  const sides = [-1, 1],
    pi = Math.PI;
  function bush(x, y, z, r) {
    for (let i = 0; i < 11; i++) {
      const a = i * 2.399,
        dx = r * 0.427 * Math.cos(a),
        dz = r * 0.427 * Math.sin(a);
      rock(
        g,
        ['#2d6244', '#82a444', '#567e43', '#386755'][i % 4],
        x + dx,
        y + r * 0.261 + rand() * r * 0.226,
        z + dz,
        r * 0.194,
        r * (0.422 + 0.352 * rand()),
        r * 0.158,
        [0.526 + rand() * 0.727, a, 0.145],
      );
    }
  }
  switch (kind) {
    case 'livingWall': {
      const h = st.h - 0.516;
      box(g, edge, 0, h / 2, -0.142, w, h, 0.297);
      const rows = Math.round(h / 0.384),
        cols = Math.round(w / 0.41);
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < cols; j++) {
          const x = ((j + 0.5 - cols / 2) * (w - 0.18)) / cols,
            y = ((i + 0.57) * (h - 0.264)) / rows;
          const p = Math.round(Math.sin(i * 0.451 + j * 0.63) + Math.cos(j * 0.41 - i * 0.641) + 2);
          const greens = ['#6d9631', '#215746', '#397948', '#5b9045', '#93ad48'];
          for (let t = 0; t < 4; t++) {
            rock(
              g,
              greens[(p + (t === 0 ? 1 : 0)) % 5],
              x + (t - 1.5) * 0.103,
              y + (rand() - 0.5) * 0.298,
              0.123 + rand() * 0.145,
              0.189,
              0.272,
              0.143,
              [0.37 + rand() * 1.14, t * 0.79, rand() * 0.816],
            );
          }
        }
      box(g, metal, 0, 0.233, 0.211, w, 0.461, 0.707);
      box(g, wood, 0, h + 0.032, 0, w, 0.126, 0.961);
      box(g, '#fff8d8', 0, h - 0.065, 0.421, w - 0.237, 0.061, 0.107, null, 'lit');
      break;
    }
    case 'lilies': {
      box(g, edge, 0, 0.247, 0, w, 0.493, l);
      box(g, '#237068', 0, 0.519, 0, w - 0.25, 0.087, l - 0.211, null, 'metal');
      for (const s of sides) {
        box(g, '#af9976', 0, 0.513, s * (l / 2 - 0.062), w, 0.171, 0.126);
        box(g, '#ae9473', s * (w / 2 - 0.071), 0.513, 0, 0.147, 0.168, l);
      }
      for (let j = 0; j < 28; j++) {
        const x = ((j + 0.5 - 14) * (w - 0.49)) / 28,
          z = (rand() - 0.5) * (l - 0.731);
        const radius = 0.124 + rand() * 0.211;
        post(g, j % 2 ? '#62974b' : '#87a343', x, 0.571 + j * 0.0007, z, radius, 0.026, 'solid', 1, 16);
        if (j % 3) continue;
        for (let p = 0; p < 10; p++) {
          const a = (pi * p) / 5;
          ball(
            g,
            p % 2 ? '#efc1c1' : '#fff4e1',
            x + 0.077 * Math.sin(a),
            0.663,
            z + 0.077 * Math.cos(a),
            0.037,
            0.095,
            0.034,
            'solid',
            [0.914, a, 0],
          );
        }
        ball(g, '#eec75c', x, 0.665, z, 0.044);
      }
      break;
    }
    case 'palms':
    case 'courtGarden':
    case 'terrace':
    case 'palmPot': {
      const small = kind === 'palmPot',
        green = kind === 'palms',
        court = kind === 'courtGarden';
      const count = small ? 5 : 3;
      if (!small) {
        box(g, court ? '#b29771' : wood, 0, 0.252, 0, w, 0.503, l);
        box(g, '#584332', 0, 0.509, 0, w - 0.24, 0.058, l - 0.201);
        for (const s of sides) {
          box(g, court ? '#d1b487' : edge, 0, 0.541, s * (l / 2 - 0.079), w, 0.139, 0.159);
          if (kind === 'terrace') {
            for (let j = 0; j < 6; j++) box(g, wood, 0, 0.575, s * (l / 2 - 0.093 - j * 0.084), w, 0.127, 0.072);
          }
        }
        for (let i = 0; i < 49; i++)
          bush((rand() - 0.5) * (w - 1), 0.541, (rand() - 0.5) * (l - 1.04), 0.32 + rand() * 0.438);
      }
      for (let j = 0; j < count; j++) {
        const x = (w * (j + 0.5 - count / 2)) / count;
        const z = small ? 0 : j % 2 ? 0.222 : -0.21;
        if (small) {
          post(g, '#a58667', x, 0, z, 0.396, 0.71, 'solid', 1.276, 18);
          post(g, '#503929', x, 0.707, z, 0.457, 0.056);
        }
        const host = group(g, x, small ? 0.74 : 0.528, z);
        if (small || green)
          galleryPalm(k, host, small ? 1.04 + (j % 2) * 0.39 : 2.286 + ((j + variant) % 3) * 0.927, j + variant);
        else {
          const h = court ? 1.924 : 1.512;
          post(host, '#65452e', 0, 0, 0, 0.113, h + 0.416);
          for (let i = 0; i < 16; i++) {
            const a = i * 2.399,
              r = 0.317 + rand() * 0.541;
            const tint = court ? ['#b35339', '#ce7c46', '#974239'] : ['#68833d', '#42814d', '#6e934d'];
            rock(host, tint[i % 3], Math.sin(a) * r, h + rand() * 1.021, Math.cos(a) * r, 0.691, 0.717, 0.719);
          }
        }
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
