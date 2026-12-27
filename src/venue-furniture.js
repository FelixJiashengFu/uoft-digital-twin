// Small repeated props. Heights are measured from the supporting surface.
function venueTable(k, g, w, d, h, top, legs, y = 0) {
  const { box } = k;
  box(g, top, 0, y + h - 0.048, 0, w, 0.096, d);
  box(g, legs, 0, y + h - 0.127, 0, w - 0.18, 0.081, d - 0.17);
  for (const x of [-1, 1])
    for (const s of [-1, 1])
      box(g, legs, x * (w / 2 - 0.105), y + h / 2 - 0.065, s * (d / 2 - 0.11), 0.077, h - 0.13, 0.077);
}

function venueChair(k, parent, x, z, angle, color, frame = '#613922', soft = false) {
  const g = k.group(parent, x, 0, z, angle);
  k.box(g, frame, 0, 0.421, 0, 0.526, 0.083, 0.511);
  k.box(g, color, 0, 0.485, 0, 0.514, soft ? 0.132 : 0.068, 0.486);
  k.box(g, color, 0, 0.803, 0.244, 0.493, soft ? 0.567 : 0.342, soft ? 0.144 : 0.062, [0.113, 0, 0]);
  for (const s of [-1, 1]) {
    k.box(g, frame, s * 0.215, 0.226, -0.2, 0.047, 0.452, 0.047);
    k.box(g, frame, s * 0.215, 0.497, 0.21, 0.047, 0.994, 0.047, [0.071, 0, 0]);
    if (soft) k.box(g, frame, s * 0.291, 0.662, 0.011, 0.067, 0.083, 0.493);
  }
  return g;
}

function venueLamp(k, g, x, y, z, green = true) {
  const metal = green ? '#b78a43' : '#32434a';
  k.post(g, metal, x, y, z, 0.128, 0.034, 'metal');
  k.post(g, metal, x, y + 0.023, z, 0.019, 0.44, 'metal');
  if (green) {
    k.rod(g, '#17694d', [x - 0.213, y + 0.49, z], [x + 0.213, y + 0.49, z], 0.111, 'metal');
    k.box(g, '#ffedb1', x, y + 0.409, z, 0.4, 0.039, 0.184, null, 'lit');
    k.rod(g, metal, [x + 0.16, y + 0.46, z], [x + 0.16, y + 0.298, z], 0.004);
  } else {
    k.box(g, metal, x, y + 0.476, z, 0.614, 0.05, 0.101);
    k.box(g, '#fff6d7', x, y + 0.449, z, 0.58, 0.016, 0.085, null, 'lit');
  }
}

function venueBook(k, parent, x, y, z, open = false, scale = 1) {
  const { group, box, rand } = k;
  const g = group(parent, x, y, z, rand() * 0.39 - 0.195);
  g.scale.setScalar(scale);
  if (open) {
    for (const s of [-1, 1]) {
      const page = group(g, s * 0.108, 0.043, 0);
      page.rotation.z = -s * 0.185;
      box(page, '#8c4530', 0, -0.023, 0, 0.219, 0.015, 0.294);
      box(page, '#f0e6c4', 0, 0, 0, 0.208, 0.035, 0.284);
      for (let i = 0; i < 8; i++)
        box(page, '#907c65', 0, 0.019, (i - 4) * 0.026, 0.115 + rand() * 0.045, 0.002, 0.005);
    }
  } else {
    const colors = ['#905046', '#283d60', '#226254', '#b47b39', '#4a696f'];
    const size = 1 + Math.floor(rand() * 3);
    for (let j = 0; j < size; j++) {
      const b = group(g, 0, j * 0.051, 0, rndAngle());
      const c = colors[Math.floor(rand() * colors.length)];
      box(b, c, 0, 0.024, 0, 0.246, 0.049, 0.298);
      box(b, '#e2d6b8', -0.01, 0.025, 0.002, 0.238, 0.034, 0.291);
      box(b, '#ebc973', 0.024, 0.05, -0.04, 0.117, 0.002, 0.029);
    }
  }
  function rndAngle() {
    return (rand() - 0.5) * 0.32;
  }
}

