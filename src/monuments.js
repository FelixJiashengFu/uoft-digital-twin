// Sculpted low-poly map symbols for U of T's statues, monuments, Ontario
// Heritage plaques, public art, ghost bikes and tiered stone fountains.
// Every category stays batched in just a few instanced draws across the map.
function createMonumentParts(bx, stone, bronze) {
  function merge(shapes) {
    const position = [], normal = [];
    for (const shape of shapes) {
      const g = shape.index ? shape.toNonIndexed() : shape;
      position.push(...g.attributes.position.array);
      normal.push(...g.attributes.normal.array);
    }
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    return geom;
  }
  function oval(x, y, z, w, h, d, tilt = 0) {
    return new THREE.SphereGeometry(1, 9, 7).scale(w, h, d).rotateZ(tilt).translate(x, y, z);
  }
  function taper(start, end, r0, r1 = r0) {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
    const direction = b.clone().sub(a);
    const tube = new THREE.CylinderGeometry(r1, r0, direction.length(), 8);
    tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    const mid = a.lerp(b, 0.5);
    return tube.translate(mid.x, mid.y, mid.z);
  }
  function pedestal(w, h, d) {
    const parts = [
      bx(w + 0.9, 0.16, d + 0.9, 0.08),
      bx(w + 0.62, 0.18, d + 0.62, 0.25),
      bx(w + 0.36, 0.16, d + 0.36, 0.42),
      bx(w + 0.14, 0.12, d + 0.14, 0.56),
      bx(w, h - 0.88, d, (h + 0.34) / 2),
      bx(w + 0.14, 0.1, d + 0.14, h - 0.22),
      bx(w + 0.36, 0.16, d + 0.36, h - 0.08),
    ];
    // Four corner granite bollards flanking the stepped plinth.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        parts.push(
          new THREE.CylinderGeometry(0.08, 0.11, 0.68, 7).translate(sx * (w * 0.5 + 0.42), 0.34, sz * (d * 0.5 + 0.42)),
          oval(sx * (w * 0.5 + 0.42), 0.72, sz * (d * 0.5 + 0.42), 0.1, 0.1, 0.1),
        );
      }
    }
    return merge(parts);
  }
  const figure = [
    // Front & rear inscribed bronze dedication tablets + laurel frieze trim.
    bx(0.76, 0.5, 0.05, 1.48).translate(0, 0, 0.56),
    bx(0.76, 0.5, 0.05, 1.48).translate(0, 0, -0.56),
    bx(0.86, 0.06, 0.08, 1.76).translate(0, 0, 0.56),
    bx(0.86, 0.06, 0.08, 1.2).translate(0, 0, 0.56),
    bx(1.18, 0.12, 0.94, 2.5),
    // Flared coat, draped cloak, shoulders, collar, sculpted head & plinth scroll.
    new THREE.CylinderGeometry(0.39, 0.54, 0.98, 10).scale(1, 1, 0.74).translate(0, 3.76, 0),
    oval(0, 4.42, 0, 0.48, 0.51, 0.32),
    taper([0, 4.75, 0], [0, 5.04, 0], 0.2, 0.15),
    oval(0, 5.2, 0.045, 0.23, 0.31, 0.24),
    taper([-0.42, 4.65, 0], [-0.55, 4.13, 0], 0.17, 0.14),
    taper([-0.55, 4.13, 0], [-0.2, 4.17, 0.39], 0.14, 0.1),
    oval(-0.2, 4.17, 0.39, 0.12, 0.11, 0.1),
    taper([0.42, 4.65, 0], [0.54, 4.1, 0], 0.17, 0.13),
    taper([0.54, 4.1, 0], [0.47, 3.61, 0.17], 0.13, 0.09),
    oval(0.47, 3.58, 0.17, 0.09, 0.15, 0.1),
    // Bronze scroll held in right hand.
    taper([0.46, 3.44, 0.22], [0.56, 3.82, 0.25], 0.055, 0.055),
  ];
  for (const s of [-1, 1]) {
    figure.push(
      oval(0.4 * s, 4.6, 0, 0.18, 0.17, 0.17),
      taper([0.2 * s, 3.54, 0], [0.26 * s, 2.59, 0.1 * s], 0.2, 0.125),
      oval(0.26 * s, 2.61, 0.1 * s + 0.09, 0.15, 0.105, 0.24),
    );
  }

  const mounted = [
    bx(3.18, 0.12, 1.16, 1.94),
    // Barrel, rump, chest, neck, poll and muzzle.
    oval(-0.12, 3.23, 0, 1.06, 0.46, 0.39),
    oval(-0.88, 3.24, 0, 0.51, 0.5, 0.41),
    oval(0.62, 3.27, 0, 0.46, 0.55, 0.39),
    taper([0.63, 3.31, 0], [1.01, 4.18, 0], 0.42, 0.22),
    oval(1.1, 4.18, 0, 0.28, 0.25, 0.23),
    taper([1.18, 4.17, 0], [1.57, 3.85, 0], 0.205, 0.12),
    oval(1.56, 3.85, 0, 0.145, 0.13, 0.14),
    // Tail and saddle.
    taper([-1.15, 3.49, 0], [-1.52, 3.03, 0], 0.12, 0.18),
    taper([-1.52, 3.08, 0], [-1.65, 2.43, 0], 0.18, 0.08),
    oval(-0.11, 3.63, 0, 0.49, 0.14, 0.44),
    // Seated rider, neck, head and flat cap.
    taper([-0.14, 3.69, 0], [-0.21, 4.57, 0], 0.225, 0.29),
    oval(-0.21, 4.47, 0, 0.26, 0.24, 0.345),
    taper([-0.2, 4.55, 0], [-0.17, 4.83, 0], 0.17, 0.115),
    oval(-0.15, 4.99, 0, 0.19, 0.23, 0.17),
    oval(-0.12, 5.16, 0, 0.25, 0.06, 0.2),
    taper([-0.16, 5.13, 0], [-0.16, 5.27, 0], 0.19, 0.17),
  ];
  for (const s of [-1, 1]) {
    const z = 0.24 * s;
    const hindHock = [-1.06, 2.6, z], foreKnee = [0.76 + 0.13 * s, 2.55, z];
    const hindFoot = [-0.94 + 0.24 * s, 2.07, z], foreFoot = [0.72 + 0.35 * s, 2.07, z];
    mounted.push(
      bx(1.12, 0.5, 0.05, 1.05).translate(0, 0, s * 0.64),
      taper([1.06, 4.29, s * 0.11], [1.1, 4.59, s * 0.14], 0.086, 0.01),
      taper([-0.91, 3.24, z], [-0.74, 2.88, z], 0.25, 0.16),
      taper([-0.74, 2.91, z], hindHock, 0.16, 0.095),
      taper(hindHock, hindFoot, 0.09, 0.065),
      taper([0.65, 3.19, z], foreKnee, 0.19, 0.085),
      taper(foreKnee, foreFoot, 0.081, 0.065),
      ...[hindFoot, foreFoot].map(([x, y]) => oval(x + 0.036, y, z, 0.12, 0.105, 0.1)),
      taper([-0.17, 3.77, s * 0.16], [0.24, 3.44, s * 0.41], 0.16, 0.13),
      oval(0.24, 3.44, s * 0.41, 0.13, 0.13, 0.13),
      taper([0.24, 3.44, s * 0.41], [0.05, 2.94, s * 0.41], 0.125, 0.08),
      oval(0.12, 2.94, s * 0.41, 0.16, 0.076, 0.085),
      taper([-0.21, 4.49, z], [-0.06, 4.07, s * 0.32], 0.13, 0.1),
      oval(-0.06, 4.07, s * 0.32, 0.102, 0.102, 0.102),
      taper([-0.06, 4.07, s * 0.32], [0.31, 4.13, s * 0.18], 0.1, 0.08),
      oval(0.31, 4.13, s * 0.18, 0.095, 0.085, 0.08),
      taper([0.31, 4.13, s * 0.18], [1.45, 3.91, s * 0.14], 0.019),
    );
  }

  // Sculpted granite cenotaph / obelisk monument (`m`) with stepped plinth & bronze wreath.
  const monumentStone = merge([
    bx(2.6, 0.22, 2.6, 0.11),
    bx(2.05, 0.24, 2.05, 0.34),
    bx(1.45, 0.34, 1.45, 0.63),
    new THREE.CylinderGeometry(0.36, 0.56, 2.95, 4).rotateY(Math.PI / 4).translate(0, 2.27, 0),
    new THREE.ConeGeometry(0.36, 0.58, 4).rotateY(Math.PI / 4).translate(0, 4.03, 0),
  ]);
  const monumentBronze = merge([
    bx(0.72, 0.44, 0.06, 1.42).translate(0, 0, 0.45),
    bx(0.72, 0.44, 0.06, 1.42).translate(0, 0, -0.45),
    new THREE.TorusGeometry(0.24, 0.055, 6, 14).translate(0, 2.35, 0.4),
  ]);

  // Modernist Corten-steel interlocking arch & ring public art (`a`) on beveled granite plinth.
  const artPlinth = merge([
    bx(1.65, 0.24, 1.65, 0.12),
    bx(1.25, 0.36, 1.25, 0.42),
  ]);
  const artSculpture = merge([
    new THREE.TorusGeometry(0.72, 0.13, 8, 22).rotateY(0.4).translate(0, 1.38, 0),
    new THREE.TorusGeometry(0.56, 0.1, 8, 20).rotateX(1.1).rotateY(-0.5).translate(0.18, 1.56, 0.08),
    taper([-0.42, 0.6, -0.18], [0.36, 2.18, 0.16], 0.1, 0.07),
  ]);

  // Authentic Ontario Heritage Trust blue-and-gold crested plaque (`p`) on fluted cast-iron post.
  const plaquePost = merge([
    new THREE.CylinderGeometry(0.14, 0.19, 0.18, 8).translate(0, 0.09, 0),
    new THREE.CylinderGeometry(0.055, 0.075, 1.12, 8).translate(0, 0.68, 0),
    bx(0.92, 0.64, 0.08, 1.44),
    new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12).rotateX(Math.PI / 2).translate(0, 1.76, 0),
  ]);
  const plaqueFace = merge([
    bx(0.84, 0.56, 0.095, 1.44),
  ]);
  const plaqueGold = merge([
    bx(0.88, 0.04, 0.105, 1.72),
    bx(0.88, 0.04, 0.105, 1.16),
    bx(0.04, 0.6, 0.105, 1.44, -0.42),
    bx(0.04, 0.6, 0.105, 1.44, 0.42),
    oval(0, 1.76, 0, 0.11, 0.11, 0.06),
  ]);

  // Detailed all-white memorial ghost bike (`g`) with diamond frame, spokes, handlebars & basket.
  const bikeParts = [
    new THREE.TorusGeometry(0.33, 0.032, 7, 20).translate(-0.52, 0.34, 0),
    new THREE.TorusGeometry(0.33, 0.032, 7, 20).translate(0.52, 0.34, 0),
    // Diamond frame tubes, fork, seatstay, chainstay, handlebars & saddle.
    taper([-0.52, 0.34, 0], [-0.05, 0.34, 0], 0.024),
    taper([-0.05, 0.34, 0], [-0.24, 0.84, 0], 0.026),
    taper([-0.52, 0.34, 0], [-0.24, 0.82, 0], 0.02),
    taper([-0.24, 0.82, 0], [0.34, 0.82, 0], 0.026),
    taper([-0.05, 0.34, 0], [0.34, 0.8, 0], 0.026),
    taper([0.52, 0.34, 0], [0.32, 0.96, 0], 0.025),
    taper([0.32, 0.96, -0.22], [0.32, 0.96, 0.22], 0.022),
    bx(0.24, 0.06, 0.14, 0.89, -0.25),
    bx(0.22, 0.18, 0.26, 0.78, 0.48),
  ];
  for (const wx of [-0.52, 0.52]) {
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 4;
      bikeParts.push(
        taper(
          [wx - Math.cos(a) * 0.31, 0.34 - Math.sin(a) * 0.31, 0],
          [wx + Math.cos(a) * 0.31, 0.34 + Math.sin(a) * 0.31, 0],
          0.01,
        ),
      );
    }
  }

  // Sculpted 3-tier carved stone fountain (`f`) — radial rim keeps top at y=0.46 so water disc at y=0.505 shines cleanly inside!
  const fountainRim = merge([
    new THREE.CylinderGeometry(1.06, 1.1, 0.16, 28).translate(0, 0.08, 0),
    new THREE.CylinderGeometry(1.0, 1.04, 0.32, 28).translate(0, 0.3, 0),
    new THREE.TorusGeometry(0.98, 0.085, 8, 28).rotateX(Math.PI / 2).translate(0, 0.53, 0),
  ]);
  const fountainCenter = merge([
    new THREE.CylinderGeometry(0.32, 0.44, 0.42, 12).translate(0, 0.62, 0),
    new THREE.CylinderGeometry(0.16, 0.24, 0.62, 10).translate(0, 1.05, 0),
    new THREE.CylinderGeometry(0.58, 0.24, 0.18, 16).translate(0, 1.24, 0),
    new THREE.CylinderGeometry(0.11, 0.14, 0.48, 10).translate(0, 1.54, 0),
    new THREE.CylinderGeometry(0.34, 0.14, 0.14, 14).translate(0, 1.72, 0),
    oval(0, 1.88, 0, 0.14, 0.18, 0.14),
  ]);

  return {
    standing: [[pedestal(1.25, 2.44, 1.08), stone], [merge(figure), bronze]],
    equestrian: [[pedestal(3.14, 1.88, 1.24), stone], [merge(mounted), bronze]],
    monument: [[monumentStone, stone], [monumentBronze, bronze]],
    art: [[artPlinth, stone], [artSculpture, new THREE.MeshLambertMaterial({ color: '#9c4c36' })]],
    plaque: [
      [plaquePost, new THREE.MeshLambertMaterial({ color: '#273832' })],
      [plaqueFace, new THREE.MeshLambertMaterial({ color: '#1b4172' })],
      [plaqueGold, new THREE.MeshLambertMaterial({ color: '#dfba62' })],
    ],
    bike: [[merge(bikeParts), new THREE.MeshLambertMaterial({ color: '#f3f3f0' })]],
    fountainRim,
    fountainCenter,
  };
}
