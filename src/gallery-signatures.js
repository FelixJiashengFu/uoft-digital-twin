// Photographic studies in docs/interior-sources.md informed these individual
// profiles. All silhouettes, patterns and surfaces are built here.
function venueEntryPitch(room) {
  if (!room.venue) return 0.155;
  const pitch = {
    PBATRIUM: -0.383,
    CHROTUNDA: -0.221,
    CHGALLERY: -0.169,
    HHGREAT: -0.14,
    TCFEAST: -0.108,
    RBBOOKS: -0.197,
    VAICE: -0.112,
    GOCOURT: -0.082,
    EJRECITAL: -0.065,
    KXVAULT: -0.173,
    FISPIRAL: -0.242,
    LWATRIUM: -0.176,
    PRATRIUM: -0.118,
    BAATRIUM: -0.183,
    DASTAIR: -0.188,
    RTPINK: -0.202,
    MYSTEPS: -0.221,
    RBBALCONY: -0.12,
    PBLINK: -0.154,
    VARAIL: -0.036,
    UCLIBRARY: -0.156,
    MYFLIGHT: -0.088,
    RLREAD: -0.054,
    SMQUIET: -0.083,
  };
  if (Object.hasOwn(pitch, room.key)) return pitch[room.key];
  const layout = room.venue.layout;
  if (['atrium', 'nave', 'galleryStudy', 'stage', 'green', 'garden', 'round', 'arena'].includes(layout))
    return -0.092;
  if (['games', 'movement', 'fitness', 'workstation', 'islands', 'bench', 'cafe', 'media'].includes(layout))
    return 0.172;
  return 0.067;
}

// A lathed surface gives the pharmacy pods uninterrupted circumferential
// seams even near the poles. The illumination changes with the outdoor preset.
function suspendedPod(k, parent, x, y, z, a, b, c, yaw, side) {
  const node = k.group(parent, x, y, z, yaw);
  const material = new THREE.MeshPhongMaterial({ color: '#e6e5df', specular: '#635f61', shininess: 19 });
  const shell = k.object(node, new THREE.SphereGeometry(1, 64, 48), material, 0, 0, 0);
  shell.scale.set(a, b, c);
  for (let j = -4; j <= 4; j++) {
    const u = j * 0.212,
      r = Math.sqrt(1 - u * u);
    const band = k.group(node, 0, u * b, 0);
    band.scale.set(a * r, 1, c * r);
    k.ring(band, '#606773', 0, 0, 0, 1.002, 0.005, [Math.PI / 2, 0, 0], 'shell');
  }
  for (let j = 0; j < 14; j++) {
    const angle = (Math.PI * j) / 7;
    k.post(
      node,
      '#879296',
      a * 0.72 * Math.cos(angle),
      b * 0.674,
      c * 0.72 * Math.sin(angle),
      0.026,
      Math.max(0.1, 12 - y - b * 0.674),
      'shell',
    );
  }
  let last;
  k.animate((t, weather) => {
    if (weather === last) return;
    last = weather;
    const tint =
      weather === 'night' ? (side > 0 ? '#4586ff' : '#ec619f') : weather === 'sunset' ? '#eccec5' : '#e3e4df';
    material.color.set(tint);
    material.emissive.set(tint).multiplyScalar(weather === 'night' ? 0.571 : 0.038);
  });
}
function pharmacyAtrium(k, st) {
  const { root, group, box, post } = k,
    h = st.h,
    pi = Math.PI;
  const sides = [-1, 1];
  suspendedPod(k, root, -2.768, 5.39, -8.897, 2.51, 1.85, 3.614, -0.236, -1);
  suspendedPod(k, root, 2.653, 7.393, -11.07, 2.181, 1.683, 3.46, 0.19, 1);
  for (const side of sides) {
    const a = group(root, side * 6.756, 0, -8.25, (-side * pi) / 2);
    for (const x of [-5.081, 0.035, 5.081]) {
      post(a, '#cbc9c1', x, 0, 0.12, 0.282, h - 0.11, 'shell', 1, 24);
    }
    for (const y of [3.579, 7.185, 10.237]) {
      box(a, '#646969', 0, y, 0.681, 16.42, 0.277, 1.545, null, 'shell');
      box(a, '#262d38', 0, y - 0.132, 1.406, 16.397, 0.129, 0.171, null, 'shell');
      box(a, '#faf6dc', 0, y - 0.159, 1.157, 16.12, 0.049, 0.088, null, 'lit');
      galleryRail(k, group(a, 0, y + 0.112, 1.419), 16.41, '#1c272d');
    }
  }
  for (const y of [3.561, 7.189]) {
    const a = group(root, 0, y, -15.296);
    box(a, '#696e74', 0, 0, 0, 13.751, 0.317, 1.999, null, 'shell');
    galleryRail(k, group(a, 0, 0.142, 1.007), 13.677, '#212b31');
    for (let i = -5; i <= 5; i++) {
      box(a, st.edge, i * 1.113, 0.594, 0.871, 1.083, 0.641, 0.098, null, 'shell');
      box(a, i % 2 ? '#379788' : '#4d989f', i * 1.113, 0.594, 0.925, 0.974, 0.49, 0.031, null, 'lit');
      for (let q = -1; q <= 1; q++)
        box(a, '#c5ffea', i * 1.113, 0.59 + q * 0.087, 0.951, 0.53 + q * 0.076, 0.023, 0.017, null, 'lit');
    }
  }
  for (let i = -5; i <= 5; i++) {
    box(root, '#26313c', i * 1.246, h - 0.257, -8.25, 0.162, 0.467, 16.5, null, 'shell');
    if (i % 2 === 0) box(root, '#deecfa', i * 1.246 + 0.547, h - 0.094, -8.25, 0.715, 0.073, 16.432, null, 'lit');
  }
}