function venueTree(k, g, size = 1) {
  const { post, rod, ball, rand } = k;
  const plant = k.group(g);
  plant.scale.setScalar(size);
  post(plant, '#b47147', 0, 0, 0, 0.33, 0.66, 'solid', 1.38, 16);
  post(plant, '#f2c196', 0, 0.592, 0, 0.465, 0.1);
  post(plant, '#483729', 0, 0.684, 0, 0.414, 0.022);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      r = 0.18 + rand() * 0.4;
    const x = r * Math.sin(a),
      z = r * Math.cos(a),
      h = 1.41 + rand() * 1.5;
    rod(plant, '#50613b', [0, 0.7, 0], [x, h, z], 0.019);
    for (const y of [h, h - 0.3])
      ball(plant, ['#51793b', '#275d48', '#689248', '#72974f'][i % 4], x, y, z, 0.123, 0.317, 0.053, 'solid', [
        0.76 + rand() * 0.4,
        a,
        -0.57,
      ]);
  }
}

function venueFurniture(k, g, f, style) {
  const { box, post, group, rod, ball, rand } = k;
  const { wood, metal, edge, accent } = style;
  const { kind, w, l, variant } = f;
  const sides = [-1, 1],
    pi = Math.PI;
  switch (kind) {
    case 'tree':
      venueTree(k, g, w / 1.68);
      break;
    case 'shelves': {
      box(g, edge, 0, 1.231, -l / 4, w, 2.462, l / 2);
      const n = Math.ceil(w / 3.3);
      for (let j = 0; j < n; j++) bookBay(k, group(g, w * ((j + 0.5) / n - 0.5), 0.07, 0.045), w / n, 2.36, j % 2);
      if (k.room.venue.layout === 'stacks')
        for (let j = 0; j < n; j++)
          bookBay(k, group(g, w * ((j + 0.5) / n - 0.5), 0.07, -l / 2 - 0.015, pi), w / n, 2.36, (j + 1) % 2);
      box(g, wood, 0, 2.47, 0, w, 0.105, l);
      break;
    }
    case 'carrel':
    case 'readingDesk':
    case 'seminar':
    case 'feast':
    case 'highTable': {
      const dining = kind === 'feast' || kind === 'highTable';
      const n = kind === 'feast' ? 7 : kind === 'carrel' ? 6 : kind === 'highTable' ? 8 : 3;
      const d = kind === 'carrel' || dining ? 1.44 : 1.16;
      venueTable(k, g, w - 0.09, d, 0.8, wood, edge);
      if (kind === 'carrel') {
        box(g, '#baa381', 0, 1.021, 0, w - 0.122, 0.42, 0.055);
        box(g, '#30494a', 0, 1.247, 0, w - 0.108, 0.053, 0.08);
        for (let i = 0; i <= n; i += 2) {
          const x = (w - 0.164) * (i / n - 0.5);
          box(g, wood, x, 0.857, 0, 0.081, 1.714, 1.63);
          box(g, '#bca17b', x, 1.732, 0, 0.078, 0.047, 1.633);
          for (const s of sides) box(g, '#342e2d', x + 0.046 * s, 1.026, 0.489, 0.027, 0.121, 0.289);
        }
      }
      if (dining) box(g, accent, 0, 0.807, 0, w - 0.07, 0.012, 0.422);
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5) / n - 0.5) * w;
        if (dining && j % 2) {
          post(g, '#c69947', x, 0.813, 0, 0.097, 0.054, 'metal');
          post(g, '#c69947', x, 0.858, 0, 0.019, 0.28, 'metal');
          post(g, '#f6e0b7', x, 1.119, 0, 0.036, 0.233);
          ball(g, '#ffdb72', x, 1.386, 0, 0.026, 0.057, 0.026, 'lit');
        } else if (!dining && kind !== 'seminar')
          venueLamp(k, g, x, kind === 'carrel' ? 1.26 : 0.804, 0, kind !== 'carrel');
        for (const s of sides) {
          if (kind === 'highTable' && s === 1) continue;
          venueChair(k, g, x, s * (d / 2 + 0.321), s > 0 ? 0 : pi, accent, edge);
          if (dining) {
            post(g, '#f7efd8', x, 0.806, s * 0.48, 0.173, 0.023);
            post(g, '#e2dcca', x, 0.827, s * 0.48, 0.131, 0.011);
            post(g, '#b8c6cc', x + 0.254, 0.805, s * 0.35, 0.046, 0.155, 'metal');
            for (const t of sides)
              box(g, '#d2cfbf', x + t * 0.208, 0.814, s * 0.514, 0.015, 0.016, 0.219, null, 'metal');
          } else if (rand() < 0.75) venueBook(k, g, x - 0.071, 0.805, s * 0.347, (j + (s > 0 ? 1 : 0)) % 2 === 0);
        }
      }
      break;
    }
    case 'exam': {
      venueTable(k, g, 0.92, 0.59, 0.759, '#cfab7c', '#59606a');
      venueChair(k, g, 0, 0.419, 0, '#3a5767', '#565d63');
      box(g, '#fffdf1', 0, 0.763, 0, 0.23, 0.007, 0.299);
      box(g, '#ecad32', 0.204, 0.769, 0, 0.018, 0.018, 0.19, [0, 0.11, 0]);
      box(g, '#263d5d', -0.319, 0.841, -0.204, 0.163, 0.138, 0.017);
      break;
    }
    case 'banquetBench':
    case 'galleryBench': {
      venueTable(k, g, w, 0.56, 0.468, wood, edge);
      box(g, accent, 0, 0.504, 0, w - 0.065, 0.082, 0.54);
      if (kind === 'banquetBench') {
        box(g, wood, 0, 0.774, 0.292, w, 0.554, 0.118, [0.1, 0, 0]);
        for (const s of sides) box(g, edge, s * (w / 2 - 0.072), 0.532, 0, 0.133, 0.71, 0.68);
        box(g, metal, 0, 1.056, 0.322, w, 0.046, 0.13);
      }
      break;
    }
    case 'sofa':
    case 'booth':
    case 'armchair': {
      const n = Math.max(1, Math.round(w / 1.31));
      box(g, edge, 0, 0.149, 0, w - 0.16, 0.3, l - 0.14);
      for (let j = 0; j < n; j++) {
        const x = ((j + 0.5) / n - 0.5) * (w - 0.31);
        box(g, accent, x, 0.433, 0.084, (w - 0.34) / n - 0.023, 0.272, l - 0.23);
        box(g, accent, x, 0.817, -l * 0.35, (w - 0.34) / n - 0.021, 0.846, 0.306, [-0.083, 0, 0]);
      }
      for (const s of sides) {
        box(g, wood, s * (w / 2 - 0.078), 0.455, 0, 0.155, 0.726, l);
        if (kind === 'sofa')
          box(g, s > 0 ? '#d7a359' : '#e4d1a6', s * (w / 2 - 0.496), 0.817, -0.08, 0.531, 0.492, 0.226, [
            -0.26,
            0.21 * s,
            0.19 * s,
          ]);
      }
      break;
    }
    case 'coffeeTable':
      venueTable(k, g, w, l, 0.463, wood, edge);
      venueBook(k, g, 0, 0.469, 0, true, 1.1);
      venueBook(k, g, -0.112, 0.474, 0.349);
      break;
    case 'groupTable':
    case 'cafeTable': {
      const r = kind === 'groupTable' ? 1.05 : 0.676;
      post(g, edge, 0, 0, 0, 0.419, 0.07);
      post(g, edge, 0, 0.06, 0, 0.09, 0.65);
      post(g, wood, 0, 0.707, 0, r, 0.096, 'solid', 1, 32);
      const count = kind === 'groupTable' ? 6 : 3;
      for (let i = 0; i < count; i++) {
        const a = (i * 2 * pi) / count;
        venueChair(k, g, (r + 0.33) * Math.sin(a), (r + 0.33) * Math.cos(a), a, i % 2 ? accent : '#cb8236', edge);
        const cup = group(g, (r - 0.24) * Math.sin(a), 0.81, (r - 0.24) * Math.cos(a));
        post(cup, '#f8f2e4', 0, 0, 0, 0.064, 0.166, 'solid', 1.22);
        post(cup, '#412f24', 0, 0.167, 0, 0.065, 0.004);
      }
      if (kind === 'groupTable') venueBook(k, g, 0, 0.815, 0, true);
      break;
    }
    case 'pier': {
      post(g, '#bd9970', 0, 0.18, 0, w * 0.34, 3.56, 'shell', 1, 12);
      for (const y of [0.095, 0.257, 3.59, 3.78]) box(g, '#dec399', 0, y, 0, w, 0.186, w, null, 'shell');
      for (const y of [0.395, 3.426]) post(g, '#986e43', 0, y, 0, w * 0.44, 0.103, 'shell');
      break;
    }
    case 'column':
      post(g, '#b2afa6', 0, 0, 0, w / 2, style.h, 'shell', 1, 24);
      post(g, wood, 0, 0, 0, w / 2 + 0.013, 2.683, 'shell', 1, 24);
      for (const s of sides) box(g, '#ffe3ad', 0, 1.539, s * (w / 2 + 0.029), 0.051, 1.831, 0.046, null, 'lit');
      for (const s of sides)
        rod(g, '#928c81', [0, style.h - 2.82, 0], [s * 2.86, style.h - 0.28, 0], 0.38, 'shell', 0.8, 6);
      break;
    default:
      return false;
  }
  return true;
}
