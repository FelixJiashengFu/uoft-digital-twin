// A small instanced kit for St George sidewalks. Only the nearest fittings
// are submitted to WebGL, even with the camera at the edge of the campus.
function campusPark(world) {
  const root = new THREE.Group();
  scene.add(root);
  const owned = new Set(),
    own = (o) => {
      owned.add(o);
      return o;
    };
  const boxGeometry = own(new THREE.BoxGeometry(1, 1, 1).toNonIndexed());
  const tubeGeometry = own(new THREE.CylinderGeometry(0.47, 0.51, 1, 10).toNonIndexed());
  const crownGeometry = own(new THREE.IcosahedronGeometry(1, 0));
  const steel = '#223646',
    iron = '#2d4350',
    brass = '#c49a54';
  const dummy = new THREE.Object3D();
  const templates = new Map();
  function start(kind) {
    const positions = [],
      colours = [];
    function shape(geometry, colour, x, y, z, w, h, d, tilt = 0, roll = 0) {
      dummy.position.set(x, y, z);
      dummy.rotation.set(tilt, 0, roll);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      const p = geometry.getAttribute('position'),
        v = new THREE.Vector3(),
        c = new THREE.Color(colour);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(dummy.matrix);
        positions.push(v.x, v.y, v.z);
        const f = 0.9 + 0.17 * p.getY(i);
        colours.push(c.r * f, c.g * f, c.b * f);
      }
    }
    function finish() {
      const geo = own(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
      geo.computeVertexNormals();
      const m = own(new THREE.MeshLambertMaterial({ vertexColors: true }));
      const mesh = own(new THREE.InstancedMesh(geo, m, 132));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.count = 0;
      root.add(mesh);
      templates.set(kind, mesh);
    }
    return {
      box: (...args) => shape(boxGeometry, ...args),
      tube: (...args) => shape(tubeGeometry, ...args),
      finish,
    };
  }
  {
    const { box, tube, finish } = start('bench');
    for (const x of [-0.78, 0.78]) {
      for (const s of [-1, 1]) box(iron, x, 0.224, s * 0.23, 0.09, 0.41, 0.09);
      box(iron, x, 0.4, 0, 0.089, 0.08, 0.65);
      box(iron, x, 0.665, -0.306, 0.07, 0.71, 0.07, -0.18);
      tube(iron, x, 0.057, 0, 0.112, 0.11, 0.112);
      box(iron, x, 0.551, 0.234, 0.057, 0.25, 0.052);
      box(iron, x, 0.686, 0, 0.074, 0.052, 0.55);
    }
    for (let j = 0; j < 4; j++) box(j % 2 ? '#b77543' : '#ba804a', 0, 0.464, j * 0.15 - 0.218, 2.09, 0.082, 0.133);
    for (let j = 0; j < 3; j++)
      box(j % 2 ? '#c78955' : '#b87947', 0, 0.606 + j * 0.157, -0.274 - j * 0.029, 2.11, 0.14, 0.078, -0.18);
    finish();
  }
  for (const kind of ['lamp', 'banner']) {
    const { box, tube, finish } = start(kind);
    tube(steel, 0, 0.18, 0, 0.37, 0.35, 0.37);
    tube(iron, 0, 0.513, 0, 0.223, 0.55, 0.223);
    tube(brass, 0, 0.827, 0, 0.188, 0.068, 0.188);
    tube(iron, 0, 2.495, 0, 0.109, 3.38, 0.109);
    tube(brass, 0, 3.94, 0, 0.155, 0.054, 0.155);
    tube(iron, 0, 4.18, 0, 0.243, 0.166, 0.243);
    tube(steel, 0, 4.26, 0, 0.47, 0.106, 0.47);
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2;
      box(iron, 0.209 * Math.cos(a), 4.564, 0.209 * Math.sin(a), 0.041, 0.67, 0.038);
    }
    tube(steel, 0, 4.906, 0, 0.616, 0.128, 0.616);
    tube(iron, 0, 5.004, 0, 0.39, 0.125, 0.39);
    tube(brass, 0, 5.158, 0, 0.088, 0.191, 0.088);
    if (kind === 'banner') {
      for (const y of [2.16, 3.75]) box(steel, 0.435, y, 0, 0.948, 0.042, 0.056);
    }
    finish();
  }
  {
    const { box, tube, finish } = start('bin');
    tube(steel, 0, 0.48, 0, 0.737, 0.936, 0.737);
    for (let k = 0; k < 11; k++) {
      const t = (k * Math.PI * 2) / 11;
      tube('#427271', Math.sin(t) * 0.364, 0.46, Math.cos(t) * 0.364, 0.061, 0.755, 0.061);
    }
    tube('#273d40', 0, 0.947, 0, 0.847, 0.087, 0.847);
    tube('#101e27', 0, 0.993, 0, 0.56, 0.024, 0.56);
    box('#497c77', 0, 1.13, 0, 0.81, 0.08, 0.765);
    for (const s of [-1, 1]) box(iron, 0.32 * s, 1.06, 0, 0.051, 0.256, 0.527);
    finish();
  }
  {
    const { box, finish } = start('sign');
    box(steel, 0, 0.503, 0, 0.152, 1.02, 0.135);
    box('#21425b', 0, 1.823, 0, 1.293, 1.62, 0.113);
    box(brass, 0, 2.67, 0, 1.29, 0.064, 0.154);
    finish();
  }
  function field(kind, g, m, n = 128) {
    own(g);
    own(m);
    const mesh = own(new THREE.InstancedMesh(g, m, n));
    mesh.count = 0;
    mesh.frustumCulled = false;
    root.add(mesh);
    templates.set(kind, mesh);
    return mesh;
  }
  const lamp = field(
    'lampLight',
    new THREE.CylinderGeometry(0.239, 0.183, 0.638, 8),
    new THREE.MeshBasicMaterial({ color: '#fff2c3', toneMapped: false }),
  );
  function surface(w, h, draw) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    draw(el.getContext('2d'), w, h);
    const map = own(new THREE.CanvasTexture(el));
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;
    return map;
  }
  const flag = surface(256, 512, (c, w, h) => {
    c.fillStyle = '#103967';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#d99e49';
    c.fillRect(0, 0, w, 11);
    c.fillRect(0, h - 14, w, 14);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 174px Georgia';
    c.fillText('T', 128, 151);
    c.fillStyle = '#abcfee';
    c.font = 'bold 26px system-ui';
    c.fillText('ST. GEORGE', 128, 311);
    c.font = 'bold 19px system-ui';
    c.fillText('TORONTO', 128, 356);
    c.beginPath();
    c.moveTo(72, 402);
    c.lineTo(184, 402);
    c.lineWidth = 3;
    c.strokeStyle = '#f4bd61';
    c.stroke();
  });
  field('flags', new THREE.PlaneGeometry(0.784, 1.56), new THREE.MeshLambertMaterial({ map: flag }));
  const indexMap = surface(360, 456, (c, w, h) => {
    c.fillStyle = '#0f3552';
    c.fillRect(0, 0, w, h);
    c.font = 'bold 38px system-ui';
    c.fillStyle = 'white';
    c.fillText('ST. GEORGE', 22, 59);
    c.font = '500 23px system-ui';
    c.fillStyle = '#bddbdf';
    c.fillText('CAMPUS MAP', 24, 100);
    c.save();
    c.translate(180, 261);
    c.scale(0.157, 0.157);
    c.fillStyle = '#dce5cf';
    c.fillRect(-974, -920, 1948, 1840);
    for (const g of D.geo) {
      if (g.x) continue;
      c.fillStyle = meta[g.m].cp ? '#507495' : '#b0c1c8';
      c.beginPath();
      for (let k = 0; k < g.o.length; k += 2) c.lineTo(g.o[k] / 10, -g.o[k + 1] / 10);
      c.fill();
    }
    c.restore();
    c.fillStyle = '#f4bd61';
    c.fillRect(26, 426, 310, 4);
  });
  field('boards', new THREE.PlaneGeometry(1.21, 1.535), new THREE.MeshLambertMaterial({ map: indexMap }));
  const poolMap = surface(96, 96, (c, w, h) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, '#fff4cd');
    g.addColorStop(0.16, '#ffd98ba0');
    g.addColorStop(0.45, '#ffcb7356');
    g.addColorStop(1, '#ffd69900');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const pools = field(
    'pools',
    new THREE.PlaneGeometry(11, 11).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: poolMap,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.46,
    }),
  );
  const halos = field(
    'halos',
    new THREE.PlaneGeometry(1.87, 1.87),
    new THREE.MeshBasicMaterial({
      map: poolMap,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.7,
    }),
  );
  const bark = field(
    'branches',
    new THREE.CylinderGeometry(0.055, 0.136, 1, 6),
    new THREE.MeshLambertMaterial({ color: '#6d4a33' }),
    1140,
  );
  const clusters = field('foliage', crownGeometry, new THREE.MeshLambertMaterial({ flatShading: true }), 1260);
  const bunch = field(
    'bushes',
    new THREE.IcosahedronGeometry(1, 0),
    new THREE.MeshLambertMaterial({ flatShading: true }),
    1134,
  );
  bark.receiveShadow = clusters.receiveShadow = bunch.receiveShadow = true;
  const pos = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);
  const lamps = [];
  let focus = null,
    theme = '',
    dark = false;
  function instance(type, x, y, z, angle = 0, scale = 1) {
    const m = templates.get(type);
    if (m.count >= m.instanceMatrix.count) return;
    dummy.rotation.set(0, angle, 0);
    dummy.position.set(x, y, z);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    m.setMatrixAt(m.count++, dummy.matrix);
  }
  function update(p, name) {
    if (name !== theme || !focus || world.distance(p, focus) > 17) {
      theme = name;
      focus = { x: p.x, z: p.z };
      dark = name === 'night' || name === 'sunset' || name === 'rain';
      const snowy = name === 'snow';
      pools.visible = halos.visible = dark;
      pools.material.opacity = name === 'night' ? 0.68 : name === 'rain' ? 0.19 : 0.28;
      lamp.material.color.set(dark ? '#ffecaa' : '#ebeedf');
      for (const m of templates.values()) m.count = 0;
      lamps.length = 0;
      for (const v of world.fittings) {
        const { kind, x, z, angle } = v;
        if (Math.hypot(x - p.x, z - p.z) > 105) continue;
        instance(kind, x, 0, z, angle);
        if (kind === 'banner' || kind === 'lamp') {
          instance('lampLight', x, 4.586, z);
          if (dark) {
            instance('pools', x, 0.032, z);
            lamps.push(v);
          }
        }
        if (kind === 'banner')
          for (const s of [-1, 1])
            instance(
              'flags',
              x + 0.473 * Math.cos(angle) + 0.013 * s * Math.sin(angle),
              2.955,
              z - 0.473 * Math.sin(angle) + 0.013 * s * Math.cos(angle),
              angle + (s === 1 ? 0 : Math.PI),
            );
        if (kind === 'sign')
          for (const s of [-1, 1])
            instance(
              'boards',
              x + 0.061 * s * Math.sin(angle),
              1.824,
              z + 0.061 * s * Math.cos(angle),
              angle + (s === 1 ? 0 : Math.PI),
            );
      }
      const trees = crowns.userData.base;
      for (let i = 0; i < trees.length; i++) {
        const { x, z, R, H } = trees[i];
        if (Math.hypot(x - p.x, z - p.z) > 69 || bark.count >= 1135) continue;
        let r = R * (snowy ? 0.6 : 1);
        const tint = new THREE.Color();
        crowns.getColorAt(i, tint);
        for (let k = 0; k < 4; k++) {
          const angle = i * 2.27 + k * 1.586;
          const len = r * (0.56 + 0.11 * Math.sin(i + k));
          const dx = len * Math.cos(angle),
            dz = len * Math.sin(angle);
          const y = Math.max(2.36, H - r * 1.7),
            top = Math.max(y + 0.76, H - r * (1.29 + 0.12 * Math.sin(k + i)));
          pos.set(dx, top - y, dz);
          dummy.position.set(x + dx * 0.5, (y + top) * 0.5, z + dz * 0.5);
          dummy.scale.set(1, pos.length(), 1);
          dummy.quaternion.setFromUnitVectors(up, pos.normalize());
          dummy.updateMatrix();
          bark.setMatrixAt(bark.count++, dummy.matrix);
          dummy.position.set(x + dx, top + 0.18, z + dz);
          const radius = Math.min(r * 0.6, Math.max(0.6, top - 2.62));
          dummy.scale.set(r * 0.61, radius * 0.89, r * 0.61);
          dummy.rotation.set(0.1, angle, 0.17);
          dummy.updateMatrix();
          clusters.setMatrixAt(clusters.count, dummy.matrix);
          const color = tint.clone().multiplyScalar(0.85 + 0.33 * Math.sin(angle));
          if (snowy) color.lerp(new THREE.Color('#e0e7ed'), 0.81);
          if (theme === 'spring' && i % 4 === 0) color.set(k % 2 ? '#ffb9ce' : '#eb7f93');
          clusters.setColorAt(clusters.count++, color);
        }
        if (i % 3 === 0 && bunch.count < 1120) {
          for (let j = 0; j < 5; j++) {
            const a = j * 1.26 + i;
            dummy.position.set(x + 0.54 * Math.cos(a), 0.2, z + 0.54 * Math.sin(a));
            dummy.scale.set(0.45, 0.31 + 0.115 * Math.cos(a), 0.52);
            dummy.rotation.set(0, a, 0.15);
            dummy.updateMatrix();
            bunch.setMatrixAt(bunch.count, dummy.matrix);
            bunch.setColorAt(bunch.count++, new THREE.Color(snowy ? '#b9ced0' : j % 2 ? '#618046' : '#719354'));
          }
        }
      }
      for (const m of templates.values()) {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }
    if (dark) {
      halos.count = 0;
      for (const v of lamps) {
        if (halos.count >= 128) break;
        dummy.position.set(v.x, 4.57, v.z);
        dummy.scale.setScalar(1);
        dummy.quaternion.copy(camera.quaternion);
        dummy.updateMatrix();
        halos.setMatrixAt(halos.count++, dummy.matrix);
      }
      halos.instanceMatrix.needsUpdate = true;
    }
  }
  return {
    update,
    dispose() {
      root.removeFromParent();
      for (const obj of owned) obj.dispose();
    },
  };
}
