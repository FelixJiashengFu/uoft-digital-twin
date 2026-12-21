// Small-scale details reserved for the street camera. All tiles and instances
// are generated locally. None of these decorations change the OSM footprint.
function walkSurfaceDetail() {
  let state = 93715;
  const rnd = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const materials = [],
    textures = [];
  function tile(style) {
    const size = 512,
      sheet = document.createElement('canvas');
    sheet.width = sheet.height = size;
    const c = sheet.getContext('2d');
    const grey = (v) => `rgb(${v},${v},${v})`;
    c.fillStyle = grey(232);
    c.fillRect(0, 0, size, size);
    if (style === 'brick') {
      c.fillStyle = grey(143);
      c.fillRect(0, 0, size, size);
      for (let j = 0; j < 8; j++)
        for (let i = -1; i < 4; i++) {
          const x = i * 128 + (j % 2) * 64,
            y = j * 64;
          c.fillStyle = grey(255);
          c.fillRect(x + 1, y + 1, 126, 62);
          c.fillStyle = grey(210 + rnd() * 32);
          c.fillRect(x + 2, y + 2, 125, 61);
        }
    } else if (style === 'grass') {
      for (let k = 0; k < 5800; k++) {
        const x = rnd() * 512,
          y = rnd() * 512;
        c.fillStyle = k % 3 ? '#8080402a' : '#ffffff54';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 1 + rnd() * 3, y - 1);
        c.lineTo(x + 3 - rnd() * 8, y - 4 - rnd() * 6);
        c.closePath();
        c.fill();
      }
    }
    const pixels = c.getImageData(0, 0, size, size),
      p = pixels.data;
    for (let j = 0; j < p.length; j += 4) {
      const n = (rnd() - 0.5) * (style === 'grass' ? 42 : 26);
      p[j] += n;
      p[j + 1] += n;
      p[j + 2] += n;
    }
    c.putImageData(pixels, 0, 0);
    const t = new THREE.CanvasTexture(sheet);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    textures.push(t);
    return t;
  }
  const paving = tile('brick'),
    lawn = tile('grass'),
    aggregate = tile('stone');
  for (const mesh of groundGroup.children) {
    const order = mesh.renderOrder;
    if (order === -40 || order === -15 || order === -22) continue;
    const old = mesh.material,
      m = old.clone(),
      g = mesh.geometry;
    const source = g.getAttribute('position');
    const uv = new Float32Array(source.count * 2);
    const green = order <= -24 && order >= -28;
    const pavers = order === -20 || order === -29;
    const unit = pavers ? 2.4 : green ? 4.3 : 3.5;
    for (let i = 0; i < source.count; i++) {
      const x = source.getX(i),
        z = source.getZ(i);
      uv[2 * i] = (0.961 * x - 0.277 * z) / unit;
      uv[2 * i + 1] = (0.277 * x + 0.961 * z) / unit;
    }
    const oldUV = g.getAttribute('uv');
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    m.map = pavers ? paving : green ? lawn : aggregate;
    if (green) m.color.lerp(new THREE.Color('#689648'), 0.5);
    if (pavers) m.color.set(order === -20 ? '#e1cfb7' : '#c9bfb1');
    if (order === -39) m.color.set('#dbcbb5');
    mesh.material = m;
    materials.push(() => {
      mesh.material = old;
      m.dispose();
      if (oldUV) g.setAttribute('uv', oldUV);
      else g.deleteAttribute('uv');
    });
  }
  const boom = { value: 4.7 };
  for (const tree of [trunks, crowns]) {
    const old = tree.material,
      m = old.clone();
    // A near trunk that aligns with the camera should not obscure the player.
    // Cull complete instances in the colour pass; their shadows stay stable.
    m.customProgramCacheKey = () => (tree === trunks ? 'walk-bark' : 'walk-canopy');
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uBoom = boom;
      shader.vertexShader =
        'uniform float uBoom;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
        vec4 centre=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float width=${tree === trunks ? '0.63' : 'length(instanceMatrix[0].xyz)'};
        if (centre.z > -uBoom+${tree === trunks ? '-.18' : '-.6'} && abs(centre.x)<width &&
          ${tree === trunks ? 'true' : 'centre.y<width*1.13+.48'}) mvPosition.xyz=vec3(0.,0.,5.);
        gl_Position=projectionMatrix*mvPosition;`,
        );
    };
    tree.material = m;
    materials.push(() => {
      tree.material = old;
      m.dispose();
    });
  }
  const palette = ['#d67023', '#daa630', '#c34622', '#e7b544', '#ae5c24', '#cd7a34'].map((s) => new THREE.Color(s));
  const edge = [
    [0, -0.75],
    [0.115, -0.45],
    [0.4, -0.56],
    [0.31, -0.21],
    [0.73, -0.26],
    [0.6, 0.04],
    [0.77, 0.13],
    [0.24, 0.36],
    [0.31, 0.52],
    [0.04, 0.41],
    [0, 0.73],
    [-0.05, 0.41],
    [-0.34, 0.51],
    [-0.27, 0.34],
    [-0.78, 0.09],
    [-0.53, -0.02],
    [-0.72, -0.3],
    [-0.27, -0.21],
    [-0.36, -0.55],
    [-0.09, -0.45],
  ];
  const leaf = new THREE.BufferGeometry(),
    verts = [];
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i],
      b = edge[(i + 1) % edge.length];
    verts.push(0, 0.08, 0, a[0], 0, a[1], b[0], 0, b[1]);
  }
  leaf.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  leaf.computeVertexNormals();
  const leaves = new THREE.InstancedMesh(leaf, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 5400);
  leaves.frustumCulled = false;
  leaves.receiveShadow = true;
  leaves.renderOrder = -3;
  scene.add(leaves);
  const obj = new THREE.Object3D();
  const trees = crowns.userData.base;
  let last;
  function update(radius, p) {
    boom.value = radius;
    if (last && Math.hypot(last.x - p.x, last.z - p.z) < 18) return;
    last = { x: p.x, z: p.z };
    let count = 0;
    for (let i = 0; i < trees.length && count < leaves.instanceMatrix.count; i++) {
      const tree = trees[i];
      if (Math.hypot(tree.x - p.x, tree.z - p.z) > 49) continue;
      state = 1177 * 100 + i;
      const amount = 12 + Math.floor(rnd() * 27);
      for (let j = 0; j < amount && count < leaves.instanceMatrix.count; j++) {
        const a = rnd() * 2 * Math.PI,
          r = 0.2 + Math.sqrt(rnd()) * tree.R * 1.37;
        obj.position.set(tree.x + r * Math.cos(a), 0.009 + rnd() * 0.012, tree.z + r * Math.sin(a));
        obj.rotation.set(0.12 * (rnd() - 0.5), rnd() * 2 * Math.PI, 0);
        obj.scale.setScalar(0.043 + rnd() * 0.069);
        obj.updateMatrix();
        leaves.setMatrixAt(count, obj.matrix);
        leaves.setColorAt(count, palette[Math.floor(rnd() * palette.length)]);
        count++;
      }
    }
    leaves.count = count;
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  }
  function restore() {
    leaves.removeFromParent();
    leaves.dispose();
    leaf.dispose();
    leaves.material.dispose();
    for (const reset of materials) reset();
    for (const t of textures) t.dispose();
  }
  function season(name) {
    leaves.visible = ['autumn', 'sunset', 'night'].includes(name);
    last = null;
  }
  return { update, restore, season };
}
