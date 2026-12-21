// Move the existing campus camera down to human scale, retaining the user's
// map tools, time, layers and map camera for the return trip.
function enterWalkScene(world) {
  const saved = {
    view: { target: controls.target.clone(), dist: controls.dist, yaw: controls.yaw, pitch: controls.pitch },
    live: state.live,
    playing: state.playing,
    t: state.t,
    mode: state.mode,
    sel: state.sel,
    poi: state.poi,
    tool: workspace,
    pair: workspace === 'compare' ? getComparisonPair() : endpoints,
    collapsed: panelEl.classList.contains('collapsed'),
    ratio: renderer.getPixelRatio(),
    trees: crowns.visible,
    context: contextGroup.visible,
    subway: subwayGroup.visible,
    shadowBias: sun.shadow.normalBias,
    depthBias: sun.shadow.bias,
    near: camera.near,
    far: camera.far,
    fov: camera.fov,
  };
  stopTour();
  dismissSearch();
  closeMenus();
  leaveWorkspace();
  setHover(-1);
  state.sel = state.poi = -1;
  down = lastMove = null;
  tipEl.hidden = true;
  setOutline(-1);
  setLive(false);
  setPlaying(false);
  setMode('real');
  // A consistent autumn afternoon for everyone, including midnight visitors.
  setTime(Date.parse('2026-10-08T19:00:00Z'), true);
  controls.enabled = false;
  controls.pointers.clear();
  controls.mode = null;
  crowns.visible = trunks.visible = contextGroup.visible = true;
  // Keep the rail beds. updateStreetFade hides schematic subway ribbons at ground level.
  subwayGroup.visible = true;
  renderer.setPixelRatio(Math.min(saved.ratio, 1.45));
  camera.near = 0.065;
  camera.far = 680;
  // A narrower moving shadow frustum resolves the characters' feet without
  // redrawing the 4K map-sized cascade at every step.
  function resizeShadow(size) {
    if (sun.shadow.mapSize.x === size) return;
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.set(size, size);
  }
  resizeShadow(narrow() ? 1024 : 2048);
  renderer.shadowMap.autoUpdate = true;
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.000045;
  sun.intensity = 1.32;
  hemi.intensity = 0.76;
  hemi.groundColor.set('#c5ae98');
  const bounce = new THREE.DirectionalLight(0xffecd0, 0.4);
  scene.add(bounce, bounce.target);
  skyEl.style.background = 'linear-gradient(#76b4e8,#d5e7f2 54%,#fdf1db)';
  scene.fog.color.set('#dce9ef');
  const a = sun.shadow.camera;
  a.left = a.bottom = -40;
  a.right = a.top = 40;
  a.updateProjectionMatrix();
  const detail = walkSurfaceDetail();
  const transit = campusTransit(world);
  const atmosphere = campusAtmosphere(world, bounce, detail);
  const view = { yaw: -0.16, pitch: 0.255, zoom: 4.7 };
  let lastShadow = null,
    dist = 4.7,
    screenW = 0,
    screenH = 0;
  function resize(w, h, lobby) {
    screenW = w;
    screenH = h;
    camera.fov = lobby ? 38 : w < h ? 63 : 52;
    camera.aspect = w / h;
    const tall = w <= 690 && h > w * 1.08;
    const x = lobby && !tall ? Math.min(w * 0.255, 244) : 0;
    const y = lobby && tall ? Math.min(h * 0.345, 258) : 0;
    camera.setViewOffset(w, h, x, y, w, h);
    camera.updateProjectionMatrix();
  }
  function follow(p, lobby, dt, offset = 0) {
    const focus = controls.target;
    const tall = screenW <= 690 && screenH > screenW * 1.08;
    const yaw = lobby ? -0.16 : view.yaw;
    let pitch = lobby ? 0.085 : view.pitch;
    let radius = lobby
      ? tall
        ? Math.max(6.7, (3.05 * screenH) / Math.max(160, screenH - Math.min(screenH * 0.69, 516)))
        : 4.36
      : view.zoom;
    if (!lobby) {
      // Only solid walls shorten the boom. Near foliage is culled separately.
      const sx = -Math.sin(yaw),
        sz = Math.cos(yaw);
      const horizontal = radius * Math.cos(pitch);
      let r = 0.12;
      while (r < horizontal && !world.wall(p.x + r * sx, p.z + r * sz)) r += 0.14;
      if (r < horizontal) {
        const available = Math.max(0.18, r - 0.19);
        pitch = Math.max(pitch, Math.acos(clamp(available / Math.min(radius, 3.1), 0, 1)));
        radius = Math.min(radius, available / Math.cos(pitch));
      }
      dist = radius < dist ? radius : dist + (radius - dist) * (1 - Math.exp(-dt * 6));
      radius = dist;
    }
    const aim = lobby ? 1.02 : Math.min(1.54, 1.17 + 0.12 * radius - 0.8 * Math.max(0, pitch - 0.5));
    focus.set(p.x, aim, p.z);
    const length = radius * Math.cos(pitch);
    camera.position.set(p.x - Math.sin(yaw) * length, aim + radius * Math.sin(pitch), p.z + Math.cos(yaw) * length);
    camera.lookAt(focus);
    if (view.first && !lobby) {
      camera.position.set(p.x, 1.605, p.z);
      camera.rotation.set(0.155 - view.pitch, -yaw, 0, 'YXZ');
    }
    camera.updateMatrixWorld();
    detail.update(radius, p);
    bounce.position.copy(focus).add(new THREE.Vector3(-5, 7, 4));
    bounce.target.position.copy(focus);
    if (!lastShadow || world.distance(lastShadow, p) > 12) {
      lastShadow = { x: p.x, z: p.z };
      sun.target.position.copy(focus);
      sun.position.copy(focus).addScaledVector(sunDir, 2200);
      sun.castShadow = atmosphere.current !== 'rain';
      renderer.shadowMap.needsUpdate = true;
    }
    updateStreetFade(radius);
    atmosphere.update(p, performance.now());
    transit.update(p, Date.now() + offset);
  }
  function leave() {
    atmosphere.dispose();
    transit.dispose();
    detail.restore();
    scene.remove(bounce, bounce.target);
    controls.enabled = true;
    controls.jumpTo(saved.view);
    renderer.setPixelRatio(saved.ratio);
    renderer.shadowMap.autoUpdate = true;
    renderer.shadowMap.needsUpdate = true;
    resizeShadow(SM);
    sun.shadow.normalBias = saved.shadowBias;
    sun.shadow.bias = saved.depthBias;
    camera.near = saved.near;
    camera.far = saved.far;
    camera.fov = saved.fov;
    crowns.visible = trunks.visible = saved.trees;
    contextGroup.visible = saved.context;
    subwayGroup.visible = saved.subway;
    setMode(saved.mode);
    setTime(saved.live ? Date.now() : saved.t, true);
    setLive(saved.live);
    setPlaying(saved.playing);
    if (saved.tool) openWorkspace(saved.tool, ...saved.pair, false);
    else if (saved.poi >= 0) selectPoi(saved.poi, false);
    else select(saved.sel, false);
    panelEl.classList.toggle('collapsed', saved.collapsed);
    layout();
    dirty = true;
  }
  function season(key) {
    lastShadow = null;
    atmosphere.set(key);
  }
  return {
    view,
    follow,
    resize,
    leave,
    season,
    get weather() {
      return atmosphere.current;
    },
    get tram() {
      return transit.distance;
    },
  };
}

