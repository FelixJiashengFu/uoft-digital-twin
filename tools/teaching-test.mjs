import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const campus = JSON.parse(read('data/campus.json')),
  data = JSON.parse(read('data/teaching.json'));
const outside = Function(read('src/walk-world.js') + '\nreturn createWalkWorld')()(campus);
const load = Function(
  '__TEACHING_DATA__',
  ['gallery-objects', 'gallery-plan', 'gallery-views', 'venue-plan', 'teaching']
    .map((n) => read('src/' + n + '.js'))
    .join('\n') + '\nreturn teachingDirectory',
)(data);
const school = load(outside);
const { floors, rooms, buildings } = school;
const views = Function(read('src/venue-visit.js') + '\nreturn venueViews')();
const previews = JSON.parse(read('data/interior-previews.json'));
const featured = Object.keys(data.venues).sort();
assert.deepEqual(
  [...rooms.values()]
    .filter((r) => r.venue && (r.views || views[r.key]))
    .map((r) => r.key)
    .sort(),
  featured,
  'Every room needs detail shots',
);
assert.deepEqual(Object.keys(previews).sort(), [...rooms.keys()].sort(), 'Missing interior preview');
assert.deepEqual(
  [...rooms.values()]
    .filter((r) => r.venue)
    .map((r) => r.key)
    .sort(),
  featured,
);
assert.equal(buildings.size, data.buildings.length);
const sources = read('docs/interior-sources.md');
const references = JSON.parse(read('data/interior-sources.json'));
assert.deepEqual(Object.keys(references).sort(), [...buildings.keys()].sort());
for (const b of buildings.values()) {
  assert(b.floors.length >= 4, b.code + ' needs four distinct levels');
  assert.equal(new Set(b.floors.map((f) => f.level)).size, b.floors.length);
  assert(sources.includes('## ' + b.code + '\n'), 'Reference section for ' + b.code);
  assert(b.zh && b.name);
  const ref = references[b.code];
  assert(ref.sources.length > 0);
  for (const text of [...ref.study, ...ref.scope])
    assert(sources.includes(text), b.code + ' reference notes out of sync');
  for (const item of ref.sources) {
    assert.equal(new URL(item.url).protocol, 'https:');
    assert(sources.includes('](' + item.url + ') (' + item.count + ')'));
  }
  let overview = false;
  for (const f of b.floors) {
    assert(Object.keys(f.rooms).length >= 2, b.code + ' level ' + f.level);
    for (const n of Object.values(f.rooms)) {
      const room = rooms.get(b.code + n.toUpperCase());
      assert.equal(room.space, b.code + ':' + f.level);
      if (room.views?.length > 2) overview = true;
    }
  }
  assert(overview, b.code + ' overview');
}
let visitedViews = 0,
  openSamples = 0;
let legs = 0,
  destinations = 0;
