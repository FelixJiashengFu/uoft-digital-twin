// Procedural visual detail only. Keep the footprint, roof, heights, picking mesh
// and analysis colours intact. No extra scene textures are fetched.
function installSceneDetail() {
  // Bake one repeating tile per style. R scales the mapped wall colour, G
  // adds blue skylight, B masks lit glazing. Mipmaps average the small details
  // into a stable tone when one storey occupies only a couple of pixels.
  function tile(style) {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 128;
    const ctx = sheet.getContext('2d');
    const rect = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };
    const wall = (v) => 'rgb(' + v + ',0,0)';
    rect(0, 0, 128, 128, wall(196));
    if (!style) { // folded roof seams
      for (let x = 0; x < 128; x += 32) {
        rect(x, 0, 2, 128, wall(148));
        rect(x + 2, 0, 1, 128, wall(232));
      }
      rect(0, 0, 128, 1, wall(156));
    } else {
      const arch = style === 2, modern = style >= 3;
      if (!modern) {
        const row = arch ? 12.8 : 4, brick = arch ? 32 : 12.8;
        for (let i = 0; i * row < 128; i++) {
          rect(0, i * row, 128, 0.7, wall(148));
          for (let j = 0; j * brick < 128; j++) {
            rect((j + (i % 2) * 0.5) * brick, i * row, 0.7, row, wall(152));
          }
        }
      }
      const width = [0, 60, 64, 100, 122][style], x = (128 - width) / 2;
      const top = [0, 22, 16, 25, 9][style], bottom = modern ? 103 : 99;
      // Lintel, reveal and projecting sill.
      const opening = (pad, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x - pad, bottom);
        if (arch) ctx.arc(64, top + width / 2, width / 2 + pad, Math.PI, 2 * Math.PI);
        else { ctx.lineTo(x - pad, top - pad); ctx.lineTo(128 - x + pad, top - pad); }
        ctx.lineTo(128 - x + pad, bottom);
        ctx.fill();
      };
      opening(modern ? 3 : 6, wall(modern ? 118 : 236));
      opening(2, wall(78));
      const sky = ctx.createLinearGradient(0, top, 0, bottom);
      sky.addColorStop(0, 'rgb(10,44,130)');
      sky.addColorStop(0.12, 'rgb(12,164,218)');
      sky.addColorStop(1, 'rgb(14,36,240)');
      opening(0, sky);
      for (const u of (modern ? [0.33, 0.67] : [0.5])) rect(x + u * width - 1, top, 2, bottom - top, wall(118));
      rect(x, top + (bottom - top) * 0.38, width, 2, wall(105));
      rect(x - 5, bottom, width + 10, 3, wall(239));
      rect(x - 5, bottom + 3, width + 10, 2, wall(110));
      rect(0, 0, 128, 2, wall(142));
      rect(0, 2, 128, 1, wall(227));
    }
    const tex = new THREE.CanvasTexture(sheet);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return { value: tex };
  }

  function facade(m) {
    if (/^(roof|shed|garage|garages|carport|bridge|parking|service|construction|grandstand)$/.test(m.b)) return 0;
    if (m.mat === 'glass') return 4;
    if (/^(stone|sandstone)$/.test(m.mat) || m.b === 'church' || m.b === 'chapel') return 2;
    if (m.mat === 'brick') return 1;
    if (m.mat === 'concrete' || m.h > 30 || m.b === 'office') return 3;
    return m.c === 'academic' && !m.her ? 3 : 1;
  }

  for (const c of chunkMap.values()) {
    if (!c.mesh) continue;
    const g = c.mesh.geometry;
    const a = g.attributes.position, n = g.attributes.normal;
    const bay = new THREE.BufferAttribute(new Float32Array(a.count * 4), 4);
    g.setAttribute('bay', bay);
    // walls() emits each quad as two unindexed triangles. Fit complete
    // windows between its corners and complete storeys within each part.
    for (let v = 0; v < a.count;) {
      if (c.roofArr[v] || n.getY(v) !== 0) {
        if (c.roofArr[v]) for (let j = v; j < v + 3; j++) {
          const x = a.getX(j), z = a.getZ(j);
          bay.setXYZW(j, (x + z * 0.28) / 9, (z - x * 0.28) / 9, -1, 0);
        }
        v += 3;
        continue;
      }
      const m = meta[geo[c.faceArr[v / 3]].m];
      const style = facade(m);
      const w = Math.hypot(a.getX(v + 1) - a.getX(v), a.getZ(v + 1) - a.getZ(v));
      const h = a.getY(v + 2) - a.getY(v);
      if (style && h >= 2.5 && w >= 1.7) {
        const nx = Math.max(1, Math.round(w / (style === 2 ? 3.4 : 3.1)));
        const floor = m.l && m.h / m.l >= 2.5 && m.h / m.l <= 5 ? m.h / m.l : 3.6;
        const ny = Math.max(1, Math.round(h / floor));
        const seed = (hash(m.id) % 967) + (v % 331);
        bay.setXYZW(v, 0, 0, style, seed);
        bay.setXYZW(v + 1, nx, 0, style, seed);
        bay.setXYZW(v + 2, nx, ny, style, seed);
        bay.setXYZW(v + 3, 0, 0, style, seed);
        bay.setXYZW(v + 4, nx, ny, style, seed);
        bay.setXYZW(v + 5, 0, ny, style, seed);
      }
      v += 6;
    }
  }

  const tiles = { uRoof: tile(0), uBrick: tile(1), uStone: tile(2), uPanel: tile(3), uGlass: tile(4) };
  buildingMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, winUniforms, tiles);
    const vary = 'varying vec4 vBay; varying float vOcc; varying float vLevel;';
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 bay; attribute float occ; ' + vary)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBay = bay; vOcc = occ; vLevel = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        ${vary}
        uniform float uNight, uWin, uGlow;
        uniform sampler2D uRoof, uBrick, uStone, uPanel, uGlass;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float winLit = 0.0;
        if (uWin > 0.5) {
          vec2 uvBay = vBay.xy;
          if (vBay.z < -0.5) {
            diffuseColor.rgb *= texture2D(uRoof, uvBay).r * 1.26;
          } else {
            if (vBay.z > 0.5) {
              vec3 t;
              if      (vBay.z < 1.5) t = texture2D(uBrick, uvBay).rgb;
              else if (vBay.z < 2.5) t = texture2D(uStone, uvBay).rgb;
              else if (vBay.z < 3.5) t = texture2D(uPanel, uvBay).rgb;
              else                   t = texture2D(uGlass, uvBay).rgb;
              vec2 cell = floor(uvBay) + floor(vBay.w + 0.5);
              float rnd = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
              vec2 footprint = fwidth(uvBay);
              float farView = smoothstep(0.22, 0.75, max(footprint.x, footprint.y));
              float glass = mix(0.65 + rnd * 0.65, 1.0, farView);
              diffuseColor.rgb = diffuseColor.rgb * t.r * 1.3 + vec3(0.105, 0.18, 0.25) * t.g * glass;
              float occupied = 0.06 + vOcc * 0.85;
              winLit = t.b * mix(step(rnd, occupied), occupied * 0.16, farView);
              winLit *= mix(0.7, 0.26, smoothstep(0.08, 0.48, max(footprint.x, footprint.y)));
            }
            diffuseColor.rgb *= 0.68 + 0.32 * smoothstep(0.0, 4.0, vLevel);
          }
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.74, 0.42) * winLit * uNight * 1.2;
        totalEmissiveRadiance += diffuseColor.rgb * uGlow;`);
  };

  // A narrow feathered strip at the foot of ground-level walls suggests
  // ambient occlusion without another render pass or a full-screen filter.
  function shadeWalls(campus, group) {
    const vertices = [], colors = [], indices = [];
    for (const g of geo) {
      if (g.x || g.z[0] > 1 || g.z[1] < 12 || !!meta[g.m].cp !== campus) continue;
      const ring = g.o, size = ring.length;
      const width = clamp(g.z[1] / 65, 1.2, 4);
      const start = vertices.length / 3;
      const outward = (i, j) => {
        const x = ring[j + 1] - ring[i + 1], z = ring[j] - ring[i];
        const length = Math.hypot(x, z) || 1;
        return [x / length, z / length];
      };
      let prev = outward(size - 2, 0);
      for (let i = 0; i < size; i += 2) {
        const x = ring[i] / 10, z = -ring[i + 1] / 10;
        const next = outward(i, (i + 2) % size);
        const scale = width / Math.max(0.6, 1 + prev[0] * next[0] + prev[1] * next[1]);
        vertices.push(x, 0, z, x + scale * (prev[0] + next[0]), 0, z + scale * (prev[1] + next[1]));
        colors.push(1, 1, 1, 0.29, 1, 1, 1, 0);
        const j = start + i, k = start + (i + 2) % size;
        indices.push(j, k + 1, k, j, j + 1, k + 1);
        prev = next;
      }
    }
    if (!indices.length) return;
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    geom.setIndex(indices);
    const shade = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({
      color: 0x0b1722, vertexColors: true, transparent: true, depthWrite: false,
    }));
    shade.renderOrder = -2;
    group.add(shade);
  }
  shadeWalls(true, campusGroup);
  shadeWalls(false, contextGroup);

  // Suggest road lighting at night with one instanced ground layer. These
  // stylised pools are sampled along road centrelines, not mapped fixtures.
  const pools = [];
  for (const [type, radius, spacing] of [['major', 19, 32], ['minor', 13, 29]]) {
    for (const line of D.roads[type] || []) {
      let step = spacing / 2;
      for (let i = 2; i < line.length; i += 2) {
        const x = line[i - 2] / 10, z = -line[i - 1] / 10;
        const dx = line[i] / 10 - x, dz = -line[i + 1] / 10 - z;
        const len = Math.hypot(dx, dz);
        for (; step < len; step += spacing) {
          const offset = ROAD_STYLE[type][1] * 0.78;
          pools.push([x + (step * dx - offset * dz) / len, z + (step * dz + offset * dx) / len, radius]);
        }
        step -= len;
      }
    }
  }
  const light = document.createElement('canvas');
  light.width = light.height = 64;
  const brush = light.getContext('2d');
  const glow = brush.createRadialGradient(32, 32, 0, 32, 32, 32);
  glow.addColorStop(0, 'rgba(255,225,162,1)');
  glow.addColorStop(0.08, 'rgba(250,185,111,0.63)');
  glow.addColorStop(0.38, 'rgba(255,160,110,0.32)');
  glow.addColorStop(1, 'rgba(255,148,98,0)');
  brush.fillStyle = glow;
  brush.fillRect(0, 0, 64, 64);
  const lights = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(light), blending: THREE.AdditiveBlending,
      transparent: true, depthWrite: false, fog: false, toneMapped: false }), pools.length);
  const lamp = new THREE.Matrix4();
  pools.forEach(([x, z, radius], i) => lights.setMatrixAt(i, lamp.makeScale(radius, 1, radius).setPosition(x, 0, z)));
  lights.renderOrder = -1;
  streetGroup.add(lights);

  scene.onBeforeRender = () => {
    lights.material.opacity = 0.67 * winUniforms.uNight.value * winUniforms.uWin.value;
    lights.visible = lights.material.opacity > 0.005;
    // Haze softens distant context without obscuring the model when zoomed out.
    const distance = camera.position.distanceTo(controls.target);
    scene.fog.near = campusWalk.active ? 54 : Math.max(390, distance * 0.76);
    scene.fog.far = campusWalk.active ? (scene.userData.walkFog || 340) : 1700 + distance * 1.5;
  };

  if (!crowns) return;
  // Keep all trees instanced and preserve the per-date scales and colours.
  const canopy = crowns.geometry, p = canopy.attributes.position;
  const leaf = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const u = 0.97 + 0.13 * Math.sin(49 * x + 17 * y + 21 * z);
    p.setXYZ(i, x * u, y * u, z * u);
    const value = 0.86 + 0.27 * y + 0.65 * (u - 1);
    leaf.setXYZ(i, value, value, value);
  }
  canopy.setAttribute('color', leaf);
  canopy.computeVertexNormals();
  crowns.material.vertexColors = true;

  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 64;
  const ctx = sheet.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(7,25,35,0.40)');
  gradient.addColorStop(0.35, 'rgba(7,25,35,0.21)');
  gradient.addColorStop(1, 'rgba(7,25,35,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sheet), transparent: true, depthWrite: false }), crowns.count);
  const matrix = new THREE.Matrix4();
  crowns.userData.base.forEach(({ R, x, z }, i) => {
    matrix.makeScale(R, 1, R).setPosition(x, 0, z);
    shade.setMatrixAt(i, matrix);
  });
  shade.renderOrder = -2;
  crowns.add(shade);
}

// Keep the ridge direction from the oriented box, but clip both slopes to
// the actual footprint. A rectangular cap would seal college courtyards.
function gableRoof(g, outer, holes, eave, peak) {
  const [cx, cy, angle, , halfWidth] = g.bx;
  const sn = Math.sin(angle / 1000), cs = Math.cos(angle / 1000);
  const corner = ([x, y]) => {
    const p = new THREE.Vector2(x, y);
    p.d = (y - cy / 10) * cs - (x - cx / 10) * sn;
    return p;
  };
  const rings = [outer, ...holes].map(r => r.map(corner));
  const slope = (peak - eave) / Math.max(0.1, halfWidth / 10);
  const top = p => Math.max(eave, peak - slope * Math.abs(p.d));
  function crossing(a, b) {
    const u = a.d / (a.d - b.d);
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, d: 0 };
  }
  // Split each footprint triangle at the ridge before lifting its vertices.
  const faces = THREE.ShapeUtils.triangulateShape(rings[0], rings.slice(1));
  const points = rings.flat();
  for (const face of faces) {
    for (const sign of [-1, 1]) {
      const poly = [];
      for (let j = 0; j < 3; j++) {
        const a = points[face[j]], b = points[face[(j + 1) % 3]];
        if (a.d * sign >= 0) poly.push(a);
        if (a.d * b.d < 0) poly.push(crossing(a, b));
      }
      for (let j = 2; j < poly.length; j++) {
        const a = poly[0], b = poly[j - 1], c = poly[j];
        triAuto([a.x, top(a), -a.y], [b.x, top(b), -b.y], [c.x, top(c), -c.y],
          (a.x + b.x + c.x) / 3, eave - 1, -(a.y + b.y + c.y) / 3);
      }
    }
  }
  // Close the vertical ends, including insets and courtyard-facing walls.
  function end(a, b) {
    const ha = top(a), hb = top(b);
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
    if (len < 1e-5) return;
    if (hb > eave) triN(a.x, eave, -a.y, b.x, eave, -b.y, b.x, hb, -b.y, dy / len, 0, dx / len);
    if (ha > eave) triN(a.x, eave, -a.y, b.x, hb, -b.y, a.x, ha, -a.y, dy / len, 0, dx / len);
  }
  for (const ring of rings) ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    if (a.d * b.d >= 0) end(a, b);
    else { const r = crossing(a, b); end(a, r); end(r, b); }
  });
}
