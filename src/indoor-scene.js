// The source GLB contains linked Blender objects. Convert equal seat meshes
// to two instanced draws per hall. Nothing is downloaded from a CDN.
let theatrePromise;
function loadTheatre() {
  return (theatrePromise ??= new Promise((resolve, reject) => {
    const bytes = Uint8Array.from(atob('__THEATRE_GEOMETRY__'), (c) => c.charCodeAt(0));
    new THREE.GLTFLoader().parse(
      bytes.buffer,
      '',
      (g) => {
        const groups = new Map();
        g.scene.updateMatrixWorld(true);
        g.scene.traverse((o) => {
          if (!o.isMesh) return;
          if (!groups.has(o.geometry)) groups.set(o.geometry, { material: o.material, matrices: [], name: o.name });
          groups.get(o.geometry).matrices.push(o.matrixWorld.clone());
        });
        resolve(groups);
      },
      reject,
    );
  }));
}

// A shared set of building blocks for doors, wall finishes and signage. Batch
// static parts by material while keeping the two leaves of each door movable.
function interiorCraft(parent) {
  const assets = new Set(),
    instances = [],
    lights = [];
  const own = (o) => {
    assets.add(o);
    return o;
  };
  const boxGeo = own(new THREE.BoxGeometry(1, 1, 1));
  const faceGeo = own(new THREE.PlaneGeometry(1, 1));
  const colourMat = own(new THREE.MeshLambertMaterial({ color: 0xffffff }));
  const lightMat = own(new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  const swatches = new Map(),
    markers = [],
    panels = [];
  function swatch(color) {
    if (!swatches.has(color)) swatches.set(color, new THREE.Color(color));
    return swatches.get(color);
  }
  function group(x, y, z, angle = 0, host = parent) {
    const node = new THREE.Group();
    node.position.set(x, y, z);
    node.rotation.y = angle;
    host.add(node);
    return node;
  }
  function box(node, c, x, y, z, w, h, d, lit = false, rot = null) {
    (lit ? lights : instances).push({ node, c, x, y, z, w, h, d, rot });
  }
  function sign(node, x, y, z, w, h, art, angle = 0, size = 512) {
    const sheet = document.createElement('canvas');
    sheet.width = size;
    sheet.height = Math.max(32, Math.round((size * h) / w));
    const ctx = sheet.getContext('2d');
    art(ctx, sheet.width, sheet.height);
    const tex = own(new THREE.CanvasTexture(sheet));
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    const mat = own(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    const plane = new THREE.Mesh(faceGeo, mat);
    plane.scale.set(w, h, 1);
    plane.position.set(x, y, z);
    plane.rotation.y = angle;
    node.add(plane);
    return plane;
  }
  function plaque(main, sub, bg = '#113450', fg = '#ffffff') {
    return (c, w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#f0b95e';
      c.fillRect(0, 0, w * 0.022, h);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = fg;
      c.font = 'bold ' + Math.round(h * (sub ? 0.48 : 0.65)) + 'px system-ui,sans-serif';
      c.fillText(main, w * 0.506, h * (sub ? 0.34 : 0.49), w * 0.91);
      if (sub) {
        c.font = '600 ' + Math.round(h * 0.18) + 'px system-ui,sans-serif';
        c.fillText(sub, w * 0.506, h * 0.794, w * 0.9);
      }
    };
  }
  function doorway(node, b, title, subtitle, options = {}) {
    const exterior = options.exterior,
      exit = options.exit,
      lift = options.lift;
    const width = lift ? 2.34 : 2.9;
    const trim = exterior ? '#173047' : '#273746';
    // Local +Z looks out of the door. All thresholds share this orientation.
    if (exterior) {
      box(node, '#425869', 0, 1.82, 0.085, 4.48, 3.64, 0.21);
      box(node, b.colour, 0, 3.7, 0.83, 5.45, 0.3, 1.95);
      box(node, '#fff1d3', 0, 3.535, 0.96, 4.63, 0.035, 0.115, true);
      box(node, '#182638', 0, 0.03, 0.708, 5.26, 0.064, 1.48);
      box(node, '#123042', 0, 1.6, 0.24, 3.06, 3.21, 0.11);
      for (const s of [-1, 1]) {
        box(node, '#91b1b5', s * 1.945, 1.53, 0.267, 0.5, 2.99, 0.089);
        box(node, '#1f3546', s * 2.215, 1.78, 0.368, 0.13, 3.56, 0.28);
      }
      sign(node, 0, 3.195, 0.464, 3.79, 0.585, plaque(b.code + '   ·   ' + b.name.toUpperCase(), null, b.colour));
      sign(node, 0, 1.57, 0.308, 2.75, 2.73, (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#182d34');
        grad.addColorStop(0.76, '#2c5358');
        grad.addColorStop(1, '#b09166');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#ffe8b8';
        for (let i = 0; i < 5; i++) ctx.fillRect(w * (0.16 + i * 0.145), h * 0.16, w * 0.102, h * 0.02);
        ctx.fillStyle = b.ink;
        ctx.textAlign = 'center';
        ctx.font = 'bold 94px system-ui';
        ctx.fillText(b.code, w / 2, h * 0.59);
      });
    } else {
      if (!exit && !lift) {
        box(node, '#e7e5dd', 0, 3.876, 0, 2.91, 1.75, 0.16);
        box(node, b.colour, 0, 3.545, 0.103, 3.97, 0.829, 0.109);
        sign(node, 0, 3.547, 0.161, 3.9, 0.78, plaque(title, subtitle, b.colour));
        // Projecting corridor flag can be read along the axis of travel.
        box(node, trim, -1.76, 2.65, 0.718, 0.093, 0.53, 1.21);
        for (const s of [-1, 1])
          sign(node, -1.76 + 0.05 * s, 2.66, 0.727, 1.14, 0.5, plaque(title, null, b.colour), (s * Math.PI) / 2);
        sign(node, 0, 3.45, -0.13, 2.43, 0.59, plaque('EXIT  /  ' + b.code, null, '#226756'), Math.PI);
        sign(node, 2.12, 1.6, 0.132, 0.93, 0.77, plaque(title, subtitle, b.colour));
      } else {
        box(node, trim, 0, 3.025, 0.225, 3.04, 0.59, 0.105);
        sign(node, 0, 3.032, 0.285, 2.98, 0.55, plaque(title, null, exit ? '#186555' : b.colour));
        box(node, '#183447', 0, 1.39, 0.125, width, 2.79, 0.055);
        if (lift) {
          box(node, trim, 1.57, 1.35, 0.2, 0.26, 0.6, 0.15);
          sign(node, 1.57, 1.35, 0.288, 0.223, 0.55, plaque('↕', null, '#142b42'), 0, 96);
        }
      }
    }
    const height = exterior ? 2.9 : lift || exit ? 2.7 : 3.04;
    const z = exterior ? 0.404 : lift || exit ? 0.3 : 0;
    box(node, trim, 0, height + 0.025, z, width + 0.25, 0.139, 0.3);
    const pair = [];
    for (const s of [-1, 1]) {
      box(node, trim, s * (width / 2 + 0.06), height / 2, z, 0.135, height, 0.3);
      const leaf = group((s * width) / 4, 0, z, 0, node);
      box(
        leaf,
        lift ? '#828f96' : exterior || exit ? '#1d4053' : '#ba8553',
        0,
        height / 2,
        0,
        width / 2 - 0.03,
        height - 0.063,
        0.082,
      );
      box(leaf, trim, -s * (width / 4 - 0.027), height / 2, 0, 0.041, height - 0.03, 0.09);
      for (const side of [-1, 1]) {
        if (!lift) {
          const wide = exterior || exit;
          box(leaf, trim, 0, wide ? 1.54 : 1.78, 0.05 * side, wide ? 1.27 : 0.606, wide ? 2.52 : 1.11, 0.018);
          box(
            leaf,
            wide ? '#75949d' : '#405e66',
            0,
            wide ? 1.54 : 1.78,
            0.065 * side,
            wide ? 1.13 : 0.486,
            wide ? 2.37 : 0.992,
            0.021,
          );
          box(leaf, '#d3cfc1', -s * 0.487, 1.171, 0.11 * side, 0.042, 0.624, 0.052);
          box(leaf, '#677378', 0, 0.147, 0.045 * side, width / 2 - 0.078, 0.212, 0.023);
        } else for (const u of [-0.52, 0.52]) box(leaf, '#9cabad', u, 1.31, 0.046 * side, 0.016, 2.52, 0.008);
      }
      pair.push({ leaf, s });
    }
    panels.push({ node, pair, width, amount: 0, exterior, lift, exit });
  }
  function finish() {
    parent.updateMatrixWorld(true);
    for (const [list, mat] of [
      [instances, colourMat],
      [lights, lightMat],
    ]) {
      if (!list.length) continue;
      const mesh = own(new THREE.InstancedMesh(boxGeo, mat, list.length)),
        obj = new THREE.Object3D();
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      const moving = [];
      list.forEach((v, i) => {
        obj.position.set(v.x, v.y, v.z);
        obj.scale.set(v.w, v.h, v.d);
        obj.rotation.set(...(v.rot || [0, 0, 0]));
        obj.updateMatrix();
        mesh.setColorAt(i, swatch(v.c));
        mesh.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(v.node.matrixWorld, obj.matrix));
        if (v.node.userData.slide) moving.push({ i, node: v.node, m: obj.matrix.clone() });
      });
      parent.add(mesh);
      if (moving.length) markers.push({ mesh, moving });
    }
  }
  function prepare() {
    for (const door of panels) for (const p of door.pair) p.leaf.userData.slide = true;
    finish();
  }
  function animate(walkers, dt) {
    let changed = false;
    for (const door of panels) {
      const target = walkers.some(
        (p) => Math.hypot(p.x - door.node.position.x, p.z - door.node.position.z) < (door.exterior ? 4.3 : 4.75),
      )
        ? 1
        : 0;
      const delta = target - door.amount;
      if (Math.abs(delta) < 0.001) continue;
      door.amount += delta * (1 - Math.exp(-dt * 11));
      changed = true;
      for (const { leaf, s } of door.pair) {
        leaf.position.x = s * (door.width / 4 + door.amount * door.width * 0.506);
        leaf.updateWorldMatrix(true, false);
      }
    }
    if (changed) {
      const scratch = new THREE.Matrix4();
      for (const { mesh, moving } of markers) {
        for (const { i, node, m } of moving) mesh.setMatrixAt(i, scratch.multiplyMatrices(node.matrixWorld, m));
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
  }
  return {
    own,
    box,
    group,
    sign,
    plaque,
    doorway,
    prepare,
    animate,
    dispose() {
      for (const a of assets) a.dispose();
      parent.removeFromParent();
    },
  };
}
function buildingEntrances(school) {
  const layer = new THREE.Group();
  scene.add(layer);
  const art = interiorCraft(layer);
  for (const b of school.buildings.values()) {
    const [x, z, nx, nz] = b.front;
    const arch = art.group(x, 0, z, Math.atan2(nx, nz));
    campusFront(art, arch, b);
    art.doorway(arch, b, b.name, b.code, { exterior: true });
  }
  art.prepare();
  return art;
}

function buildTeachingScene(plan, kit) {
  const host = new THREE.Scene(),
    shell = new THREE.Group();
  const b = plan.building;
  host.background = new THREE.Color('#d9d7c7');
  host.add(shell);
  const art = interiorCraft(shell);
  const { group, box, sign, plaque, own } = art;
  const subject = (r) => r.venue ? wt(r.venue.en, r.venue.zh) : r.number;
  const floorName = plan.rooms.some(r => r.venue) ? wt('INTERIORS', '室内空间') : wt('TEACHING FLOOR', '教学楼层');
  const brass = '#e5b26b',
    navy = '#1d3443',
    cream = '#efe7d8',
    walnut = '#936341',
    oak = '#cb965f';
  const stone = ['UC', 'CH', 'SF', 'HH', 'TC', 'KX', 'VC', 'SM', 'RB'].includes(b.code);
  const modern = ['BA', 'MY', 'MP'].includes(b.code) || (b.venueOnly && !stone);
  const trim = stone ? '#76452f' : modern ? '#2c485b' : '#1a4748';
  const surface = stone ? '#d7c4a6' : modern ? '#e2e6e4' : '#eae5d9';
  const lum = own(new THREE.HemisphereLight('#fff5df', '#c3cfda', 1.03));
  const key = own(new THREE.DirectionalLight('#fff2de', 0.89));
  const rim = own(new THREE.DirectionalLight('#fffcf3', 0.32));
  rim.position.set(-5, 3, -6);
  key.castShadow = true;
  key.shadow.mapSize.set(narrow() ? 512 : 1024, narrow() ? 512 : 1024);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 0.1, far: 35 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.018;
  key.shadow.bias = -0.00025;
  host.add(lum, key, rim, key.target);
  const glow = own(new THREE.PointLight('#ffecd0', 0.51, 12, 1.65));
  host.add(glow);
  function paving(a) {
    const x = (a.x0 + a.x1) / 2,
      z = (a.z0 + a.z1) / 2,
      w = a.x1 - a.x0,
      d = a.z1 - a.z0;
    // Terrazzo and brass divider strips. The tiny seams stay sub-pixel at range.
    box(shell, stone ? '#c5b391' : '#c4c7c3', x, -0.127, z, w, 0.24, d);
    const nx = Math.ceil(w / 1.5),
      nz = Math.ceil(d / 1.55);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const palette = stone
          ? ['#d9c9b3', '#dfcdb3', '#d8c8ae']
          : modern
            ? ['#c6cecd', '#c4cecf', '#c2cccc']
            : ['#d5d3c8', '#d8d4c8', '#d7cfc3'];
        box(
          shell,
          palette[(i + j) % 3],
          a.x0 + ((i + 0.5) * w) / nx,
          -0.026,
          a.z0 + ((j + 0.5) * d) / nz,
          w / nx - 0.016,
          0.052,
          d / nz - 0.015,
        );
      }
    box(shell, '#caccc8', x, 4.73, z, w, 0.156, d);
    if (w - d < 5) {
      for (let k = 0; k < Math.ceil(d / 2.45); k++) {
        const Z = a.z0 + ((k + 0.5) * d) / Math.ceil(d / 2.45);
        box(shell, '#b8b8ae', x, 4.633, Z, w, 0.024, 0.035);
        box(shell, '#384c52', x, 4.566, Z, w * 0.62, 0.12, 0.29);
        box(shell, '#fffbe9', x, 4.496, Z, w * 0.58, 0.025, 0.235, true);
      }
      for (const u of [-1, 1]) {
        box(shell, b.colour, x + u * (w / 2 - 0.53), 0.005, z, 0.092, 0.009, d);
        box(shell, brass, x + u * (w / 2 - 0.42), 0.005, z, 0.033, 0.009, d);
        for (const dx of [0, 0.22, 0.44])
          box(shell, stone ? walnut : oak, x + u * (w / 2 - 0.3 - dx), 4.49, z, 0.105, 0.34, d);
      }
    } else {
      for (let i = 0; i < Math.ceil(w / 2.7); i++) {
        const X = a.x0 + ((i + 0.5) * w) / Math.ceil(w / 2.7);
        box(shell, trim, X, 4.528, z, 0.252, 0.177, d * 0.79);
        box(shell, '#fffaeb', X, 4.433, z, 0.193, 0.028, d * 0.76, true);
      }
    }
  }
  for (const a of plan.areas.slice(0, plan.branch ? 3 : 2)) paving(a);
  for (const [index, a] of plan.walls.entries()) {
    // Theatre side and front walls are supplied by the native Blender set.
    const theatrePart = index >= 5 && index < 5 + plan.rooms.length * 5;
    if (theatrePart && ![1, 3].includes((index - 5) % 5)) continue;
    const w = a.x1 - a.x0,
      d = a.z1 - a.z0,
      wide = w > d,
      len = Math.max(w, d);
    const node = group((a.x0 + a.x1) / 2, 0, (a.z0 + a.z1) / 2, wide ? 0 : Math.PI / 2);
    box(node, surface, 0, 2.32, 0, len + 0.06, 4.68, 0.162);
    box(node, trim, 0, 0.105, 0, len + 0.065, 0.21, 0.23);
    box(node, modern ? '#bbcacc' : stone ? '#996341' : '#c99d72', 0, 0.644, 0, len + 0.016, 0.882, 0.185);
    box(node, stone ? walnut : oak, 0, 1.108, 0, len + 0.035, 0.064, 0.22);
    box(node, trim, 0, 4.33, 0, len + 0.02, 0.59, 0.209);
    box(node, brass, 0, 4.021, 0, len + 0.02, 0.036, 0.235);
    if (len > 3) {
      for (let x = -len / 2 + 0.2; x <= len / 2; x += 0.285)
        box(node, stone ? walnut : modern ? '#8fa6a6' : '#a67448', x, 0.655, 0, 0.02, 0.852, 0.19);
      for (let x = -len / 2 + 0.03; x < len / 2; x += 3.33) {
        box(node, modern ? '#869698' : '#b78762', x, 2.273, 0, 0.09, 4.52, 0.218);
      }
    }
  }

  // Lobby directory and public-facing amenities. These are visual props.
  const main = group(-5.25, 0, 0.156);
  box(main, navy, 0, 2.38, 0, 3.7, 2.09, 0.12);
  sign(
    main,
    0,
    2.39,
    0.075,
    3.59,
    2,
    (c, w, h) => {
      c.fillStyle = b.colour;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#fff';
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.font = 'bold 56px system-ui';
      c.fillText(b.name, 36, 62, w - 100);
      c.font = '500 30px system-ui';
      c.fillStyle = b.ink;
      c.fillText(floorName + '   /   0' + plan.level, 38, 125);
      c.fillStyle = brass;
      c.fillRect(36, 165, w - 72, 6);
      const left = plan.rooms
        .filter((r) => r.slot.startsWith('L') || r.slot === 'A')
        .map(subject)
        .join('     ');
      const right = plan.rooms
        .filter((r) => r.slot.startsWith('R'))
        .map(subject)
        .join('     ');
      c.fillStyle = '#fff';
      c.font = 'bold 49px system-ui';
      if (left) c.fillText((plan.axial ? '↑    ' : '←    ') + left, 36, 242, w - 58);
      if (right) c.fillText('→    ' + right, 36, 328, w - 58);
      c.font = 'bold 30px system-ui';
      c.fillStyle = b.ink;
      c.fillText(
        plan.branch ? '↑    155   ·   157   ·   158    →' : b.floors.length > 1 ? 'LIFT    →' : wt('ROOMS    ↑', '室内空间    ↑'),
        36,
        h - 48,
      );
    },
    0,
    832,
  );
  const featured = venueLobby(art, plan);
  function planter(x, z) {
    box(shell, navy, x, 0.325, z, 0.727, 0.65, 0.727);
    box(shell, '#a26a3c', x, 0.673, z, 0.769, 0.078, 0.769);
    box(shell, '#443632', x, 0.716, z, 0.664, 0.046, 0.664);
    for (let j = 0; j < 17; j++) {
      const t = j * 2.399,
        rad = 0.18 + 0.09 * Math.cos(9 * t),
        h = 1.01 + 0.55 * Math.cos(j * 1.74);
      box(
        shell,
        ['#3b7450', '#486939', '#86a546', '#275749'][j % 4],
        x + rad * Math.sin(t),
        0.8 + h * 0.34,
        z + rad * Math.cos(t),
        0.151,
        h,
        0.054,
        false,
        [0.6 * Math.cos(t), t, -0.45 * Math.sin(t)],
      );
    }
  }
  for (const a of plan.blocks) {
    const x = (a.x0 + a.x1) / 2,
      z = (a.z0 + a.z1) / 2,
      d = a.z1 - a.z0;
    if (a.kind === 'planter') planter(x, z);
    if (a.kind !== 'bench') continue;
    const seat = group(x, 0, z, x < 0 ? Math.PI / 2 : -Math.PI / 2);
    box(seat, navy, 0, 0.23, 0, d - 0.43, 0.46, 0.53);
    box(seat, oak, 0, 0.477, 0.069, d - 0.21, 0.128, 0.785);
    box(seat, b.colour, 0, 0.588, 0.091, d - 0.24, 0.126, 0.62);
    box(seat, walnut, 0, 0.822, -0.236, d - 0.226, 0.558, 0.099);
    for (let j = 1; j < 4; j++) box(seat, navy, -d * 0.5 + (j * d) / 4, 0.649, 0.11, 0.032, 0.011, 0.56);
    sign(seat, 0, 2.42, -0.491, 3.94, 1.68, plaque(b.name.toUpperCase(), b.field.toUpperCase(), b.colour), 0, 680);
  }
  if (plan.level === 1) {
    const lobby = group(0, 0, 9.389, Math.PI);
    art.doorway(lobby, b, 'EXIT   /   CAMPUS', b.code, { exit: true });
    for (const s of [-1, 1]) {
      box(lobby, '#354d59', s * 4.42, 2, 0.107, 5.43, 3.93, 0.126);
      for (let i = 0; i < 4; i++) {
        const u = s * (2.42 + i * 1.33);
        box(lobby, '#b9d9e4', u, 2.11, 0.188, 1.22, 3.48, 0.075, true);
        box(lobby, '#9ab9b3', u, 0.907, 0.229, 1.22, 1.06, 0.012, true);
        box(lobby, trim, u, 1.49, 0.242, 1.29, 0.094, 0.066);
        box(lobby, trim, u, 3.173, 0.242, 1.29, 0.069, 0.066);
      }
    }
  } else {
    sign(
      group(0, 0, 9.3, Math.PI),
      0,
      2.42,
      0,
      5.1,
      1.59,
      plaque('LEVEL  0' + plan.level, b.name.toUpperCase(), b.colour),
    );
  }
  if (b.floors.length > 1) {
    const cab = group(7.02, 0, 4.5, -Math.PI / 2);
    box(cab, trim, 0, 1.779, -0.222, 3.85, 3.558, 0.676);
    art.doorway(cab, b, '↕   LIFT     /     0' + plan.level, '', { lift: true });
  }
  const headers = group(0, 0, 0.342);
  box(headers, navy, 0, 3.685, 0, 4.908, 0.622, 0.138);
  for (const x of [-1.86, 1.86]) box(headers, navy, x, 4.287, 0, 0.044, 0.85, 0.044);
  const titles = plan.rooms.map(subject);
  const range = titles.length === 1 ? titles[0] : titles.slice().sort()[0] + ' – ' + titles.slice().sort().at(-1);
  sign(headers, 0, 3.676, 0.072, 4.8, 0.59, plaque('↑    ' + b.code + '   ' + range, null, b.colour));
  sign(
    headers,
    0,
    3.676,
    -0.072,
    4.8,
    0.59,
    plaque(plan.level === 1 ? '↑    EXIT    /    CAMPUS' : '↑    LIFT    /    LOBBY', null, '#175746'),
    Math.PI,
  );
  if (plan.branch) {
    sign(group(0, 0, -37.81), 0, 2.485, 0, 4.1, 0.8, plaque('155   ·   157   ·   158    →', null, b.colour));
  } else if (!plan.axial) {
    sign(
      group(0, 0, -plan.end + 0.179),
      0,
      2.4,
      0,
      4.5,
      1.55,
      plaque(b.name.toUpperCase(), floorName + '   /   0' + plan.level, b.colour),
    );
  }

  facultyHall(art, b, plan, shell);
  // Real-time Toronto analog wall clocks (lobby + every lecture hall), synced via live tor().
  const clocks = [];
  function wallClock(host, x, y, z, diameter = 0.72) {
    const face = sign(host, x, y, z, diameter, diameter, () => {}, 0, 192);
    face.material.transparent = true;
    const tex = face.material.map;
    const canvas = tex.image;
    const ctx = canvas.getContext('2d');
    const draw = (mins) => {
      const S = canvas.width, r = S * 0.46;
      ctx.clearRect(0, 0, S, S);
      ctx.save();
      ctx.translate(S / 2, S / 2);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = '#faf7ef';
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = stone ? '#76452f' : '#1d3443';
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.strokeStyle = i % 3 === 0 ? '#182b3a' : '#7b8a94';
        ctx.lineWidth = i % 3 === 0 ? 5 : 2.5;
        ctx.beginPath();
        ctx.moveTo(Math.sin(a) * r * 0.74, -Math.cos(a) * r * 0.74);
        ctx.lineTo(Math.sin(a) * r * 0.88, -Math.cos(a) * r * 0.88);
        ctx.stroke();
      }
      const hAng = (((mins / 60) % 12) / 12) * Math.PI * 2;
      const mAng = ((mins % 60) / 60) * Math.PI * 2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#182b3a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.sin(hAng) * r * 0.5, -Math.cos(hAng) * r * 0.5);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.sin(mAng) * r * 0.72, -Math.cos(mAng) * r * 0.72);
      ctx.stroke();
      ctx.fillStyle = b.colour;
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      tex.needsUpdate = true;
    };
    clocks.push(draw);
  }
  wallClock(shell, -5.25, 4.02, 0.16, 0.74);
  const venues = [], theatres = [],
    screens = new Map();
  function annotate(room, node) {
    const code = classroomName(room);
    const screen = sign(
      node,
      0,
      1.38,
      -16.033,
      6.19,
      3.48,
      (c, w, h) => {
        c.fillStyle = '#f5f4e9';
        c.fillRect(0, 0, w, h);
        c.fillStyle = b.colour;
        c.fillRect(0, 0, w, h * 0.06);
        c.font = 'bold 49px system-ui';
        c.fillText(b.name.toUpperCase(), 57, h * 0.191, w * 0.88);
        c.font = 'bold 148px system-ui';
        c.fillStyle = '#162f47';
        c.fillText(code, 51, h * 0.59, w * 0.82);
        c.font = '500 48px system-ui';
        c.fillStyle = b.colour;
        c.fillText(b.field, 57, h * 0.835);
        c.fillStyle = '#daa252';
        c.fillRect(58, h * 0.668, w * 0.14, 10);
        facultyMark(c, b, w * 0.828, h * 0.48, w * 0.117, b.colour);
      },
      0,
      1024,
    );
    screens.set(room.key, lectureProjection(art, room, node, screen));
    for (const s of [-1, 1])
      sign(node, s * 4.974, 0.57, -16.02, 3.01, 2.08, (c, w, h) => {
        c.fillStyle = '#183d40';
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#f8f6de';
        c.fillStyle = '#f8f6de';
        c.lineWidth = 4;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        if (s < 0 && b.code === 'LM') {
          for (let j = 0; j < 6; j++) {
            const t = (j * Math.PI) / 3;
            c.beginPath();
            c.moveTo(w / 2 + Math.sin(t) * 119, h / 2 + Math.cos(t) * 119);
            c.lineTo(w / 2 + Math.sin(t + Math.PI / 3) * 119, h / 2 + Math.cos(t + Math.PI / 3) * 119);
            c.stroke();
            if (j % 2) {
              c.beginPath();
              c.moveTo(w / 2 + Math.sin(t + 0.096) * 94, h / 2 + Math.cos(t + 0.096) * 94);
              c.lineTo(
                w / 2 + Math.sin(t + Math.PI / 3 - 0.096) * 94,
                h / 2 + Math.cos(t + Math.PI / 3 - 0.096) * 94,
              );
              c.stroke();
            }
          }
        } else if (s < 0) {
          c.fillStyle = b.ink;
          c.font = '600 59px system-ui';
          c.fillText(b.code, w * 0.5, h * 0.43);
          c.font = '500 33px system-ui';
          c.fillText(b.name, w * 0.5, h * 0.66, w * 0.9);
        } else {
          const words = {
            LM: ['E = hν', 'λν = c'],
            BA: ['O(n log n)', '01 10 11 00'],
            MP: ['F = ma', 'E = mc²'],
            ES: ['Earth', 'Sciences'],
            CH: ['Welcome', 'Class of 2026'],
          }[b.code] || [b.field, code];
          c.font = 'italic 62px Georgia,serif';
          c.fillText(words[0], w * 0.5, h * 0.38, w * 0.9);
          c.fillText(words[1], w * 0.5, h * 0.65, w * 0.9);
        }
      });
  }
  for (const room of plan.rooms) {
    const axis = group(room.x, 0, room.z, -room.yaw);
    art.doorway(axis, b, classroomName(room), b.field.toUpperCase());
    if (room.venue) {
      room.cameraBlocks = room.fixtures
        .filter((item) => !['galleryBench', 'coffeeTable', 'exam', 'banquetBench', 'velvet', 'cinema'].includes(item.kind))
        .map((item) => item.footprint);
      venues.push({ room, axis, kit: null });
      continue;
    }
    const theatre = group(0, 0, 0, 0, axis);
    for (const [geometry, data] of kit) {
      const { matrices, material, name } = data;
      const m = own(material.clone());
      if (name.startsWith('Textile')) {
        // Preserve the woven highlights while giving each school a palette.
        const colour =
          {
            UC: '#ac3848',
            SS: '#bc453d',
            CH: '#992e43',
            LM: '#277790',
            SF: '#3b65bd',
            BA: '#3864a5',
            ES: '#458756',
          }[b.code] || b.colour;
        const grey = own(geometry.clone());
        const attr = grey.getAttribute('color');
        for (let k = 0; k < attr.count; k++) {
          const a = Math.min(1, attr.getZ(k) * 3.5 + 0.2);
          attr.setXYZ(k, a, a, a);
        }
        geometryForSeat(grey, m, matrices, colour);
        continue;
      }
      function geometryForSeat(g, mat, ms, colour) {
        if (colour) mat.color.set(colour);
        const mesh = own(new THREE.InstancedMesh(g, mat, ms.length));
        ms.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
        mesh.frustumCulled = false;
        mesh.receiveShadow = true;
        mesh.castShadow = true;
        theatre.add(mesh);
      }
      if (matrices.length > 1) geometryForSeat(geometry, m, matrices);
      else {
        const mesh = new THREE.Mesh(geometry, m);
        mesh.applyMatrix4(matrices[0]);
        mesh.receiveShadow = true;
        mesh.castShadow = /Lectern|Maple/.test(name);
        theatre.add(mesh);
      }
    }
    annotate(room, theatre);
    theatreFinish(art, b, theatre);
    wallClock(theatre, 0, 3.84, -15.96, 0.68);
    theatres.push({ room, theatre });
  }
  art.prepare();
  const eyeTarget = new THREE.Vector3(),
    ray = new THREE.Vector3();
  let boom = 3.6,
    prevY = 0,
    lastClockMin = -1;
  let lighting = '';
  function follow(p, view, dt, walkers, weather) {
    const nowP = tor(Date.now());
    const mins = nowP.h * 60 + nowP.mi;
    if (mins !== lastClockMin) {
      lastClockMin = mins;
      for (const drawClock of clocks) drawClock(mins);
    }
    const seated = p.seated;
    if (seated) p = seated;
    const inside = plan.roomAt(p);
    const mood = inside?.venue ? weather + inside.key : 'hall';
    if (mood !== lighting) {
      lighting = mood;
      const venue = !!inside?.venue;
      const night = venue && weather === 'night', rain = venue && weather === 'rain';
      const dusk = venue && weather === 'sunset';
      const dark = ['ABSKY','INSCREEN','BTSTAGE','MPOPTICS'].includes(inside?.key);
      lum.color.set(night ? '#c4cce3' : dark ? '#b0c8e5' : dusk ? '#ffd6b6' : '#fff5df');
      lum.intensity = dark ? 0.54 : night ? 0.58 : dusk ? 0.74 : venue ? 0.87 : 1.03;
      key.color.set(dusk ? '#ffae61' : night ? '#e3b591' : rain ? '#c6dcff' : '#fff2de');
      key.intensity = dark ? 0.48 : night ? 0.59 : rain ? 0.7 : dusk ? 1.21 : 0.89;
      rim.color.set(night ? '#889ddd' : '#fffcf3');
      rim.intensity = dark ? 0.19 : night ? 0.26 : 0.32;
      glow.intensity = night ? 1.02 : 0.51;
    }
    if (inside) screens.get(inside.key)?.tick(Date.now() % 1800000);
    for (const { room, theatre } of theatres)
      theatre.visible = inside === room || (!inside && Math.hypot(room.x - p.x, room.z - p.z) < 19);
    for (const entry of venues) {
      const { room, axis } = entry;
      const near = !inside && Math.hypot(room.x - p.x, room.z - p.z) < 8;
      const visible = inside === room || near;
      if (visible && !entry.kit) entry.kit = buildVenue(room, axis, weather);
      if (entry.kit) {
        entry.kit.root.visible = visible;
        if (visible) entry.kit.tick(performance.now() * 0.001, weather);
      }
    }
    art.animate(walkers, dt);
    const yaw = view.yaw;
    const h = seated?.height ?? plan.elevation(p);
    prevY += (h - prevY) * (1 - Math.exp(-dt * 17));
    const pitch = clamp(view.pitch, inside?.venue && view.first ? -0.96 : 0.04, inside?.venue ? 1.07 : 0.65);
    const dx = -Math.sin(yaw),
      dz = Math.cos(yaw);
    let available = clamp(view.zoom * 0.835, 2.8, 5.7);
    if (inside?.venue && !view.first) {
      // Do not park the camera in a stack or display case. Also keep the
      // view in front of the rear lintel when looking in from the threshold.
      for (let r = 0.08; r < available; r += 0.09) {
        const x = p.x + r * dx, z = p.z + r * dz;
        if (inside.local({x, z}).d < 0.24 || inside.cameraBlocks.some((f) =>
          x > f.x0 - 0.08 && x < f.x1 + 0.08 && z > f.z0 - 0.08 && z < f.z1 + 0.08)) {
          available = Math.max(0, r - 0.19);
          break;
        }
      }
    }
    for (let r = 0.08; !view.first && r < available; r += 0.072) {
      if (plan.wall(p.x + r * dx, p.z + r * dz)) {
        available = Math.max(0, r - 0.155);
        break;
      }
    }
    boom = available < boom ? available : boom + (available - boom) * (1 - Math.exp(-dt * 7));
    const close = view.first || boom < 1.66;
    const F = canvas.clientWidth < canvas.clientHeight ? 73 : 63;
    if (camera.fov !== F) {
      camera.fov = F;
      camera.updateProjectionMatrix();
    }
    eyeTarget.set(p.x, prevY + (seated ? 1.52 : clamp(0.77 + boom * 0.186, 1.042, 1.44)), p.z);
    if (close) {
      camera.position.set(p.x, prevY + (seated ? 1.285 : 1.608), p.z);
      camera.rotation.set(0.125 - pitch, -yaw, 0, 'YXZ');
    } else {
      const rise = Math.min(2.4, boom * Math.tan(pitch) + (seated ? 0.38 : 0));
      camera.position.set(p.x + dx * boom, Math.min(4.065, eyeTarget.y + rise), p.z + dz * boom);
      camera.lookAt(eyeTarget);
    }
    camera.updateMatrixWorld();
    if (inside?.venue) {
      const offset = inside.at(-7, weather === 'sunset' ? -3.8 : 3.2);
      key.position.set(p.x + offset.x - inside.x, weather === 'sunset' ? 6.6 : 10.8, p.z + offset.z - inside.z);
    } else key.position.set(p.x + 3.2, 11.8, p.z + 4.2);
    key.target.position.set(p.x, 0, p.z);
    glow.position.set(p.x, 3.89, p.z);
    return close;
  }
  function pickIndoor(r, p) {
    const dy = r.direction.y;
    if (featured && p.z > 0 && r.direction.z < -0.001) {
      const dist = (0.224 - r.origin.z) / r.direction.z;
      const hit = ray.copy(r.direction).multiplyScalar(dist).add(r.origin);
      if (dist > 0 && Math.abs(hit.x - 5.25) < 1.82 && Math.abs(hit.y - 2.439) < 1.12)
        return { feature: featured };
    }
    // A door sign or the middle of its moving leaf also selects the room.
    let best = Infinity,
      selected;
    for (const room of plan.rooms) {
      const a = room.local(r.origin),
        b = room.local(ray.copy(r.origin).add(r.direction));
      if (b.d <= a.d || a.d > 0) continue;
      const t = -a.d / (b.d - a.d);
      if (t <= 0 || t >= best || t > 30) continue;
      const at = ray.copy(r.direction).multiplyScalar(t).add(r.origin);
      if (Math.abs(room.local(at).u) < 1.94 && at.y > 0 && at.y < 4.06 && plan.sight(p, room.at(0, -0.51))) {
        best = t;
        selected = room;
      }
    }
    if (selected) return { room: selected };
    if (dy >= -0.025) return null;
    let y = plan.elevation(p),
      hit;
    for (let j = 0; j < 4; j++) {
      const t = (y - r.origin.y) / dy;
      if (t <= 0 || t > 50) return null;
      hit = ray.copy(r.direction).multiplyScalar(t).add(r.origin);
      y = plan.elevation(hit);
    }
    return { point: { x: hit.x, z: hit.z } };
  }
  return {
    host,
    follow,
    screens,
    pick: pickIndoor,
    dispose() {
      for (const entry of venues) entry.kit?.dispose();
      key.shadow.map?.dispose();
      art.dispose();
      host.clear();
    },
  };
}