function check(from, start, to, end, label) {
  const path = school.legs(from, start, to, end);
  assert(path?.length, 'No path ' + label);
  assert.equal(path[0].space, from);
  assert.equal(path.at(-1).space, to);
  for (const leg of path) {
    const map = school.worldFor(leg.space),
      route = leg.route;
    assert(map.distance(route.at(0), start) < 0.001, 'Start gap ' + label);
    for (let i = 1; i < route.points.length; i++) {
      const a = route.points[i - 1],
        b = route.points[i];
      assert(map.visible(a, b), 'Collision ' + JSON.stringify({ label, a, b }));
    }
    assert(map.distance(route.at(route.distance), leg.next?.at || end) < 0.001, 'Endpoint ' + label);
    if (leg.next) start = leg.next.spawn;
    legs++;
  }
  return path;
}
for (const b of buildings.values()) {
  const mi = campus.meta.findIndex((m) => m.id === b.id && m.cp);
  assert(mi >= 0, b.code + ' must be a campus building');
  assert(outside.open(b.door.x, b.door.z));
  assert(outside.wallDistance(b.door, mi) < 2.5);
  check('', outside.spawn, '', b.door, b.code);
}
for (const room of rooms.values()) {
  const floor = floors.get(room.space);
  assert.equal(floor.roomAt(room.goal).key, room.key);
  const trip = check('', outside.spawn, room.space, room.goal, room.key);
  const back = check(room.space, room.goal, '', outside.spawn, room.key + ' return');
  assert.equal(trip.length, back.length);
  if (room.venue) {
    const guide = room.at(1.94, 3.7);
    assert(floor.open(guide.x, guide.z), room.key + ' guide');
    assert.equal(floor.elevation(room.goal), 0);
    assert(room.fixtures.length > 0, room.key);
    for (const f of room.fixtures) {
      const { x0, x1, z0, z1 } = f.footprint;
      const center = room.at(f.x, f.d);
      assert(!floor.open(center.x, center.z), room.key + ' ' + f.kind);
      assert(
        x0 >= room.box.x0 && x1 <= room.box.x1 && z0 >= room.box.z0 && z1 <= room.box.z1,
        room.key + ' extends outside ' + f.kind,
      );
    }
    if (room.venue.layout) {
      const intersects = (a, b) =>
        Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.001 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.001;
      for (const [i, f] of room.fixtures.entries())
        for (const other of room.fixtures.slice(0, i)) {
          assert(!intersects(f.footprint, other.footprint), room.key + ' ' + f.kind + ' overlaps ' + other.kind);
        }
      for (const tag of [room.venue.focus, room.venue.side])
        assert(
          room.fixtures.some((f) => f.kind === tag),
          tag,
        );
    }
    check(room.space, school.lift, room.space, room.goal, room.key + ' from lift');
    const shots = room.views || views[room.key];
    assert(shots.length >= 2);
    for (const [en, zh, x, y, d, u, h, t] of shots) {
      assert(en && zh && y > 0 && h > 0, room.key + ' viewpoint label');
      assert.equal(floor.roomAt(room.at(u, t)), room, room.key + ' subject');
      if (room.venue.layout) {
        const point = room.at(x, d);
        assert(floor.open(point.x, point.z), room.key + ' blocked view ' + en);
      }
      const eye = floor.nearest(room.at(x, d), 4);
      assert(eye && floor.roomAt(eye) === room, room.key + ' photo spot');
      check(room.space, room.goal, room.space, eye, room.key + ' walk to ' + en);
      if (room.venue.layout) check(room.space, eye, room.space, room.goal, room.key + ' return from ' + en);
      visitedViews++;
    }
    const far = [0, -0.32, 0.32, -0.418, 0.418]
      .map((u) => floor.nearest(room.at(room.width * u, room.depth - 1.02), 5))
      .filter((p) => p && floor.roomAt(p) === room)
      .sort((a, b) => room.local(b).d - room.local(a).d)[0];
    assert(far && room.local(far).d > room.depth * 0.57, room.key);
    check(room.space, room.goal, room.space, far, room.key + ' explore');
    // Offset the sampling grid from the quarter-metre routing grid.
    // Tight spaces behind exhibits must not strand a player or guide.
    for (let u = -room.width / 2 + 0.45; u < room.width / 2 - 0.385; u += 0.563) {
      for (let d = 0.414; d < room.depth - 0.385; d += 0.483) {
        const sample = room.at(u, d);
        if (!floor.open(sample.x, sample.z)) continue;
        assert(floor.route(room.goal, sample), room.key + ' disconnected floor at ' + u + ', ' + d);
        openSamples++;
      }
    }
    destinations++;
    continue;
  }
  const seat = room.at(2, 6),
    front = room.at(0, 14);
  assert(!floor.open(seat.x, seat.z), 'Seating collision ' + room.key);
  assert(floor.elevation(room.goal) === 0 && floor.elevation(front) < -1);
  check(room.space, room.goal, room.space, front, room.key + ' aisle');
  check(room.space, front, room.space, room.at(6, 6), room.key + ' side');
  if (room.key === 'LM162')
    console.log(
      'LM 162 trip:',
      trip.map((l) => [l.space || 'campus', Math.round(l.route.distance), l.next?.action || 'classroom']),
    );
  destinations++;
}
const lm = rooms.get('LM162'),
  ss = rooms.get('SS2102'),
  gb = rooms.get('GB304');
