function galleryEnd(k, front, st) {
  const { room, group, panel, box, post, beam } = k;
  const { width: w, venue: v } = room;
  const { h, wood, metal, edge, accent, roof } = st;
  const sides = [-1, 1];
  if (['nave', 'atrium', 'round', 'stage', 'galleryStudy'].includes(v.layout)) return;
  if (roof === 'planet') {
    for (let j = 0; j < 95; j++)
      k.ball(
        front,
        j % 3 ? '#ddf0ff' : '#ffde9e',
        (k.rand() - 0.5) * (w - 0.54),
        1.98 + k.rand() * 4.91,
        0.061,
        0.019,
        0.019,
        0.019,
        'lit',
      );
    return;
  }
  const tall = [
    'portrait',
    'journals',
    'shelves',
    'heritage',
    'displayWall',
    'chalk',
    'tactics',
    'glassBooth',
    'teamLockers',
    'posters',
    'orbital',
    'starPlate',
    'spectrum',
    'smartBoard',
    'locker',
    'lockers',
    'lightingRig',
    'curtains',
    'glassCase',
    'journals',
    'rockCore',
    'glassBlock',
    'archCase',
    'trophies',
    'scopeCase',
    'charging',
    'apothecary',
    'starMap',
    'herbCase',
    'filmStore',
    'puzzle',
    'filmReel',
    'landscape',
    'pinup',
    'materialWall',
    'whiteboard',
    'ticker',
    'server',
    'mirror',
    'tracery',
    'poster',
    'rose',
    'recordWall',
    'slatAlcove',
    'galleryWall',
    'archCase',
  ];
  const packed = room.fixtures.some((f) => f.d > room.depth - 2.32 && tall.includes(f.kind));
  if (!packed && galleryBackdrop(k, front, st)) return;
  if (['steel', 'graphite', 'dusk', 'gallery', 'slate', 'white', 'tile', 'chalk', 'ab'].includes(st.id)) {
    if (!packed) {
      const type = { science: 'wave', design: 'drawing', read: 'map', life: 'chalk', arts: 'wave' }[v.group];
      const art =
        room.building.code === 'LM' && v.focus !== 'nmr'
          ? 'chemistry'
          : room.building.code === 'BA'
            ? 'code'
            : room.building.code === 'FI'
              ? 'chalk'
              : type;
      const y = Math.min(3.43, h * 0.603);
      venuePrint(k, front, venueDiagram(k, art), 0, y, 0.149, Math.min(5.79, w * 0.48), 2.582, edge);
    }
    for (const s of sides)
      for (let j = 0; j < 4; j++) {
        box(
          front,
          j === 1 ? accent : metal,
          s * (w * 0.353 + 0.232 * j),
          h * 0.546,
          0.102,
          0.134,
          h * (0.576 - 0.056 * j),
          0.156,
          null,
          'shell',
        );
      }
  } else if (st.historic) {
    if (!packed) {
      const y = Math.min(h - 1.65, 4.17);
      if (roof === 'timber' || roof === 'vault') venueRose(k, front, 0, y, 0.213, 1.267);
      else venueDial(k, front, 0, y, 0.185, 0.726, metal);
      for (const s of sides) {
        venuePrint(
          k,
          front,
          landscapeArt(k, s > 0 ? 2 : 0),
          s * w * 0.313,
          y - 0.62,
          0.193,
          Math.min(2.96, w * 0.261),
          1.991,
          wood,
        );
      }
    }
    for (const t of [-0.45, -0.186, 0.186, 0.45]) {
      box(front, wood, w * t, h * 0.441, 0.124, 0.24, h * 0.878, 0.229, null, 'shell');
      for (const y of [1.362, h * 0.833]) box(front, metal, w * t, y, 0.153, 0.294, 0.092, 0.288, null, 'shell');
    }
  } else {
    if (!packed) {
      const edgeY = Math.min(3.297, h * 0.649);
      if (v.layout === 'examination' || v.layout === 'fitness' || v.layout === 'team')
        venueDial(k, front, 0, edgeY, 0.206, 0.695, accent);
      else
        for (let j = -1; j <= 1; j++)
          venuePrint(
            k,
            front,
            v.group === 'science'
              ? venueDiagram(k, ['wave', 'chemistry', 'drawing'][j + 1])
              : landscapeArt(k, j + 1),
            j * w * 0.285,
            edgeY,
            0.143,
            w * 0.268,
            Math.min(h * 0.374, w * 0.192),
            edge,
          );
    }
    box(front, accent, 0, h - 0.413, 0.116, w, 0.146, 0.122, null, 'shell');
  }
}

