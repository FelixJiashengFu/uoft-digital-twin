// Ground navigation is separate from the distance estimates in Paths. A player
// can step off the path layer. Rasterise at one metre, with a half-diagonal of
// extra clearance at walls so a free cell is safe even at its corners.
function createWalkWorld(data) {
  const [left, bottom, right, top] = data.bounds.map((v) => Math.trunc(v / 10));
  const w = right - left + 1,
    h = top - bottom + 1,
    n = w * h;
  const terrain = new Uint8Array(n).fill(26),
    outlines = new Map();
  const ix = (x) => Math.round(x) - left,
    iz = (z) => Math.round(z) + top;
  const toPoint = (i) => ({ x: (i % w) + left, z: Math.floor(i / w) - top });
  const inside = (x, z) => x > 0 && x < w - 1 && z > 0 && z < h - 1;
  const cell = (x, z) => (inside(ix(x), iz(z)) ? iz(z) * w + ix(x) : -1);
  const distance = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
  const index = (p) => cell(p.x, p.z);

  function sweep(x, z, X, Z, r, weight) {
    const dx = X - x,
      dz = Z - z,
      len = dx * dx + dz * dz || 1;
    const west = Math.max(0, Math.ceil(Math.min(x, X) - r)),
      east = Math.min(w - 1, Math.floor(Math.max(x, X) + r));
    const north = Math.max(0, Math.ceil(Math.min(z, Z) - r)),
      south = Math.min(h - 1, Math.floor(Math.max(z, Z) + r));
    for (let b = north; b <= south; b++) {
      for (let a = west; a <= east; a++) {
        const t = Math.max(0, Math.min(1, ((a - x) * dx + (b - z) * dz) / len));
        const u = a - x - t * dx,
          v = b - z - t * dz;
        if (u * u + v * v <= r * r) terrain[b * w + a] = weight;
      }
    }
  }
  function eachEdge(ring, loop, fn) {
    for (let j = loop ? 0 : 2; j < ring.length; j += 2) {
      const i = j === 0 ? ring.length - 2 : j - 2;
      fn(ring[i] / 10 - left, -ring[i + 1] / 10 + top, ring[j] / 10 - left, -ring[j + 1] / 10 + top);
    }
  }
  function block(rings) {
    const scan = new Map();
    for (const r of rings)
      eachEdge(r, true, (x, z, X, Z) => {
        sweep(x, z, X, Z, 1.06, 0);
        const last = Math.min(h, Math.max(z, Z));
        for (let b = Math.max(0, Math.ceil(Math.min(z, Z))); b < last; b++) {
          if (!scan.has(b)) scan.set(b, []);
          scan.get(b).push(x + ((b - z) * (X - x)) / (Z - z));
        }
      });
    // Even-odd fill keeps mapped courtyards open.
    for (const [b, cross] of scan) {
      cross.sort((a, b) => a - b);
      for (let j = 1; j < cross.length; j += 2) {
        const start = Math.max(0, Math.ceil(cross[j - 1])),
          end = Math.min(w, Math.floor(cross[j]) + 1);
        if (end > start) terrain.fill(0, b * w + start, b * w + end);
      }
    }
  }
  for (const [kind, radius, cost] of [
    ['major', 7.2, 43],
    ['minor', 4.6, 36],
    ['service', 2.6, 22],
    ['path', 1.4, 10],
  ]) {
    for (const line of data.roads[kind] || []) eachEdge(line, false, (...v) => sweep(...v, radius, cost));
  }
  for (const g of data.geo) {
    if (g.x) continue;
    if (!outlines.has(g.m)) outlines.set(g.m, []);
    outlines.get(g.m).push(g.o);
    if (g.z[0] < 20 && g.z[2] > 2) block([g.o, ...(g.h || [])]);
  }
  // Trunks and water block feet, but should not kick the camera overhead.
  const walls = terrain.map((weight) => (weight === 0 ? 1 : 0));
  const wall = (x, z) => walls[cell(x, z)] === 1;
  function sight(a, b) {
    const steps = Math.ceil(distance(a, b) * 2);
    for (let i = 1; i < steps; i++)
      if (wall(a.x + ((b.x - a.x) * i) / steps, a.z + ((b.z - a.z) * i) / steps)) return false;
    return true;
  }
  for (const rings of data.areas.water || []) block(rings);
  for (let j = 0; j < data.trees.length; j += 3) {
    const x = data.trees[j] / 10 - left,
      z = -data.trees[j + 1] / 10 + top;
    sweep(x, z, x, z, 1.25, 0);
  }
  for (const p of data.pois || []) {
    if (p.k !== 'f' && p.k !== 's' && p.k !== 'm') continue;
    const x = p.x / 10 - left,
      z = -p.y / 10 + top;
    sweep(x, z, x, z, p.k === 'f' ? 3 : 1.6, 0);
  }
  // Decorative furniture stays off through paths. Reserve its footprint
  // before the connectivity pass so characters never walk through a bench.
  const fittings = [];
  // The College St stop pole is part of the ground-level transit model.
  sweep(-8.05 - left, 464.05 + top, -8.05 - left, 464.05 + top, 0.84, 0);
  function furnish(x, z, angle, kind, spacing) {
    if (terrain[cell(x, z)] !== 26 || Math.abs(x) > 810 || Math.abs(z) > 925) return;
    if (fittings.some((v) => (v.x - x) ** 2 + (v.z - z) ** 2 < spacing * spacing)) return;
    const length = kind === 'bench' ? 0.965 : kind === 'sign' ? 0.475 : 0;
    const dx = length * Math.cos(angle),
      dz = -length * Math.sin(angle);
    for (const t of [-1, 0, 1]) {
      if (terrain[cell(x + dx * t, z + dz * t)] !== 26) return;
      for (const dir of [0, 1.5708, 3.14159, 4.712389]) {
        if (!terrain[cell(x + dx * t + Math.cos(dir), z + dz * t + Math.sin(dir))]) return;
      }
    }
    fittings.push({ x, z, angle, kind });
    sweep(x - left - dx, z + top - dz, x - left + dx, z + top + dz, kind === 'bench' ? 1.11 : 0.84, 0);
  }
  furnish(-11.74, 170.48, 1.19, 'bench', 0);
  furnish(-5.33, 170.08, -0.64, 'banner', 0);
  furnish(-14.36, 163.85, 0.92, 'sign', 0);
  furnish(-4.03, 179, 0.11, 'lamp', 0);
  furnish(-12.6, 176.2, 0.72, 'planter', 0);
  furnish(-2.2, 166.5, -0.45, 'bikerack', 0);
  let nextFitting = 0;
  for (const line of data.roads.path || [])
    eachEdge(line, false, (a, b, c, d) => {
      const dx = c - a,
        dz = d - b,
        len = Math.hypot(dx, dz);
      if (len < 10) return;
      for (let f = 5; f < len; f += 24) {
        const side = (nextFitting++ % 2) * 2 - 1;
        const x = a + left + (f * dx - 3.16 * side * dz) / len,
          z = b - top + (f * dz + 3.16 * side * dx) / len;
        if (Math.hypot(x + 8, z - 174) < 16) continue;
        const angle = Math.atan2(side * dz, -side * dx);
        furnish(
          x,
          z,
          angle,
          [
            'lamp',
            'bench',
            'planter',
            'banner',
            'bikerack',
            'lamp',
            'bench',
            'bin',
            'hydrant',
            'banner',
            'planter',
            'lamp',
            'sign',
            'postbox',
            'lamp',
          ][nextFitting % 15],
          18,
        );
      }
    });
  for (let i = 0; i < h; i++) terrain[i * w] = terrain[(i + 1) * w - 1] = 0;
  terrain.fill(0, 0, w);
  terrain.fill(0, n - w);

  // Only allow cells connected to the main outdoor campus. The same border,
  // corner and footprint rules are used for free walking, NPCs and routes.
  const spawn = { x: -8.1, z: 174.4 };
  const cost = new Uint32Array(n),
    came = new Int8Array(n);
  const offsets = [1, w, -1, -w, 1 + w, w - 1, -1 - w, 1 - w];
  const seed = index(spawn);
  if (!terrain[seed]) throw new Error('Campus meeting point is blocked');
  cost[0] = seed;
  terrain[seed] |= 128;
  let count = 1;
  for (let i = 0; i < count; i++) {
    const j = cost[i];
    for (let k = 0; k < 4; k++) {
      const next = j + offsets[k],
        value = terrain[next];
      if (value && value < 128) {
        terrain[next] = value | 128;
        cost[count++] = next;
      }
    }
  }
  for (let i = 0; i < n; i++) terrain[i] = terrain[i] & 128 ? terrain[i] & 127 : 0;
  cost.fill(0);
  const open = (x, z) => !!terrain[cell(x, z)];

  // Traverse every cell intersected by a segment, including both cells when
  // crossing an exact corner. No long diagonal shortcuts through thin walls.
  function visible(a, b, maxWeight = 255) {
    let x = ix(a.x),
      z = iz(a.z);
    const X = ix(b.x),
      Z = iz(b.z);
    if (!inside(x, z) || !inside(X, Z) || !terrain[z * w + x]) return false;
    const dx = b.x - a.x,
      dz = b.z - a.z,
      sx = Math.sign(dx),
      sz = Math.sign(dz);
    const du = dx === 0 ? Infinity : Math.abs(1 / dx),
      dv = dz === 0 ? Infinity : Math.abs(1 / dz);
    let u = dx === 0 ? Infinity : (x + left + sx * 0.5 - a.x) / dx;
    let v = dz === 0 ? Infinity : (z - top + sz * 0.5 - a.z) / dz;
    while (x !== X || z !== Z) {
      if (x !== X && z !== Z && Math.abs(u - v) < 1e-8) {
        if (!terrain[z * w + x + sx] || !terrain[(z + sz) * w + x]) return false;
        u += du;
        v += dv;
        x += sx;
        z += sz;
      } else if (z === Z || (x !== X && u < v)) {
        x += sx;
        u += du;
      } else {
        z += sz;
        v += dv;
      }
      const weight = terrain[z * w + x];
      if (!weight || weight > maxWeight) return false;
    }
    return true;
  }
  function move(p, dx, dz) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.28));
    for (let i = 0; i < steps; i++) {
      const x = p.x + dx / steps,
        z = p.z + dz / steps;
      if (open(x, p.z)) p.x = x;
      if (open(p.x, z)) p.z = z;
    }
  }
  function nearest(p, radius = 8) {
    if (open(p.x, p.z)) return { x: p.x, z: p.z };
    let best = Infinity,
      point;
    for (let z = Math.round(p.z) - radius; z <= Math.round(p.z) + radius; z++) {
      for (let x = Math.round(p.x) - radius; x <= Math.round(p.x) + radius; x++) {
        const d = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d < best && open(x, z)) {
          best = d;
          point = { x, z };
        }
      }
    }
    return point;
  }

  // A long building may be much closer than its label anchor. Report the
  // distance to the nearest wall for on-foot names and arrival checks.
  function wallDistance(p, mi) {
    const px = p.x - left,
      pz = p.z + top;
    let best = Infinity;
    for (const r of outlines.get(mi) || [])
      eachEdge(r, true, (x, z, X, Z) => {
        const dx = X - x,
          dz = Z - z;
        const t = Math.max(0, Math.min(1, ((px - x) * dx + (pz - z) * dz) / (dx * dx + dz * dz || 1)));
        best = Math.min(best, (x + t * dx - px) ** 2 + (z + t * dz - pz) ** 2);
      });
    return Math.sqrt(best);
  }
  // Find an outdoor approach by sampling the actual perimeter. Favour paths,
  // a side facing the visitor and space to see the facade. A building centre
  // is only an orientation hint, never a teleport target or claimed doorway.
  function approach(from, mi, anchor) {
    let best = Infinity,
      point;
    const rings = outlines.get(mi) || [];
    for (const ring of rings)
      eachEdge(ring, true, (x, z, X, Z) => {
        const steps = Math.max(1, Math.ceil(Math.hypot(x - X, z - Z) / 3));
        for (let k = 0; k < steps; k++) {
          const ax = x + ((X - x) * k) / steps,
            az = z + ((Z - z) * k) / steps;
          const px = Math.round(ax),
            pz = Math.round(az);
          for (let b = pz - 7; b <= pz + 7; b++)
            for (let a = px - 7; a <= px + 7; a++) {
              if (!inside(a, b)) continue;
              const weight = terrain[b * w + a];
              if (!weight) continue;
              const gap = Math.hypot(ax - a, az - b);
              if (gap > 7.5) continue;
              const d = Math.hypot(a + left - from.x, b - top - from.z);
              const centre = Math.hypot(a + left - anchor.x, b - top - anchor.z);
              const score =
                0.22 * d + 0.12 * centre + Math.abs(gap - 3.7) * 1.7 + (weight === 10 ? 0 : weight * 0.32);
              if (score < best) {
                best = score;
                point = { x: a + left, z: b - top };
              }
            }
        }
      });
    return point || nearest(anchor, 110);
  }

  // A binary min-heap and reusable flat arrays keep route search independent
  // of the frame rate. Costs are higher on lawns and busy roads than on paths.
  function route(from, goal) {
    if (!from || !goal || !open(from.x, from.z) || !open(goal.x, goal.z)) return null;
    const start = index(from),
      end = index(goal);
    const first = { x: from.x, z: from.z },
      last = { x: goal.x, z: goal.z };
    if (distance(first, last) < 12 && visible(first, last)) return itinerary([first, last]);
    const heap = [],
      gx = end % w,
      gz = Math.floor(end / w);
    function push(i, d, k) {
      if (cost[i] && d >= cost[i]) return;
      cost[i] = d;
      came[i] = k;
      const dx = Math.abs((i % w) - gx),
        dz = Math.abs(Math.floor(i / w) - gz);
      const f = d + Math.max(dx, dz) * 117 + Math.min(dx, dz) * 48;
      let j = heap.length;
      while (j > 0) {
        const parent = (j - 1) >> 1;
        if (heap[parent].f <= f) break;
        heap[j] = heap[parent];
        j = parent;
      }
      heap[j] = { i, d, f };
    }
    function pop() {
      const item = heap[0],
        tail = heap.pop();
      if (!heap.length) return item;
      let j = 0;
      while (j * 2 + 1 < heap.length) {
        let k = j * 2 + 1;
        if (k + 1 < heap.length && heap[k + 1].f < heap[k].f) k++;
        if (tail.f <= heap[k].f) break;
        heap[j] = heap[k];
        j = k;
      }
      heap[j] = tail;
      return item;
    }
    cost.fill(0);
    push(start, 1, -1);
    while (heap.length) {
      const { i, d } = pop();
      if (i === end) break;
      if (cost[i] !== d) continue;
      for (let k = 0; k < 8; k++) {
        const j = i + offsets[k],
          weight = terrain[j];
        if (!weight) continue;
        if (k >= 4 && (!terrain[i + offsets[k - 4]] || !terrain[i + offsets[(k - 3) % 4]])) continue;
        push(j, d + weight * (k < 4 ? 10 : 14), k);
      }
    }
    if (!cost[end]) return null;
    const pts = [last];
    for (let i = end; i !== start; i -= offsets[came[i]]) pts.push(toPoint(i));
    pts.push(toPoint(start), first);
    pts.reverse();
    const points = [first];
    for (let i = 0; i < pts.length - 1;) {
      let j = i + 1,
        maxWeight = terrain[index(pts[i])];
      while (j + 1 < pts.length && j - i < 32) {
        maxWeight = Math.max(maxWeight, terrain[index(pts[j + 1])]);
        if (!visible(pts[i], pts[j + 1], maxWeight)) break;
        j++;
      }
      if (distance(points.at(-1), pts[j]) > 1e-5) points.push(pts[j]);
      i = j;
    }
    return itinerary(points);
  }
  function itinerary(points) {
    const metres = [0];
    for (let i = 1; i < points.length; i++) metres.push(metres.at(-1) + distance(points[i - 1], points[i]));
    function at(d) {
      d = Math.max(0, Math.min(metres.at(-1), d));
      let l = 0,
        r = points.length - 1;
      while (r - l > 1) {
        const mid = (l + r) >> 1;
        if (metres[mid] > d) r = mid;
        else l = mid;
      }
      const a = points[l],
        b = points[r];
      const t = (d - metres[l]) / (metres[r] - metres[l] || 1);
      return { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) };
    }
    return { points, metres, at, distance: metres.at(-1) };
  }
  return {
    spawn,
    open,
    wall,
    sight,
    visible,
    move,
    nearest,
    approach,
    route,
    itinerary,
    distance,
    wallDistance,
    fittings,
  };
}