function pharmacyBridge(k, g, f, st) {
  // Split the guardrails into actual obstacles. The walkway itself is open.
  const { w, l } = f;
  const { box, post, group } = k;
  galleryRail(k, group(g, 0, 0, 0), w, '#283940');
  box(g, '#9caab2', 0, 0.984, 0, w, 0.073, 0.092, null, 'metal');
  box(g, '#fcf2df', 0, 0.919, 0, w, 0.021, 0.055, null, 'lit');
  box(g, '#333c46', 0, 0.063, 0, w, 0.122, l);
  if (f.variant === 0) {
    const w = k.room.width,
      d = k.room.depth;
    box(k.root, '#95948f', 0, 0.014, -d * 0.53, 3.103, 0.023, d * 0.692);
    const pod = group(k.root, 0, 0, -d + 0.829);
    const core = group(pod, 0, 0, 0);
    for (let j = -16; j <= 16; j++) {
      const t = j * 0.057,
        a = group(core, 4.56 * Math.sin(t), 0, 4.567 * Math.cos(t) - 3.993, t);
      const span = 0.271;
      box(a, '#d9d9d6', 0, st.h * 0.428, 0, span, st.h * 0.852, 0.107, null, 'shell');
      for (let i = 0; i < 11; i++) box(a, '#76818a', 0, 0.458 + i * 0.536, 0.054, span, 0.02, 0.011, null, 'shell');
    }
    box(pod, '#596168', 0, 1.559, 0.679, 2.21, 3.13, 0.233);
    for (const s of [-1, 1]) {
      box(pod, '#cccfc6', s * 0.508, 1.495, 0.81, 1.002, 2.97, 0.111);
      box(pod, '#1a2c39', s * 0.332, 1.812, 0.879, 0.109, 1.576, 0.051);
      box(pod, '#edf0e3', s * 0.793, 1.152, 0.921, 0.283, 0.051, 0.11);
    }
    box(pod, '#eff1df', 0, 3.282, 0.766, 2.38, 0.068, 0.141, null, 'lit');
    for (const side of [-1, 1])
      post(k.root, '#bfbfb4', side * (w / 2 - 0.32), 0, -4.237, 0.264, st.h, 'shell', 1, 20);
  }
}

