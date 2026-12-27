// Local origin at the door, +X to the right, -Z into the room. Static objects
// share geometry, materials and one instanced draw per primitive and finish.
// Batches attach to this room (never the floor), so invisible rooms cost no draws.
function venueKit(room, initialWeather) {
  let weather = initialWeather;
  const seasonal = [];
  const root = new THREE.Group(),
    assets = new Set(),
    shapes = new Map(),
    materials = new Map();
  const sets = new Map(),
    textures = new Map(),
    animations = [];
  const own = (asset) => {
    assets.add(asset);
    return asset;
  };
  const finishMaterial = venueFinish(own, room.width, room.depth);
  const matrix = new THREE.Matrix4(),
    temp = new THREE.Object3D();
  const v = (a) => new THREE.Vector3(...a);
  const up = new THREE.Vector3(0, 1, 0);
  const pi = Math.PI;
  let seed = [...room.key].reduce((x, s) => (x * 31 + s.charCodeAt(0)) >>> 0, 13);
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function shape(key, create) {
    if (!shapes.has(key)) shapes.set(key, own(create()));
    return shapes.get(key);
  }
  function group(parent, x = 0, y = 0, z = 0, angle = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = angle;
    parent.add(g);
    return g;
  }
  function material(mode) {
    if (!materials.has(mode)) {
      const mat =
        mode === 'lit'
          ? new THREE.MeshBasicMaterial({ toneMapped: false })
          : mode === 'glass'
            ? new THREE.MeshPhongMaterial({ opacity: 0.19, transparent: true, depthWrite: false, shininess: 68 })
            : mode === 'metal'
              ? new THREE.MeshPhongMaterial({ shininess: 45, specular: 0x505358 })
              : new THREE.MeshLambertMaterial();
      if (mode === 'shell' || mode === 'solid') finishMaterial(mat);
      materials.set(mode, own(mat));
    }
    return materials.get(mode);
  }
  function piece(g, kind, geometry, c, x, y, z, w, h, l, rot, mode = 'solid') {
    const key = kind + '.' + mode;
    if (!sets.has(key)) sets.set(key, { geometry, mode, list: [] });
    temp.position.set(x, y, z);
    temp.scale.set(w, h, l);
    if (rot?.isQuaternion) temp.quaternion.copy(rot);
    else temp.rotation.set(...(rot || [0, 0, 0]));
    temp.updateMatrix();
    sets.get(key).list.push({ g, m: temp.matrix.clone(), c });
  }
  function box(g, c, x, y, z, w, h, l, rot, mode) {
    piece(
      g,
      'box',
      shape('box', () => new THREE.BoxGeometry()),
      c,
      x,
      y,
      z,
      w,
      h,
      l,
      rot,
      mode,
    );
  }
  function rod(g, c, a, b, r, mode, top = 1, sides = 12) {
    const delta = v(b).sub(v(a)),
      height = delta.length();
    if (height < 0.00001) return;
    const centre = v(a).lerp(v(b), 0.5),
      q = new THREE.Quaternion().setFromUnitVectors(up, delta.normalize());
    const id = 'cylinder' + top + '/' + sides;
    piece(
      g,
      id,
      shape(id, () => new THREE.CylinderGeometry(top, 1, 1, sides)),
      c,
      centre.x,
      centre.y,
      centre.z,
      r,
      height,
      r,
      q,
      mode,
    );
  }
  function post(g, c, x, y, z, r, h, mode, top, sides) {
    rod(g, c, [x, y, z], [x, y + h, z], r, mode, top, sides);
  }
  function beam(g, c, a, b, w, depth = w, mode) {
    const delta = v(b).sub(v(a)),
      distance = delta.length();
    if (!distance) return;
    const m = v(a).lerp(v(b), 0.5),
      q = new THREE.Quaternion().setFromUnitVectors(up, delta.normalize());
    box(g, c, m.x, m.y, m.z, w, distance, depth, q, mode);
  }
  function ball(g, c, x, y, z, r, h = r, l = r, mode, rot) {
    piece(
      g,
      'ball',
      shape('ball', () => new THREE.SphereGeometry(1, 16, 10)),
      c,
      x,
      y,
      z,
      r,
      h,
      l,
      rot,
      mode,
    );
  }
  function rock(g, c, x, y, z, r, h, l, rot) {
    piece(
      g,
      'rock',
      shape('rock', () => new THREE.IcosahedronGeometry(1)),
      c,
      x,
      y,
      z,
      r,
      h,
      l,
      rot,
    );
  }
  function ring(g, c, x, y, z, r, t, rot = [pi / 2, 0, 0], mode = 'metal') {
    const ratio = Math.round((t / r) * 1000) / 1000;
    const id = 'ring' + ratio;
    piece(
      g,
      id,
      shape(id, () => new THREE.TorusGeometry(1, ratio, 6, 48)),
      c,
      x,
      y,
      z,
      r,
      r,
      r,
      rot,
      mode,
    );
  }
  function texture(id, width, height, paint) {
    if (textures.has(id)) return textures.get(id);
    const a = document.createElement('canvas');
    a.width = width;
    a.height = height;
    const ctx = a.getContext('2d');
    const t = own(new THREE.CanvasTexture(a));
    const first = [...id].reduce((s, c) => Math.imul(s ^ c.charCodeAt(0), 16777619) >>> 0, seed);
    function redraw() {
      // Keep the skyline and floor grain stationary when changing seasons.
      const before = seed;
      seed = first;
      ctx.save();
      ctx.clearRect(0, 0, width, height);
      paint(ctx, width, height, rand, weather);
      ctx.restore();
      seed = before;
      t.needsUpdate = true;
    }
    if (id.startsWith('day') || id === 'archTop' || id === 'floor' || id === 'sky') {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      seasonal.push(redraw);
      redraw();
    } else paint(ctx, width, height, rand, weather);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    textures.set(id, t);
    return t;
  }
  // Instanced textured planes keep repeated panes, posters and displays cheap.
  function panel(g, map, x, y, z, w, h, rot, shaded = false, alpha = false) {
    const id = 'panel' + map.id + (shaded ? 's' : '') + (alpha ? 'a' : '');
    if (!materials.has(id)) {
      const opts = { map, alphaTest: alpha ? 0.38 : 0 };
      materials.set(
        id,
        own(
          shaded
            ? new THREE.MeshLambertMaterial(opts)
            : new THREE.MeshBasicMaterial({ ...opts, toneMapped: false }),
        ),
      );
    }
    piece(
      g,
      'plane',
      shape('plane', () => new THREE.PlaneGeometry()),
      '#ffffff',
      x,
      y,
      z,
      w,
      h,
      1,
      rot,
      id,
    );
  }
  function object(g, geo, mat, x, y, z, rot) {
    const mesh = new THREE.Mesh(own(geo), own(mat));
    mesh.position.set(x, y, z);
    if (rot) mesh.rotation.set(...rot);
    g.add(mesh);
    return mesh;
  }
  function animate(tick) {
    animations.push(tick);
  }
  function finish() {
    root.updateMatrixWorld(true);
    const colour = new THREE.Color();
    for (const { geometry, mode, list } of sets.values()) {
      const mesh = own(new THREE.InstancedMesh(geometry, material(mode), list.length));
      for (let i = 0; i < list.length; i++) {
        const { g, m, c } = list[i];
        mesh.setMatrixAt(i, matrix.multiplyMatrices(g.matrixWorld, m));
        mesh.setColorAt(i, colour.set(c));
      }
      mesh.frustumCulled = false;
      mesh.castShadow = mode === 'solid' || mode === 'metal';
      mesh.receiveShadow = mode !== 'lit';
      root.add(mesh);
    }
    // Only plain transform groups were needed during baking. Keep live meshes.
    function prune(g) {
      for (const child of [...g.children])
        if (child.isGroup && !child.userData.live) {
          prune(child);
          if (!child.children.length) g.remove(child);
        }
    }
    prune(root);
    sets.clear();
  }
  return {
    root,
    room,
    rand,
    own,
    group,
    box,
    rod,
    post,
    ball,
    rock,
    ring,
    beam,
    panel,
    texture,
    object,
    animate,
    finish,
    tick(t, preset) {
      if (weather !== preset) {
        weather = preset;
        for (const redraw of seasonal) redraw();
      }
      for (const fn of animations) fn(t);
    },
    dispose() {
      root.removeFromParent();
      for (const asset of assets) {
        asset.dispose();
        // Release the CPU backing store as well as the WebGL texture. A
        // long tour can otherwise leave a full floor of canvases pending GC.
        if (asset.isCanvasTexture) asset.image.width = asset.image.height = 0;
      }
      assets.clear();
      materials.clear();
      shapes.clear();
      animations.length = seasonal.length = 0;
      textures.clear();
      root.clear();
    },
  };
}

