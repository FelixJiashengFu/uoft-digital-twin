import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const campus = JSON.parse(read('data/campus.json')),
  data = JSON.parse(read('data/teaching.json'));
const outside = Function(read('src/walk-world.js') + '\nreturn createWalkWorld')()(campus);
const load = Function('__TEACHING_DATA__', read('src/teaching.js') + '\nreturn teachingDirectory')(data);
const school = load(outside);
const { floors, rooms, buildings } = school;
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
assert(!school.legs('', outside.spawn, 'LM:5', lm.goal));
assert.equal(rooms.size, data.buildings.flatMap((b) => b.floors.flatMap((f) => Object.values(f.rooms))).length);
console.log(
  'PASS',
  buildings.size,
  'buildings,',
  floors.size,
  'floors,',
  destinations,
  'teaching spaces,',
  legs,
  'route legs.',
);

const ui = Function(read('src/social-data.js') + '\nreturn {seatPoint,seatLabel,seals}')();
let options = 0;
for (const room of rooms.values()) {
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