// Lead came in a diamond grid with a small coloured medallion. Pale glazing
// leaves the timber ribs and the oak wall panelling visually dominant.
function hallGlass(k) {
  return k.texture('day-hall-lead', 384, 832, (c, w, h, rnd, weather) => {
    const night = weather === 'night';
    c.fillStyle = '#544938';
    c.fillRect(0, 0, w, h);
    const cool = night
      ? ['#375165', '#253852', '#403d56', '#638399']
      : weather === 'sunset'
        ? ['#ffe2ae', '#e2b687', '#e9bc82', '#e0e3db']
        : ['#d0e1e1', '#d4d8cd', '#bbd3da', '#e7ecdd', '#eff3df'];
    for (let j = 0; j < 44; j++)
      for (let i = -1; i < 13; i++) {
        const x = i * 36 + 18 * (j % 2),
          y = j * 20;
        c.fillStyle = cool[Math.floor(rnd() * cool.length)];
        c.beginPath();
        c.moveTo(x, y - 19);
        c.lineTo(x + 17, y);
        c.lineTo(x, y + 19);
        c.lineTo(x - 17, y);
        c.fill();
      }
    c.lineWidth = 4;
    for (const [y, tint] of [
      [139, '#c2843b'],
      [684, '#8e3b2e'],
    ]) {
      c.save();
      c.translate(w / 2, y);
      c.fillStyle = tint;
      c.beginPath();
      c.arc(0, 0, 47, 0, 7);
      c.fill();
      c.strokeStyle = '#433328';
      c.stroke();
      for (let j = 0; j < 8; j++) {
        c.fillStyle = j % 2 ? '#f5d394' : '#427287';
        c.beginPath();
        c.ellipse(0, 25, 8, 16, 0, 0, 7);
        c.fill();
        c.rotate(Math.PI / 4);
      }
      c.restore();
    }
  });
}
function hartWindows(k, front, st) {
  const { box, group, post, panel, rod } = k;
  const brass = '#bd9660',
    oak = '#4b2e21',
    glass = hallGlass(k);
  for (let j = -3; j <= 3; j++) {
    const x = 1.39 * j,
      top = 6.679 - 0.13 * j * j,
      low = 1.661;
    const bay = group(front, x, 0, 0.207);
    panel(bay, glass, 0, (top + low) / 2, 0, 1.38, top - low);
    for (const s of [-1, 1]) {
      post(bay, oak, 0.691 * s, low, 0.048, 0.078, top - low + 0.09, 'shell', 1, 8);
      post(bay, oak, 0.224 * s, low, 0.046, 0.037, top - low, 'shell', 1, 8);
      rod(bay, oak, [0.682 * s, top - 0.807, 0.094], [0.187 * s, top - 0.039, 0.094], 0.069, 'shell');
    }
    for (let q = 0; q <= 4; q++)
      box(bay, oak, 0, low + ((top - low) * q) / 4, 0.061, 1.382, 0.074, 0.057, null, 'shell');
    box(bay, brass, 0, top + 0.019, 0.098, 1.412, 0.118, 0.141, null, 'shell');
  }
  for (const s of [-1, 1]) {
    const a = group(front, 5.43 * s, 0, 0.149);
    post(a, st.wood, 0, 0, 0, 0.203, 6.012);
    for (const y of [1.575, 4.746, 5.85]) post(a, brass, 0, y, 0, 0.245, 0.146);
  }
  box(front, oak, 0, 1.551, 0.142, 10.128, 0.182, 0.351, null, 'shell');
  box(front, brass, 0, 1.623, 0.301, 10.126, 0.027, 0.054);
}

