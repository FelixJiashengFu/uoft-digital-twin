// Procedural visual detail only. Keep the footprint, roof, heights, picking mesh
// and analysis colours intact. No extra scene textures are fetched.
function installSceneDetail() {
  // Bake crisp 256px repeating tiles per style. R scales the mapped wall/roof colour,
  // G adds sky-reflection & specular glint, B masks lit night glazing. Mipmaps average
  // fine masonry and mullions cleanly at overview range.
  function tile(style) {
    const S = 256;
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = S;
    const ctx = sheet.getContext('2d');
    let seed = 41921 + style * 7919;
    const rnd = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const rect = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };
    const wall = (v) => 'rgb(' + Math.max(0, Math.min(255, Math.round(v))) + ',0,0)';

    if (style === 0) {
      // Standing-seam pitched roof (copper, slate, zinc) with fine seam highlights and batten courses.
      rect(0, 0, S, S, wall(196));
      for (let y = 0; y < S; y += 32) {
        rect(0, y, S, 2, wall(164));
        rect(0, y + 2, S, 1, wall(212));
        for (let x = 0; x < S; x += 32) {
          rect(x + 2, y + 3, 28, 28, wall(188 + (rnd() - 0.5) * 18));
        }
      }
      for (let x = 0; x < S; x += 32) {
        rect(x, 0, 3, S, wall(132));
        rect(x + 3, 0, 2, S, wall(238));
        rect(x + 5, 0, 1, S, wall(174));
      }
    } else if (style === 5) {
      // Flat roof membrane & gravel ballast panels with subtle tar seams and expansion joints.
      rect(0, 0, S, S, wall(192));
      for (let y = 0; y < S; y += 64) {
        for (let x = 0; x < S; x += 64) {
          rect(x, y, 64, 64, wall(184 + (rnd() - 0.5) * 20));
        }
      }
      for (let i = 0; i < 480; i++) {
        const v = 165 + rnd() * 50;
        rect(rnd() * S, rnd() * S, 2 + rnd() * 3, 2 + rnd() * 3, wall(v));
      }
      for (let x = 0; x < S; x += 64) {
        rect(x, 0, 2, S, wall(148));
        rect(x + 2, 0, 1, S, wall(214));
      }
      for (let y = 0; y < S; y += 64) {
        rect(0, y, S, 2, wall(150));
      }
    } else {
      const arch = style === 2, modern = style >= 3, glass = style === 4;
      rect(0, 0, S, S, wall(modern ? 194 : 196));

      if (!modern) {
        // Staggered brick (style 1) or Romanesque/Gothic ashlar stone courses (style 2).
        const row = arch ? 24 : 8, brick = arch ? 64 : 24;
        for (let i = 0; i * row < S; i++) {
          const y = i * row;
          for (let j = -1; j * brick < S + brick; j++) {
            const bx = (j + (i % 2) * 0.5) * brick;
            const shade = (arch ? 192 : 194) + (rnd() - 0.5) * (arch ? 26 : 30);
            rect(bx, y, brick, row, wall(shade));
            rect(bx, y, 1.2, row, wall(arch ? 142 : 148));
          }
          rect(0, y, S, arch ? 1.5 : 1.1, wall(arch ? 138 : 144));
        }
        // Subtle vertical stone pilaster / quoin framing along bay edges.
        if (arch) {
          rect(0, 0, 10, S, wall(212));
          rect(S - 10, 0, 10, S, wall(212));
          rect(10, 0, 2, S, wall(146));
          rect(S - 12, 0, 2, S, wall(146));
        }
      } else if (!glass) {
        // Brutalist / precast concrete vertical fluted fins and spandrel joints.
        for (let x = 0; x < S; x += 16) {
          rect(x, 0, 3, S, wall(168));
          rect(x + 3, 0, 2, S, wall(216));
        }
        rect(0, 0, 16, S, wall(208));
        rect(S - 16, 0, 16, S, wall(208));
        rect(16, 0, 3, S, wall(132));
        rect(S - 19, 0, 3, S, wall(132));
      } else {
        // Curtain-wall metallic spandrel band and anodized aluminum transom framing.
        rect(0, 0, S, 34, wall(148));
        rect(0, 224, S, 32, wall(136));
        rect(0, 34, S, 3, wall(222));
        rect(0, 221, S, 3, wall(210));
      }

      const width = [0, 118, 128, 200, 240][style], x = (S - width) / 2;
      const top = [0, 44, 34, 48, 22][style], bottom = modern ? 210 : 200;

      const opening = (pad, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x - pad, bottom);
        if (arch) ctx.arc(S / 2, top + width / 2, width / 2 + pad, Math.PI, 2 * Math.PI);
        else {
          ctx.lineTo(x - pad, top - pad);
          ctx.lineTo(S - x + pad, top - pad);
        }
        ctx.lineTo(S - x + pad, bottom);
        ctx.fill();
      };

      // Stone hood/lintel surround + deep reveal shadow.
      opening(modern ? 6 : 12, wall(modern ? 114 : 238));
      opening(4, wall(64));

      // Glazing: sky reflection in G channel, night interior luminance mask in B channel.
      const sky = ctx.createLinearGradient(0, top, 0, bottom);
      sky.addColorStop(0, 'rgb(8,52,135)');
      sky.addColorStop(0.18, glass ? 'rgb(14,205,222)' : 'rgb(12,175,218)');
      sky.addColorStop(0.55, glass ? 'rgb(18,145,244)' : 'rgb(14,108,238)');
      sky.addColorStop(1, 'rgb(12,42,248)');
      opening(0, sky);

      // Subtle interior Venetian blind / ceiling shadow strip in upper window pane.
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x, bottom);
      if (arch) ctx.arc(S / 2, top + width / 2, width / 2, Math.PI, 2 * Math.PI);
      else { ctx.lineTo(x, top); ctx.lineTo(S - x, top); }
      ctx.lineTo(S - x, bottom);
      ctx.clip();
      for (let by = top + 6; by < top + (bottom - top) * 0.28; by += 6) {
        rect(x, by, width, 2, 'rgba(30,20,10,0.22)');
      }
      // Subtle diagonal daylight highlight glint across glass.
      ctx.fillStyle = 'rgba(0,48,0,0.28)';
      ctx.beginPath();
      ctx.moveTo(x + width * 0.12, top);
      ctx.lineTo(x + width * 0.36, top);
      ctx.lineTo(x + width * 0.08, bottom);
      ctx.lineTo(x - width * 0.14, bottom);
      ctx.fill();
      ctx.restore();

      // Mullions, transoms, Gothic tracery & sash bars.
      const mColor = wall(glass ? 132 : modern ? 112 : 216);
      const cols = glass ? [0.25, 0.5, 0.75] : modern ? [0.33, 0.67] : arch ? [0.33, 0.67] : [0.5];
      for (const u of cols) rect(x + u * width - 2, top, 4, bottom - top, mColor);
      rect(x, top + (bottom - top) * (arch ? 0.44 : 0.38), width, 4, wall(modern ? 104 : 185));
      if (!modern) {
        rect(x, top + (bottom - top) * 0.7, width, 2, wall(164));
      }
      // Keystone / decorative lintel header on brick & stone buildings.
      if (style === 1) {
        rect(x - 10, top - 16, width + 20, 12, wall(242));
        rect(x - 10, top - 4, width + 20, 3, wall(118));
        rect(S / 2 - 8, top - 18, 16, 16, wall(248));
      } else if (arch) {
        ctx.strokeStyle = wall(138);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(S / 2, top + width / 2, width / 2 + 7, Math.PI, 2 * Math.PI);
        ctx.stroke();
      }
      // Projecting window sill & underside drop shadow.
      rect(x - 10, bottom, width + 20, 7, wall(242));
      rect(x - 10, bottom + 7, width + 20, 5, wall(102));
      // Floor-slab stringcourse molding.
      rect(0, 0, S, 4, wall(136));
      rect(0, 4, S, 3, wall(232));
    }

    const tex = new THREE.CanvasTexture(sheet);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return { value: tex };
  }

  function facade(m) {
    if (/^(roof|shed|garage|garages|carport|bridge|parking|service|construction|grandstand)$/.test(m.b)) return 0;
    if (m.mat === 'glass') return 4;
    if (/^(stone|sandstone)$/.test(m.mat) || m.b === 'church' || m.b === 'chapel' || /College|Hart House|Soldiers|Legislative/i.test(m.n || '')) return 2;
    if (m.mat === 'brick') return 1;
    if (/Myhal|Bahen|Donnelly|Goldring|Rotman|Pharmacy/i.test(m.n || '')) return 4;
    if (m.mat === 'concrete' || m.h > 30 || m.b === 'office') return 3;
    return m.c === 'academic' && !m.her ? 3 : 1;
  }

  for (const c of chunkMap.values()) {
    if (!c.mesh) continue;
    const g = c.mesh.geometry;
    const a = g.attributes.position, n = g.attributes.normal;
    const bay = new THREE.BufferAttribute(new Float32Array(a.count * 4), 4);
    const roofTop = new THREE.BufferAttribute(new Float32Array(a.count), 1);
    g.setAttribute('bay', bay);
    g.setAttribute('roofTop', roofTop);
    // walls() emits each quad as two unindexed triangles. Fit complete
    // windows between its corners and complete storeys within each part.
    for (let v = 0; v < a.count;) {
      if (c.roofArr[v] || n.getY(v) !== 0) {
        if (c.roofArr[v]) {
          const flat = Math.abs(n.getY(v)) > 0.96;
          for (let j = v; j < v + 3; j++) {
            const x = a.getX(j), z = a.getZ(j);
            const sc = flat ? 14 : 9;
            bay.setXYZW(j, (x + z * 0.28) / sc, (z - x * 0.28) / sc, flat ? -2 : -1, 0);
            roofTop.setX(j, a.getY(j));
          }
        } else {
          for (let j = v; j < v + 3; j++) roofTop.setX(j, a.getY(j));
        }
        v += 3;
        continue;
      }
      const part = geo[c.faceArr[v / 3]];
      const m = meta[part.m];
      const style = facade(m);
      const w = Math.hypot(a.getX(v + 1) - a.getX(v), a.getZ(v + 1) - a.getZ(v));
      const y0 = a.getY(v), y1 = a.getY(v + 2);
      const h = y1 - y0;
      const top = Math.max(y1, part.z[1] / 10);
      for (let j = v; j < v + 6; j++) roofTop.setX(j, top);
      if (style && h >= 2.5 && w >= 1.7) {
        const nx = Math.max(1, Math.round(w / (style === 2 ? 3.4 : style === 4 ? 2.8 : 3.1)));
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

  const tiles = { uRoof: tile(0), uBrick: tile(1), uStone: tile(2), uPanel: tile(3), uGlass: tile(4), uFlat: tile(5) };
  buildingMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, winUniforms, tiles);
    const vary = 'varying vec4 vBay; varying float vOcc; varying float vLevel; varying float vTop; varying float vSlope;';
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 bay; attribute float occ; attribute float roofTop; ' + vary)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBay = bay; vOcc = occ; vLevel = position.y; vTop = roofTop; vSlope = normal.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        ${vary}
        uniform float uNight, uWin, uGlow, uSnow;
        uniform sampler2D uRoof, uBrick, uStone, uPanel, uGlass, uFlat;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float winLit = 0.0;
        vec3 winTone = vec3(1.0, 0.76, 0.44);
        if (uWin > 0.5) {
          vec2 uvBay = vBay.xy;
          if (vBay.z < -0.5) {
            float roofTex = vBay.z < -1.5 ? texture2D(uFlat, uvBay).r * 1.24 : texture2D(uRoof, uvBay).r * 1.26;
            diffuseColor.rgb *= roofTex;
            if (uSnow > 0.01) {
              float frost = uSnow * smoothstep(0.45, 0.92, vSlope);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.87, 0.91, 0.96), frost * 0.78);
            }
          } else {
            if (vBay.z > 0.5) {
              vec3 t;
              if      (vBay.z < 1.5) t = texture2D(uBrick, uvBay).rgb;
              else if (vBay.z < 2.5) t = texture2D(uStone, uvBay).rgb;
              else if (vBay.z < 3.5) t = texture2D(uPanel, uvBay).rgb;
              else                   t = texture2D(uGlass, uvBay).rgb;
              vec2 cell = floor(uvBay) + floor(vBay.w + 0.5);
              float rnd = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
              float rnd2 = fract(sin(dot(cell + 17.3, vec2(39.346, 11.135))) * 43758.5453);
              vec2 footprint = fwidth(uvBay);
              float farView = smoothstep(0.22, 0.75, max(footprint.x, footprint.y));
              float glass = mix(0.65 + rnd * 0.65, 1.0, farView);
              vec3 skyTint = vBay.z > 3.5 ? vec3(0.14, 0.23, 0.32) : vec3(0.105, 0.18, 0.25);
              diffuseColor.rgb = diffuseColor.rgb * t.r * 1.3 + skyTint * t.g * glass;
              float occupied = 0.06 + vOcc * 0.85;
              winLit = t.b * mix(step(rnd, occupied), occupied * 0.16, farView);
              winLit *= mix(0.74, 0.26, smoothstep(0.08, 0.48, max(footprint.x, footprint.y)));
              // Multi-temperature interior lighting: warm tungsten, study cream, cool lab white.
              vec3 warm = mix(vec3(1.0, 0.66, 0.34), vec3(1.0, 0.86, 0.58), rnd2);
              vec3 lab = vec3(0.84, 0.92, 1.0);
              float coolShare = vBay.z > 2.5 ? step(0.66, rnd2) : step(0.88, rnd2);
              winTone = mix(warm, lab, coolShare * 0.72);
            }
            // Ground-floor architectural plinth & subtle belt-course line.
            float plinth = 0.68 + 0.32 * smoothstep(0.0, 3.6, vLevel);
            float belt = 1.0 - 0.1 * (1.0 - smoothstep(0.0, 0.28, abs(vLevel - 3.6)));
            // Roofline parapet/cornice shadow band just below eaves.
            float belowTop = vTop - vLevel;
            float cornice = 1.0 - 0.14 * smoothstep(0.75, 0.22, belowTop) * smoothstep(0.0, 0.16, belowTop);
            float capEdge = 1.0 + 0.08 * (1.0 - smoothstep(0.0, 0.2, belowTop));
            diffuseColor.rgb *= plinth * belt * cornice * capEdge;
          }
        }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += winTone * winLit * uNight * 1.26;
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

  // Suggest road lighting at night with one instanced ground layer, plus matching
  // roadside streetlamp masts visible when zoomed in or walking.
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
          const ang = Math.atan2(dx, dz);
          pools.push([x + (step * dx - offset * dz) / len, z + (step * dz + offset * dx) / len, radius, ang, type === 'major']);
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

  // Store lamp positions so campus-detail.js can place matching physical streetlamp masts.
  scene.userData.roadLamps = pools;

  scene.onBeforeRender = () => {
    lights.material.opacity = 0.67 * winUniforms.uNight.value * winUniforms.uWin.value;
    lights.visible = lights.material.opacity > 0.005;
    if (scene.userData.syncDetail) scene.userData.syncDetail();
    // Haze softens distant context without obscuring the model when zoomed out.
    const distance = camera.position.distanceTo(controls.target);
    scene.fog.near = campusWalk.active ? 54 : Math.max(390, distance * 0.76);
    scene.fog.far = campusWalk.active ? (scene.userData.walkFog || 340) : 1700 + distance * 1.5;
  };

  if (!crowns) return;
  // Upgrade all 1,802 trees to a sculpted 4-lobe botanical canopy and flared
  // branched trunk — still just 2 InstancedMesh draw calls across the entire map.
  {
    const lobes = [
      [0, 0.14, 0, 0.78, 0.86, 0.78, 1.04],
      [0.44, -0.08, 0.24, 0.62, 0.58, 0.62, 0.94],
      [-0.42, -0.05, 0.28, 0.60, 0.56, 0.60, 0.92],
      [0.04, -0.10, -0.45, 0.64, 0.60, 0.62, 0.95],
      [0.12, 0.44, -0.08, 0.52, 0.48, 0.52, 1.08],
    ];
    const base = new THREE.IcosahedronGeometry(1, 0);
    const bp = base.attributes.position;
    const pos = [], colArr = [];
    for (const [ox, oy, oz, sx, sy, sz, shade] of lobes) {
      for (let i = 0; i < bp.count; i++) {
        const lx = bp.getX(i), ly = bp.getY(i), lz = bp.getZ(i);
        const jitter = 0.94 + 0.13 * Math.sin(19 * lx + 13 * ly + 17 * lz + ox * 7);
        const x = ox + lx * sx * jitter;
        const y = oy + ly * sy * jitter;
        const z = oz + lz * sz * jitter;
        pos.push(x, y, z);
        const dist = Math.hypot(x, y, z);
        const v = clamp(shade * (0.76 + 0.24 * y + 0.16 * dist), 0.52, 1.18);
        colArr.push(v, v, v);
      }
    }
    base.dispose();
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    merged.setAttribute('color', new THREE.Float32BufferAttribute(colArr, 3));
    merged.computeVertexNormals();
    crowns.geometry.dispose();
    crowns.geometry = merged;
    crowns.material.vertexColors = true;
    crowns.material.flatShading = true;
    crowns.material.needsUpdate = true;

    // Flared trunk with root collar and 3 short upper branches reaching into the canopy.
    const tPos = [], tNor = [];
    const addPart = (geom) => {
      const ng = geom.index ? geom.toNonIndexed() : geom;
      const p = ng.attributes.position, n = ng.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        tPos.push(p.getX(i), p.getY(i), p.getZ(i));
        tNor.push(n.getX(i), n.getY(i), n.getZ(i));
      }
      geom.dispose();
      if (ng !== geom) ng.dispose();
    };
    addPart(new THREE.CylinderGeometry(0.14, 0.23, 0.92, 6).translate(0, 0.46, 0));
    addPart(new THREE.CylinderGeometry(0.22, 0.34, 0.24, 6).translate(0, 0.12, 0));
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094 + 0.3;
      const limb = new THREE.CylinderGeometry(0.06, 0.11, 0.32, 5);
      limb.rotateZ(0.55);
      limb.rotateY(a);
      limb.translate(Math.cos(a) * 0.1, 0.9, -Math.sin(a) * 0.1);
      addPart(limb);
    }
    const trunkGeom = new THREE.BufferGeometry();
    trunkGeom.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
    trunkGeom.setAttribute('normal', new THREE.Float32BufferAttribute(tNor, 3));
    trunks.geometry.dispose();
    trunks.geometry = trunkGeom;
  }

  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 64;
  const ctx = sheet.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(7,25,35,0.42)');
  gradient.addColorStop(0.38, 'rgba(7,25,35,0.22)');
  gradient.addColorStop(1, 'rgba(7,25,35,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sheet), transparent: true, depthWrite: false }), crowns.count);
  const matrix = new THREE.Matrix4();
  crowns.userData.base.forEach(({ R, x, z }, i) => {
    matrix.makeScale(R * 1.1, 1, R * 1.1).setPosition(x, 0, z);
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