function galleryRail(k, g, width, c, glass = true) {
  const { box, post } = k;
  box(g, c, 0, 0.93, 0, width, 0.069, 0.108, null, 'shell');
  box(g, c, 0, 0.07, 0, width, 0.088, 0.086, null, 'shell');
  if (glass) box(g, '#91becb', 0, 0.488, 0, width, 0.801, 0.031, null, 'glass');
  const n = Math.ceil(width / (glass ? 1.01 : 0.165));
  for (let j = 0; j <= n; j++) post(g, c, width * (j / n - 0.5), 0, 0, 0.025, 0.949, 'shell');
}
function galleryLandmark(k, st) {
  const { root, room, group, box, post, beam, panel, rod } = k;
  const { width: w, depth: d, venue: v } = room;
  const { h, wood, metal, edge, accent, roof } = st;
  const pi = Math.PI,
    sides = [-1, 1];
  const arch = ['gothic', 'knox', 'trinity', 'norman', 'victoria'].includes(st.id);
  const ledges =
    v.layout === 'atrium' || roof === 'stacks' || ['uc', 'ch', 'bader', 'rink', 'goldring'].includes(st.id);
  if (ledges && !['gothic', 'law', 'ch', 'rotman'].includes(st.id)) {
    const levels = h > 9.73 ? 2 : 1;
    for (const s of sides) {
      const g = group(root, s * (w / 2 - 0.06), 0, -d / 2, (-s * pi) / 2);
      for (let j = 0; j < levels; j++) {
        const y = ((h - (roof === 'stacks' ? 0.2 : 0.92)) * (j + 1)) / (levels + 1);
        const l = roof === 'stacks' ? 1.26 : 1.095;
        const len = d - 0.39;
        box(g, st.historic ? wood : '#c3bfaf', 0, y - 0.176, l / 2, len, 0.339, l, null, 'shell');
        box(g, st.metal, 0, y - 0.1, l, len, 0.168, 0.134, null, 'shell');
        box(g, st.lamp, 0, y - 0.356, l - 0.17, len, 0.041, 0.111, null, 'lit');
        galleryRail(k, group(g, 0, y, l - 0.053), len, st.historic ? wood : edge, !st.historic);
        if (roof === 'stacks' || st.id === 'uc') {
          const span = len / 6;
          for (let q = 0; q < 6; q++)
            bookBay(
              k,
              group(g, (q - 2.5) * span, y + 0.021, 0.23),
              span - 0.012,
              Math.min(2.614, h - y - 0.68),
              q % 2,
            );
        }
      }
      if (!['uc', 'bader', 'rink'].includes(st.id))
        for (const z of [-d * 0.321, 0, d * 0.321]) {
          post(g, st.historic ? '#bd9e70' : '#c9c6b8', z, 0, 0.271, 0.213, h - 0.12, 'shell', 1, 16);
          if (st.id === 'fisher')
            for (let j = 1; j < 4; j++) box(g, '#ffe59d', z, 2.71 * j, 0.472, 0.225, 0.436, 0.161, null, 'lit');
        }
    }
  }
  if (['rotunda', 'baderSeats', 'rinkView'].includes(v.focus)) {
    const r = w * 0.489;
    for (const s of sides)
      for (const y of [3.542, 6.396]) {
        if (y > h - 1.55) continue;
        for (let i = 0; i < 15; i++) {
          const t = ((i + 0.5) * pi) / 24;
          const x = s * r * Math.sin(t),
            z = -d * 0.4 + r * Math.cos(t);
          const frame = group(root, x, y, z, s * t);
          const len = ((r * pi) / 24) * 1.093;
          box(frame, st.historic ? '#e5c493' : wood, 0, 0, -0.123, len, 0.487, 1.454, null, 'shell');
          box(frame, st.historic ? '#a57c4f' : accent, 0, 0.291, -0.733, len, 0.527, 0.124, null, 'shell');
          box(frame, st.lamp, 0, -0.217, -0.853, len, 0.062, 0.064, null, 'lit');
          for (const u of [-0.227, 0.227]) box(frame, accent, u, 0.57, -0.107, 0.389, 0.493, 0.176, null, 'shell');
          if (i % 4 === 1 && v.focus === 'rotunda') {
            post(frame, '#e8d1a5', 0, 0.187, 0.015, 0.194, 2.43, 'shell', 0.891, 16);
            box(frame, metal, 0, 2.489, 0.012, 0.508, 0.2, 0.508, null, 'shell');
          }
        }
      }
  }
  if (arch) {
    for (const s of sides)
      for (let i = 0; i < 4; i++) {
        const z = -d * (0.148 + i * 0.235),
          x = s * (w / 2 - 0.31);
        const column = st.id === 'victoria' ? '#51382a' : '#c9a77f';
        const high = h - 3.051;
        post(root, column, x, 0, z, 0.184, high, 'shell', 0.876, 20);
        for (const y of [0.29, 0.437, high - 0.265, high - 0.104])
          post(root, metal, x, y, z, 0.254, 0.114, 'shell', 1.086);
        for (let j = 0; j < 10; j++) {
          const a = (j * pi) / 5;
          const point = (r, y) => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
          rod(root, metal, point(0.148, high - 0.531), point(0.288, high - 0.124), 0.046, 'shell');
        }
      }
  }
  if (st.id === 'tory' || st.id === 'gerstein' || st.id === 'rl' || st.id === 'exam') {
    for (const s of sides)
      for (let i = 0; i < 3; i++) {
        const x = s * (w / 2 - 0.342),
          z = -d * (0.184 + 0.327 * i);
        post(root, '#c2bfb3', x, 0, z, 0.286, h - 0.19, 'shell', 1, 24);
        if (st.id === 'rl' || st.id === 'tory') {
          post(root, wood, x, 0, z, 0.305, 2.648, 'shell', 1, 24);
          box(root, '#ffe6ad', x - 0.311 * s, 1.445, z, 0.043, 1.763, 0.071, null, 'lit');
        }
      }
  }
  if (v.layout === 'green' || v.layout === 'garden') {
    for (let j = 0; j < 5; j++) {
      const z = -d * (0.1 + 0.2 * j);
      const c = st.id === 'conservatory' ? metal : wood;
      beam(root, c, [-w * 0.477, h - 2.27, z], [0, h - 0.32, z], 0.12, 0.16, 'shell');
      beam(root, c, [w * 0.477, h - 2.27, z], [0, h - 0.32, z], 0.12, 0.16, 'shell');
      box(root, c, 0, h - 2.302, z, w, 0.101, 0.127, null, 'shell');
      for (const x of [-w * 0.41, w * 0.412]) {
        post(root, c, x, h - 2.956, z, 0.019, 0.66, 'shell');
        post(root, '#946540', x, h - 3.295, z, 0.214, 0.31, 'shell', 1.349);
        for (let a = 0; a < 8; a++)
          k.ball(
            root,
            a % 2 ? '#587a38' : '#8baf4e',
            x + Math.sin(a * 0.786) * 0.213,
            h - 2.979,
            z + Math.cos(a * 0.786) * 0.213,
            0.13,
            0.31,
            0.084,
            'shell',
            [0.71, a * 0.786, -0.81],
          );
      }
    }
  }
}