function trinityHanging(k, front, st) {
  const { box, group, post, panel, ring, ball } = k;
  const tapestry = k.texture('woven', 1280, 800, (c, w, h, rnd) => {
    // An original woodland motif. Illustrates scale and colour, with no copy
    // of the historical artwork, heraldry or an architectural photograph.
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#ccb078');
    bg.addColorStop(0.68, '#777f5c');
    bg.addColorStop(1, '#664025');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    function branch(x, y, len, a, t, n) {
      const u = x + Math.sin(a) * len,
        v = y - Math.cos(a) * len;
      c.strokeStyle = n > 2 ? '#4d3722' : '#533922';
      c.lineWidth = t;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
      if (!n) {
        for (let j = 0; j < 9; j++) {
          c.fillStyle = ['#bda362', '#7d8b51', '#a4773d', '#455d46', '#2a493b', '#625132'][Math.floor(rnd() * 6)];
          c.beginPath();
          c.ellipse(u + (rnd() - 0.5) * 68, v + (rnd() - 0.5) * 77, 4 + rnd() * 6, 8 + rnd() * 12, a + rnd(), 0, 7);
          c.fill();
        }
        return;
      }
      for (const s of [-1, 1])
        branch(u, v, len * (0.67 + rnd() * 0.19), a + s * (0.21 + rnd() * 0.48), t * 0.763, n - 1);
    }
    for (let j = 0; j < 7; j++) {
      c.fillStyle = j % 2 ? '#746647' : '#7f8050';
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x < w; x += 8) c.lineTo(x, 371 + 42 * j + 47 * Math.sin(j + x * 0.011) - rnd() * 7);
      c.lineTo(w, h);
      c.fill();
    }
    for (let j = 0; j < 6; j++)
      branch(j * 240 + 49, 673, 127 + rnd() * 99, (rnd() - 0.5) * 0.54, 24 + rnd() * 9, 6);
    for (let j = 0; j < 4; j++) {
      c.lineWidth = [75, 35, 12, 4][j];
      c.strokeStyle = ['#562f21', '#855134', '#d1a159', '#412b23'][j];
      c.strokeRect(37, 37, w - 74, h - 74);
    }
    for (let j = 0; j < 51; j++)
      for (const y of [39, h - 39]) {
        c.fillStyle = j % 2 ? '#d0a45d' : '#79905b';
        c.beginPath();
        c.ellipse(55 + j * 23.3, y, 7, 15, 0.6, 0, 7);
        c.fill();
      }
    c.fillStyle = '#e9b87c24';
    for (let i = 0; i < w; i += 4) c.fillRect(i, 0, 1, h);
    for (let j = 0; j < h; j += 5) c.fillRect(0, j, w, 1);
  });
  box(front, '#3f261c', 0, 3.927, 0.173, 8.228, 5.482, 0.341, null, 'shell');
  panel(front, tapestry, 0, 3.94, 0.349, 7.963, 5.116, null, true);
  box(front, '#b98b4e', 0, 6.632, 0.323, 8.491, 0.13, 0.233);
  const crest = group(front, 0, 6.853, 0.414);
  ring(crest, '#d2a052', 0, 0, 0, 0.513, 0.087, [0, 0, 0]);
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7;
    ball(crest, '#ca984c', 0.636 * Math.sin(a), 0.332 * Math.cos(a), 0, 0.087, 0.227, 0.063, 'metal', [0, 0, -a]);
  }
  for (const s of [-1, 1]) {
    box(front, st.wood, 5.168 * s, 2.986, 0.188, 1.834, 5.914, 0.288, null, 'shell');
    for (const r of [4.343, 6.057]) {
      post(front, '#51301e', r * s, 0, 0.418, 0.12, 6.296);
      for (const y of [0.327, 1.695, 5.821]) post(front, st.metal, r * s, y, 0.42, 0.16, 0.081, 'metal');
    }
    venuePrint(k, front, galleryArtwork(k, 'portrait', s + 1), 5.194 * s, 3.921, 0.388, 1.44, 1.827, st.metal);
  }
}

