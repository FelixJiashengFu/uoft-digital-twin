// A schematic running service on the bundled OSM tracks. Stop spacing drives
// braking and acceleration. Times are for the game, not a TTC timetable.
function streetcarRuns(data, world) {
  const tracks = data.street?.bed || [];
  const paths = [];
  // Each list traces one rail direction, keeping the opposite lanes distinct.
  for (const [route, reverse, seq] of [
    ['506', false, [6]],
    ['506', false, [5, 7]],
    ['510', true, [14, 15, 16, 3]],
    ['510', true, [0, 1, 17, 13]],
  ]) {
    if (!seq.every((i) => tracks[i])) continue;
    const points = [];
    for (const i of seq) {
      const pairs = [];
      for (let k = 0; k < tracks[i].length; k += 2) pairs.push({ x: tracks[i][k] / 10, z: -tracks[i][k + 1] / 10 });
      if (reverse) pairs.reverse();
      for (const q of pairs) if (!points.length || world.distance(q, points.at(-1)) > 0.05) points.push(q);
    }
    const rail = world.itinerary(points),
      stops = [];
    for (const [name, X, Z, line] of data.tramStops) {
      if (line !== route) continue;
      const x = X / 10,
        z = -Z / 10;
      let nearest = 16,
        offset = -1;
      for (let j = 1; j < points.length; j++) {
        const a = points[j - 1],
          b = points[j],
          dx = b.x - a.x,
          dz = b.z - a.z;
        const f = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
        const d = Math.hypot(a.x + f * dx - x, a.z + f * dz - z);
        if (d < nearest) {
          nearest = d;
          offset = rail.metres[j - 1] + f * Math.hypot(dx, dz);
        }
      }
      if (offset > 28 && offset < rail.distance - 15) stops.push({ name, d: offset - 14 });
    }
    stops.sort((a, b) => a.d - b.d);
    const timeline = [];
    let d = 0,
      t = 0;
    for (const stop of [...stops, { d: rail.distance }]) {
      const length = stop.d - d;
      if (length < 30) continue;
      const cruise = Math.min(9.6, Math.sqrt(1.62 * length)),
        ramp = cruise / 1.62;
      const duration = length / cruise + ramp;
      const wait = d > 0 ? 6.7 : 0;
      timeline.push({ start: t, depart: t + wait, end: t + wait + duration, d, length, cruise, ramp });
      t += wait + duration;
      d = stop.d;
    }
    function at(seconds) {
      const leg = timeline.find((l) => seconds <= l.end) || timeline.at(-1);
      const { depart, end, cruise, ramp, d, length } = leg;
      const passed = seconds - depart,
        left = end - seconds;
      if (passed < 0) return d;
      if (passed < ramp) return d + 0.81 * passed * passed;
      if (left < ramp) return d + length - 0.81 * left * left;
      return d + cruise * (passed - ramp * 0.5);
    }
    paths.push({ route, rail, stops, timeline, period: t, at });
  }
  return paths;
}

