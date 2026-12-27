// Performing arts, student media and projection rooms.
function galleryMedia(k, g, f, st) {
  const { group, box, post, ball, ring, rod, beam, panel } = k;
  const { w, l, kind, variant } = f,
    { wood, edge, metal, accent } = st;
  const ink = '#19232b',
    brass = '#bb8640',
    silver = '#8d9aa3',
    ivory = '#f1e5c8';
  const sides = [-1, 1],
    pi = Math.PI;
  switch (kind) {
    case 'harp': {
      const a = group(g, 0, 0, 0, -0.415);
      box(a, wood, -0.051, 0.097, 0, 1.804, 0.194, 0.454);
      for (const x of [-0.73, 0.623]) post(a, brass, x, 0.082, 0, 0.175, 0.166);
      post(a, brass, 0.682, 0.134, 0, 0.093, 2.119, 'metal', 0.79, 20);
      for (const y of [0.343, 0.411, 1.991, 2.19, 2.28]) post(a, brass, 0.682, y, 0, 0.131, 0.046, 'metal');
      rod(a, wood, [-0.75, 0.223, 0], [-0.182, 1.934, 0], 0.205, 'solid', 0.463, 16);
      beam(a, '#dbac63', [-0.593, 0.208, 0], [-0.098, 1.931, 0], 0.115, 0.217);
      const n = 34;
      let prev;
      for (let j = 0; j <= n; j++) {
        const t = j / n,
          x = -0.141 + 0.823 * t,
          y = 1.926 + 0.34 * t - 0.157 * Math.sin(t * 2 * pi);
        const pt = [x, y, 0];
        if (j > 0) beam(a, brass, prev, pt, 0.13, 0.157, 'metal');
        const end = [0.614 - 1.115 * (1 - t), 0.226, 0];
        rod(a, j % 7 === 0 ? '#982724' : j % 7 === 3 ? '#2d4560' : ivory, pt, end, 0.0059);
        rod(a, wood, [x, y, 0.051], [x, y, 0.101], 0.014);
        prev = pt;
      }
      for (let j = 0; j < 7; j++) box(a, brass, 0.176 + 0.056 * j, 0.053, 0.276, 0.03, 0.032, 0.167);
      post(a, ink, -0.52, 0, -0.736, 0.058, 0.427);
      post(a, ink, -0.52, 0.413, -0.736, 0.285, 0.117);
      break;
    }
    case 'curtains': {
      const h = st.h - 0.65;
      box(g, '#28141f', 0, h / 2, -l * 0.326, w, h, 0.188);
      const n = Math.ceil(w / 0.158);
      for (let i = 0; i < n; i++) {
        const x = w * ((i + 0.5) / n - 0.5);
        const col = [
          ['#581125', '#8e1f36'],
          ['#393337', '#7c2835'],
        ][Math.abs(x) > w * 0.305 ? 0 : 1][i % 2];
        const z = Math.abs(x) > w * 0.305 ? l * 0.237 : -l * 0.183;
        post(g, col, x, 0.067, z + (i % 2) * 0.066, 0.119, h - 0.076, 'solid', 1, 10);
      }
      box(g, '#9c1835', 0, h - 0.442, l * 0.352, w, 0.888, 0.258);
      box(g, brass, 0, h - 0.901, l * 0.366, w, 0.071, 0.293);
      for (const s of sides) box(g, brass, s * w * 0.409, h * 0.438, l * 0.279, w * 0.182, 0.086, 0.25);
      break;
    }
    case 'stageSpot':
    case 'lightingRig': {
      const h = Math.min(4.611, st.h - 0.918);
      const rows = Math.ceil(w / 0.594);
      for (const s of sides) {
        const x = s * (w * 0.484 - 0.115);
        box(g, ink, x, 0.06, 0, 0.489, 0.115, l - 0.273);
        for (const t of sides) post(g, silver, x + t * 0.101, 0, 0, 0.041, h, 'metal');
        for (let j = 0; j < 12; j++)
          rod(g, silver, [x - 0.101, (h * j) / 12, 0], [x + 0.101, (h * (j + 1)) / 12, 0], 0.017);
        rod(g, silver, [-w * 0.481, h + 0.112 * s, 0], [w * 0.481, h + 0.112 * s, 0], 0.039, 'metal');
      }
      for (let j = 0; j < rows; j++) {
        const x = w * (j / rows - 0.5) * 0.96,
          y = 0.108 * (j % 2 === 0 ? 1 : -1);
        rod(g, silver, [x, h + y, 0], [x + (w * 0.96) / rows, h - y, 0], 0.024);
        if (j % 2 === 0) {
          const head = group(g, x + (w * 0.48) / rows, h - 0.351, 0, -x * 0.089);
          const tone = ['#efb883', '#b3effb', '#ffe1be', '#e696a6'][(j / 2 + variant) % 4];
          for (const s of sides) box(head, ink, 0.204 * s, 0.106, 0, 0.048, 0.353, 0.072);
          rod(head, ink, [0, 0.11, -0.173], [0, -0.199, 0.224], 0.186, 'metal');
          rod(head, tone, [0, -0.195, 0.218], [0, -0.221, 0.251], 0.154, 'lit');
          for (const s of sides)
            box(head, ink, 0.174 * s, -0.223, 0.245, 0.021, 0.324, 0.239, [0.711, 0.39 * s, 0]);
        }
      }
      if (kind === 'stageSpot') {
        const sw = Math.min(w * 0.742, 6.234);
        box(g, ink, 0, 1.653, 0, sw, 2.517, 0.141);
        panel(
          g,
          k.room.building.code === 'BT' ? landscapeArt(k, 1) : venueDiagram(k, 'wave'),
          0,
          1.653,
          0.076,
          sw - 0.215,
          2.29,
        );
        for (const s of sides) post(g, ink, s * sw * 0.421, 0, 0, 0.051, 0.476);
      }
      break;
    }
    case 'filmReel':
    case 'enlarger':
    case 'broadcast': {
      const camera = kind === 'broadcast',
        enlarger = kind === 'enlarger';
      const n = w > 7 ? 3 : 2;
      if (!camera) venueTable(k, g, w, 1.426, 0.778, wood, edge);
      for (let i = 0; i < n; i++) {
        const a = group(
          g,
          ((i + 0.5 - n / 2) * w) / n,
          camera ? 0 : 0.778,
          0,
          (i % 2 ? -1 : 1) * (camera ? 0.427 : 0.134),
        );
        if (camera) {
          for (let j = 0; j < 3; j++) {
            const angle = (j * pi * 2) / 3;
            const x = 0.658 * Math.sin(angle),
              z = 0.658 * Math.cos(angle);
            rod(a, edge, [0, 1.487, 0], [x, 0, z], 0.038);
            rod(a, silver, [x, 0, z], [x * 0.476, 0.79, z * 0.476], 0.021, 'metal');
            rod(a, edge, [0, 0.491, 0], [x * 0.62, 0.491, z * 0.62], 0.019);
          }
          post(a, ink, 0, 1.331, 0, 0.143, 0.246);
          box(a, ink, 0, 1.754, 0, 0.527, 0.432, 0.744);
          box(a, silver, 0, 1.754, -0.308, 0.539, 0.34, 0.138);
          rod(a, ink, [0, 1.756, 0.304], [0, 1.756, 0.696], 0.145, 'solid', 1.421, 24);
          rod(a, '#245177', [0, 1.756, 0.691], [0, 1.756, 0.71], 0.17, 'metal', 1, 24);
          ring(a, silver, 0, 1.756, 0.723, 0.176, 0.016, [0, 0, 0]);
          box(a, '#ee382e', 0, 1.992, 0.178, 0.117, 0.063, 0.074, null, 'lit');
          rod(a, ink, [-0.314, 1.528, -0.583], [0, 1.472, 0], 0.036);
        } else if (enlarger) {
          box(a, ink, 0, 0.04, 0, 1.554, 0.083, 1.211);
          box(a, ivory, 0, 0.09, 0.11, 0.921, 0.01, 0.769);
          post(a, silver, 0, 0, -0.51, 0.067, 1.473, 'metal');
          box(a, ink, 0, 1.106, -0.272, 0.136, 0.174, 0.607);
          post(a, '#8a2421', 0, 1.113, 0, 0.294, 0.297, 'solid', 0.463, 24);
          for (let j = 0; j < 7; j++) post(a, ink, 0, 0.835 + j * 0.04, 0, j % 2 ? 0.156 : 0.183, 0.041);
          post(a, silver, 0, 0.726, 0, 0.102, 0.126, 'metal');
        } else {
          box(a, edge, 0, 0.482, 0, 1.164, 0.964, 0.751);
          box(a, ink, 0, 0.481, 0.391, 0.971, 0.631, 0.044);
          panel(a, galleryArtwork(k, 'poster', i), 0, 0.492, 0.42, 0.388, 0.508);
          rod(a, ink, [0.218, 0.622, 0.016], [1.017, 0.622, 0.016], 0.173, 'metal', 1.278);
          for (const s of sides) {
            const x = s * 0.551;
            rod(a, silver, [x * 0.576, 0.714, 0], [x, 1.368, 0], 0.041);
            ring(a, silver, x, 1.368, 0.126, 0.488, 0.048, [0, 0, 0]);
            rod(a, ink, [x, 1.368, -0.109], [x, 1.368, 0.101], 0.427, 'solid', 1, 32);
            for (let j = 0; j < 6; j++) {
              const angle = (j * pi) / 3;
              rod(
                a,
                silver,
                [x, 1.368, 0.127],
                [x + 0.488 * Math.cos(angle), 1.368 + 0.488 * Math.sin(angle), 0.127],
                0.029,
              );
            }
            rod(a, brass, [x, 1.368, 0.106], [x, 1.368, 0.189], 0.073, 'metal');
          }
        }
      }
      break;
    }
    case 'headphones':
    case 'mixing': {
      const desk = kind === 'mixing';
      const n = desk ? 2 : Math.max(2, Math.round(w / 1.753));
      const dx = w / n,
        depth = desk ? 1.583 : 0.979;
      const table = group(g, 0, 0, -0.331);
      venueTable(k, table, w, depth, 0.789, wood, ink);
      const mixer = group(table, 0, 0.813, 0.163);
      if (desk) {
        mixer.rotation.x = 0.214;
        box(mixer, ink, 0, 0, 0, w - 0.32, 0.122, 1.072);
        for (let i = 0; i < 30; i++) {
          const x = (w - 0.649) * (i / 29 - 0.5);
          box(mixer, silver, x, 0.071, 0.202, 0.019, 0.011, 0.487);
          box(mixer, i % 5 ? ivory : '#d95836', x, 0.102, 0.013 + k.rand() * 0.381, 0.104, 0.071, 0.056);
          for (let row = 0; row < 4; row++) {
            post(
              mixer,
              [silver, metal, '#9c4842', '#23738c'][row],
              x,
              0.064,
              -0.124 - row * 0.106,
              0.037,
              0.038,
              'metal',
            );
          }
        }
      }
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5 - n / 2) * dx;
        const a = group(table, x, 0.789, -depth * 0.38);
        box(a, ink, 0, 0.274, 0, 0.107, 0.547, 0.124);
        const span = Math.min(dx * 0.703, 1.381);
        box(a, ink, 0, 0.758, 0, span, 0.788, 0.076);
        panel(a, venueDiagram(k, j % 2 ? 'wave' : 'ticker'), 0, 0.758, 0.043, span - 0.079, 0.699);
        if (desk) {
          for (const s of sides) {
            const x = s * 1.044;
            box(a, ink, x, 0.412, 0, 0.424, 0.825, 0.377);
            for (const [y, r] of [
              [0.294, 0.151],
              [0.621, 0.081],
            ]) {
              rod(a, silver, [x, y, 0.186], [x, y, 0.237], r, 'metal');
              rod(a, ink, [x, y, 0.236], [x, y, 0.263], r * 0.711);
            }
          }
        } else {
          box(a, ink, 0, 0.026, 0.533, 0.624, 0.052, 0.218);
          for (let i = 0; i < 12; i++) box(a, silver, i * 0.048 - 0.271, 0.054, 0.536, 0.036, 0.012, 0.168);
          box(a, edge, -dx / 2 + 0.049, 0.453, 0.352, 0.052, 0.91, 0.948);
          post(a, silver, -0.47, 0, 0.523, 0.023, 0.538);
          ring(a, ink, -0.47, 0.387, 0.534, 0.154, 0.021, [0, 0, 0]);
          for (const s of sides) {
            const u = -0.47 + 0.139 * s;
            ball(a, ink, u, 0.318, 0.538, 0.061, 0.115, 0.088);
            box(a, accent, u + s * 0.051, 0.326, 0.54, 0.025, 0.105, 0.089);
          }
        }
        venueChair(k, g, x, desk ? 0.824 : 0.536, 0, desk ? ink : accent, edge, true);
      }
      break;
    }
    case 'robes': {
      const n = Math.floor(w / 0.533);
      for (const s of sides) {
        const x = s * (w / 2 - 0.077);
        post(g, metal, x, 0, 0, 0.056, 2.089, 'metal');
        box(g, edge, x, 0.074, 0, 0.14, 0.137, Math.min(0.824, l));
      }
      rod(g, metal, [-w / 2, 2.041, 0], [w / 2, 2.041, 0], 0.044, 'metal');
      for (let i = 0; i < n; i++) {
        const a = group(g, ((i + 0.5 - n / 2) * (w - 0.32)) / n, 0, 0, 0.974);
        const tone =
          k.room.building.code === 'CH'
            ? ink
            : ['#4b2646', '#937231', '#236173', '#7c2333', '#344456'][(i + variant) % 5];
        ring(a, brass, 0, 2.012, 0, 0.074, 0.011, [0, 0, 0]);
        for (const s of sides) {
          beam(a, wood, [0, 1.96, 0], [s * 0.338, 1.752, 0], 0.049, 0.027);
          beam(a, tone, [s * 0.236, 1.774, 0], [s * 0.428, 0.96, 0], 0.163, 0.19);
          beam(a, brass, [s * 0.188, 1.817, 0.105], [0, 1.497, 0.111], 0.033, 0.026);
        }
        for (let j = -3; j <= 3; j++)
          box(a, tone, j * 0.083, 1.063, 0, 0.086, 1.433, 0.148 + 0.049 * (j % 2), [0, 0, j * 0.013]);
      }
      break;
    }
    default:
      return false;
  }
  return true;
}