assert.equal(lm.slot, 'L1');
assert.deepEqual(
  check(lm.space, lm.goal, ss.space, ss.goal, 'LM to SS').map((l) => l.space),
  ['LM:1', '', 'SS:1', 'SS:2'],
);
assert.deepEqual(
  check(gb.space, gb.goal, ss.space, ss.goal, 'GB to SS').map((l) => l.space),
  ['GB:3', 'GB:1', '', 'SS:1', 'SS:2'],
);
assert(!school.legs('', outside.spawn, 'LM:98', lm.goal));
assert.equal(rooms.size, data.buildings.flatMap((b) => b.floors.flatMap((f) => Object.values(f.rooms))).length);
console.log(
  'PASS',
  buildings.size,
  'buildings,',
  floors.size,
  'floors,',
  destinations,
  'rooms,',
  visitedViews,
  'viewpoints,',
  legs,
  'route legs,',
  openSamples,
  'walkable floor samples.',
);

const ui = Function(read('src/social-data.js') + '\nreturn {seatPoint,seatLabel,seals}')();
let options = 0;
for (const room of rooms.values()) {
  if (room.venue) continue;
  const floor = floors.get(room.space),
    positions = new Set(),
    labels = new Set();
  for (let i = 0; i < 96; i++) {
    const seat = ui.seatPoint(room, i);
    const pos = room.local(seat);
    assert(Math.abs(pos.u) > 1.27 && Math.abs(pos.u) < 5.39, 'Seat must be inside a bank');
    assert.equal(floor.roomAt(seat)?.key, room.key);
    assert.equal(floor.roomAt(seat.aim)?.key, room.key);
    assert.equal(floor.elevation(seat), seat.height);
    assert(floor.visible(room.goal, seat.aim), 'Aisle blocked for ' + room.key + ' ' + i);
    assert(!floor.open(seat.x, seat.z));
    positions.add(seat.x + ' ' + seat.z);
    labels.add(ui.seatLabel(i));
    options++;
  }
  assert.equal(positions.size, 96);
  assert.equal(labels.size, 96);
}
console.log('PASS', options, 'seat locations, levels, aisle approaches and unique labels');
for (const s of data.stops) {
  assert(Object.hasOwn(ui.seals, s.key));
  if (!s.point) assert(rooms.has(s.key));
  else check('', outside.spawn, '', { x: s.point[0], z: s.point[1] }, s.key);
}
const streetcar = Function(
  'clamp',
  read('src/streetcar.js') + '\nreturn streetcarRuns',
)((v, a, b) => Math.min(b, Math.max(a, v)));
const tracks = streetcar(campus, outside);
assert.equal(tracks.length, 4);
for (const path of tracks) {
  assert(path.stops.length >= 5);
  assert(path.rail.distance > 1100);
  assert(path.period > 120);
  for (const leg of path.timeline) {
    for (let t = leg.start; t < leg.depart; t += 0.2) assert.equal(path.at(t), leg.d);
  }
  let last = 0;
  for (let t = 0; t < path.period; t += 0.05) {
    const now = path.at(t);
    assert(now >= last - 0.001 && now - last <= 0.481);
    last = now;
  }
}
console.log('PASS eight stamp stops and bidirectional 506 / 510 movement, dwell and speed limits');
const board = Function(read('src/chalk.js') + '\nreturn {encodeStroke,decodeStroke}')();
const pts = Array.from({ length: 450 }, (_, i) => ({ x: i / 449, y: 0.5 + 0.5 * Math.cos(i * 0.013) }));
const encoded = board.encodeStroke(2, pts),
  decoded = board.decodeStroke(encoded);
assert.equal(encoded.length, 193);
assert.equal(decoded.colour, 2);
assert.equal(decoded.points.length, 64);
assert.equal(decoded.points[0].x, 0);
assert.equal(decoded.points.at(-1).x, 1);
for (const p of decoded.points) assert(p.x >= 0 && p.y >= 0 && p.x <= 1 && p.y <= 1);
for (const invalid of [false, [], {}, null, '', '1', '6ABC', '1ABC<', '1A', '1ABC', '1' + 'A'.repeat(195)]) {
  if (invalid === '1ABC') assert.equal(board.decodeStroke(invalid).points.length, 1);
  else assert.equal(board.decodeStroke(invalid), undefined);
}
console.log('PASS short and long strokes, coordinate bounds and invalid chalk data');
