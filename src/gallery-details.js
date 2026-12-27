// Details specific to particular reference rooms, above or along the edge of
// the walkable plan. Long platforms are tied back into walls or piers.
function galleryDetails(k, st) {
  const { room, root, box, post, rod, ring, beam, panel, group, ball } = k;
  const { key, width: w, depth: d } = room;
  const { edge, metal, wood, h, accent } = st,
    pi = Math.PI,
    sides = [-1, 1];
  const band = (c, x, y, z, b, t, l) => box(root, c, x, y, z, b, t, l, null, 'shell');
  const strip = (c, x, y, z, b, t, l) => box(root, c, x, y, z, b, t, l, null, 'lit');
  if (key === 'VCCHAPEL') {
    // Circular halo suspended from the pale plaster ceiling.
    const y = 5.262,
      r = 4.241;
    ring(root, '#493832', 0, y, -d / 2, r, 0.064);
    ring(root, '#f2cc76', 0, y - 0.073, -d / 2, r, 0.024, undefined, 'lit');
    for (let j = 0; j < 24; j++) {
      const theta = (j * pi) / 12,
        x = Math.cos(theta) * r,
        z = Math.sin(theta) * r - d / 2;
      if (j % 4 === 0) post(root, edge, x, y, z, 0.013, h - y - 0.34, 'shell');
      post(root, '#8c713a', x, y - 0.142, z, 0.057, 0.271);
      ball(root, '#fff3be', x, y + 0.169, z, 0.057, 0.094, 0.057, 'lit');
    }
    for (const s of sides)
      for (let j = 0; j < 15; j++) {
        const x = s * (3.635 + j * 0.209);
        band('#895337', x, 2.723, -d + 0.319, 0.158, 5.416, 0.199);
      }
  }
  if (key === 'KXVAULT') {
    const back = group(root, 0, 0, -d + 0.114);
    const sandstone = '#c59766';
    box(back, '#58381f', 0, 3.427, 0, 4.708, 3.414, 0.156, null, 'shell');
    for (const s of sides) {
      const x = s * 1.118;
      box(back, '#71422c', x, 3.471, 0.112, 2.193, 3.216, 0.111, null, 'shell');
      for (let j = 0; j < 4; j++) {
        const u = x + (j - 1.5) * 0.487;
        box(back, edge, u, 3.492, 0.177, 0.458, 2.897, 0.079);
        box(back, wood, u, 3.492, 0.194, 0.378, 2.774, 0.085);
      }
      post(back, metal, s * 0.228, 2.904, 0.321, 0.041, 0.692, 'metal');
      for (let j = 0; j < 3; j++) post(back, sandstone, s * (2.326 + j * 0.175), 0, 0.231, 0.122, 5.128);
    }
    for (const r of [2.299, 2.501, 2.697]) venueArch(k, back, 0, 5.062, 0.191, r, 0.205, 0.219);
    venueRose(k, back, 0, 6.115, 0.211, 0.874);
    for (let j = 0; j < 4; j++) {
      const z = -3.429 - j * 3.319;
      for (const s of sides) {
        const point = (q) => [s * 4.348 * Math.cos((q * pi) / 2), 4.314 + 3.663 * Math.sin((q * pi) / 2), z];
        for (let i = 0; i < 16; i++)
          beam(root, sandstone, point(i / 16), point((i + 1) / 16), 0.136, 0.17, 'shell');
      }
    }
  }
  if (key === 'UCLIBRARY') {
    for (const s of sides)
      for (const z of [-5.14, -8.84, -12.574, -15.64]) {
        const x = s * 3.21;
        post(root, '#37352f', x, 4.457, z, 0.019, h - 4.972, 'shell');
        post(root, '#fff9da', x, 2.361, z, 0.067, 2.196, 'lit', 1, 16);
      }
  }
  if (key === 'FISPIRAL') {
    const back = group(root, 0, 0, -d + 0.119);
    box(back, '#b2b3a9', 0, 3.34, 0.191, w, 0.292, 1.012, null, 'shell');
    galleryRail(k, group(back, 0, 3.489, 0.618), w - 0.2, '#875a3c');
    for (let i = -3; i <= 3; i++) {
      const x = i * 1.93;
      box(back, '#75482c', x, 1.517, 0.051, 1.913, 3.032, 0.169);
      box(back, '#486271', x, 1.771, 0.156, 1.739, 2.371, 0.078);
      box(back, '#d4eeec', x, 2.711, 0.197, 1.735, 0.052, 0.041, null, 'lit');
      if (i % 2 === 0) box(back, '#dfd9c9', x, 1.713, 0.212, 0.73, 1.011, 0.023);
      box(back, '#302923', x + 0.627, 1.096, 0.235, 0.189, 0.046, 0.11);
    }
  }
  if (key === 'RTPINK') {
    for (const s of sides) {
      const host = group(root, (w / 2) * s, 0, -d / 2, (-s * pi) / 2);
      for (const y of [3.334, 6.451]) {
        box(host, '#3f4042', 0, y - 0.254, 0.916, d, 0.461, 1.395, null, 'shell');
        box(host, '#c8115f', 0, y + 0.409, 1.556, d, 0.887, 0.116, null, 'shell');
        box(host, '#ff73a4', 0, y + 0.852, 1.591, d, 0.042, 0.115, null, 'lit');
        for (let j = -4; j <= 4; j++) {
          box(host, '#35373b', j * 1.912, y + 1.544, 0.33, 1.856, 2.615, 0.104, null, 'shell');
          box(host, '#9aabb4', j * 1.912, y + 1.486, 0.421, 1.666, 2.482, 0.077, null, 'shell');
        }
      }
    }
    for (let j = -5; j <= 5; j++) {
      const x = j * 1.331;
      band('#32343b', x, h - 0.363, -d / 2, 1.296, 0.417, d);
      if (j % 2 === 0) strip('#ffe8ed', x, h - 0.588, -d / 2, 0.066, 0.029, d - 0.671);
    }
  }
  if (key === 'PRATRIUM') {
    for (const s of sides) {
      const bank = group(root, s * (w / 2 - 1.036), 3.615, -d / 2, (-s * pi) / 2);
      box(bank, '#ecece7', 0, 0.096, 0, d - 0.38, 1.519, 0.246, null, 'shell');
      for (const x of [-6.1, -2.958, 0, 2.994, 6.108]) {
        venuePrint(
          k,
          bank,
          galleryArtwork(k, 'timeline', Math.round(Math.abs(x) / 1.59)),
          x,
          0.123,
          0.166,
          0.945,
          1.251,
          edge,
        );
      }
    }
  }
  if (key === 'HHEAST' || key === 'HHMUSIC' || key === 'HHDEBATES') {
    for (const s of sides)
      for (let j = 0; j < 4; j++) {
        const z = (-(j + 0.5) * d) / 4,
          x = s * (w / 2 - 0.418),
          y = 2.881;
        band(metal, x, y, z, 0.171, 1.051, 0.263);
        strip('#ffe4a7', x - s * 0.099, y, z, 0.141, 0.822, 0.218);
        for (const t of sides) band(wood, x - s * 0.041, y + 0.438 * t, z, 0.281, 0.09, 0.311);
      }
  }
  if (key === 'BTHOUSE' || key === 'BTSTAGE') {
    for (const s of sides) {
      const gallery = group(root, s * (w / 2 - 0.591), 3.626, -d * 0.358, (-s * pi) / 2);
      const span = d * 0.677;
      box(gallery, '#44232a', 0, 0, 0, span, 0.441, 1.329, null, 'shell');
      box(gallery, '#9f2e3d', 0, 0.321, 0.557, span, 0.676, 0.138, null, 'shell');
      box(gallery, '#daa37a', 0, 0.698, 0.583, span, 0.081, 0.122, null, 'shell');
      for (let j = 0; j < Math.floor(span / 0.651); j++) {
        const x = 0.392 + j * 0.651 - span / 2;
        box(gallery, '#9d1a31', x, 0.793, 0.033, 0.556, 0.839, 0.234, null, 'shell');
        if (j % 3 === 1) {
          post(gallery, '#f0dfca', x, 0.232, 0.373, 0.089, st.h - 3.903, 'shell');
          ball(gallery, '#fff7e1', x, -0.224, 0.331, 0.129, 0.067, 0.129, 'lit');
        }
      }
    }
  }
  if (key === 'RBBOOKS' || key === 'RBBALCONY') {
    for (const s of sides)
      for (const v of [0.229, 0.551, 0.824]) {
        const x = s * (w / 2 - 0.768),
          z = -d * v;
        band('#887f6d', x, h * 0.581, z, 0.427, h * 0.824, 0.437);
        for (let j = 0; j < 3; j++) {
          const y = 3.712 + j * 2.431;
          strip('#ffe6a6', x - 0.223 * s, y, z, 0.057, 0.933, 0.223);
          for (const t of sides) band('#443022', x - 0.249 * s, y + t * 0.489, z, 0.161, 0.133, 0.287);
        }
      }
    for (let i = -13; i <= 13; i++)
      band(i % 3 === 0 ? '#4d2b1e' : '#292726', i * 0.447, h - 0.194, -d / 2, 0.249, 0.354, d);
  }
}
