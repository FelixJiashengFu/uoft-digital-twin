// Architectural cues for the *game's* portals. The survey geometry and the
// overview map remain intact. Each door faces local +Z from its threshold.
function arcStones(art, node, x, y, z, r, thickness, depth, colours, segments = 19) {
  for (let j = 0; j < segments; j++) {
    const a = ((j + 0.5) * Math.PI) / segments;
    art.box(
      node,
      colours[j % colours.length],
      x + Math.cos(a) * r,
      y + Math.sin(a) * r,
      z,
      thickness,
      (Math.PI * (r + thickness * 0.38)) / segments,
      depth,
      false,
      [0, 0, a],
    );
  }
}
function campusFront(art, node, b) {
  const { box, group, sign, plaque } = art;
  const panel = (...args) => box(node, ...args);
  const brass = '#e6bb7e',
    dark = '#192d36',
    white = '#e6e1cf',
    metal = '#435660';
  const stone = ['#c8ae8a', '#dec49b', '#d2ae82', '#bda07f'];
  const addresses = {
    LM: '80 ST. GEORGE ST',
    BA: '40 ST. GEORGE ST',
    SS: '100 ST. GEORGE ST',
    MP: '60 ST. GEORGE ST',
    UC: '15 KING’S COLLEGE CIR',
    MY: '55 ST. GEORGE ST',
    ES: '33 WILLCOCKS ST',
    GB: '35 ST. GEORGE ST',
    SF: '10 KING’S COLLEGE RD',
    CH: '31 KING’S COLLEGE CIR',
  };
  const old = ['UC', 'CH', 'SF', 'HH', 'TC', 'KX', 'VC', 'SM'].includes(b.code);
  const glazed = ['LM', 'BA', 'MY', 'MP'].includes(b.code);
  const deck = { UC: 11, CH: 7, SF: 8, BA: 6 }[b.code] || 5;
  for (let row = 0; row < deck; row++) {
    for (let i = -2; i <= 2; i++) {
      panel((row + i) % 2 ? '#c9c2b4' : '#d1ccbf', i * 0.74, -0.015, row * 0.828 + 0.414, 0.728, 0.057, 0.813);
    }
    for (const s of [-1, 1]) {
      panel(old ? '#906f4f' : '#5d7881', s * 1.94, -0.022, row * 0.828 + 0.414, 0.168, 0.071, 0.817);
      if (row % 2) panel('#fff3d1', s * 1.94, 0.021, row * 0.828 + 0.414, 0.095, 0.012, 0.241, true);
    }
  }
  // Yellow accessible tactile warning strip cleanly forward of the doorway threshold mat,
  // plus flanking limestone entrance planters (set forward so they never clip heritage columns!).
  panel('#deb639', 0, 0.022, 1.68, 3.45, 0.014, 0.24);
  const shrubGeo = art.own(new THREE.IcosahedronGeometry(0.24, 1));
  const shrubMats = ['#386b47', '#4a7f4e', '#2d5c42', '#5c8f52'].map((c) =>
    art.own(new THREE.MeshLambertMaterial({ color: c, flatShading: true })),
  );
  for (const s of [-1, 1]) {
    const px = s * (old ? 3.52 : 3.22);
    const pz = old ? 1.18 : 0.96;
    panel(old ? '#c9baa0' : '#aeb5b8', px, 0.34, pz, 0.86, 0.68, 0.78);
    panel(old ? '#dfd4be' : '#cfd5d8', px, 0.71, pz, 0.94, 0.08, 0.86);
    panel('#483930', px, 0.75, pz, 0.74, 0.05, 0.66);
    // Layered organic rounded foliage dome instead of blocky cubes.
    for (let j = 0; j < 5; j++) {
      const a = j * 1.57 + s * 0.4;
      const r = j === 0 ? 0 : 0.19;
      const m = new THREE.Mesh(shrubGeo, shrubMats[j % 4]);
      m.position.set(px + Math.cos(a) * r, j === 0 ? 1.02 : 0.92, pz + Math.sin(a) * r * 0.82);
      m.scale.setScalar(j === 0 ? 1.18 : 0.82);
      node.add(m);
    }
  }
  // Engraved U of T street-address plaque mounted cleanly on the entrance canopy front fascia
  // (100% clear of columns, lanterns, and windows on all 10 buildings!).
  if (addresses[b.code]) {
    panel(brass, 0, 3.7, 1.815, 2.38, 0.27, 0.04);
    sign(
      node,
      0,
      3.7,
      1.845,
      2.3,
      0.22,
      plaque(addresses[b.code] + '   ·   ' + b.code, null, '#142a40', '#f6e7c5'),
      0,
      448,
    );
  }
  // Freestanding illuminated Campus Notice Pedestal cleanly clear of planters, windows & columns!
  {
    const nx = old ? -4.85 : -4.55;
    const nz = old ? 1.45 : 1.28;
    panel(old ? '#382a22' : dark, nx - 0.56, 0.88, nz, 0.09, 1.76, 0.09);
    panel(old ? '#382a22' : dark, nx + 0.56, 0.88, nz, 0.09, 1.76, 0.09);
    panel(old ? '#5f4331' : dark, nx, 1.56, nz, 1.3, 1.06, 0.12);
    panel(brass, nx, 2.11, nz, 1.36, 0.05, 0.16);
    panel('#fff3cf', nx, 2.04, nz + 0.07, 1.18, 0.04, 0.05, true);
    sign(
      node,
      nx,
      1.55,
      nz + 0.072,
      1.18,
      0.92,
      (c, w, h) => {
        c.fillStyle = '#ede7d8';
        c.fillRect(0, 0, w, h);
        c.fillStyle = b.colour;
        c.fillRect(0, 0, w, h * 0.17);
        c.fillStyle = '#fff';
        c.font = 'bold 26px system-ui';
        c.textAlign = 'left';
        c.textBaseline = 'middle';
        c.fillText(b.code + '  NOTICE BOARD', 18, h * 0.09);
        const cards = [
          [18, 62, 130, 140, '#ffffff', b.colour, 'SEMINAR'],
          [162, 62, 130, 140, '#fff7e2', '#c85a32', 'CLUB FAIR'],
          [306, 62, 130, 140, '#eef5fb', '#1d568c', 'TUTORIALS'],
          [18, 216, 200, 118, '#f7f9f2', '#266d50', 'CAMPUS WALK'],
          [232, 216, 204, 118, '#fcf2f5', '#7c2b48', 'HOURS 07-22'],
        ];
        for (const [x, y, cw, ch, bg, bar, txt] of cards) {
          c.fillStyle = bg;
          c.fillRect(x, y, cw, ch);
          c.fillStyle = bar;
          c.fillRect(x, y, cw, 24);
          c.fillStyle = '#fff';
          c.font = 'bold 14px system-ui';
          c.fillText(txt, x + 8, y + 12);
          c.fillStyle = '#9aa6b0';
          for (let ly = y + 38; ly < y + ch - 14; ly += 16) c.fillRect(x + 10, ly, cw * (0.55 + ((ly * 7) % 30) / 100), 5);
        }
      },
      0,
      456,
    );
  }
  function lantern(x, y, h) {
    panel(dark, x, y, 0.47, 0.4, h + 0.15, 0.21);
    panel('#ffdeb1', x, y, 0.62, 0.293, h, 0.19, true);
    for (const s of [-1, 1]) {
      panel(brass, x + s * 0.141, y, 0.714, 0.022, h, 0.053);
      panel(dark, x, y + s * 0.49 * h, 0.572, 0.394, 0.073, 0.38);
    }
  }
  if (old) {
    const uc = b.code === 'UC',
      conv = b.code === 'CH';
    const stoneBase = uc ? '#a48161' : conv ? '#d4c8a4' : '#c08059';
    const [left, right] = uc ? [-9.34, 3.22] : conv ? [-2.59, 11.78] : [-6.76, 2.28];
    const centre = (left + right) / 2;
    const width = right - left;
    panel(stoneBase, centre, 5.44, 0.055, width, 10.9, 0.175);
    const rows = uc ? 29 : 23;
    const h = 10.76 / rows;
    for (let j = 0; j < rows; j++) {
      const y = h * (j + 0.5);
      for (let x = left + (j % 2 ? -0.622 : 0), k = 0; x < right; x += 1.33, k++) {
        const w = Math.min(x + 1.33, right) - Math.max(x, left);
        if (w <= 0.03) continue;
        const mid = Math.max(x, left) + w / 2;
        if (y < 3.5 && Math.abs(mid) < 1.65) continue;
        panel(
          uc
            ? stone[(j * 17 + k * 3 + Math.floor(k / 3)) % 4]
            : conv
              ? ['#d7c9ab', '#dfd3b9', '#ddd1b8'][(j + k) % 3]
              : ['#bb7859', '#b3654f', '#bb7059'][(j + k) % 3],
          mid,
          y,
          0.143,
          w - 0.018,
          h - 0.021,
          0.054,
        );
      }
    }
    function windowAt(x, y, w, h) {
      panel('#614432', x, y, 0.191, w + 0.22, h + 0.19, 0.095);
      panel(dark, x, y, 0.241, w, h, 0.061);
      panel('#47616a', x, y + 0.13, 0.285, w - 0.14, h * 0.67, 0.023);
      for (let j = -1; j <= 1; j++) panel('#d8c6ad', x + j * w * 0.243, y, 0.324, 0.049, h, 0.084);
      for (let j = -1; j <= 1; j++) panel('#b89972', x, y + j * h * 0.427, 0.321, w + 0.15, 0.079, 0.122);
      panel(white, x, y - h * 0.52, 0.298, w + 0.48, 0.187, 0.397);
      arcStones(art, node, x, y + 0.48 * h, 0.307, (w + 0.13) / 2, 0.219, 0.22, [stone[1], white, stone[2]], 13);
    }
    if (uc || b.code === 'SF') {
      for (const x of uc ? [-7.99, -5.51] : [-5.27]) for (const y of [2.306, 7.114]) windowAt(x, y, 1.48, 2.487);
      arcStones(art, node, 0, 3.02, 0.328, 2.79, 0.61, 0.537, stone, 27);
      arcStones(art, node, 0, 3.02, 0.66, 2.441, 0.155, 0.244, ['#f0d5ac', '#cfb18a'], 23);
      panel('#463229', 0, 4.076, 0.25, 3.6, 0.908, 0.065);
      panel('#573928', 0, 4.65, 0.25, 2.58, 0.556, 0.065);
      for (const x of [-1.32, -0.88, -0.44, 0, 0.44, 0.88, 1.32]) {
        panel('#b79067', x, 4.346 - Math.abs(x) * 0.2, 0.33, 0.059, 1.3 - Math.abs(x) * 0.392, 0.17);
      }
      for (const x of [-1.22, 1.22]) windowAt(x, 7.761, 1.38, 2.389);
    } else {
      for (const x of [4.18, 7.09, 9.88]) for (const y of [2.6, 7.335]) windowAt(x, y, 1.62, 2.522);
      for (const x of [-1.31, 1.31]) windowAt(x, 7.335, 1.44, 2.562);
    }
    for (const y of [5.897, 9.968, 10.51]) {
      panel('#d7bb97', centre, y, 0.279, width + 0.253, 0.257, 0.403);
      panel('#876343', centre, y - 0.166, 0.268, width + 0.246, 0.048, 0.271);
      panel(white, centre, y + 0.19, 0.298, width + 0.44, 0.142, 0.614);
    }
    for (const x of conv ? [-2.47, 2.57, 5.64, 8.59, 11.52] : [-2.58, 2.58]) {
      const r = conv ? 0.3 : 0.246;
      const H = conv ? 9.89 : 3.26;
      panel('#eed9b5', x, H / 2, 0.53, r * 2, H, 0.635);
      for (let k = -2; k <= 2; k++)
        panel(k % 2 ? '#ac9073' : white, x + k * r * 0.349, H / 2, 0.865, 0.047, H - 0.499, 0.062);
      for (const h of [0.2, 0.5, H - 0.56, H - 0.376, H - 0.135]) {
        panel(h > 0.5 ? white : stone[1], x, h, 0.581, r * 2.97, h === 0.2 ? 0.394 : 0.176, 0.986);
      }
      if (conv)
        for (const sx of [-1, 1]) {
          arcStones(art, node, x + sx * 0.323, H - 0.354, 1.07, 0.138, 0.12, 0.17, [stone[3], stone[2]], 7);
        }
    }
    for (const x of [-1.859, 1.859]) lantern(x, 2.15, 0.681);
    return;
  }
  // Keep added portals compact on angled and recessed footprint segments.
  if (b.venueOnly) {
    for (const s of [-1, 1]) {
      panel(metal, s * 2.75, 2.18, 0.12, 0.31, 4.36, 0.29);
      panel(b.colour, s * 2.75, 2.28, 0.285, 0.26, 3.86, 0.064);
      panel(white, s * 2.75, 3.94, 0.351, 0.145, 0.44, 0.045, true);
    }
    panel(metal, 0, 4.287, 0.168, 5.87, 0.382, 0.351);
    return;
  }
  const H = { SS: 7.07, LM: 13.92, BA: 10.69, MY: 14.1, MP: 14, ES: 10.55, GB: 10.35 }[b.code] || 10.7;
  const [left, right] = { LM: [-8.97, 17.834], MP: [-14.47, 7.91], ES: [-2.82, 14.01], BA: [-2.14, 12.23] }[
    b.code
  ] || [-12.16, 12.16];
  const w = right - left,
    mid = (left + right) * 0.5;
  const span = glazed ? 1.62 : 2.369;
  const n = Math.ceil(w / span),
    dx = w / n;
  panel(glazed ? metal : '#b29e87', mid, H / 2, 0.055, w, H, 0.11);
  const levels = Math.round(H / 3.5),
    dh = H / levels;
  for (let i = 0; i < levels; i++) {
    const y = (i + 0.5) * dh;
    for (let j = 0; j < n; j++) {
      const x = left + (j + 0.5) * dx;
      if (!i && Math.abs(x) < 2.17) continue;
      const h = glazed ? dh * 0.85 : dh * 0.65;
      panel(glazed ? '#253f4c' : '#695f57', x, y, 0.118, dx - 0.071, h + 0.132, 0.066);
      panel(['#506c7b', '#466171', '#57798a', '#4d6c80'][(i + j) % 4], x, y, 0.17, dx - 0.136, h, 0.041);
      panel('#91a7af', x, y + h * 0.3, 0.198, dx - 0.142, h * 0.395, 0.018);
      panel('#6e8b93', x, y - h * 0.352, 0.199, dx - 0.14, h * 0.264, 0.015);
      for (const k of [-1, 1]) panel(glazed ? dark : white, x + k * dx * 0.466, y, 0.22, 0.072, dh, 0.121);
      panel(glazed ? metal : white, x, y + h * 0.132, 0.208, dx, 0.078, 0.107);
      if (i > 0 && (j + 2 * i) % 7 === 2) panel('#ffe5ae', x, y + h * 0.411, 0.23, dx * 0.706, 0.034, 0.07, true);
    }
    if (i) panel(glazed ? metal : stone[1], mid, y - dh * 0.5, 0.191, w, 0.251, 0.337);
  }
  panel(metal, mid, H - 0.108, 0.262, w + 0.26, 0.197, 0.551);
  panel('#cac2ae', mid, 0.282, 0.162, w, 0.564, 0.26);
  for (const s of [-1, 1]) {
    const x = s * 2.789;
    if (x < left || x > right) continue;
    panel(metal, x, 2.02, 0.25, 0.61, 4.07, 0.34);
    lantern(x, 2.1, 1.262);
  }
  // Vertical wayfinding blade above the canopy, visible from the paths.
  const x = b.code === 'MP' ? 5.8 : 6.1;
  const g = group(x, 0, 0.36, 0, node);
  box(g, metal, 0, 3.42, 0, 2.14, 5.32, 0.227);
  sign(
    g,
    0,
    3.42,
    0.126,
    2.03,
    5.15,
    (c, w, h) => {
      c.fillStyle = b.colour;
      c.fillRect(0, 0, w, h);
      c.textAlign = 'center';
      c.fillStyle = '#fff';
      c.font = 'bold 154px system-ui';
      c.fillText(b.code, w * 0.5, h * 0.268, w * 0.84);
      c.font = '600 34px system-ui';
      c.fillStyle = b.ink;
      c.fillText(b.field.toUpperCase(), w * 0.5, h * 0.351, w * 0.82);
      c.strokeStyle = b.ink;
      c.lineWidth = 5;
      c.globalAlpha = 0.78;
      for (let j = 0; j < 8; j++) {
        c.beginPath();
        c.ellipse(w * 0.5, h * 0.748, 149, 68, j * 0.3927, 0, 2 * Math.PI);
        c.stroke();
      }
      c.fillStyle = brass;
      c.fillRect(0, h * 0.954, w, h * 0.046);
    },
    0,
    330,
  );
  if (b.code === 'LM')
    sign(node, 0, 4.718, 0.361, 5.407, 0.997, plaque('CHEMISTRY', 'LASH MILLER  /  LM', b.colour));
}