function gersteinFrieze(k, front, st) {
  const { group, box, panel } = k;
  const frontY = 3.188;
  for (const side of [-1, 1]) {
    const wall = group(k.root, side * 6.639, 0, -8.23, (-side * Math.PI) / 2);
    box(wall, '#e2d2a3', 0, frontY, 0, 16.347, 1.637, 0.141, null, 'shell');
    for (const y of [2.368, 4.031]) box(wall, st.edge, 0, y, 0.119, 16.347, 0.141, 0.161, null, 'shell');
    for (let j = -5; j <= 5; j++) {
      const x = j * 1.383;
      venuePrint(
        k,
        wall,
        galleryArtwork(k, 'portrait', (j + 7 + side) % 6),
        x,
        frontY,
        0.111,
        0.871,
        1.153,
        st.wood,
      );
    }
    for (const t of [-6.59, -1.61, 1.61, 6.59]) {
      box(wall, st.edge, t, 2.29, 0.058, 0.267, 4.541, 0.428);
      for (const y of [0.165, 4.004, 4.25]) box(wall, st.wood, t, y, 0.101, 0.394, 0.127, 0.462);
    }
  }
  box(front, '#e6d2a3', 0, frontY, 0.203, 13.127, 1.577, 0.232, null, 'shell');
  for (let j = -5; j <= 5; j++) {
    if (!j) continue;
    venuePrint(k, front, galleryArtwork(k, 'portrait', (j + 6) % 6), j * 1.17, frontY, 0.366, 0.797, 1.05, st.wood);
  }
  for (const y of [2.342, 4.008]) box(front, st.edge, 0, y, 0.303, 13.23, 0.105, 0.195, null, 'shell');
}

// Central laylight and pale blue radial ceiling, shared between the two
// views into Convocation Hall. Shallow frustums preserve the dome profile.
function convocationCeiling(k, w, h, d) {
  const { post, ring, group, root, beam, box } = k;
  const dome = group(root, 0, h - 0.118, -d * 0.498);
  const tau = 2 * Math.PI,
    radius = w * 0.472;
  const at = (fraction, theta) => [
    radius * fraction * Math.cos(theta),
    -2.32 * fraction * fraction - 0.061,
    radius * fraction * Math.sin(theta),
  ];
  for (let j = 1; j <= 7; j++) {
    const a = j / 7,
      b = (j - 1) / 7;
    const drop = 2.32 * (a * a - b * b);
    const cone = k.object(
      dome,
      new THREE.CylinderGeometry(radius * b, radius * a, drop, 64, 1, true),
      new THREE.MeshLambertMaterial({ color: j < 5 ? '#719eba' : '#d9dbce', side: THREE.DoubleSide }),
      0,
      -2.32 * a * a + drop / 2,
      0,
    );
    cone.receiveShadow = true;
    ring(
      dome,
      j < 5 ? '#c7d9de' : '#ceb58a',
      0,
      -2.32 * a * a - 0.068,
      0,
      radius * a,
      j === 7 ? 0.136 : 0.054,
      undefined,
      'shell',
    );
    for (let i = 0; i < 32; i++) {
      const t = (tau * i) / 32;
      beam(dome, j < 5 ? '#d5e2e6' : '#e9d9ae', at(a, t), at(b, t), 0.088, 0.103, 'shell');
      if (j === 5) {
        const [x, y, z] = at(0.645, t + tau / 64);
        box(dome, '#fff8d6', x, y - 0.116, z, 0.411, 0.07, 0.504, [0, -t, 0], 'lit');
      }
    }
  }
  post(dome, '#f7ebbd', 0, -0.229, 0, radius * 0.133, 0.158, 'lit', 1, 48);
  ring(dome, '#b1986e', 0, -0.239, 0, radius * 0.139, 0.06, undefined, 'shell');
}
function convocationOrgan(k, g, w, wood, edge, brass) {
  const { box, post, ring } = k,
    pi = Math.PI;
  // Five projecting ranks between the recessed fields of smaller pipes.
  const back = '#3e251d',
    light = '#a6794b';
  const span = w * 0.81,
    high = 6.521;
  box(g, back, 0, 4.116, -1.446, span, 6.421, 0.386, null, 'shell');
  for (const sign of [-1, 1]) {
    const x = sign * (span * 0.5 + 0.244);
    post(g, '#efd9ab', x, 0.47, -1.434, 0.381, high + 0.26, 'shell', 1, 24);
    for (let j = 0; j < 28; j++) {
      const point = (t) => [
        sign * Math.cos((t * pi) / 56) * (span * 0.5 + 0.218),
        6.919 + Math.sin((t * pi) / 56) * 1.021,
        -1.15,
      ];
      k.beam(g, '#e8d5ae', point(j), point(j + 1), 0.353, 0.578, 'shell');
    }
  }
  for (let j = -32; j <= 32; j++) {
    const x = (j * span) / 66;
    const h = 3.643 + 1.521 * (1 - Math.abs(j) / 34) + 0.581 * Math.cos((j * pi) / 8);
    const timber = j % 3 ? '#98633c' : '#7d4d35';
    post(g, timber, x, 2.039, -1.112, 0.071, h, 'metal');
    box(g, '#392b20', x, 2.791, -1.036, 0.087, 0.136, 0.023);
    post(g, brass, x, 2.449, -1.112, 0.077, 0.089, 'metal');
  }
  for (let i = -2; i <= 2; i++) {
    const x = span * i * 0.201,
      h = 5.298 - 0.521 * Math.abs(i);
    for (let j = -3; j <= 3; j++) {
      const z = -0.451 - 0.044 * j * j;
      const a = x + j * 0.188;
      post(g, light, a, 2.311, z, 0.113, h - 0.078 * Math.abs(j), 'metal', 1, 16);
      post(g, brass, a, 2.571, z, 0.126, 0.279, 'metal');
      box(g, back, a, 3.027, z + 0.111, 0.155, 0.179, 0.016);
    }
    for (const [y, r, col] of [
      [1.841, 0.49, edge],
      [1.967, 0.576, wood],
      [2.121, 0.672, edge],
      [2.283, 0.758, wood],
      [2.371, 0.779, brass],
    ]) {
      post(g, col, x, y, -0.949, r, 0.153, 'shell', 1.051, 20);
    }
    for (const s of [-1, 1]) {
      const u = x + s * 0.795;
      post(g, wood, u, 1.655, -0.926, 0.123, 5.071);
      for (const y of [2.264, 6.654]) post(g, brass, u, y, -0.926, 0.158, 0.141, 'metal');
    }
  }
  for (const s of [-1, 1])
    for (let j = 0; j < 16; j++) {
      const x = s * (2.266 + j * 0.226);
      box(g, j % 2 ? '#174d87' : '#173762', x, 1.07, -0.517, 0.233, 1.177, 0.123);
    }
  box(g, wood, 0, 1.72, -0.842, span + 0.614, 0.26, 0.564);
  box(g, brass, 0, 1.589, -0.566, span + 0.63, 0.064, 0.12);
  ring(g, brass, 0, 1.764, -0.164, 0.289, 0.041, [0, 0, 0]);
}

