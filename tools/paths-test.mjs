// node tools/paths-test.mjs    or    deno run --allow-read tools/paths-test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const createPathNetwork = runInNewContext(read('src/paths.js') + '\ncreatePathNetwork');
const point = (x, z) => ({ x, z });
const near = (n, expected) => assert(Math.abs(n - expected) < 1e-6, n + ' ≠ ' + expected);
const between = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);

function check(net, from, to) {
  const path = net.route(from, to);
  assert(path && path.points.length >= 2, 'expected a connected path');
  const { points, distance, startGap, endGap } = path;
  assert(startGap <= 65 && endGap <= 65);
  near(startGap, between(from, points[0]));
  near(endGap, between(to, points.at(-1)));
  let sum = 0;
  for (let i = 1; i < points.length; i++) {
    const step = between(points[i - 1], points[i]);
    assert(step > 0, 'duplicate point');
    sum += step;
  }
  near(distance, sum);
  const back = net.route(to, from);
  assert(back);
  near(distance, back.distance);
  near(startGap, back.endGap);
  near(endGap, back.startGap);
  return path;
}

// Decimetres, north vs. world z, projections within a single segment, no
// contribution from either endpoint gap, duplicate points, snap limits.
const line = createPathNetwork({ path: [[0, 50, 0, 50, 1000, 50]] });
const straight = check(line, point(10, -3), point(75, -9));
near(straight.distance, 65);
near(straight.startGap, 2);
near(straight.endGap, 4);
assert.equal(line.route(point(0, 0), point(0, 0)), null);
assert.equal(line.route(point(0, 0), point(15, 61)), null);
assert.equal(line.route(point(NaN, 2), point(0, 0)), null);
assert.equal(createPathNetwork({ path: [[1, 1, 1, 1]] }).route(point(1, 1), point(2, 1)), null);

// T-junctions on both sides of a simplified segment survive rounding.
// Choosing the short dog-leg must beat the long route via the top edge.
const forks = createPathNetwork({ path: [
  [0, 0, 1000, 0], [200, 4, 200, 100], [800, -2, 800, 100],
  [200, 100, 200, 800, 800, 800, 800, 100],
] });
const short = check(forks, point(20, -10), point(80, -10));
near(short.distance, 9.6 + Math.hypot(60, 0.6) + 10.2);
assert.equal(forks.components.length, 1);

// Geometric crossings alone convey no connectivity. Do not route via a
// service-road centreline even if it neatly fills the gap in the path data.
const split = createPathNetwork({
  path: [[0, 0, 200, 0], [100, -100, 100, 100], [0, 100, 94, 100]],
  service: [[0, 0, 0, 100, 100, 100]],
});
assert.equal(split.components.length, 3);
assert.equal(split.route(point(0, 0), point(0, -10)), null);
assert.equal(split.route(point(0, 0), point(10, -10)), null);
assert.equal(split.route(point(9.4, -10), point(10, -10)), null);

// Exercise the actual snapshot, using the viewer's footprint bounding boxes.
const data = JSON.parse(read('data/campus.json'));
const net = createPathNetwork(data.roads);
const bounds = data.meta.map(() => [Infinity, Infinity, -Infinity, -Infinity]);
for (const g of data.geo) {
  const b = bounds[g.m];
  if (!b) continue;
  for (let i = 0; i < g.o.length; i += 2) {
    b[0] = Math.min(b[0], g.o[i]);
    b[1] = Math.min(b[1], g.o[i + 1]);
    b[2] = Math.max(b[2], g.o[i]);
    b[3] = Math.max(b[3], g.o[i + 1]);
  }
}
const campus = data.meta.flatMap((m, i) => {
  const [x0, y0, x1, y1] = bounds[i];
  return m.cp && Number.isFinite(x0) ? [{ n: m.n, x: (x0 + x1) / 20, z: -(y0 + y1) / 20 }] : [];
});
const library = campus.find(m => m.n === 'Robarts Library');
assert(library);
for (const [, x, y] of data.stations) check(net, point(x / 10, -y / 10), library);
for (const name of ['Hart House', 'University College', 'Lash Miller Chemical Laboratories', 'Convocation Hall']) {
  const path = check(net, campus.find(m => m.n === name), library);
  assert(path.distance > 100 && path.distance < 1500, name);
}
const connected = campus.filter(m => m !== library && net.route(library, m)).length;
assert(connected > 0.95 * (campus.length - 1), 'unexpected drop in path coverage');
console.log('PASS  Path graph, projection, distance, symmetry, connectivity and snap limits');
console.log('Robarts Library reaches ' + connected + '/' + (campus.length - 1) +
  ' other campus centres and all ' + data.stations.length + ' station points');
console.log(net.components.length + ' components, largest ' + Math.max(...net.components) + ' vertices');