// The same school emblem appears on the atrium, projector and wayfinding
// banners. The forms are original pictograms shared with the passport.
function facultyMark(c, b, x, y, r, colour) {
  c.save();
  c.translate(x, y);
  c.scale(r / 25, r / 25);
  c.lineWidth = 2.3;
  c.strokeStyle = colour;
  c.lineJoin = c.lineCap = 'round';
  if (b.venueOnly) {
    const symbols = { RL: 'SS2102', SM: 'SS2102', RB: 'SS2102', PR: 'SS2102', HH: 'UC179', TC: 'UC179',
      KX: 'UC179', VC: 'UC179', LW: 'CHHALL', EJ: 'CHHALL', BT: 'CHHALL', PB: 'LM162', IN: 'BA1130' };
    c.stroke(new Path2D(seals[symbols[b.code] || 'GB304']));
  } else if (b.code === 'MP') {
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.ellipse(0, 0, 23, 8, (i * Math.PI) / 3, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = '#efad47';
    c.beginPath();
    c.arc(0, 0, 3.2, 0, Math.PI * 2);
    c.fill();
  } else if (b.code === 'ES') {
    c.beginPath();
    c.arc(0, 0, 22, 0, Math.PI * 2);
    c.stroke();
    for (const d of [10, 18]) {
      c.beginPath();
      c.ellipse(0, 0, d, 22, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.stroke(new Path2D('M-22 0h44M-19 10h38M-19-10h38'));
  } else {
    const key =
      { UC: 'UC179', LM: 'LM162', BA: 'BA1130', SS: 'SS2102', CH: 'CHHALL', SF: 'CIRCLE' }[b.code] || 'GB304';
    c.stroke(new Path2D(seals[key]));
  }
  c.restore();
}
function facultyHall(art, b, plan, shell) {
  const { box, group, sign, plaque, own } = art;
  const gilt = '#c89654',
    walnut = '#775036',
    oak = '#b77f51',
    beam = '#344b54',
    ivory = '#f1dbb1';
  const classic = ['UC', 'CH', 'SF', 'HH', 'TC', 'KX', 'VC', 'SM'].includes(b.code),
    science = ['LM', 'MP', 'ES'].includes(b.code);
  const bone = ['#d5bb92', '#efd2a6', '#d3ab82'];
  function cylinder(node, a, z, width, material) {
    const path = z.clone().sub(a);
    const mesh = new THREE.Mesh(stick, material);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), path.clone().normalize());
    mesh.scale.set(width, path.length(), width);
    mesh.position.addVectors(a, z).multiplyScalar(0.5);
    node.add(mesh);
  }
  const stick = own(new THREE.CylinderGeometry(1, 1, 1, 8));
  const sphere = own(new THREE.SphereGeometry(1, 18, 12));
  const mat = (c) => own(new THREE.MeshStandardMaterial({ color: c, roughness: 0.49 }));
  const steel = mat('#8498a4'),
    lacquer = mat(b.colour),
    bright = mat('#f6d477'),
    light = mat('#fff7e0');
  const gallery = group(2.272, 3.676, 1.791);
  gallery.scale.setScalar(0.9);
  const dot = (p, r, m) => {
    const mesh = new THREE.Mesh(sphere, m);
    mesh.position.copy(p);
    mesh.scale.setScalar(r);
    gallery.add(mesh);
  };
  const v = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  function suspend(p, r = 0.011) {
    cylinder(gallery, p, v(p.x, 1.075, p.z), r, steel);
  }
  const hasMobile = venueMobile(art, gallery, b, v, dot, suspend, { steel, bright, light, lacquer });
  if (hasMobile) {
    gallery.rotation.y = 0.31;
  } else if (b.code === 'LM') {
    // A ball-and-stick mobile over the centre of the lobby.
    const atom = (i, r) =>
      v(
        r * Math.cos((i * Math.PI) / 3),
        r * 0.54 * Math.sin((i * Math.PI) / 3),
        r * 0.79 * Math.sin((i * Math.PI) / 3),
      );
    for (let i = 0; i < 6; i++) {
      const a = atom(i, 0.927),
        end = atom(i, 1.491);
      dot(a, 0.168, lacquer);
      dot(end, 0.117, light);
      cylinder(gallery, a, end, 0.037, steel);
      cylinder(gallery, a, atom(i + 1, 0.927), 0.042, steel);
      if (i % 2 === 0) {
        suspend(a);
        cylinder(gallery, atom(i, 0.729), atom(i + 1, 0.729), 0.027, bright);
      }
    }
  } else if (b.code === 'MP') {
    const ring = own(new THREE.TorusGeometry(0.848, 0.021, 8, 64));
    for (let i = 0; i < 3; i++) {
      const arc = new THREE.Mesh(ring, i === 1 ? bright : steel);
      arc.scale.y = 0.388;
      arc.rotation.set(0.45, i * 0.924, 0);
      gallery.add(arc);
    }
    dot(v(0, 0), 0.23, lacquer);
    suspend(v(0, 0));
    dot(v(0.848, 0), 0.1, bright);
  } else if (classic) {
    const brass = mat(gilt);
    const lightRing = new THREE.Mesh(own(new THREE.TorusGeometry(0.915, 0.039, 8, 40)), brass);
    lightRing.rotation.x = Math.PI / 2;
    gallery.add(lightRing);
    for (let j = 0; j < 10; j++) {
      const t = (j * Math.PI) / 5,
        pt = v(Math.cos(t) * 0.915, 0, Math.sin(t) * 0.915);
      dot(pt, 0.1, light);
      if (!(j % 2)) cylinder(gallery, pt, v(0, 1.075, 0), 0.012, brass);
    }
    for (const s of [-1, 1])
      for (const x of [2.78, 6.97]) {
        const post = group(s * x, 0, 0.199);
        box(post, walnut, 0, 2.06, 0, 0.221, 4.12, 0.207);
        box(post, gilt, 0, 3.62, 0, 0.318, 0.087, 0.315);
        box(post, gilt, 0, 0.649, 0, 0.308, 0.071, 0.312);
      }
    for (let j = 0; j < 3; j++) {
      const cross = group(0, 0, -1.15 - 1.88 * j);
      box(cross, walnut, 0, 4.368, 0, 5.68, 0.16, 0.336);
      for (const s of [-1, 1]) {
        box(cross, oak, s * 2.816, 2.05, 0, 0.212, 4.109, 0.316);
        box(cross, oak, s * 2.42, 3.933, 0, 0.18, 1.22, 0.278, false, [0, 0, s * 0.813]);
      }
    }
  } else {
    const pts = Array.from({ length: 8 }, (_, j) =>
      v(j & 1 ? 0.62 : -0.62, j & 2 ? 0.505 : -0.505, j & 4 ? 0.55 : -0.55),
    );
    for (let j = 0; j < 8; j++) {
      dot(pts[j], 0.102, j % 2 ? bright : lacquer);
      if (j & 2) suspend(pts[j]);
      for (const bit of [1, 2, 4]) if (!(j & bit)) cylinder(gallery, pts[j], pts[j | bit], 0.033, steel);
    }
    gallery.rotation.y = 0.615;
  }
  // The main hall has recessed exhibits in the uninterrupted stretches of
  // wall. Keep these shallow so the collision-free route and doorways match.
  for (const s of [-1, 1])
    for (let z = -3.12; z > -plan.north + 1.4; z -= 16) {
      if (plan.axial) continue;
      const display = group(2.822 * s, 0, z, (-s * Math.PI) / 2);
      box(display, classic ? walnut : beam, 0, 2.285, 0, 3.07, 1.971, 0.102);
      box(display, b.colour, 0, 2.282, 0.055, 2.926, 1.841, 0.022);
      box(display, '#fff5d2', 0, 3.301, 0.06, 2.773, 0.057, 0.137, true);
      if (classic) {
        for (let j = 0; j < 26; j++) {
          const h = 0.456 + ((j * 7) % 13) * 0.017;
          for (let row = 0; row < 2; row++) {
            box(
              display,
              ['#90383d', '#1b5249', oak, '#235072', '#f2c67a'][(j + row) % 5],
              -1.338 + j * 0.107,
              1.481 + h / 2 + row * 0.846,
              0.117,
              0.097,
              h,
              0.12,
            );
            box(display, ivory, -1.338 + j * 0.107, 1.662 + row * 0.846, 0.19, 0.079, 0.027, 0.013);
          }
        }
        for (const y of [1.437, 2.287]) box(display, oak, 0, y, 0.125, 2.82, 0.073, 0.166);
      } else {
        sign(
          display,
          0,
          2.294,
          0.081,
          2.787,
          1.699,
          (c, w, h) => {
            c.fillStyle = b.colour;
            c.fillRect(0, 0, w, h);
            c.fillStyle = b.ink;
            c.font = 'bold 29px system-ui';
            c.fillText(b.field.toUpperCase(), 26, 56, w - 50);
            if (b.code === 'LM') {
              const palette = ['#f3c986', '#bce5d3', '#fbefe0', '#ef9c83'];
              const rows = ['H                He', 'Li Be B C N O F Ne', 'Na Mg Al Si P S Cl Ar'];
              const cells = rows.map((r, i) => (i ? r.split(' ') : ['H', '', '', '', '', '', '', 'He']));
              for (let j = 0; j < 3; j++)
                for (let k = 0; k < 8; k++) {
                  const name = cells[j][k];
                  if (!name) continue;
                  const x = 25 + k * 58,
                    y = 91 + j * 61;
                  c.fillStyle = palette[(k + (j === 0 ? 1 : 0)) % 4];
                  c.fillRect(x, y, 53, 56);
                  c.textAlign = 'center';
                  c.font = 'bold 24px system-ui';
                  c.fillStyle = b.colour;
                  c.fillText(name, x + 26, y + 37);
                }
            } else if (science) {
              c.strokeStyle = b.ink;
              c.lineWidth = 4;
              for (let i = 0; i < 4; i++) {
                c.beginPath();
                for (let j = 0; j < 452; j++) c.lineTo(30 + j, 182 + 63 * Math.sin(j * 0.03 + i * 0.652));
                c.stroke();
                c.globalAlpha *= 0.7;
              }
            } else {
              for (let j = 0; j < 13; j++) {
                const top = ((j * 17) % 138) + 85;
                c.fillStyle = ['#f4be6a', b.ink, '#b2dee6'][j % 3];
                c.fillRect(26 + j * 36, top, 27, 270 - top);
              }
            }
          },
          0,
          512,
        );
      }
    }
  // Department banners in the back corners leave the passage clear.
  for (const s of [-1, 1]) {
    const banner = group(s * 2.63, 0, 6.76, Math.PI - s * 0.29);
    box(banner, classic ? gilt : beam, 0, 4.279, 0, 1.014, 0.06, 0.065);
    sign(
      banner,
      0,
      3.37,
      0,
      0.932,
      1.79,
      (c, w, h) => {
        c.fillStyle = b.colour;
        c.fillRect(0, 0, w, h);
        c.fillStyle = b.ink;
        c.fillRect(0, h - 21, w, 21);
        facultyMark(c, b, w / 2, h * 0.379, w * 0.302, b.ink);
        c.fillStyle = 'white';
        c.font = 'bold 72px system-ui';
        c.textAlign = 'center';
        c.fillText(b.code, w / 2, h * 0.79, w * 0.82);
      },
      0,
      228,
    );
  }
  if (classic && plan.axial) arcStones(art, shell, 0, 1.788, -4.536, 2.548, 0.254, 0.467, bone, 27);

  // Elkay-style hydration & water bottle refill station on the west lobby wall (flush, clear of bench & door).
  {
    const hydro = group(-7.37, 0, 8.58, Math.PI / 2);
    box(hydro, '#8b99a2', 0, 1.18, 0, 0.68, 1.32, 0.16);
    box(hydro, '#c5d0d6', 0, 1.48, 0.06, 0.56, 0.56, 0.08);
    box(hydro, '#1e303c', 0, 1.48, 0.09, 0.4, 0.42, 0.04);
    // Glowing green "bottles saved" LED counter + nozzle + stainless basin.
    box(hydro, '#30b572', 0, 1.71, 0.11, 0.24, 0.07, 0.02, true);
    box(hydro, '#d5dee2', 0, 1.62, 0.12, 0.05, 0.07, 0.06);
    box(hydro, '#b4c0c6', 0, 0.94, 0.13, 0.62, 0.14, 0.28);
    box(hydro, '#5e6d76', 0, 1.02, 0.16, 0.46, 0.02, 0.18);
    sign(hydro, 0, 2.02, 0.06, 0.72, 0.24, plaque('REFILL STATION', 'HYDRATION', '#145a52'), 0, 224);
  }
  // Campus student bulletin board with pinned club flyers on the east lobby wall.
  {
    const pin = group(7.37, 0, 8.58, -Math.PI / 2);
    box(pin, classic ? walnut : beam, 0, 1.78, 0, 1.56, 1.14, 0.08);
    sign(
      pin,
      0,
      1.78,
      0.052,
      1.44,
      1.02,
      (c, w, h) => {
        c.fillStyle = '#c59c6c';
        c.fillRect(0, 0, w, h);
        const flyers = [
          [22, 22, 118, 134, '#fff8e8', '#15447a', 'CHESS CLUB'],
          [156, 18, 126, 142, '#f0fbf6', '#0e6d5b', 'LAB SAFETY'],
          [298, 28, 120, 124, '#fff2f4', '#9e2b4b', 'CONCERT'],
          [34, 174, 146, 116, '#eef4ff', '#2759a8', 'STUDY GROUP'],
          [198, 176, 108, 118, '#fef6e4', '#c96f24', 'COFFEE'],
          [322, 168, 102, 124, '#f5f1ff', '#5c3c94', 'HACKATHON'],
        ];
        for (const [x, y, fw, fh, bg, hd, label] of flyers) {
          c.fillStyle = '#00000022';
          c.fillRect(x + 4, y + 4, fw, fh);
          c.fillStyle = bg;
          c.fillRect(x, y, fw, fh);
          c.fillStyle = hd;
          c.fillRect(x, y, fw, 24);
          c.fillStyle = '#fff';
          c.font = 'bold 13px system-ui';
          c.fillText(label, x + 7, y + 16);
          c.fillStyle = '#8b969e';
          for (let ly = y + 36; ly < y + fh - 12; ly += 15) c.fillRect(x + 8, ly, fw * 0.72, 4);
          c.fillStyle = '#d9382e';
          c.beginPath();
          c.arc(x + fw / 2, y + 6, 4.5, 0, Math.PI * 2);
          c.fill();
        }
      },
      0,
      456,
    );
  }
  // Glowing green overhead EXIT blade sign in the corridor.
  {
    const ex = group(0, 4.18, -plan.north * 0.45);
    box(ex, '#1b2c35', 0, 0.25, 0, 0.78, 0.06, 0.14);
    box(ex, '#156b4d', 0, 0, 0, 0.72, 0.28, 0.08);
    box(ex, '#a8ffd8', 0, 0, 0.044, 0.56, 0.16, 0.012, true);
    box(ex, '#a8ffd8', 0, 0, -0.044, 0.56, 0.16, 0.012, true);
  }
}
function theatreFinish(art, b, node) {
  const { box, group } = art;
  const metal = '#304b59',
    gold = '#cf9b53',
    ivory = '#e9d5ab',
    walnut = '#784230';
  const classic = ['CH', 'UC', 'SF'].includes(b.code),
    science = ['LM', 'MP', 'ES'].includes(b.code);
  if (b.code === 'CH') {
    // A shallow ornamental laylight and a double tier of side galleries.
    const ceiling = group(0, 4.155, -8.25, 0, node);
    const ring = art.own(new THREE.RingGeometry(1.19, 3.28, 56));
    const mesh = new THREE.Mesh(
      ring,
      art.own(new THREE.MeshBasicMaterial({ color: '#83acbe', side: THREE.DoubleSide })),
    );
    mesh.rotation.x = Math.PI / 2;
    ceiling.add(mesh);
    for (let j = 0; j < 28; j++) {
      const t = (j * Math.PI) / 14;
      box(ceiling, gold, Math.cos(t) * 2.25, -0.043, Math.sin(t) * 2.25, 2.226, 0.094, 0.041, false, [0, -t, 0]);
      for (const r of [1.19, 3.28])
        box(ceiling, walnut, Math.cos(t) * r, -0.067, Math.sin(t) * r, 0.106, 0.213, r * 0.236, false, [0, -t, 0]);
    }
  }
  for (const s of [-1, 1]) {
    const wall = group(6.734 * s, 0, -8.25, (-s * Math.PI) / 2, node);
    if (classic) {
      for (let j = 0; j < 5; j++) {
        const x = (j - 2) * 3.087;
        box(wall, walnut, x, 2.398, 0, 2.844, 2.668, 0.139);
        box(wall, b.colour, x, 2.407, 0.085, 2.661, 2.57, 0.092);
        arcStones(art, wall, x, 2.516, 0.18, 1.125, 0.176, 0.142, [ivory, gold], 15);
        box(wall, ivory, x, 2.056, 0.189, 0.087, 1.857, 0.059);
        for (const a of [-1, 1]) {
          box(wall, ivory, x + a * 1.126, 1.809, 0.178, 0.174, 1.482, 0.157);
          box(wall, gold, x + a * 0.54, 2.026, 0.193, 0.042, 1.821, 0.059);
        }
        if (b.code === 'CH')
          for (let j = -4; j <= 4; j++) box(wall, gold, x + j * 0.282, 1.887, 0.344, 0.062, 0.686, 0.078);
      }
      if (b.code === 'CH') {
        for (const y of [1.476, 2.266, 3.743]) box(wall, walnut, 0, y, 0.189, 16.382, 0.109, 0.616);
      }
      box(node, b.colour, s * 5.19, 2.765, -15.96, 3.335, 1.647, 0.127);
      for (const k of [-1, 1]) box(node, gold, s * 5.19 + k * 1.622, 2.766, -15.87, 0.072, 1.75, 0.099);
    } else if (science && b.code==='ES') {
      // A ring motif in chemistry and luminous traces in physics.
      for (let j = -2; j <= 2; j++) {
        const x = j * 2.946;
        const cx = b.code === 'LM' ? 6 : b.code === 'ES' ? 5 : 8;
        for (let k = 0; k < cx; k++) {
          const a = (k * Math.PI * 2) / cx;
          box(
            wall,
            b.colour,
            x + Math.cos(a) * 0.628,
            2.403 + Math.sin(a) * 0.628,
            0.029,
            0.059,
            1.316 * Math.tan(Math.PI / cx),
            0.093,
            false,
            [0, 0, a],
          );
          if (!(k % 2))
            box(
              wall,
              gold,
              x + Math.cos(a) * 0.486,
              2.403 + Math.sin(a) * 0.486,
              0.027,
              0.032,
              0.958 * Math.tan(Math.PI / cx),
              0.048,
              false,
              [0, 0, a],
            );
        }
      }
    } else if(!['LM','MP','BA','SS','GB','MY'].includes(b.code)) {
      for (let j = 0; j < 57; j++) {
        const x = (j - 28) * 0.277,
          h = 1.04 + 1.51 * Math.pow(Math.sin(j * 0.287), 2);
        box(wall, j % 3 === 1 ? metal : b.colour, x, 3.67 - h * 0.5, 0.02, 0.131, h, 0.177);
        if (j % 4 === 0) box(wall, '#d5f5ed', x, 3.742 - h, 0.119, 0.116, 0.062, 0.02, true);
      }
    }
    box(wall, b.colour, 0, 3.567, 0.023, 16.378, 0.067, 0.11);
  }
  // Lecturer's desk accessories (exact tabletop y = -0.1715, x = -3.35, z = -14.19 in theatre space).
  {
    // Open brushed-aluminum laptop with glowing lecture slide screen on the left side of the desk.
    const lap = group(-4.04, -0.168, -14.18, 0.24, node);
    box(lap, '#c6ced4', 0, 0.012, 0, 0.34, 0.018, 0.23);
    box(lap, '#2d3740', 0, 0.022, 0.01, 0.29, 0.006, 0.14);
    box(lap, '#b8c2c9', 0, 0.115, -0.135, 0.34, 0.22, 0.014, false, [-0.28, 0, 0]);
    box(lap, '#e4f2ff', 0, 0.115, -0.125, 0.3, 0.185, 0.008, true, [-0.28, 0, 0]);
    // Stack of printed lecture notes + reference textbook on the right side of the desk.
    box(node, '#8b2f3c', -2.54, -0.148, -14.24, 0.24, 0.042, 0.31, false, [0, -0.14, 0]);
    box(node, '#f6f3e8', -2.55, -0.116, -14.23, 0.21, 0.022, 0.28, false, [0, 0.08, 0]);
    // Blue U of T ceramic coffee mug & stainless water bottle.
    box(node, '#154175', -2.44, -0.118, -13.94, 0.085, 0.105, 0.085);
    box(node, '#3c291d', -2.44, -0.068, -13.94, 0.068, 0.01, 0.068);
    box(node, '#5b9ea6', -2.28, -0.06, -14.02, 0.072, 0.22, 0.072);
    box(node, '#23323d', -2.28, 0.065, -14.02, 0.056, 0.036, 0.056);
  }
  // Chalkboard trays: colorful chalk sticks & felt wooden eraser resting on both rails (y = -0.512).
  for (const s of [-1, 1]) {
    box(node, '#523c2a', s * 4.45, -0.485, -15.96, 0.16, 0.045, 0.055);
    box(node, '#c7a47c', s * 4.45, -0.456, -15.96, 0.16, 0.018, 0.055);
    const chalkCols = ['#f7f7f0', '#ffe378', '#8ce0d8', '#f6a89c'];
    for (let k = 0; k < 4; k++) {
      box(node, chalkCols[k], s * (4.95 + k * 0.16), -0.495, -15.96, 0.095, 0.018, 0.018, false, [0, 0.2 * k, 0]);
    }
    // Glowing green front-corner EXIT safety signs.
    box(node, '#186a4c', s * 6.08, 3.88, -15.96, 0.56, 0.22, 0.06);
    box(node, '#b4ffde', s * 6.08, 3.88, -15.92, 0.44, 0.13, 0.014, true);
  }
  // Front-stage overhead track spotlight bar illuminating the screen & chalkboards.
  box(node, '#26343e', 0, 4.46, -13.65, 10.6, 0.06, 0.07);
  for (const sx of [-4.6, -2.8, -1.0, 1.0, 2.8, 4.6]) {
    box(node, '#1c2832', sx, 4.35, -13.65, 0.13, 0.18, 0.22, false, [0.45, 0, 0]);
    box(node, '#fff4cf', sx, 4.29, -13.74, 0.09, 0.09, 0.02, true, [0.45, 0, 0]);
  }
}