function recitalShell(k, g, w) {
  const { box, group, post } = k,
    cream = '#ded1b5',
    side = '#71533b',
    ink = '#27262a';
  for (let j = -7; j <= 7; j++) {
    const a = j * 0.051,
      x = (j * w) / 15;
    box(g, cream, x, 2.526, -1.893 + 0.014 * j * j, w / 15 + 0.047, 4.192, 0.132, [0, -a, 0], 'shell');
    box(g, '#635b51', x, 4.631, -1.897 + 0.014 * j * j, w / 15 + 0.047, 0.047, 0.171, [0, -a, 0], 'shell');
    if (Math.abs(j) <= 4) {
      box(g, '#897966', x, 4.942, -1.937, w / 15 + 0.023, 0.593, 0.151, null, 'shell');
    }
  }
  box(g, side, 0, 2.131, -1.731, 2.168, 1.832, 0.187);
  for (let j = -5; j <= 5; j++) box(g, '#9b7558', j * 0.193, 2.103, -1.596, 0.161, 1.793, 0.116);
  grandPipes(k, group(g, -4.798, 2.926, -0.798, 0.205), 3.023, 3.854, '#654229');
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 3.497;
    box(
      g,
      cream,
      x,
      6.14 - Math.abs(j - 1) * 0.286,
      0.161,
      3.622,
      0.196,
      3.629,
      [0.141, 0, (1 - j) * 0.183],
      'shell',
    );
  }
  box(g, ink, 0, 5.797, 2.092, 11.791, 0.084, 0.101);
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.874;
    post(g, ink, x, 5.354, 2.092, 0.127, 0.439, 'shell', 1.283, 16);
    post(g, '#fff5d8', x, 5.333, 2.092, 0.102, 0.026, 'lit');
  }
}
