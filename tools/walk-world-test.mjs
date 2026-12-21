// Exercise the same controller geometry on the checked-in campus snapshot.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const data = JSON.parse(read('data/campus.json'));
const world = Function(read('src/walk-world.js') + '\nreturn createWalkWorld')()(data);
const start = world.spawn;
assert(world.open(start.x, start.z));
assert(!world.open(0, 1000));
assert(!world.open(NaN, 0));
assert(!world.route(start, { x: 0, z: -1e5 }));
const anchors = new Map();
for (const g of data.geo) {
  if (g.x || !data.meta[g.m].cp) continue;
  if (!anchors.has(g.m)) anchors.set(g.m, { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity });
  const a = anchors.get(g.m);
  for (let i = 0; i < g.o.length; i += 2) {
    const x = g.o[i] / 10,
      z = -g.o[i + 1] / 10;
    a.x0 = Math.min(a.x0, x);
    a.x1 = Math.max(a.x1, x);
    a.z0 = Math.min(a.z0, z);
    a.z1 = Math.max(a.z1, z);
  }
}
const started = performance.now();
let count = 0,
  max = 0,
  worst = 0;
const landmarks = [
  'Robarts Library',
  'Convocation Hall',
  'University College',
  'Lash Miller Chemical Laboratories',
  'Sidney Smith Hall',
  'Hart House',
];
let previous = start;
function check(from, to, id) {
  const route = world.route(from, to);
  assert(route && route.distance >= 0 && Number.isFinite(route.distance), 'Unreachable ' + id);
  assert(world.distance(route.at(0), from) < 0.001);
  assert(world.distance(route.at(route.distance), to) < 0.001);
  for (let i = 1; i < route.points.length; i++) {
    const a = route.points[i - 1],
      b = route.points[i];
    assert(world.visible(a, b), 'Blocked ' + id + ' @ ' + JSON.stringify([a, b]));
    for (let j = 0; j < 1; j += 0.02)
      assert(world.open(a.x + (b.x - a.x) * j, a.z + (b.z - a.z) * j), 'Wall ' + id);
  }
  return route.distance;
}
for (const [mi, a] of anchors) {
  const began = performance.now();
  const anchor = { x: (a.x0 + a.x1) / 2, z: (a.z0 + a.z1) / 2 };
  const { id, n } = data.meta[mi];
  const to = world.approach(start, mi, anchor);
  const d = check(start, to, id);
  const gap = world.wallDistance(to, mi);
  assert(gap <= (n ? 8 : 20), 'Distant approach ' + id + ' ' + gap + 'm');
  if (id === 'w1466900017') assert(gap < 5, 'Chemistry stop must be at a wall of the lab');
  if (landmarks.includes(n)) {
    console.log(n, Math.round(d) + ' m', to);
    check(previous, to, id);
    previous = to;
  }
  max = Math.max(max, d);
  worst = Math.max(worst, performance.now() - began);
  count++;
}
const p = { ...start };
for (let i = 0; i < 1200; i++) {
  world.move(p, 0, -0.34);
  assert(world.open(p.x, p.z));
}
assert(p.z > start.z - 400);
assert.equal(count, data.meta.filter((m) => m.cp).length);
console.log(
  'PASS',
  count,
  'outdoor approaches, longest',
  Math.ceil(max) + ' m, mean',
  Math.round((performance.now() - started) / count) + ' ms, peak',
  Math.round(worst) + ' ms',
);
