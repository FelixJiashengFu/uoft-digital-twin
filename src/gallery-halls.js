function galleryHallFixture(k, g, f, st) {
  const { box, rod, post, ball, beam, group, panel, ring, room } = k;
  const { kind, w, l } = f,
    { h, wood, metal, edge, accent, lamp } = st;
  const pi = Math.PI,
    sides = [-1, 1];
  const block = (x, y, z, a, b, c, tint, angle) => box(g, tint, x, y, z, a, b, c, angle, 'shell');
  const lit = (x, y, z, a, b, c) => box(g, lamp, x, y, z, a, b, c, null, 'lit');
  function balcony(y, span, depth) {
    block(0, y - 0.136, 0, span, 0.292, depth, st.historic ? wood : '#b7b3a4');
    galleryRail(k, group(g, 0, y, depth * 0.458), span, st.historic ? wood : edge, !st.historic);
    lit(0, y - 0.291, depth * 0.376, span - 0.286, 0.038, 0.099);
  }
  function tallWindow(x, y, rise, width, z, leaded = true) {
    const top = y + rise;
    block(x, y + rise / 2, z, width + 0.113, rise + 0.111, 0.099, edge);
    panel(g, leaded ? venueLeadedGlass(k, false) : venueDaylight(k, 2), x, y + rise / 2, z + 0.058, width, rise);
    for (let i = 0; i <= 3; i++)
      block(x + width * (i / 3 - 0.5), y + rise / 2, z + 0.088, 0.061, rise, 0.055, wood);
    for (const t of [0.354, 0.77]) block(x, y + rise * t, z + 0.116, width, 0.07, 0.065, wood);
    venueArch(k, g, x, top, z + 0.126, width / 2, 0.17, 0.142);
    for (const s of sides) block(x + (s * width) / 2, y + rise / 2, z + 0.124, 0.092, rise, 0.16, metal);
  }
  switch (kind) {
    case 'podDoor':
      // The curved pod wall and doors are built with the two aligned rails.
      break;
    case 'columns':
      for (let j = 0; j < 3; j++) {
        const x = w > l ? (j - 1) * w * 0.334 : 0,
          z = l > w ? (j - 1) * l * 0.391 : 0,
          r = st.id === 'ba' ? 0.487 : 0.25;
        post(g, '#c6c3b5', x, 0, z, r, h - 0.14, 'shell', 1, 24);
        post(g, metal, x, 0, z, r + 0.04, 0.197, 'shell');
        post(g, edge, x, h - 0.74, z, r + 0.054, 0.161, 'shell');
      }
      break;
    case 'brickLane':
    case 'trussHall': {
      const bahen = kind === 'brickLane',
        levels = bahen ? 2 : 1;
      const tall = Math.min(h - 0.38, bahen ? 10.643 : 6.649);
      block(0, tall / 2, -0.11, w, tall, 0.436, '#cbb18a');
      const brick = k.texture('historic-masonry', 1024, 768, (c, W, H, rand) => {
        c.fillStyle = bahen ? '#b5a17a' : '#caa88a';
        c.fillRect(0, 0, W, H);
        for (let j = 0; j < 113; j++)
          for (let i = -1; i < 49; i++) {
            const x = i * 22 + (j % 2 ? 11 : 0),
              y = j * 6.839;
            c.fillStyle = rand() > 0.55 ? '#46251032' : '#fff1c745';
            c.fillRect(x, y, 21, 6.02);
          }
      });
      panel(g, brick, 0, tall / 2, 0.112, w, tall, null, true);
      const n = bahen ? 6 : 4;
      for (let j = 0; j < n; j++)
        for (let row = 0; row < levels; row++) {
          const x = w * ((j + 0.5) / n - 0.5),
            y = 1.232 + row * 4.478;
          if (bahen) {
            block(x, y + 1.162, 0.168, 1.49, 2.476, 0.142, '#dfc393');
            block(x, y + 1.162, 0.257, 1.211, 2.17, 0.061, '#24373a');
            block(x, y + 1.162, 0.297, 0.059, 2.189, 0.049, '#a58c6a');
            for (let q = 0; q < 3; q++) block(x, y + 0.611 + q * 0.558, 0.309, 1.241, 0.045, 0.049, '#a58c6a');
            block(x, y - 0.062, 0.229, 1.611, 0.165, 0.35, '#d3bf9a');
          } else tallWindow(x, y, 3.048, 1.61, 0.172, false);
        }
      for (let j = 1; j <= levels; j++) block(0, (tall * j) / levels - 0.218, 0.262, w, 0.199, 0.23, wood);
      if (!bahen) venueRose(k, g, 0, 5.628, 0.34, 0.774);
      break;
    }
    case 'glazedBridge':
    case 'pitGallery':
    case 'sunLounge':
    case 'naveLibrary':
    case 'podBridge': {
      if (kind === 'podBridge') {
        pharmacyBridge(k, g, f, st);
        break;
      }
      const uc = kind === 'naveLibrary';
      const n = uc ? 5 : 4;
      for (let i = 0; i < n; i++) {
        const x = w * ((i + 0.5) / n - 0.5);
        const low = uc ? 1.392 : 0.35,
          high = uc ? 3.18 : h - 0.991;
        if (uc) tallWindow(x, low, high, 1.616, -0.125);
        else {
          panel(g, venueDaylight(k, i % 3), x, low + high / 2, -l * 0.36, w / n - 0.05, high);
          block(x - w / n / 2, high / 2 + low, -l * 0.319, 0.091, high, 0.119, edge);
        }
      }
      const span = room.key === 'BAATRIUM' ? room.width - 1.386 : w;
      balcony(h * 0.486, span, l);
      if (uc) venueRose(k, g, 0, h - 2.811, 0.469, 1.139);
      if (kind === 'pitGallery' || kind === 'sunLounge') {
        const c = kind === 'pitGallery' ? '#a96837' : '#3873af';
        block(0, 1.696, 0, w - 1.316, 1.329, 0.128, c);
        panel(g, gallerySign(k, room, c), 0, 1.706, 0.073, 4.859, 1.298);
      }
      for (const s of sides)
        post(g, st.historic ? wood : '#c3c4bd', s * w * 0.391, 0, 0.219, 0.183, h - 0.347, 'shell');
      break;
    }
    case 'curveGallery':
    case 'rotunda':
    case 'podHall':
    case 'baderSeats': {
      if (kind === 'baderSeats') return false;
      const circle = kind === 'rotunda',
        pod = kind === 'podHall';
      const n = 32;
      const at = (t) => [
        (w * 0.487 * Math.sin(t * 1.187)) / Math.sin(1.187),
        kind === 'curveGallery' ? -0.65 + 3.14 * Math.cos(t * 1.217) : l * 0.379 * (1 - 2 * Math.cos(t * 1.187)),
      ];
      for (let i = 0; i < n; i++) {
        const [x, z] = at((2 * i) / n - 1),
          [X, Z] = at((2 * (i + 1)) / n - 1);
        const span = Math.hypot(X - x, Z - z),
          node = group(g, (x + X) / 2, 0, (z + Z) / 2, -Math.atan2(Z - z, X - x));
        if (pod) {
          box(node, '#929a98', 0, h * 0.5, 0, span + 0.009, h * 0.99, 0.132, null, 'shell');
          for (let j = 0; j < 5; j++) box(node, metal, 0, 0.961 + j * 0.858, 0.076, span + 0.022, 0.023, 0.03);
        } else {
          for (const y of circle ? [3.429, 6.37] : [3.704, 7.476]) {
            box(node, circle ? '#8a5638' : '#e9e7df', 0, y, 0, span + 0.052, 1.097, 0.544, null, 'shell');
            box(node, lamp, 0, y - 0.544, 0.281, span + 0.025, 0.071, 0.078, null, 'lit');
            box(node, circle ? metal : '#c5d1d5', 0, y + 0.56, 0, span + 0.038, 0.078, 0.536, null, 'shell');
            if (i % 5 === 0) post(node, '#d6c6aa', 0, y - 2.972, 0, 0.102, 2.432, 'shell');
          }
        }
      }
      if (circle) {
        for (const s of sides)
          for (let j = 0; j < 3; j++) {
            const x = s * (2.21 + j * w * 0.099);
            post(g, '#ecd9af', x, 0, 0.03, 0.261, h - 1.71, 'shell');
            venueArch(k, g, x - s * 0.667, 7.482, 0.067, 0.733, 0.212, 0.252);
          }
        for (let j = 0; j < 4; j++) {
          const x = (j - 1.5) * 1.441;
          box(g, '#482821', x, 3.988, 0.564, 1.419, 0.667, 0.433);
          for (const y of [4.321, 6.896]) box(g, metal, x, y, 0.731, 1.469, 0.073, 0.137);
        }
      } else if (pod) {
        block(0, 2.433, l * 0.31, 5.4, 2.834, 0.126, '#263c4a');
        panel(g, venueDiagram(k, 'chemistry'), 0, 2.433, l * 0.31 + 0.069, 5.157, 2.586);
      }
      break;
    }
    case 'ribVault':
    case 'vicChapel':
    case 'tracery':
    case 'chapel': {
      const n = Math.max(2, Math.round(w / 2.48));
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) / n - 0.5) * w;
        tallWindow(x, 1.38, Math.min(4.883, h - 3.733), (w / n) * 0.736, 0);
      }
      for (let i = 0; i <= n; i++) {
        const x = (i / n - 0.5) * w;
        post(g, kind === 'vicChapel' ? '#503e31' : '#c5af89', x, 0, 0.254, 0.129, h - 2.899, 'shell', 1, 16);
        for (let j = 0; j < 3; j++)
          post(g, metal, x, h - 3.156 + j * 0.079, 0.254, 0.18 + j * 0.041, 0.081, 'shell', 1, 12);
      }
      break;
    }
    case 'greenOrgan':
      grandPipes(k, g, w * 0.94, Math.min(h - 1.358, 7.153), '#487c62');
      break;
    case 'limestone':
      galleryLimestone(k, g, w, h);
      break;
    case 'glassBlock':
      for (let i = 0; i < Math.floor(w / 0.376); i++)
        for (let j = 0; j < 10; j++) {
          const x = i * 0.376 - w / 2 + 0.199;
          block(x, j * 0.372 + 0.23, -0.2 + 0.07 * x * x, 0.355, 0.355, 0.116, j % 3 ? '#d5e1db' : '#b4cbd0');
          box(
            g,
            '#f7f0cc',
            x - 0.026,
            j * 0.372 + 0.248,
            -0.127 + 0.07 * x * x,
            0.288,
            0.237,
            0.034,
            null,
            'glass',
          );
        }
      break;
    default:
      return false;
  }
  return true;
}
function grandPipes(k, g, w, h, trim) {
  const { box, post } = k;
  box(g, trim, 0, h / 2, 0, w, h, 0.46, null, 'shell');
  const pitch = w / 39;
  for (let j = -18; j <= 18; j++) {
    const length = h * (0.423 + 0.381 * Math.cos(j * 0.259) ** 2);
    const x = j * pitch;
    post(g, '#d9c8a2', x, h * 0.168, 0.29, pitch * 0.413, length, 'metal');
    box(g, '#4d4139', x, h * 0.247, 0.29 + pitch * 0.41, pitch * 0.57, h * 0.023, 0.019);
  }
  for (let j = -2; j <= 2; j++)
    box(g, trim, j * w * 0.238, h * 0.504, 0.331, w * 0.029, h * 0.917, 0.29, null, 'shell');
  box(g, '#dabc74', 0, h * 0.149, 0.313, w, 0.098, 0.37);
}
