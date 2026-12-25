// Architectural campus-wide detail layer: procedural flat-roof mechanicals &
// parapets, handcrafted U of T landmark crowns (Convocation Hall, Soldiers'
// Tower, Burton Tower observatory domes, University College, Robarts Library,
// Ontario Legislative Building, Hart House, Lash Miller stacks, King's College
// Circle, Varsity field), TTC streetcar shelters & subway entrance pavilions,
// intersection traffic signals, roadside streetlamps, and St. George St food
// trucks. All geometry is batched into a handful of draw calls with zero CDN.
function installCampusDetail() {
  const dummy = new THREE.Object3D();
  const unitBox = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  const unitCyl8 = new THREE.CylinderGeometry(1, 1, 1, 8).toNonIndexed();
  const unitCyl14 = new THREE.CylinderGeometry(1, 1, 1, 14).toNonIndexed();
  const unitCone = new THREE.ConeGeometry(1, 1, 8).toNonIndexed();
  const unitDome = new THREE.SphereGeometry(1, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.52).toNonIndexed();
  const unitSphere = new THREE.SphereGeometry(1, 10, 7).toNonIndexed();

  // Lightweight static geometry batcher emitting 1 shaded + 1 emissive draw call.
  function batcher(host, { cast = true, receive = true } = {}) {
    const sPos = [], sNor = [], sCol = [];
    const ePos = [], eCol = [];
    const v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
    const nm = new THREE.Matrix3();

    function push(geom, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0, emissive = false) {
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz, 'YXZ');
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      nm.getNormalMatrix(dummy.matrix);
      c.set(color);
      const p = geom.attributes.position, nor = geom.attributes.normal;
      if (emissive) {
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(dummy.matrix);
          ePos.push(v.x, v.y, v.z);
          eCol.push(c.r, c.g, c.b);
        }
      } else {
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(dummy.matrix);
          n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
          sPos.push(v.x, v.y, v.z);
          sNor.push(n.x, n.y, n.z);
          const ao = 0.88 + 0.14 * Math.max(-0.5, n.y);
          sCol.push(c.r * ao, c.g * ao, c.b * ao);
        }
      }
    }
    const box = (col, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, em = false) =>
      push(unitBox, col, x, y, z, w, h, d, rx, ry, rz, em);
    const cyl = (col, x, y, z, r, h, ry = 0, rx = 0, rz = 0, em = false, hi = false) =>
      push(hi ? unitCyl14 : unitCyl8, col, x, y, z, r, h, r, rx, ry, rz, em);
    const cone = (col, x, y, z, r, h, ry = 0, em = false) =>
      push(unitCone, col, x, y, z, r, h, r, 0, ry, 0, em);
    const dome = (col, x, y, z, rx, ry, rz, yaw = 0, em = false) =>
      push(unitDome, col, x, y, z, rx, ry, rz, 0, yaw, 0, em);
    const ball = (col, x, y, z, r, em = false) =>
      push(unitSphere, col, x, y, z, r, r, r, 0, 0, 0, em);
    const bar = (col, a, b, w, d = w, em = false) => {
      const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
      const dir = vb.clone().sub(va);
      const len = dir.length();
      if (len < 1e-4) return;
      const mid = va.add(vb).multiplyScalar(0.5);
      dummy.position.copy(mid);
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      dummy.scale.set(w, len, d);
      dummy.updateMatrix();
      nm.getNormalMatrix(dummy.matrix);
      c.set(col);
      const p = unitBox.attributes.position, nor = unitBox.attributes.normal;
      if (em) {
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(dummy.matrix);
          ePos.push(v.x, v.y, v.z);
          eCol.push(c.r, c.g, c.b);
        }
      } else {
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(dummy.matrix);
          n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
          sPos.push(v.x, v.y, v.z);
          sNor.push(n.x, n.y, n.z);
          const ao = 0.88 + 0.14 * Math.max(-0.5, n.y);
          sCol.push(c.r * ao, c.g * ao, c.b * ao);
        }
      }
    };

    // Local frame helper rotated by yaw around (ox, oy, oz).
    function local(ox, oy, oz, yaw = 0) {
      const ca = Math.cos(yaw), sa = Math.sin(yaw);
      const tf = (lx, ly, lz) => [ox + lx * ca + lz * sa, oy + ly, oz - lx * sa + lz * ca];
      return {
        box: (col, lx, ly, lz, w, h, d, lry = 0, rx = 0, rz = 0, em = false) => {
          const [wx, wy, wz] = tf(lx, ly, lz);
          box(col, wx, wy, wz, w, h, d, yaw + lry, rx, rz, em);
        },
        cyl: (col, lx, ly, lz, r, h, lry = 0, rx = 0, rz = 0, em = false, hi = false) => {
          const [wx, wy, wz] = tf(lx, ly, lz);
          cyl(col, wx, wy, wz, r, h, yaw + lry, rx, rz, em, hi);
        },
        cone: (col, lx, ly, lz, r, h, lry = 0, em = false) => {
          const [wx, wy, wz] = tf(lx, ly, lz);
          cone(col, wx, wy, wz, r, h, yaw + lry, em);
        },
        dome: (col, lx, ly, lz, rx, ry, rz, lry = 0, em = false) => {
          const [wx, wy, wz] = tf(lx, ly, lz);
          dome(col, wx, wy, wz, rx, ry, rz, yaw + lry, em);
        },
        ball: (col, lx, ly, lz, r, em = false) => {
          const [wx, wy, wz] = tf(lx, ly, lz);
          ball(col, wx, wy, wz, r, em);
        },
      };
    }

    function commit(nightOnlyEmissive = false) {
      let solid = null, glow = null;
      if (sPos.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(sNor, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(sCol, 3));
        g.computeBoundingSphere();
        solid = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
        solid.castShadow = cast;
        solid.receiveShadow = receive;
        host.add(solid);
      }
      if (ePos.length) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(ePos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(eCol, 3));
        g.computeBoundingSphere();
        glow = new THREE.Mesh(
          g,
          new THREE.MeshBasicMaterial({
            vertexColors: true,
            toneMapped: false,
            transparent: nightOnlyEmissive,
            opacity: nightOnlyEmissive ? 0 : 1,
          }),
        );
        host.add(glow);
      }
      return { solid, glow };
    }
    return { box, cyl, cone, dome, ball, bar, local, commit };
  }

  // Polygon helpers for flat-roof geometry placement (guaranteed inside polygon!).
  function polyAreaCentroid(ring) {
    let a = 0, cx = 0, cz = 0;
    const n = ring.length;
    for (let i = 0; i < n; i += 2) {
      const j = (i + 2) % n;
      const x0 = ring[i] / 10, z0 = -ring[i + 1] / 10;
      const x1 = ring[j] / 10, z1 = -ring[j + 1] / 10;
      const cr = x0 * z1 - x1 * z0;
      a += cr;
      cx += (x0 + x1) * cr;
      cz += (z0 + z1) * cr;
    }
    a *= 0.5;
    if (Math.abs(a) < 1e-4) return null;
    return { area: Math.abs(a), cx: cx / (6 * a), cz: cz / (6 * a) };
  }
  function pointInRing(x, z, ring) {
    let hit = false;
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const xi = ring[i] / 10, zi = -ring[i + 1] / 10;
      const xj = ring[j] / 10, zj = -ring[j + 1] / 10;
      if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
    }
    return hit;
  }
  function minEdgeDist(x, z, rings) {
    let best = Infinity;
    for (const r of rings) {
      for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length;
        const x0 = r[i] / 10, z0 = -r[i + 1] / 10;
        const x1 = r[j] / 10, z1 = -r[j + 1] / 10;
        const dx = x1 - x0, dz = z1 - z0;
        const t = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        best = Math.min(best, Math.hypot(x - (x0 + t * dx), z - (z0 + t * dz)));
      }
    }
    return best;
  }
  function dominantAngle(ring) {
    let bestLen = 0, bestAng = -0.28;
    for (let i = 0; i < ring.length; i += 2) {
      const j = (i + 2) % ring.length;
      const dx = ring[j] / 10 - ring[i] / 10, dz = -ring[j + 1] / 10 + ring[i + 1] / 10;
      const len = Math.hypot(dx, dz);
      if (len > bestLen) {
        bestLen = len;
        bestAng = Math.atan2(dx, dz);
      }
    }
    return bestAng;
  }

  // Deterministic RNG seeded per object.
  function mkRng(s) {
    let st = (s >>> 0) || 1;
    return () => {
      st = (Math.imul(1664525, st) + 1013904223) >>> 0;
      return st / 4294967296;
    };
  }

  // =========================================================================
  // 1. PROCEDURAL FLAT-ROOF ARCHITECTURE (Campus + Major Context Buildings)
  // =========================================================================
  const campusRoofGroup = new THREE.Group();
  const contextRoofGroup = new THREE.Group();
  campusGroup.add(campusRoofGroup);
  contextGroup.add(contextRoofGroup);
  const cRoof = batcher(campusRoofGroup, { cast: true, receive: true });
  const xRoof = batcher(contextRoofGroup, { cast: false, receive: true });

  // Identify buildings that receive bespoke landmark crowns (skip generic roof clutter on their top decks).
  const skipGenericRoof = new Set(['w28822997', 'w330718925', 'w1428103037', 'w7991747', 'w15089986']);
  const labExhaustIds = new Set(['w1466900017', 'w23433615', 'w988615299', 'r2152']);
  const greenRoofIds = new Set(['r2152', 'w403302492', 'w141691917']);

  // Helper: check if a higher part of the same building covers (x, z, y) so we never poke into upper stories!
  const partsByMeta = new Map();
  for (const g of geo) {
    if (g.x) continue;
    if (!partsByMeta.has(g.m)) partsByMeta.set(g.m, []);
    partsByMeta.get(g.m).push(g);
  }
  function isCoveredBySibling(g, x, z, y) {
    for (const o of partsByMeta.get(g.m) || []) {
      if (o === g || o.z[1] / 10 <= y + 0.4) continue;
      if (pointInRing(x, z, o.o) && !(o.h || []).some((h) => pointInRing(x, z, h))) return true;
    }
    return false;
  }

  for (let gi = 0; gi < geo.length; gi++) {
    const g = geo[gi];
    if (g.x || g.s || g.z[2] > g.z[1] + 2) continue;
    const m = meta[g.m];
    const y = g.z[1] / 10;
    if (y < 4.5) continue;
    const info = polyAreaCentroid(g.o);
    if (!info) continue;
    const isCampus = !!m.cp;
    if (isCampus && info.area < 75) continue;
    if (!isCampus && info.area < 210) continue;

    const B = isCampus ? cRoof : xRoof;
    const rings = [g.o, ...(g.h || [])];

    // Parapet coping rim around campus flat roofs (gives clean architectural depth).
    if (isCampus && info.area >= 90 && !skipGenericRoof.has(m.id)) {
      const coping = m.mat === 'stone' || m.mat === 'sandstone' ? '#cfc4ae' : '#9b9a94';
      const rimH = y > 16 ? 0.65 : 0.48;
      const r = g.o;
      for (let i = 0; i < r.length; i += 2) {
        const j = (i + 2) % r.length;
        const x0 = r[i] / 10, z0 = -r[i + 1] / 10;
        const x1 = r[j] / 10, z1 = -r[j + 1] / 10;
        const len = Math.hypot(x1 - x0, z1 - z0);
        if (len < 1.2) continue;
        const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
        if (isCoveredBySibling(g, mx, mz, y)) continue;
        const ang = Math.atan2(x1 - x0, z1 - z0);
        B.box(coping, mx, y + rimH * 0.5, mz, 0.34, rimH, len + 0.28, ang);
      }
    }

    if (skipGenericRoof.has(m.id)) continue;

    const rng = mkRng(hash(m.id) + gi * 131);
    const yaw = dominantAngle(g.o);
    const { cx, cz } = info;
    const valid = (x, z, margin) =>
      pointInRing(x, z, g.o) &&
      !(g.h || []).some((h) => pointInRing(x, z, h)) &&
      minEdgeDist(x, z, rings) >= margin &&
      !isCoveredBySibling(g, x, z, y);

    if (!valid(cx, cz, 3.2)) continue;
    const clearance = minEdgeDist(cx, cz, rings);
    const L = B.local(cx, y, cz, yaw);

    // 1a. Lab fume-hood exhaust stacks on Lash Miller, MedSci, Earth Sciences.
    if (labExhaustIds.has(m.id) && clearance >= 5.5) {
      const rows = Math.min(2, Math.floor(clearance / 4.5));
      const cols = Math.min(5, Math.max(2, Math.floor(Math.sqrt(info.area) / 14)));
      L.box('#8d9398', 0, 1.35, 0, Math.min(clearance * 0.7, cols * 2.5 + 1.8), 2.7, Math.min(clearance * 0.65, rows * 3.1 + 1.6));
      for (let ri = 0; ri < rows; ri++) {
        for (let ci = 0; ci < cols; ci++) {
          const ox = (ci - (cols - 1) * 0.5) * 2.4;
          const oz = (ri - (rows - 1) * 0.5) * 2.7;
          L.cyl('#b5bec4', ox, 3.7, oz, 0.42, 4.4);
          L.cyl('#6e7880', ox, 5.95, oz, 0.48, 0.22);
        }
      }
      continue;
    }

    // 1b. Green roof sedum trays & glass skylight on modern/sustainability buildings.
    if (greenRoofIds.has(m.id) && clearance >= 6.5) {
      const gw = Math.min(clearance * 0.85, 11), gd = Math.min(clearance * 0.9, 14);
      L.box('#8f948e', 0, 0.22, 0, gw + 0.8, 0.44, gd + 0.8);
      L.box('#6a8f54', 0, 0.34, 0, gw, 0.3, gd);
      L.box('#789c5d', -gw * 0.22, 0.42, gd * 0.18, gw * 0.42, 0.18, gd * 0.45);
      // Glazed atrium skylight beside green roof.
      L.box('#4b5d68', 0, 0.72, -gd * 0.15, gw * 0.52, 0.85, gd * 0.36);
      L.box('#6d9cb0', 0, 1.18, -gd * 0.15, gw * 0.48, 0.12, gd * 0.32);
      L.box('#ffe6ad', 0, 1.19, -gd * 0.15, gw * 0.42, 0.08, gd * 0.26, 0, 0, 0, true);
      continue;
    }

    // 1c. Mechanical penthouse + HVAC air-handling units + cooling fans + skylights / solar PV.
    if (clearance >= 7.5 && y >= 10) {
      const pw = clamp(clearance * 0.48, 3.8, 9.5);
      const pd = clamp(clearance * 0.58, 4.5, 12.0);
      const ph = y > 22 ? 3.2 : 2.3;
      const pCol = rng() > 0.45 ? '#9da2a6' : '#b2ada4';
      L.box(pCol, -pw * 0.25, ph * 0.5, 0, pw, ph, pd);
      L.box('#787e84', -pw * 0.25, ph + 0.14, 0, pw + 0.24, 0.24, pd + 0.24);
      // Dark intake louvers along penthouse side.
      L.box('#3b464f', -pw * 0.25 + pw * 0.51, ph * 0.56, 0, 0.08, ph * 0.48, pd * 0.65);

      // Pair of rooftop cooling fans / HVAC units next to penthouse.
      const hx = pw * 0.55 + 1.4;
      L.box('#b7bcc0', hx, 0.75, -pd * 0.22, 2.2, 1.5, 2.6);
      L.cyl('#414c54', hx, 1.58, -pd * 0.22, 0.72, 0.24);
      L.box('#adb2b6', hx, 0.65, pd * 0.24, 2.0, 1.3, 2.2);
      L.cyl('#414c54', hx, 1.36, pd * 0.24, 0.65, 0.22);

      // Campus academic/modern roofs occasionally host a skylight or tilted solar PV bank.
      if (isCampus && clearance >= 11 && rng() < 0.56) {
        if (rng() < 0.5) {
          // Tilted solar photovoltaic panels seated cleanly inside penthouse roof bounds.
          const sw = Math.min(pw * 0.72, pd * 0.7);
          const rows = Math.min(3, Math.max(2, Math.floor((pd - 1.4) / 2.2)));
          for (let r = 0; r < rows; r++) {
            const oz = (r - (rows - 1) * 0.5) * 1.9;
            L.box('#213d63', -pw * 0.25, ph + 0.62, oz, sw, 0.12, 1.25, 0, 0.34, 0);
            L.box('#929ca6', -pw * 0.25, ph + 0.36, oz, sw * 0.94, 0.38, 0.12);
          }
        } else {
          // Sawtooth / pitched glass atrium skylight.
          L.box('#4e626e', 0, 0.55, pd * 0.72, pw * 0.8, 0.9, 3.0);
          L.box('#7aa8bc', 0, 1.05, pd * 0.72, pw * 0.75, 0.18, 2.7);
          L.box('#ffe9b8', 0, 1.06, pd * 0.72, pw * 0.68, 0.08, 2.3, 0, 0, 0, true);
        }
      }
      // Large campus roofs (Sidney Smith, MedSci, Galbraith, etc.) get a secondary HVAC cluster + ductwork!
      if (isCampus && clearance >= 13.5) {
        const sx = -pw * 0.82 - 1.8;
        if (valid(cx + sx * Math.cos(yaw), cz - sx * Math.sin(yaw), 3.0)) {
          L.box('#adb2b6', sx, 0.7, -pd * 0.18, 2.4, 1.4, 3.2);
          L.cyl('#45515a', sx, 1.46, -pd * 0.18, 0.75, 0.22);
          L.box('#b8bdc0', sx * 0.52, 0.52, -pd * 0.18, Math.abs(sx) * 0.85, 0.45, 0.62);
          L.box('#9aa1a7', sx, 0.65, pd * 0.3, 2.2, 1.3, 2.1);
        }
      }
    } else if (clearance >= 3.4) {
      // Compact rooftop HVAC unit + cylindrical exhaust stack for medium roofs.
      const w = clamp(clearance * 0.52, 1.8, 3.6);
      const d = clamp(clearance * 0.56, 2.0, 4.2);
      L.box('#a7acb0', 0, 0.65, 0, w, 1.3, d);
      L.box('#606a72', 0, 1.34, 0, w * 0.82, 0.12, d * 0.82);
      L.cyl('#8b9399', w * 0.32, 1.55, -d * 0.28, 0.36, 0.65);
    }
  }
  const cRoofRes = cRoof.commit(true);
  const xRoofRes = xRoof.commit(true);

  // =========================================================================
  // 2. ICONIC U OF T LANDMARK ARCHITECTURAL CROWNS
  // =========================================================================
  const landmarkGroup = new THREE.Group();
  const contextLandmarkGroup = new THREE.Group();
  campusGroup.add(landmarkGroup);
  contextGroup.add(contextLandmarkGroup);
  const LM = batcher(landmarkGroup, { cast: true, receive: true });
  const XLM = batcher(contextLandmarkGroup, { cast: true, receive: true });

  // --- 2A. CONVOCATION HALL (w330718925): Copper dome ribs, lantern cupola, Ionic porticos ---
  {
    const cx = 23.7, cz = 247.3, drumY = 16.0, domeTop = 24.0;
    const rx = 16.25, rz = 16.15;
    // Limestone cornice ring & balustrade around the rotunda drum.
    LM.cyl('#dcd1ba', cx, 15.85, cz, rx + 0.55, 0.62, 0, 0, 0, false, true);
    LM.cyl('#c6baa2', cx, 15.32, cz, rx + 0.25, 0.45, 0, 0, 0, false, true);
    // 20 raised standing-seam copper-patina dome ribs arching smoothly tangent to the dome surface.
    for (let i = 0; i < 20; i++) {
      const th = (i / 20) * Math.PI * 2;
      const cs = Math.cos(th), sn = Math.sin(th);
      const domePt = (ph) => [
        cx + cs * (rx + 0.14) * Math.cos(ph),
        drumY + Math.sin(ph) * (domeTop - drumY + 0.12),
        cz + sn * (rz + 0.14) * Math.cos(ph),
      ];
      for (let k = 0; k < 7; k++) {
        const p0 = domePt((k / 7) * (Math.PI * 0.44));
        const p1 = domePt(((k + 1) / 7) * (Math.PI * 0.44));
        LM.bar('#52867c', p0, p1, 0.24, 0.24);
      }
    }
    // Classical copper cupola lantern & gilded finial seated cleanly atop the dome (y=24.0..30.2).
    LM.cyl('#d6cbb4', cx, 24.45, cz, 3.1, 1.05, 0, 0, 0, false, true);
    LM.cyl('#2a4552', cx, 25.85, cz, 2.15, 2.0, 0, 0, 0, false, true);
    LM.cyl('#ffdf9e', cx, 25.85, cz, 2.19, 1.55, 0, 0, 0, true, true);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      LM.cyl('#e2d7c2', cx + Math.cos(a) * 2.58, 25.85, cz + Math.sin(a) * 2.58, 0.24, 2.15);
    }
    LM.cyl('#dfd5bf', cx, 27.02, cz, 3.0, 0.44, 0, 0, 0, false, true);
    LM.dome('#5e8f84', cx, 27.2, cz, 2.55, 1.85, 2.55);
    LM.cyl('#d8b062', cx, 29.45, cz, 0.14, 1.45);
    LM.ball('#e6be6c', cx, 29.3, cz, 0.34);

    // Grand classical Ionic portico columns filling the two open OSM portico decks (y=0.5..9.0).
    for (const [a0, a1, nCols] of [[-1.44, -0.56, 8], [-0.03, 1.02, 8]]) {
      const colR = 23.1;
      for (let i = 0; i < nCols; i++) {
        const a = a0 + ((a1 - a0) * i) / (nCols - 1);
        const px = cx + Math.cos(a) * colR, pz = cz + Math.sin(a) * colR;
        LM.box('#cfc3aa', px, 0.85, pz, 1.02, 0.72, 1.02, -a);
        LM.cyl('#e2d7c1', px, 4.75, pz, 0.38, 7.2);
        LM.box('#e6dcc7', px, 8.65, pz, 1.08, 0.56, 1.08, -a);
      }
    }
  }

  // --- 2B. SOLDIERS' TOWER (w28822997): Gothic belfry, 4 gilded clocks, pinnacles to 43.6m ---
  {
    const tx = 42.8, tz = -60.45, yaw = 0.274;
    const T = LM.local(tx, 33.0, tz, yaw);
    // Upper Gothic belfry stone chamber (7.6×7.6m) seated flush atop the 33m shaft & buttresses.
    T.box('#c7b99e', 0, 3.3, 0, 7.6, 6.6, 7.6);
    T.box('#d8ccb2', 0, 0.28, 0, 8.2, 0.56, 8.2);
    T.box('#d8ccb2', 0, 6.65, 0, 8.35, 0.58, 8.35);
    // 4 crisp gilded clock dials on the lower belfry + paired dark Gothic belfry lancets above.
    for (let side = 0; side < 4; side++) {
      const a = (side * Math.PI) / 2;
      const F = LM.local(tx, 33.0, tz, yaw + a);
      // Gilded clock dial cleanly mounted on the belfry stone face (above OSM pilasters, zero clipping!).
      F.box('#d6cab2', 0, 1.9, 3.82, 2.75, 2.75, 0.28);
      F.cyl('#d8b15e', 0, 1.9, 3.98, 1.18, 0.12, 0, Math.PI / 2, 0, false, true);
      F.cyl('#faf3de', 0, 1.9, 4.04, 1.0, 0.08, 0, Math.PI / 2, 0, false, true);
      F.cyl('#ffe699', 0, 1.9, 4.08, 0.96, 0.04, 0, Math.PI / 2, 0, true, true);
      // Clock hands (10:10 architectural pose).
      F.box('#182430', -0.22, 2.1, 4.13, 0.08, 0.62, 0.05, 0, 0, 0.75);
      F.box('#182430', 0.24, 2.22, 4.13, 0.065, 0.78, 0.05, 0, 0, -0.58);
      // Paired dark Gothic lancet bell-chamber louvers above clock + subtle warm belfry uplight.
      for (const lx of [-1.2, 1.2]) {
        F.box('#27353e', lx, 4.85, 3.84, 1.08, 2.35, 0.22);
        F.box('#ffdca0', lx, 4.85, 3.9, 0.72, 1.9, 0.06, 0, 0, 0, true);
        F.box('#dfd3bc', lx, 4.85, 3.96, 0.16, 2.25, 0.12);
      }
      // Battlement crenellations along parapet.
      for (const cx of [-2.4, -1.2, 0, 1.2, 2.4]) {
        F.box('#cfc2a8', cx, 7.22, 3.95, 0.74, 0.82, 0.44);
      }
    }
    // Four octagonal Gothic corner pinnacles aligned cleanly over the 4 shaft corner buttresses (±3.9m)!
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = sx * 3.9, pz = sz * 3.9;
        T.cyl('#cfc2a8', px, 4.25, pz, 0.82, 8.6);
        T.cyl('#dfd3bc', px, 8.65, pz, 0.96, 0.42);
        T.cone('#c3b497', px, 10.45, pz, 0.8, 3.2);
        T.ball('#e4c070', px, 12.15, pz, 0.22);
      }
    }
    // Central recessed copper pyramidal cap & flagpole.
    T.cone('#688d82', 0, 8.1, 0, 3.0, 2.8);
    T.cyl('#d6cfc0', 0, 11.4, 0, 0.075, 4.8);
  }

  // --- 2C. MCLENNAN PHYSICAL LABS / BURTON TOWER (w1428103037): Twin observatory domes! ---
  {
    const bx = -221.9, bz = 278.65, by = 50.4, yaw = 0.294;
    const M = LM.local(bx, by, bz, yaw);
    // Concrete parapet coping seated flush inside the 26.4×26.7m roof slab (zero cantilever!).
    for (const s of [-1, 1]) {
      M.box('#b7b2a6', 0, 0.5, s * 12.85, 25.8, 1.0, 0.48);
      M.box('#b7b2a6', s * 12.85, 0.5, 0, 0.48, 1.0, 25.8);
    }
    // Raised observatory mechanical penthouse deck.
    M.box('#9d9b94', -1.8, 1.6, 1.4, 14.5, 3.2, 12.5);
    M.box('#7f858b', -1.8, 3.3, 1.4, 15.0, 0.25, 13.0);
    // Primary 16-inch white hemispherical telescope dome!
    M.cyl('#cfd4d8', -4.0, 4.65, 1.7, 3.85, 2.9, 0, 0, 0, false, true);
    M.dome('#f2f5f7', -4.0, 6.0, 1.7, 3.85, 3.65, 3.85, 0.35);
    M.box('#2c3e4c', -4.0, 7.75, 3.25, 1.05, 2.7, 3.6, 0, 0.58, 0);
    M.box('#ffe09e', -4.0, 7.65, 3.32, 0.6, 1.9, 0.14, 0, 0.58, 0, true);
    M.box('#4a5f6f', -4.0, 9.45, 1.95, 1.1, 0.36, 3.2);
    // Secondary observatory dome!
    M.cyl('#cfd4d8', 3.4, 4.25, 1.1, 2.55, 2.1, 0, 0, 0, false, true);
    M.dome('#edf1f4', 3.4, 5.25, 1.1, 2.55, 2.45, 2.55, -0.4);
    M.box('#2c3e4c', 3.4, 6.45, 2.05, 0.72, 1.8, 2.35, 0, 0.58, 0);
    // Rooftop antenna mast + bright night aviation obstruction beacon.
    M.cyl('#76818a', 7.2, 4.8, -6.2, 0.14, 9.6);
    M.ball('#ff4232', 7.2, 9.75, -6.2, 0.5, true);
    // Warm instrument-room observation window glow.
    M.box('#ffe09c', -1.8, 1.8, 7.72, 6.2, 1.25, 0.14, 0, 0, 0, true);
  }

  // --- 2D. UNIVERSITY COLLEGE (w8032167): Main tower spire finial, iron cresting & turrets ---
  {
    // Main tower peak at (22.0, 40.0, 39.6) + 3 corner turret peaks at y=34.0.
    LM.cyl('#5e897e', 22.0, 41.8, 39.6, 0.14, 3.8);
    LM.ball('#dfb768', 22.0, 41.2, 39.6, 0.36);
    LM.ball('#dfb768', 22.0, 43.8, 39.6, 0.22);
    for (const [tx, tz] of [[14.1, 42.7], [16.3, 50.3], [23.8, 48.0]]) {
      LM.cyl('#5e897e', tx, 35.4, tz, 0.1, 2.8);
      LM.ball('#dfb768', tx, 36.85, tz, 0.18);
    }
    // Ornamental ridge finials on east & west pavilions.
    for (const [tx, ty, tz] of [[44.5, 33.0, -7.6], [58.6, 24.0, 23.2], [-24.5, 22.0, 63.4]]) {
      LM.cyl('#60877c', tx, ty + 1.4, tz, 0.11, 2.8);
      LM.ball('#dfb768', tx, ty + 2.85, tz, 0.2);
    }
    // UC Front archway gilded medallion / clock over Norman entrance.
    const ucf = LM.local(-13.78, 12.2, 59.7, Math.atan2(0.272, 0.962));
    ucf.cyl('#d6ae62', 0, 0, 0.35, 1.05, 0.16, 0, Math.PI / 2, 0, false, true);
    ucf.cyl('#fff0c8', 0, 0, 0.43, 0.85, 0.08, 0, Math.PI / 2, 0, true, true);
  }

  // --- 2E. ROBARTS LIBRARY (w7991747): Brutalist stepped penthouse crown & tower beacons ---
  {
    const rlMi = meta.findIndex((m) => m.id === 'w7991747');
    if (rlMi >= 0) {
      const rlParts = geo.filter((g) => !g.x && g.m === rlMi);
      // Add aviation warning red beacons & Brutalist mechanical hoods to the 63m corner towers.
      for (const g of rlParts) {
        if (g.z[1] >= 625) {
          const info = polyAreaCentroid(g.o);
          if (!info) continue;
          LM.box('#8d897f', info.cx, 64.1, info.cz, 4.4, 2.2, 4.4, 0.288);
          LM.cyl('#6d7378', info.cx, 66.2, info.cz, 0.12, 2.2);
          LM.ball('#ff3d2e', info.cx, 67.4, info.cz, 0.48, true);
        } else if (g.z[1] >= 595) {
          const info = polyAreaCentroid(g.o);
          if (!info) continue;
          // Stepped brutalist mechanical penthouse & dark acoustic louver band on the 60m central triangle.
          const R = LM.local(info.cx, 60.0, info.cz, 0.288);
          R.box('#9a958b', 0, 1.8, 0, 22, 3.6, 18);
          R.box('#565b5f', 0, 2.1, 9.1, 18, 1.6, 0.15);
          R.box('#565b5f', 0, 2.1, -9.1, 18, 1.6, 0.15);
          R.box('#b0aba0', 0, 3.75, 0, 22.8, 0.35, 18.8);
          R.box('#8a867c', 0, 4.9, 0, 12, 2.1, 10);
        }
      }
    }
  }

  // --- 2F. ONTARIO LEGISLATIVE BUILDING (w15089986): Copper spires, clock & flagpole ---
  {
    const L = XLM.local(345.0, 60.0, 78.5, 0.26);
    L.box('#8d6d63', 0, 1.6, 0, 13.0, 3.2, 11.5);
    L.cone('#5f8f82', 0, 5.4, 0, 6.2, 4.8);
    L.cyl('#e4dfd4', 0, 11.8, 0, 0.12, 8.6);
    // Canadian / Ontario crimson banner at the summit.
    L.box('#c8322c', 1.35, 14.8, 0, 2.5, 1.35, 0.08);
    L.box('#f7f5f0', 1.35, 14.8, 0.05, 0.9, 1.35, 0.04);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        L.cone('#5f8f82', sx * 5.8, 4.4, sz * 5.0, 1.5, 3.8);
      }
    }
  }

  // --- 2G. HART HOUSE COURTYARD & KNOX COLLEGE GOTHIC PINNACLES ---
  {
    // Hart House central quadrangle garden lantern & stone cross-paths (cx=102.8, cz=-102.8).
    const H = LM.local(102.8, 0, -102.8, 0.288);
    H.cyl('#c8bfa9', 0, 0.45, 0, 2.4, 0.9);
    H.cyl('#dfd6c3', 0, 1.15, 0, 1.4, 0.55);
    H.cyl('#31444e', 0, 2.4, 0, 0.18, 2.2);
    H.ball('#ffdfa2', 0, 3.65, 0, 0.34, true);
    // Knox College Gothic tower pinnacles at (-100.8, 22, 181.8) and (-44.6, 22, 197.8).
    for (const [kx, kz] of [[-100.8, 181.8], [-44.6, 197.8]]) {
      const K = LM.local(kx, 22.0, kz, 0.288);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          K.cone('#bfb49c', sx * 3.8, 1.9, sz * 3.8, 0.72, 3.8);
        }
      }
    }
  }

  // --- 2H. KING'S COLLEGE CIRCLE / FRONT CAMPUS LANDSCAPE RING & FLAGPOLE ---
  {
    // Central oval lawn (areas.grass[0], centred near x=48.7, z=139.4).
    // Place curved granite seating segments, warm low bollards, and U of T ceremonial flagpole
    // cleanly along the inner perimeter of the Front Campus green (off all through paths).
    const kccX = 48.0, kccZ = 141.0;
    const K = LM.local(kccX, 0, kccZ, 0.288);
    // Ceremonial U of T flagpole at the southern focal point of Front Campus (facing Convocation Hall).
    K.cyl('#cfc5b2', 0, 0.32, 46.0, 1.65, 0.64);
    K.cyl('#b7aea0', 0, 0.72, 46.0, 1.05, 0.24);
    K.cyl('#e2e5e8', 0, 8.8, 46.0, 0.11, 16.0);
    K.ball('#e5be69', 0, 16.95, 46.0, 0.24);
    // U of T Navy & White Flag flying at the top.
    K.box('#123664', 1.4, 15.65, 46.0, 2.7, 1.5, 0.08);
    K.box('#e8eef5', 1.4, 15.65, 46.06, 0.65, 0.85, 0.04);
    K.box('#e4b457', 1.4, 14.95, 46.0, 2.7, 0.14, 0.09);

    // Low limestone curved seating walls & warm path bollards around the ellipse rim.
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rx = 50.5, rz = 54.5;
      const bx = Math.cos(a) * rx, bz = Math.sin(a) * rz;
      const tang = Math.atan2(-Math.sin(a) * rx, Math.cos(a) * rz);
      if (i % 2 === 0) {
        K.box('#d5cbb7', bx, 0.32, bz, 0.85, 0.64, 5.2, tang);
        K.box('#b78958', bx, 0.67, bz, 0.76, 0.1, 4.9, tang);
      } else {
        // Warm architectural pedestrian path bollard with lantern top visible at night.
        K.cyl('#2c3f4c', bx, 0.56, bz, 0.16, 1.12);
        K.cyl('#ffe6ab', bx, 0.96, bz, 0.24, 0.32, 0, 0, 0, true);
      }
    }
    // Subtle heritage stone garden ring & central lawn focal planter in Front Campus.
    K.cyl('#d5cbb7', 0, 0.14, 0, 4.2, 0.28, 0, 0, 0, false, true);
    K.cyl('#87a669', 0, 0.22, 0, 3.6, 0.18, 0, 0, 0, false, true);
    K.cyl('#ffe6a8', 0, 0.34, 0, 4.05, 0.08, 0, 0, 0, true, true);
  }

  const lmRes = LM.commit(true);
  const xlmRes = XLM.commit(true);

  // =========================================================================
  // 3. VARSITY FIELD & ATHLETIC PITCH MARKINGS (Ground Overlay Layer)
  // =========================================================================
  const fieldGroup = new THREE.Group();
  streetGroup.add(fieldGroup);
  {
    const fb = batcher(fieldGroup, { cast: false, receive: true });
    // Varsity Stadium main field at (-124.2, -452.9), aligned to campus grid (+0.288 rad).
    const V = fb.local(-124.2, 0.02, -452.9, 0.288);
    // White football/soccer pitch perimeter, midfield line, yard hash lines, and goalposts.
    V.box('#f2f4ef', 0, 0, -48, 58, 0.03, 0.35);
    V.box('#f2f4ef', 0, 0, 48, 58, 0.03, 0.35);
    V.box('#f2f4ef', -29, 0, 0, 0.35, 0.03, 96);
    V.box('#f2f4ef', 29, 0, 0, 0.35, 0.03, 96);
    for (let z = -36; z <= 36; z += 12) V.box('#edf0ea', 0, 0, z, 57.6, 0.03, 0.25);
    // End-zone gold goalposts!
    for (const s of [-1, 1]) {
      const gz = s * 49.5;
      V.cyl('#e5bd4b', 0, 1.5, gz, 0.12, 3.0);
      V.box('#e5bd4b', 0, 3.0, gz, 5.6, 0.16, 0.16);
      for (const sx of [-2.8, 2.8]) V.cyl('#e5bd4b', sx, 6.2, gz, 0.09, 6.4);
    }
    // Track stadium floodlight towers at the 4 corners of Varsity Centre.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const fx = sx * 42, fz = sz * 52;
        V.cyl('#7a848d', fx, 11.5, fz, 0.26, 23.0);
        V.box('#45515c', fx, 23.2, fz, 4.4, 1.4, 0.45, Math.atan2(-fx, -fz));
        V.box('#fff5dc', fx, 23.2, fz, 4.0, 1.0, 0.52, Math.atan2(-fx, -fz), 0, 0, true);
      }
    }
    fb.commit(true);
  }

  // =========================================================================
  // 4. TTC TRANSIT INFRASTRUCTURE: ALL 17 STREETCAR SHELTERS, 7 SUBWAY PORTALS,
  //    AND MAP-MODE TTC FLEXITY STREETCARS
  // =========================================================================
  const transitFixedGroup = new THREE.Group();
  const mapTramsGroup = new THREE.Group();
  subwayGroup.add(transitFixedGroup, mapTramsGroup);
  const TF = batcher(transitFixedGroup, { cast: true, receive: true });

  // Helper: nearest tangent direction along streetcar track beds for aligning shelters.
  const railSegs = [];
  for (const bed of (D.street?.bed || [])) {
    for (let i = 0; i < bed.length - 2; i += 2) {
      const x0 = bed[i] / 10, z0 = -bed[i + 1] / 10;
      const x1 = bed[i + 2] / 10, z1 = -bed[i + 3] / 10;
      const len = Math.hypot(x1 - x0, z1 - z0);
      if (len > 0.5) railSegs.push([x0, z0, x1, z1, (x1 - x0) / len, (z1 - z0) / len]);
    }
  }
  function railAngleAt(x, z) {
    let best = Infinity, ang = -0.28;
    for (const [x0, z0, x1, z1, dx, dz] of railSegs) {
      const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
      const d = Math.hypot(x - mx, z - mz);
      if (d < best) {
        best = d;
        ang = Math.atan2(dx, dz);
      }
    }
    return ang;
  }

  // Helper: check if a ground point collides with any building polygon.
  const buildingBoxes = [];
  for (const g of geo) {
    if (g.x || g.z[0] > 10 || g.z[1] < 20) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < g.o.length; i += 2) {
      const x = g.o[i] / 10, z = -g.o[i + 1] / 10;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    buildingBoxes.push({ x0: x0 - 1.5, x1: x1 + 1.5, z0: z0 - 1.5, z1: z1 + 1.5, o: g.o });
  }
  function hitsBuilding(x, z) {
    for (const b of buildingBoxes) {
      if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pointInRing(x, z, b.o)) return true;
    }
    return false;
  }

  // 4A. Glass-and-steel Toronto TTC streetcar shelters at all 17 mapped stops.
  const placedShelters = [];
  for (const [name, X, Z] of D.tramStops || []) {
    const sx = X / 10, sz = -Z / 10;
    const yaw = railAngleAt(sx, sz);
    // Offset cleanly to the sidewalk shoulder parallel to track (avoiding the rail bed itself).
    const nx = Math.cos(yaw), nz = -Math.sin(yaw);
    let px = sx + nx * 4.8, pz = sz + nz * 4.8;
    if (hitsBuilding(px, pz)) {
      px = sx - nx * 4.8;
      pz = sz - nz * 4.8;
    }
    if (hitsBuilding(px, pz)) continue;
    placedShelters.push([px, pz]);
    const S = TF.local(px, 0, pz, yaw);
    // Charcoal steel shelter frame, cantilevered roof, tinted glass back, bench & glowing ad/map kiosk!
    S.box('#283640', 0, 2.52, 0, 1.55, 0.14, 4.1);
    S.box('#3e5260', 0, 2.59, 0, 1.48, 0.06, 4.0);
    // Rear & side glass windbreaks (semi-opaque steel-blue tint).
    S.box('#6d91a3', -0.62, 1.32, 0, 0.07, 2.22, 3.7);
    S.box('#6d91a3', 0, 1.32, -1.88, 1.32, 2.22, 0.07);
    for (const pzOff of [-1.9, 0, 1.9]) S.box('#23323d', -0.64, 1.28, pzOff, 0.11, 2.56, 0.11);
    // Shelter bench.
    S.box('#23323d', -0.35, 0.25, -0.35, 0.45, 0.44, 1.95);
    S.box('#b88450', -0.35, 0.49, -0.35, 0.52, 0.09, 2.05);
    // Illuminated map/route display lightbox at end panel.
    S.box('#1e2e3a', 0, 1.38, 1.92, 1.36, 2.35, 0.24);
    S.box('#fff3d4', 0, 1.42, 2.05, 1.08, 1.65, 0.04, 0, 0, 0, true);
    S.box('#fff3d4', 0, 1.42, 1.79, 1.08, 1.65, 0.04, 0, 0, 0, true);
    // Red-and-white TTC streetcar stop totem pole beside shelter.
    S.cyl('#344450', 0.45, 1.65, 2.75, 0.06, 3.3);
    S.box('#c7332b', 0.45, 2.95, 2.75, 0.12, 0.65, 0.55);
    S.box('#f5f3ec', 0.45, 2.86, 2.75, 0.14, 0.34, 0.44);
    // Warm ceiling downlight inside shelter roof at night.
    S.box('#ffeab5', -0.1, 2.43, 0, 0.35, 0.05, 2.6, 0, 0, 0, true);
  }

  // 4B. Iconic Toronto TTC Subway Entrance Pavilions at all 7 stations!
  for (const [stName, X, Z] of D.stations || []) {
    const sx = X / 10, sz = -Z / 10;
    // Try modest sidewalk offsets so the pavilion never overlaps a building or road centerline.
    let px = sx, pz = sz, placed = false;
    for (const [ox, oz] of [[8, 8], [-8, 8], [8, -8], [-8, -8], [13, 0], [-13, 0], [0, 13], [0, -13]]) {
      if (!hitsBuilding(sx + ox, sz + oz)) {
        px = sx + ox;
        pz = sz + oz;
        placed = true;
        break;
      }
    }
    if (!placed) continue;
    const P = TF.local(px, 0, pz, 0.288);
    // Concrete stairwell curb, dark stainless-glass canopy, descending steps hint, and glowing red TTC pylon!
    P.box('#b7b4ac', 0, 0.52, 0, 4.6, 1.04, 7.2);
    P.box('#18242e', 0, 0.54, 0.25, 3.6, 1.06, 5.8);
    // Glass-and-steel pavilion roof & framing.
    P.box('#20313d', 0, 3.35, -0.35, 5.1, 0.26, 6.8);
    P.box('#78a0b4', 0, 2.0, -3.5, 4.4, 2.6, 0.1);
    for (const side of [-1, 1]) {
      P.box('#78a0b4', side * 2.28, 2.0, -0.35, 0.1, 2.6, 6.2);
      for (const zp of [-3.4, -0.35, 2.7]) P.box('#253642', side * 2.34, 1.72, zp, 0.16, 3.4, 0.16);
    }
    // Iconic red TTC fascia band + glowing white backlit entry header!
    P.box('#c72f29', 0, 3.12, 3.06, 5.0, 0.56, 0.18);
    P.box('#ffffff', 0, 3.12, 3.16, 2.2, 0.28, 0.06, 0, 0, 0, true);
    // Warm interior stairwell illumination at night.
    P.box('#fff2cc', 0, 3.18, -0.2, 1.6, 0.12, 4.6, 0, 0, 0, true);
    // Standalone illuminated TTC winged-badge totem pillar beside entrance.
    P.box('#20303b', 3.1, 2.1, 2.8, 0.46, 4.2, 0.46);
    P.box('#c72f29', 3.1, 3.7, 2.8, 0.54, 0.72, 0.54);
    P.box('#fff8e6', 3.1, 3.7, 3.09, 0.36, 0.32, 0.05, 0, 0, 0, true);
  }
  const tfRes = TF.commit(true);

  // 4C. Map-Mode TTC Flexity Outlook Streetcars (hidden during Walk Mode where live animated trams run).
  {
    const MT = batcher(mapTramsGroup, { cast: true, receive: true });
    const beds = D.street?.bed || [];
    const seen = [];
    for (let bi = 0; bi < beds.length; bi++) {
      const line = beds[bi];
      let acc = 0;
      for (let i = 0; i < line.length - 2; i += 2) {
        const x0 = line[i] / 10, z0 = -line[i + 1] / 10;
        const x1 = line[i + 2] / 10, z1 = -line[i + 3] / 10;
        const len = Math.hypot(x1 - x0, z1 - z0);
        acc += len;
        if (len < 22 || acc < 140) continue;
        const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
        if (seen.some((p) => Math.hypot(p[0] - mx, p[1] - mz) < 165)) continue;
        seen.push([mx, mz]);
        acc = 0;
        const yaw = Math.atan2(x1 - x0, z1 - z0);
        const C = MT.local(mx, 0, mz, yaw);
        // 3 articulated Flexity red-white-charcoal modules!
        for (const oz of [-7.4, 0, 7.4]) {
          C.box('#1b2a34', 0, 0.42, oz, 2.1, 0.56, 6.7);
          C.box('#be2f2c', 0, 1.48, oz, 2.46, 2.48, 6.7);
          C.box('#f2eadb', 0, 1.18, oz, 2.5, 0.3, 6.72);
          C.box('#203440', 0, 2.02, oz, 2.48, 1.26, 6.72);
          C.box('#f2eadb', 0, 2.9, oz, 2.48, 0.36, 6.72);
          C.box('#4e5b63', 0, 3.24, oz, 1.85, 0.34, 4.4);
          // Warm lit cabin windows at night!
          C.box('#ffdf9b', 0, 2.02, oz, 2.51, 0.88, 5.4, 0, 0, 0, true);
        }
        // Flexible accordion bellows between modules.
        for (const bz of [-3.7, 3.7]) C.box('#3b464d', 0, 1.65, bz, 2.26, 2.58, 0.72);
        // Headlights (front) & taillights (rear).
        for (const sx of [-0.82, 0.82]) {
          C.box('#fff2c4', sx, 1.0, 10.8, 0.28, 0.16, 0.08, 0, 0, 0, true);
          C.box('#ff3d24', sx, 1.0, -10.8, 0.28, 0.16, 0.08, 0, 0, 0, true);
        }
        // Roof pantograph diamond.
        C.box('#434e56', 0, 4.15, 0, 1.3, 0.08, 0.14);
        C.box('#434e56', 0, 3.72, 0.22, 0.85, 0.86, 0.08, 0, 0.5, 0);
      }
    }
    MT.commit(true);
  }

  // =========================================================================
  // 5. STREETSCAPE: TRAFFIC SIGNALS, STREETLAMPS & ST. GEORGE ST FOOD TRUCKS
  // =========================================================================
  const fineStreetGroup = new THREE.Group();
  const streetLampGlowGroup = new THREE.Group();
  const campusLifeGroup = new THREE.Group();
  streetGroup.add(fineStreetGroup, streetLampGlowGroup, campusLifeGroup);

  // 5A. Intersection Traffic Signals (Toronto signature horizontal yellow signal heads!).
  {
    const TS = batcher(fineStreetGroup, { cast: true, receive: true });
    const majorSegs = [], minorSegs = [];
    for (const l of D.roads.major || []) {
      for (let i = 0; i < l.length - 2; i += 2) {
        const x1 = l[i] / 10, z1 = -l[i + 1] / 10, x2 = l[i + 2] / 10, z2 = -l[i + 3] / 10;
        const len = Math.hypot(x2 - x1, z2 - z1);
        if (len > 4) majorSegs.push([x1, z1, x2, z2, (x2 - x1) / len, (z2 - z1) / len, true]);
      }
    }
    for (const l of D.roads.minor || []) {
      for (let i = 0; i < l.length - 2; i += 2) {
        const x1 = l[i] / 10, z1 = -l[i + 1] / 10, x2 = l[i + 2] / 10, z2 = -l[i + 3] / 10;
        const len = Math.hypot(x2 - x1, z2 - z1);
        if (len > 4) minorSegs.push([x1, z1, x2, z2, (x2 - x1) / len, (z2 - z1) / len, false]);
      }
    }
    const nodes = new Map();
    for (const s of [...majorSegs, ...minorSegs]) {
      for (const [x, z, dx, dz] of [[s[0], s[1], s[4], s[5]], [s[2], s[3], -s[4], -s[5]]]) {
        const k = Math.round(x / 2.5) + ',' + Math.round(z / 2.5);
        if (!nodes.has(k)) nodes.set(k, { x, z, dirs: [], hasMajor: false });
        const node = nodes.get(k);
        node.dirs.push([dx, dz]);
        if (s[6]) node.hasMajor = true;
      }
    }
    const crosses = [];
    for (const n of nodes.values()) {
      if (!n.hasMajor || n.dirs.length < 3) continue;
      let perp = false;
      for (let i = 0; i < n.dirs.length; i++) {
        for (let j = i + 1; j < n.dirs.length; j++) {
          if (Math.abs(n.dirs[i][0] * n.dirs[j][0] + n.dirs[i][1] * n.dirs[j][1]) < 0.45) perp = true;
        }
      }
      if (perp && !crosses.some((c) => Math.hypot(c.x - n.x, c.z - n.z) < 42)) crosses.push(n);
    }

    for (let ci = 0; ci < crosses.length; ci++) {
      const c = crosses[ci];
      const baseYaw = Math.atan2(c.dirs[0][0], c.dirs[0][1]);
      // Place balanced corner traffic-signal cantilevers projecting squarely OVER incoming lanes.
      for (const corner of [0, 1, 2, 3]) {
        const a = baseYaw + corner * (Math.PI / 2) + Math.PI / 4;
        const px = c.x + Math.sin(a) * 10.6, pz = c.z + Math.cos(a) * 10.6;
        if (hitsBuilding(px, pz) || placedShelters.some((s) => Math.hypot(s[0] - px, s[1] - pz) < 6.2)) continue;
        // Aim cantilever arm perpendicular across the adjacent roadway toward intersection center axis.
        const armYaw = baseYaw + corner * (Math.PI / 2) + Math.PI;
        const P = TS.local(px, 0, pz, armYaw);
        // Vertical dark galvanized steel pole + cantilever mast arm over roadway.
        P.cyl('#46525c', 0, 3.25, 0, 0.13, 6.5);
        P.cyl('#36414a', 0, 0.35, 0, 0.22, 0.7);
        P.box('#4b5761', 0, 6.15, 2.8, 0.14, 0.16, 5.6);
        // Signature Toronto bright-yellow vertical traffic signal heads (primary & secondary).
        for (const oz of [2.5, 5.1]) {
          P.box('#e2b328', 0, 5.72, oz, 0.38, 1.08, 0.34);
          P.box('#1e262c', 0, 5.72, oz, 0.42, 0.92, 0.16);
          const greenOn = (ci + corner) % 2 === 0;
          P.ball(greenOn ? '#2de072' : '#ff4634', 0, greenOn ? 5.42 : 6.02, oz, 0.13, true);
        }
        // Pedestrian crossing signal box at mid-height.
        P.box('#232d35', 0, 2.75, 0.25, 0.32, 0.42, 0.22);
        P.box('#ff9642', 0, 2.75, 0.37, 0.16, 0.18, 0.04, 0, 0, 0, true);
      }
    }

    // 5B. Physical Roadside Streetlamp Masts aligned with roadLamps night pools!
    const roadLamps = scene.userData.roadLamps || [];
    const GL = batcher(streetLampGlowGroup, { cast: false, receive: false });
    const nearRail = (x, z) => {
      for (const [x0, z0, x1, z1] of railSegs) {
        const dx = x1 - x0, dz = z1 - z0;
        const t = clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1), 0, 1);
        if (Math.hypot(x - (x0 + t * dx), z - (z0 + t * dz)) < 3.8) return true;
      }
      return false;
    };
    for (let i = 0; i < roadLamps.length; i++) {
      const [lx, lz, , ang, isMajor] = roadLamps[i];
      if (hitsBuilding(lx, lz)) continue;
      // Keep intersections, tram rail corridors, shelters & King's College Circle spawn clear.
      if (Math.hypot(lx + 8.1, lz - 174.4) < 12) continue;
      if (crosses.some((c) => Math.hypot(c.x - lx, c.z - lz) < 14.5)) continue;
      if (placedShelters.some((s) => Math.hypot(s[0] - lx, s[1] - lz) < 4.5)) continue;
      if (nearRail(lx, lz)) continue;
      const h = isMajor ? 7.4 : 5.6;
      const L = TS.local(lx, 0, lz, ang + Math.PI / 2);
      L.cyl('#3d4952', 0, h * 0.5, 0, isMajor ? 0.1 : 0.085, h);
      L.cyl('#2d3740', 0, 0.3, 0, 0.18, 0.6);
      L.box('#4a5660', 0, h - 0.1, 0.85, 0.09, 0.09, 1.7);
      L.box('#354049', 0, h - 0.14, 1.65, 0.36, 0.12, 0.58);
      // Glowing warm LED luminaire underside (crisp point visible at dusk/night).
      const G = GL.local(lx, 0, lz, ang + Math.PI / 2);
      G.box('#ffebb3', 0, h - 0.24, 1.65, 0.44, 0.16, 0.62, 0, 0, 0, true);
    }
    TS.commit(false);
    GL.commit(true);
  }

  // 5C. Iconic U of T St. George Street Campus Food Trucks & Bike Share Toronto Docks!
  {
    const CL = batcher(campusLifeGroup, { cast: true, receive: true });
    // St. George St runs (-182.2, -5.4) -> (-146.9, 111.2) -> (-113.1, 226.6), angle ≈ 0.29 rad.
    const stYaw = Math.atan2(35.3, 116.6);
    const trucks = [
      // Famous Blue Food Truck outside Sidney Smith Hall (100 St. George St, 11m clear of trees!).
      { x: -167.9, z: 50.1, yaw: stYaw, body: '#1f62a6', stripe: '#f2f5f8', awning: '#144375', roof: '#dce3ea' },
      // Classic Warm Yellow Fries/Poutine Truck outside Sidney Smith south apron (10.3m clear of trees!).
      { x: -159.4, z: 78.1, yaw: stYaw, body: '#dfaa2c', stripe: '#223344', awning: '#b8372e', roof: '#f4eedc' },
      // Red & Cream Espresso / Bao Food Truck outside Lash Miller (12.1m clear of trees!).
      { x: -141.4, z: 138.4, yaw: stYaw, body: '#b8372e', stripe: '#f7efdc', awning: '#1e3c5a', roof: '#f0e9d8' },
    ];
    for (const tr of trucks) {
      const T = CL.local(tr.x, 0, tr.z, tr.yaw);
      // Chassis & 4 wheels.
      T.box('#212a32', 0, 0.48, 0, 2.25, 0.42, 6.2);
      for (const sx of [-1.05, 1.05]) {
        for (const sz of [-1.95, 1.95]) {
          T.cyl('#191f24', sx, 0.44, sz, 0.44, 0.28, 0, 0, Math.PI / 2);
          T.cyl('#a4acb2', sx * 1.04, 0.44, sz, 0.22, 0.3, 0, 0, Math.PI / 2);
        }
      }
      // Truck box body + front cab.
      T.box(tr.body, 0, 1.68, -0.45, 2.38, 2.15, 4.95);
      T.box(tr.stripe, 0, 1.15, -0.45, 2.42, 0.28, 4.98);
      T.box(tr.roof, 0, 2.8, -0.45, 2.32, 0.14, 4.88);
      // Rooftop exhaust vent hood.
      T.box('#929ba2', 0, 3.05, -0.7, 1.1, 0.38, 1.4);
      // Driver cab & windshield.
      T.box(tr.body, 0, 1.48, 2.55, 2.24, 1.72, 1.25);
      T.box('#496a7a', 0, 1.85, 3.16, 1.95, 0.78, 0.08);
      // Side serving counter window facing the west sidewalk (-X side!) + awning + warm glow!
      T.box('#20313d', -1.21, 1.82, -0.55, 0.08, 0.96, 2.45);
      T.box('#ffebba', -1.19, 1.82, -0.55, 0.06, 0.84, 2.32, 0, 0, 0, true);
      T.box('#dce2e6', -1.38, 1.28, -0.55, 0.36, 0.08, 2.55);
      // Angled striped serving awning.
      T.box(tr.awning, -1.62, 2.42, -0.55, 0.96, 0.09, 2.68, 0, 0, 0.34);
      // Menu board & glowing headlights.
      T.box('#18242e', -1.24, 1.72, 1.12, 0.08, 0.9, 0.75);
      for (const sx of [-0.78, 0.78]) T.box('#fff2c8', sx, 0.98, 3.2, 0.24, 0.16, 0.06, 0, 0, 0, true);
    }

    // Toronto Bike Share Stations (iconic bright green/black docks + parked bikes!).
    const bikeDocks = [
      // St. George & Harbord / Robarts corner
      [-236.0, -76.0, stYaw],
      // St. George near Bahen Centre
      [-103.5, 344.0, stYaw],
      // King's College Road near Myhal / SF
      [-55.0, 265.0, stYaw],
      // University Ave median north of College St (clear of crosswalks)
      [403.5, 322.0, 0.288],
      // Queen's Park West near Museum / Hart House
      [188.0, -295.0, -0.15],
    ];
    for (const [bx, bz, byaw] of bikeDocks) {
      if (hitsBuilding(bx, bz)) continue;
      const BK = CL.local(bx, 0, bz, byaw);
      // Base rail + Toronto Bike Share green map kiosk.
      BK.box('#232c33', 0, 0.08, 0, 0.72, 0.16, 7.4);
      BK.box('#4ca64c', 0, 1.15, -3.55, 0.34, 2.15, 0.72);
      BK.box('#1d272e', 0, 1.38, -3.55, 0.38, 0.92, 0.56);
      // 6 docked bicycles along the station rail!
      for (let i = 0; i < 6; i++) {
        const oz = -2.2 + i * 1.02;
        BK.box('#35424a', 0, 0.42, oz, 0.2, 0.62, 0.16);
        if (i === 2) continue; // realistic empty dock slot
        BK.cyl('#20262b', 0.45, 0.34, oz, 0.32, 0.08, 0, Math.PI / 2, 0);
        BK.cyl('#20262b', 1.48, 0.34, oz, 0.32, 0.08, 0, Math.PI / 2, 0);
        BK.box('#55b255', 0.96, 0.62, oz, 0.92, 0.1, 0.08);
        BK.box('#1f2830', 0.52, 0.85, oz, 0.1, 0.46, 0.48);
        BK.box('#1f2830', 1.28, 0.86, oz, 0.22, 0.1, 0.16);
      }
    }
    CL.commit(true);
  }

  // =========================================================================
  // 6. SEASONAL FOUNTAIN WATER PLUMES (Soft Tiered Frothy Cascades & Ripples)
  // =========================================================================
  const fountainSprayGroup = new THREE.Group();
  poiGroup.add(fountainSprayGroup);
  const sprayMeshes = [];
  {
    const sprayMat = new THREE.MeshBasicMaterial({
      color: '#eaf7ff',
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mistMat = new THREE.MeshBasicMaterial({
      color: '#c4e7fa',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#dff4ff',
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const crownGeo = new THREE.SphereGeometry(0.45, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const tierGeo = new THREE.CylinderGeometry(0.28, 0.62, 0.52, 16, 1, true);
    const rippleGeo = new THREE.RingGeometry(0.44, 0.52, 28).rotateX(-Math.PI / 2);

    for (const p of pois) {
      if (p.k !== 'f') continue;
      const R = clamp(p.r || 1.8, 1.2, 14);
      const scale = clamp(R * 0.34, 0.85, 1.85);
      const fg = new THREE.Group();
      fg.position.set(p.x, 0, p.z);
      // Graceful frothy top water dome + cascading bell-shaped sheets over stone tiers.
      const center = new THREE.Mesh(crownGeo, sprayMat);
      center.position.y = 1.92;
      center.scale.set(scale * 0.72, scale * 1.15, scale * 0.72);
      fg.add(center);
      const upperSheet = new THREE.Mesh(tierGeo, mistMat);
      upperSheet.position.y = 1.48;
      upperSheet.scale.set(scale * 0.76, scale * 0.78, scale * 0.76);
      fg.add(upperSheet);
      const lowerSheet = new THREE.Mesh(tierGeo, mistMat);
      lowerSheet.position.y = 0.88;
      lowerSheet.scale.set(scale * 1.25, scale * 0.96, scale * 1.25);
      fg.add(lowerSheet);
      // Concentric water surface ripple rings.
      const ripple = new THREE.Mesh(rippleGeo, ringMat);
      ripple.position.y = 0.52;
      ripple.scale.setScalar(clamp(R * 0.65, 0.8, 7.5));
      fg.add(ripple);
      fountainSprayGroup.add(fg);
      sprayMeshes.push({ fg, center, ripple, baseScale: scale, baseR: clamp(R * 0.65, 0.8, 7.5) });
    }
  }

  // Clean up scratch unit geometries now that all static buffers are baked.
  for (const g of [unitBox, unitCyl8, unitCyl14, unitCone, unitDome, unitSphere]) g.dispose();

  // Dynamic sync hook called from scene.onBeforeRender (zero extra animation loop in map mode).
  const nightGlows = [cRoofRes.glow, xRoofRes.glow, lmRes.glow, xlmRes.glow, tfRes.glow].filter(Boolean);
  for (const ch of [streetLampGlowGroup, campusLifeGroup, mapTramsGroup, fieldGroup]) {
    for (const m of ch.children) if (m.material?.transparent) nightGlows.push(m);
  }
  scene.userData.syncDetail = () => {
    const isReal = state.mode === 'real';
    const walking = !!campusWalk.active;
    const dist = camera.position.distanceTo(controls.target);
    const night = winUniforms.uNight.value;

    campusRoofGroup.visible = isReal;
    contextRoofGroup.visible = isReal;
    landmarkGroup.visible = isReal;
    contextLandmarkGroup.visible = isReal;

    // Map-mode streetcars show when exploring the map, and yield to live animated trams in Walk Mode.
    mapTramsGroup.visible = !walking && dist < 2100;
    // Fine roadside fixtures stay crisp up close & in overview, hiding beyond 1450m.
    const showStreetProps = walking || dist < 1450;
    fineStreetGroup.visible = showStreetProps;
    streetLampGlowGroup.visible = showStreetProps && night > 0.05;
    campusLifeGroup.visible = isReal && (walking || dist < 1600);
    fieldGroup.visible = isReal && (walking || dist < 2400);

    // Sync night emissives smoothly with twilight/night progression.
    const glowAlpha = clamp(night * 1.15, 0, 1);
    for (const m of nightGlows) {
      m.visible = glowAlpha > 0.02;
      if (m.visible) m.material.opacity = glowAlpha;
    }

    // Seasonal fountain sprays (active May 15 – Oct 14, gently animated in Walk Mode).
    const fountainsOn = waterSeason === 'true';
    fountainSprayGroup.visible = fountainsOn;
    if (fountainsOn && walking && !reduceMotion) {
      const t = performance.now() * 0.004;
      for (let i = 0; i < sprayMeshes.length; i++) {
        const s = sprayMeshes[i];
        const pulse = 0.92 + 0.12 * Math.sin(t + i * 1.7);
        s.center.scale.set(s.baseScale * 0.65, s.baseScale * 0.95 * pulse, s.baseScale * 0.65);
        const rp = 0.85 + 0.25 * ((t * 0.35 + i * 0.23) % 1);
        s.ripple.scale.setScalar(s.baseR * rp);
      }
    }
  };
}