// Rooms are created on approach. A closed door at the far end of a corridor
// should not allocate the floor textures or geometry of an unseen room.
function buildVenue(room, axis, weather) {
  const kit = venueKit(room, weather);
  const style = room.venue.layout ? galleryStyle(room.venue.skin) : venueStyle(room.key);
  if (room.venue.layout) galleryShell(kit, style);
  else venueShell(kit, style);
  galleryDetails(kit, style);
  for (const item of room.fixtures) {
    const g = kit.group(kit.root, item.x, 0, -item.d, (item.turn * Math.PI) / 2);
    if (item.scale) g.scale.setScalar(item.scale);
    const model = item.scale ? { ...item, w: item.w / item.scale, l: item.l / item.scale } : item;
    if (room.venue.layout && galleryFixture(kit, g, model, style)) continue;
    if (venueFurniture(kit, g, model, style)) continue;
    if (venueStage(kit, g, model, style)) continue;
    if (venueWorkshop(kit, g, model, style)) continue;
    if (venueEngineering(kit, g, model, style)) continue;
    if (venueExhibition(kit, g, model, style)) continue;
    if (venueLife(kit, g, model, style)) continue;
    throw new Error('Unknown interior fixture ' + item.kind);
  }
  kit.finish();
  axis.add(kit.root);
  return kit;
}
