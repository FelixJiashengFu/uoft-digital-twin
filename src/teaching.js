// Outdoor coordinates are projected metres. Every interior floor has its own
// local coordinates. The same plan generates walls, pick targets, paths and
// both maps. These are virtual teaching spaces, not surveyed floor plans.
const teachingData = __TEACHING_DATA__;
const floorKey = (code, level = 1) => code + ':' + level;
const roomKey = (code, number) => code + String(number).toUpperCase();
function roomTitle(code, number, locale = wt) {
  const venue = teachingData.venues[roomKey(code, number)];
  return code + (venue ? ' · ' + locale(venue.en, venue.zh) : ' ' + number);
}
const classroomName = (room) => roomTitle(room.building.code, room.number);
const teachingPoint = (a) => ({ x: a[0], z: a[1] });
const zoneOf = (p) => p?.space || '';
const theatreDepth = 16.5;
const theatreWidth = 14;
function teachingDirectory(outside, data = teachingData) {
  const buildings = new Map(),
    rooms = new Map(),
    floors = new Map();
  const entry = teachingPoint(data.lobby),
    exit = teachingPoint(data.threshold);
  const lift = teachingPoint(data.lift),
    landing = teachingPoint(data.landing);
  for (const b of data.buildings) {
    const [x, z, nx, nz] = b.front;
    b.door = { x: x + 2.3 * nx, z: z + 2.3 * nz };
    b.yaw = Math.atan2(-nx, nz);
    b.venueOnly = b.floors.every((f) =>
      Object.values(f.rooms).every((n) => Object.hasOwn(data.venues, roomKey(b.code, n))));
    buildings.set(b.code, b);
    for (const f of b.floors) {
      const space = floorKey(b.code, f.level);
      const floor = teachingFloor(b, f, space, outside, data.venues);
      floors.set(space, floor);
      floor.rooms.forEach((r) => rooms.set(r.key, r));
    }
  }
  const worldFor = (space) => floors.get(space) || outside;
  function portal(from, to) {
    if (from === to) return null;
    const src = floors.get(from),
      dst = floors.get(to);
    if (!src && !dst) return null;
    if (!src)
      return {
        at: dst.building.door,
        spawn: entry,
        space: floorKey(dst.building.code),
        yaw: 0,
        action: 'enter',
        building: dst.building,
      };
    if (!dst || src.building !== dst.building) {
      if (src.level === 1)
        return {
          at: exit,
          spawn: src.building.door,
          space: '',
          yaw: src.building.yaw + Math.PI,
          action: 'exit',
          building: src.building,
        };
      return {
        at: lift,
        spawn: landing,
        space: floorKey(src.building.code),
        yaw: -Math.PI / 2,
        action: 'lift',
        building: src.building,
      };
    }
    return { at: lift, spawn: landing, space: to, yaw: -Math.PI / 2, action: 'lift', building: src.building };
  }
  function legs(from, p, to, goal) {
    if ((from && !floors.has(from)) || (to && !floors.has(to))) return null;
    const result = [];
    for (let k = 0; k < 6; k++) {
      const next = portal(from, to),
        d = worldFor(from);
      const route = d.route(p, next?.at || goal);
      if (!route) return null;
      result.push({ space: from, route, next });
      if (!next) return result;
      p = next.spawn;
      from = next.space;
    }
    return null;
  }
  return { buildings, rooms, floors, entry, exit, lift, landing, worldFor, portal, legs };
}
function teachingFloor(building, floor, space, outside, venues) {
  const point = (x, z) => ({ x, z });
  const rect = (x0, z0, x1, z1) => ({
    x0: Math.min(x0, x1),
    x1: Math.max(x0, x1),
    z0: Math.min(z0, z1),
    z1: Math.max(z0, z1),
  });
  const within = (x, z, r, margin = 0) =>
    x >= r.x0 - margin && x <= r.x1 + margin && z >= r.z0 - margin && z <= r.z1 + margin;
  const walls = [],
    rooms = [],
    blocks = [],
    areas = [];
  const wall = (x, z, X, Z) => walls.push(rect(x, z, X, Z));
  const block = (x, z, X, Z, kind) => blocks.push({ ...rect(x, z, X, Z), kind });
  const goalDepth = 3.28;
  const branch = !!floor.rooms.E,
    axial = !!floor.rooms.A;
  const rows = Math.max(1, ...Object.keys(floor.rooms).map((slot) => +slot[1] + 1 || 0));
  const end = axial ? 6 : branch ? 38 : 16 * rows;
  const north = branch ? 32 : end;
  areas.push(rect(-7.5, 0, 7.5, 9.5), rect(-3, -end, 3, 0));
  if (branch) areas.push(rect(3, -38, 24, -32));
  if (!floor.rooms.W) wall(-7.5, 0, -7.5, 9.5);
  wall(-7.5, 9.5, 7.5, 9.5);
  wall(7.5, 9.5, 7.5, 0);
  wall(-7.5, 0, -3, 0);
  wall(3, 0, 7.5, 0);
  if (!floor.rooms.W) block(-7.5, 2.2, -6, 7.85, 'bench');
  block(-6.5, 0.2, -5.15, 1.4, 'planter');
  block(5.15, 0.2, 6.5, 1.4, 'planter');
  if (building.floors.length > 1) block(6.9, 2.55, 7.5, 6.45, 'elevator');
  else block(6.25, 2.0, 7.5, 7.55, 'bench');
  for (const [slot, number] of Object.entries(floor.rooms)) {
    const row = +slot[1];
    const key = roomKey(building.code, number);
    const venue = venues[key];
    const [width, depth] = venue?.size || [theatreWidth, theatreDepth];
    const half = width / 2;
    const [x, z, fx, fz] = {
      L: [-3, -8 - 16 * row, -1, 0],
      R: [3, -8 - 16 * row, 1, 0],
      D: [11, -32, 0, 1],
      U: [11, -38, 0, -1],
      E: [24, -35, 1, 0],
      A: [0, -end, 0, -1],
      T: [0, -16, 0, -1],
      W: [-7.5, 4.75, -1, 0],
    }[slot[0]];
    const at = (u, d) => point(x - fz * u + fx * d, z + fx * u + fz * d);
    const local = (p) => ({ u: -(p.x - x) * fz + (p.z - z) * fx, d: (p.x - x) * fx + (p.z - z) * fz });
    function bounds(u, d, U, D) {
      const a = at(u, d),
        b = at(U, D);
      return rect(a.x, a.z, b.x, b.z);
    }
    const room = {
      building,
      space,
      slot,
      number,
      key, venue, width, depth,
      x,
      z,
      fx,
      fz,
      at,
      local,
      yaw: Math.atan2(fx, -fz),
      goal: at(0, goalDepth),
      box: bounds(-half, 0, half, depth),
    };
    rooms.push(room);
    areas.push(room.box);
    if (room.venue) {
      room.fixtures = room.venue.layout ? galleryPlan(room.venue) : venuePlan(room.key);
      if (room.venue.layout) room.views = galleryViews(room);
      for (const item of room.fixtures) {
        const { x, d, w, l, turn, kind } = item;
        const [u, v] = turn % 2 ? [l / 2, w / 2] : [w / 2, l / 2];
        const footprint = { ...bounds(x - u, d - v, x + u, d + v), kind };
        blocks.push(footprint);
        item.footprint = footprint;
      }
    } else {
      // The tiered banks and stage match the original Blender theatre.
      for (const s of [-1, 1]) blocks.push({ ...bounds(1.27 * s, 4.6, 5.39 * s, 12.05), kind: 'bank' });
      blocks.push({ ...bounds(-4.45, 13.7, -2.25, 14.72), kind: 'desk' });
      blocks.push({ ...bounds(-6.97, 15.8, 6.97, 16.5), kind: 'stage' });
    }
    for (const s of [-1, 1]) {
      walls.push({ ...bounds(half * s, 0, half * s, depth), inRoom: true });
      walls.push(bounds(1.45 * s, 0, half * s, 0));
    }
    walls.push({ ...bounds(-half, depth, half, depth), inRoom: true });
  }
  // Only fill the remaining opaque sections of a corridor. Room backs have
  // a 2.9 m opening, matched to the paired sliding panels in the renderer.
  function side(x, z, X, Z) {
    const horizontal = z === Z,
      vertical = x === X;
    const lo = horizontal ? Math.min(x, X) : Math.min(z, Z),
      hi = horizontal ? Math.max(x, X) : Math.max(z, Z);
    const centres = rooms
      .filter((r) => (horizontal ? r.z === z && !r.fx : vertical && r.x === x && !r.fz))
      .map((r) => ({ t: horizontal ? r.x : r.z, half: r.width / 2 }))
      .filter(({ t }) => t >= lo && t <= hi)
      .sort((a, b) => a.t - b.t);
    const add = (a, b) => {
      if (b - a > 0.001) {
        if (horizontal) wall(a, z, b, z);
        else wall(x, a, x, b);
      }
    };
    let v = lo;
    for (const { t, half } of centres) {
      add(v, t - half);
      v = t + half;
    }
    add(v, hi);
  }
  side(-3, -end, -3, 0);
  side(3, -north, 3, 0);
  if (branch) {
    side(-3, -38, 24, -38);
    side(3, -32, 24, -32);
    side(24, -38, 24, -32);
  } else side(-3, -end, 3, -end);
  function roomAt(p) {
    return rooms.find((r) => within(p.x, p.z, r.box));
  }
  function elevation(p) {
    const room = roomAt(p);
    if (!room || room.venue) return 0;
    const d = room.local(p).d;
    const row = Math.max(0, Math.min(8, Math.floor((d - 4.3) / 0.94) + 1));
    return -0.155 * row;
  }
  const fit = (x, z, body) => {
    if (!areas.some((a) => within(x, z, a))) return false;
    if (walls.some((a) => within(x, z, a, body ? 0.385 : 0.1))) return false;
    return !body || !blocks.some((a) => within(x, z, a, 0.295));
  };
  const open = (x, z) => fit(x, z, true);
  const wallAt = (x, z) => !fit(x, z, false);
  const distance = outside.distance;
  function line(a, b, body) {
    const n = Math.max(1, Math.ceil(distance(a, b) / 0.115));
    for (let i = 0; i <= n; i++)
      if (!fit(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, body)) return false;
    return true;
  }
  const visible = (a, b) => line(a, b, true),
    sight = (a, b) => line(a, b, false);
  function move(p, dx, dz) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.12));
    for (let i = 0; i < steps; i++) {
      if (open(p.x + dx / steps, p.z)) p.x += dx / steps;
      if (open(p.x, p.z + dz / steps)) p.z += dz / steps;
    }
  }
  function nearest(p, radius = 3) {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return;
    if (open(p.x, p.z)) return point(p.x, p.z);
    for (let d = 0.125; d <= radius; d += 0.125) {
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12,
          x = p.x + d * Math.cos(a),
          z = p.z + d * Math.sin(a);
        if (open(x, z)) return point(x, z);
      }
    }
  }
  const bounds = {
    x0: Math.min(...areas.map((r) => r.x0)) - 1,
    x1: Math.max(...areas.map((r) => r.x1)) + 1,
    z0: Math.min(...areas.map((r) => r.z0)) - 1,
    z1: Math.max(...areas.map((r) => r.z1)) + 1,
  };
  const q = 4,
    width = Math.ceil((bounds.x1 - bounds.x0) * q) + 1,
    size = width * (Math.ceil((bounds.z1 - bounds.z0) * q) + 1);
  let free, queue, via;
  const id = (p) => Math.round((p.z - bounds.z0) * q) * width + Math.round((p.x - bounds.x0) * q);
  const node = (i) => point((i % width) / q + bounds.x0, Math.floor(i / width) / q + bounds.z0);
  function closest(p) {
    let origin = id(p),
      best = -1,
      cost = Infinity;
    for (let j = -2; j <= 2; j++)
      for (let k = -2; k <= 2; k++) {
        const i = origin + width * j + k;
        if (!free[i]) continue;
        const at = node(i),
          gap = distance(p, at);
        if (gap < cost && visible(p, at)) {
          best = i;
          cost = gap;
        }
      }
    return best;
  }
  function route(a, b) {
    if (!a || !b || !open(a.x, a.z) || !open(b.x, b.z)) return null;
    const start = point(a.x, a.z),
      finish = point(b.x, b.z);
    if (visible(start, finish)) return outside.itinerary([start, finish]);
    // Build only the active floor's small navigation grid. Never use outdoor
    // cells or straight-line shortcuts to cross a wall, desk or seating bank.
    if (!free) {
      free = new Uint8Array(size);
      queue = new Uint32Array(size);
      via = new Int32Array(size);
      for (let i = 0; i < size; i++) {
        const v = node(i);
        free[i] = Number(open(v.x, v.z));
      }
    }
    const s = closest(start),
      e = closest(finish);
    if (s < 0 || e < 0) return null;
    via.fill(-1);
    via[s] = s;
    queue[0] = s;
    const offsets = [1, width, -1, -width];
    for (let i = 0, n = 1; i < n && via[e] < 0; i++) {
      const v = queue[i];
      for (const off of offsets) {
        const j = v + off;
        if (!free[j] || via[j] !== -1) continue;
        via[j] = v;
        queue[n++] = j;
      }
    }
    if (via[e] < 0) return null;
    const path = [finish];
    for (let j = e; j !== s; j = via[j]) path.push(node(j));
    path.push(node(s), start);
    path.reverse();
    const points = [start];
    // Prefer the longest clear line, including diagonal shortcuts in a room.
    for (let i = 0; i < path.length - 1;) {
      let k = path.length - 1;
      while (k > i + 1 && !visible(path[i], path[k])) k--;
      if (distance(points.at(-1), path[k]) > 0.00001) points.push(path[k]);
      i = k;
    }
    return outside.itinerary(points);
  }
  return {
    building,
    level: floor.level,
    space,
    rooms,
    areas,
    blocks,
    walls,
    bounds,
    branch,
    axial,
    end,
    north,
    roomAt,
    elevation,
    open,
    visible,
    sight,
    wall: wallAt,
    nearest,
    move,
    route,
    distance,
    itinerary: outside.itinerary,
  };
}