// A depth-tested trail, white direction marks and a ring at the outdoor stop.
// Geometry is built once per trip; no mesh allocation in the render loop.
function walkTrail(route, host = scene, floor = null) {
  const root = new THREE.Group();
  const verts = [],
    arrows = [];
  const path = route.points;
  function quad(buf, a, b, width, y) {
    if (floor && Math.hypot(b.x - a.x, b.z - a.z) > 0.34) {
      const middle = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
      quad(buf, a, middle, width, y);
      quad(buf, middle, b, width, y);
      return;
    }
    const base = floor ? floor.elevation({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }) : 0;
    y += base;
    const dx = b.x - a.x,
      dz = b.z - a.z,
      scale = width / (Math.hypot(dx, dz) || 1);
    const u = dz * scale,
      v = -dx * scale;
    buf.push(
      a.x + u,
      y,
      a.z + v,
      a.x - u,
      y,
      a.z - v,
      b.x + u,
      y,
      b.z + v,
      b.x + u,
      y,
      b.z + v,
      b.x - u,
      y,
      b.z - v,
      a.x - u,
      y,
      a.z - v,
    );
  }
  function pieces(list, c, order) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
    const m = new THREE.MeshBasicMaterial({
      color: c,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.renderOrder = floor ? 6 + order : order;
    root.add(mesh);
  }
  for (let j = 1; j < path.length; j++) quad(verts, path[j - 1], path[j], 0.155, 0.035);
  for (let d = 0.75; d < route.distance; d += 1.9) {
    const p = route.at(d),
      q = route.at(d + 0.27),
      yaw = facePoint(p, q);
    for (const s of [-1, 1])
      quad(arrows, q, { x: p.x + 0.107 * s * Math.cos(yaw), z: p.z + 0.107 * s * Math.sin(yaw) }, 0.033, 0.043);
  }
  pieces(verts, '#007c80', -1);
  pieces(arrows, '#eaffdd', 0);
  const goal = path.at(-1);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.61, 0.76, 42).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#f49a34', toneMapped: false }),
  );
  ring.position.set(goal.x, (floor?.elevation(goal) || 0) + 0.048, goal.z);
  root.add(ring);
  host.add(root);
  return () => {
    root.removeFromParent();
    for (const obj of root.children) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  };
}

