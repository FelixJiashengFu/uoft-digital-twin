// Generic low-poly map symbols. Each silhouette uses just two instanced
// draws across the map, one for the stepped plinth and one for the bronze.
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
    return new THREE.SphereGeometry(1, 8, 6).scale(w, h, d).rotateZ(tilt).translate(x, y, z);
  }
  function taper(start, end, r0, r1 = r0) {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
    const direction = b.clone().sub(a);
    const tube = new THREE.CylinderGeometry(r1, r0, direction.length(), 7);
    tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()));
    const mid = a.lerp(b, 0.5);
    return tube.translate(mid.x, mid.y, mid.z);
  }
  function pedestal(w, h, d) {
    return merge([
      bx(w + 0.7, 0.2, d + 0.7, 0.1),
      bx(w + 0.4, 0.18, d + 0.4, 0.29),
      bx(w + 0.16, 0.12, d + 0.16, 0.44),
      bx(w, h - 0.75, d, (h + 0.25) / 2),
      bx(w + 0.1, 0.1, d + 0.1, h - 0.2),
      bx(w + 0.32, 0.15, d + 0.32, h - 0.075),
    ]);
  }
  const figure = [
    bx(0.74, 0.47, 0.04, 1.46).translate(0, 0, 0.55),
    bx(0.74, 0.47, 0.04, 1.46).translate(0, 0, -0.55),
    bx(1.16, 0.1, 0.92, 2.49),
    // Flared coat, shoulders, collar and unmodelled head.
    new THREE.CylinderGeometry(0.39, 0.52, 0.95, 9).scale(1, 1, 0.72).translate(0, 3.76, 0),
    oval(0, 4.42, 0, 0.47, 0.51, 0.31),
    taper([0, 4.75, 0], [0, 5.04, 0], 0.2, 0.15),
    oval(0, 5.2, 0.045, 0.23, 0.31, 0.24),
    taper([-0.42, 4.65, 0], [-0.55, 4.13, 0], 0.17, 0.14),
    taper([-0.55, 4.13, 0], [-0.2, 4.17, 0.39], 0.14, 0.1),
    oval(-0.2, 4.17, 0.39, 0.12, 0.11, 0.1),
    taper([0.42, 4.65, 0], [0.54, 4.1, 0], 0.17, 0.13),
    taper([0.54, 4.1, 0], [0.47, 3.61, 0.17], 0.13, 0.09),
    oval(0.47, 3.58, 0.17, 0.09, 0.15, 0.1),
  ];
  for (const s of [-1, 1]) {
    figure.push(
      oval(0.4 * s, 4.6, 0, 0.18, 0.17, 0.17),
      taper([0.2 * s, 3.54, 0], [0.26 * s, 2.59, 0.1 * s], 0.2, 0.125),
      oval(0.26 * s, 2.61, 0.1 * s + 0.09, 0.15, 0.105, 0.24),
    );
  }

  const mounted = [
    bx(3.16, 0.1, 1.14, 1.93),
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
      bx(1.0, 0.46, 0.04, 1.05).translate(0, 0, s * 0.63),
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
  return {
    standing: [[pedestal(1.25, 2.44, 1.08), stone], [merge(figure), bronze]],
    equestrian: [[pedestal(3.14, 1.88, 1.24), stone], [merge(mounted), bronze]],
  };
}