function campusTransit(world) {
  const root = new THREE.Group();
  scene.add(root);
  const paths = streetcarRuns(D, world);
  // One lightweight line mesh for the contact wire above each track.
  const wire = [];
  for (const { rail } of paths) {
    for (let i = 1; i < rail.points.length; i++) {
      const a = rail.points[i - 1],
        b = rail.points[i];
      wire.push(a.x, 5.33, a.z, b.x, 5.33, b.z);
    }
  }
  const cable = new THREE.BufferGeometry();
  cable.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3));
  const insulation = new THREE.LineBasicMaterial({ color: '#253644', transparent: true, opacity: 0.54 });
  const wires = new THREE.LineSegments(cable, insulation);
  root.add(wires);
  const trams = new Map();
  function createCar(route) {
    const sections = [],
      isCollege = route === '506';
    const signText = isCollege ? '506   COLLEGE' : '510   SPADINA';
    const red = '#ba302d',
      cream = '#f1e8d7',
      black = '#183039',
      glass = '#335361',
      metal = '#48545c';
    for (let part = 0; part < 3; part++) {
      const node = new THREE.Group(),
        art = interiorCraft(node);
      const { box, sign } = art;
      const cuboid = (...args) => box(node, ...args);
      const head = part === 0,
        tail = part === 2;
      cuboid(black, 0, 0.44, 0, 2.19, 0.59, 6.98);
      cuboid(red, 0, 1.51, 0, 2.47, 2.53, 6.92);
      cuboid(cream, 0, 1.2, 0, 2.502, 0.295, 6.94);
      cuboid(black, 0, 2.03, 0, 2.5, 1.4, 6.94);
      cuboid(cream, 0, 2.935, 0, 2.5, 0.424, 6.95);
      cuboid(red, 0, 3.18, 0, 2.48, 0.091, 6.98);
      cuboid(metal, 0, 3.397, 0, 1.95, 0.36, 4.51);
      for (const s of [-1, 1]) {
        for (let k = 0; k < 5; k++) {
          const z = -2.66 + 1.32 * k;
          if (k === 3 && s < 0) {
            for (const a of [-1, 1]) {
              cuboid(black, s * 1.258, 1.57, z + a * 0.31, 0.043, 2.45, 0.594);
              cuboid(glass, s * 1.282, 1.82, z + a * 0.31, 0.026, 1.71, 0.525);
              cuboid('#e1c481', s * 1.296, 0.585, z + a * 0.31, 0.01, 0.115, 0.516);
            }
          } else {
            cuboid(glass, s * 1.264, 2.028, z, 0.031, 1.22, 1.215);
            cuboid('#5c8191', s * 1.284, 2.41, z, 0.011, 0.312, 1.207);
            cuboid('#0c2734', s * 1.29, 2.506, z, 0.012, 0.044, 1.217);
            cuboid('#afc2c3', s * 1.279, 1.44, z, 0.01, 0.042, 1.2);
          }
        }
        for (const z of [-2.24, 2.24]) {
          cuboid('#202832', s * 0.841, 0.266, z, 0.218, 0.425, 0.713);
          cuboid(black, s * 1.214, 0.338, z, 0.069, 0.239, 1.006);
          cuboid('#bec3be', s * 1.254, 0.346, z, 0.046, 0.102, 0.862);
        }
        if (part !== 1)
          sign(
            node,
            s * 1.267,
            2.93,
            0.79,
            2.84,
            0.319,
            (c, w, h) => {
              c.fillStyle = '#101c28';
              c.fillRect(0, 0, w, h);
              c.fillStyle = '#ffc568';
              c.font = 'bold 45px system-ui';
              c.textAlign = 'center';
              c.textBaseline = 'middle';
              c.fillText(signText, w / 2, h * 0.49);
            },
            s * Math.PI * 0.5,
          );
      }
      if (head || tail) {
        const face = art.group(0, 0, 0, tail ? Math.PI : 0);
        box(face, black, 0, 2.092, 3.527, 2.37, 1.729, 0.163);
        box(face, '#3c697a', 0, 1.999, 3.624, 2.19, 1.201, 0.064);
        box(face, '#71919a', 0, 2.333, 3.66, 2.181, 0.348, 0.027);
        box(face, black, 0, 1.736, 3.695, 0.055, 0.515, 0.023, false, [0, 0, -0.9]);
        box(face, red, 0, 1.041, 3.571, 2.36, 0.542, 0.193);
        box(face, metal, 0, 0.602, 3.562, 2.18, 0.218, 0.181);
        for (const x of [-0.91, 0.91]) {
          box(face, black, x, 1.014, 3.682, 0.354, 0.223, 0.079);
          box(face, head ? '#ffedba' : '#ff4c28', x, 1.017, 3.729, 0.251, 0.121, 0.023, true);
        }
        sign(face, 0, 2.802, 3.63, 2.081, 0.336, (c, w, h) => {
          c.fillStyle = '#102432';
          c.fillRect(0, 0, w, h);
          c.fillStyle = '#ffe196';
          c.font = 'bold 53px system-ui';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(signText, w / 2, h * 0.48);
        });
      }
      if (!tail)
        for (let i = 0; i < 4; i++)
          cuboid(i % 2 ? '#55595a' : '#2e3e45', 0, 1.71, -3.55 - i * 0.169, 2.33, 2.741, 0.186);
      if (part === 1) {
        for (const s of [-1, 1]) {
          cuboid(metal, s * 0.415, 4.045, -0.22, 0.056, 1.98, 0.06, false, [1.07, 0, 0]);
          cuboid(metal, s * 0.415, 4.891, -0.324, 0.056, 1.78, 0.06, false, [-1.12, 0, 0]);
        }
        cuboid(black, 0, 5.29, -1.15, 1.56, 0.061, 0.085);
      }
      art.prepare();
      for (const mesh of node.children) if (mesh.isInstancedMesh) mesh.castShadow = true;
      root.add(node);
      sections.push({ node, art });
    }
    return sections;
  }
  const shelter = new THREE.Group();
  root.add(shelter);
  const shelterKit = interiorCraft(shelter);
  const { box, sign, group } = shelterKit;
  const signpost = group(-8.05, 0, 464.05, 0.215 + Math.PI);
  const mast = group(-24.45, 0, 465.07, 0.266);
  box(mast, '#354651', 0, 3.092, 0, 0.125, 6.184, 0.125);
  box(mast, '#435869', 0, 5.838, 7.82, 0.074, 0.097, 15.641);
  for (const z of [11.85, 15.16]) box(mast, '#283139', 0, 5.578, z, 0.064, 0.538, 0.064);
  box(signpost, '#344f57', 0, 1.72, 0, 0.12, 3.44, 0.12);
  box(signpost, '#bb3f30', 0, 2.95, 0, 0.812, 0.977, 0.128);
  for (const s of [-1, 1]) {
    sign(
      signpost,
      0,
      2.943,
      s * 0.068,
      0.782,
      0.939,
      (c, w, h) => {
        c.fillStyle = '#bf3226';
        c.fillRect(0, 0, w, h);
        c.fillStyle = 'white';
        c.textAlign = 'center';
        c.font = 'bold 81px system-ui';
        c.fillText('STOP', w * 0.5, h * 0.23);
        c.fillRect(15, h * 0.314, w - 30, h * 0.632);
        c.fillStyle = '#16324a';
        c.font = 'bold 182px system-ui';
        c.fillText('506', w * 0.5, h * 0.642);
        c.font = 'bold 50px system-ui';
        c.fillText('ST GEORGE', w * 0.5, h * 0.84);
      },
      s < 0 ? Math.PI : 0,
      384,
    );
  }
  shelterKit.prepare();
  let nearest = Infinity;
  function update(p, clock) {
    nearest = Infinity;
    shelter.visible = world.distance(p, { x: -8, z: 464 }) < 183;
    const used = new Map();
    for (const [index, path] of paths.entries()) {
      const count = Math.round(path.period / 33);
      for (let i = 0; i < count; i++) {
        const tick = (clock * 0.001 + index * 18.52 + (path.period * i) / count) % path.period;
        const d = path.at(tick);
        if (d < 21.7 || d > path.rail.distance - 4) continue;
        const mid = path.rail.at(d - 7.65);
        const gap = world.distance(mid, p);
        if (gap > 209) continue;
        nearest = Math.min(nearest, gap);
        // The streetcars are scenic. Keep a cutaway around a player crossing
        // the track and avoid obscuring their third-person camera.
        const onTrack = [p, camera.position].some((pos) => {
          if (world.distance(pos, mid) > 14) return false;
          const a = path.rail.at(d - 18.97),
            b = path.rail.at(d + 3.75);
          const x = b.x - a.x,
            z = b.z - a.z;
          const f = clamp(((pos.x - a.x) * x + (pos.z - a.z) * z) / (x * x + z * z), 0, 1);
          return Math.hypot(a.x + x * f - pos.x, a.z + z * f - pos.z) < 1.67;
        });
        if (onTrack) continue;
        const n = used.get(path.route) || 0;
        const key = path.route + '-' + n;
        used.set(path.route, n + 1);
        if (!trams.has(key)) trams.set(key, createCar(path.route));
        const parts = trams.get(key);
        for (let k = 0; k < 3; k++) {
          const offset = d - 7.52 * k,
            section = parts[k].node;
          const loc = path.rail.at(offset),
            front = path.rail.at(offset + 3),
            back = path.rail.at(offset - 3);
          section.visible = true;
          section.position.set(loc.x, 0, loc.z);
          section.rotation.y = Math.atan2(front.x - back.x, front.z - back.z);
        }
      }
    }
    wires.visible = nearest < 168;
    for (const [key, parts] of trams) {
      const [route, index] = key.split('-');
      if (+index >= (used.get(route) || 0)) for (const { node } of parts) node.visible = false;
    }
  }
  return {
    update,
    get distance() {
      return nearest;
    },
    dispose() {
      for (const parts of trams.values()) for (const { art } of parts) art.dispose();
      cable.dispose();
      insulation.dispose();
      shelterKit.dispose();
      root.removeFromParent();
    },
  };
}