// A static north-up bitmap for the HUD, drawn once directly from the same OSM
// data. Positions and the selected route are small overlays on each update.
function walkRadar(data) {
  const base = document.createElement('canvas');
  base.width = 1700;
  base.height = 1920;
  const c = base.getContext('2d');
  c.translate(850, 960);
  c.fillStyle = '#dfe9d1';
  c.fillRect(-850, -960, 1700, 1920);
  const line = (ring) => {
    c.moveTo(ring[0] / 10, -ring[1] / 10);
    for (let j = 2; j < ring.length; j += 2) c.lineTo(ring[j] / 10, -ring[j + 1] / 10);
  };
  c.lineJoin = c.lineCap = 'round';
  for (const [type, width] of [
    ['major', 13],
    ['minor', 8],
    ['service', 4],
    ['path', 2.4],
  ]) {
    c.strokeStyle = type === 'path' ? '#fbfcf6' : '#fff';
    c.lineWidth = width;
    c.beginPath();
    for (const r of data.roads[type] || []) line(r);
    c.stroke();
  }
  for (const g of data.geo) {
    if (g.x) continue;
    c.fillStyle = data.meta[g.m].cp ? '#829bb1' : '#b3c1c7';
    c.beginPath();
    line(g.o);
    for (const r of g.h || []) line(r);
    c.fill('evenodd');
  }
  function draw(canvas, p, yaw, peers, route, guide) {
    const ctx = canvas.getContext('2d'),
      s = canvas.width;
    ctx.save();
    ctx.clearRect(0, 0, s, s);
    ctx.fillStyle = '#edf1ef';
    ctx.fillRect(0, 0, s, s);
    ctx.translate(s / 2, s / 2);
    ctx.scale(s / 168, s / 168);
    ctx.drawImage(base, p.x + 766, p.z + 876, 168, 168, -84, -84, 168, 168);
    if (route) {
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const q of route.points) ctx.lineTo(q.x - p.x, q.z - p.z);
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.lineWidth = 3.6;
      ctx.strokeStyle = '#007a7f';
      ctx.stroke();
    }
    function dot(a, color, r) {
      const dx = a.x - p.x,
        dz = a.z - p.z,
        f = Math.min(1, 74 / (Math.hypot(dx, dz) || 1));
      ctx.beginPath();
      ctx.arc(dx * f, dz * f, r, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
    }
    if (route) dot(route.points.at(-1), '#e2801a', 5.5);
    if (guide) dot(guide.p, '#efa024', 4);
    for (const peer of peers.values()) dot(peer.actor.p, '#9c326c', 5);
    ctx.rotate(yaw);
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(8, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#142f57';
    ctx.fill();
    ctx.restore();
  }
  draw.base = base;
  return draw;
}
