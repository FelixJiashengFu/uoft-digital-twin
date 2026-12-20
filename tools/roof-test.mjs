// node tools/roof-test.mjs  or  deno run --allow-read tools/roof-test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as THREE from 'three';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const { geo, meta } = JSON.parse(read('data/campus.json'));
const triangles = [];
const gableRoof = runInNewContext(read('src/scene-detail.js') + '\ngableRoof', {
  THREE,
  triAuto: (a, b, c) => triangles.push([a, b, c]),
  triN: (...v) => triangles.push([v.slice(0, 3), v.slice(3, 6), v.slice(6, 9)]),
});

const decode = r => Array.from({ length: r.length / 2 }, (_, i) => [r[2 * i] / 10, r[2 * i + 1] / 10]);
function area(ring) {
  return Math.abs(ring.reduce((sum, [x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length];
    return sum + x * v - u * y;
  }, 0)) / 2;
}

function inside(ring, x, y) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [u, v] = ring[j];
    if ((b > y) !== (v > y) && x < a + (y - b) * (u - a) / (v - b)) hit = !hit;
  }
  return hit;
}

let count = 0, courtyards = 0, total = 0;
for (const g of geo) {
  const eave = g.z[1] / 10, peak = g.z[2] / 10;
  if (g.x || g.s !== 1 || !g.bx || peak <= eave + 0.2) continue;
  const id = meta[g.m].n || meta[g.m].id;
  const outer = decode(g.o), holes = (g.h || []).map(decode);
  const footprint = area(outer) - holes.reduce((sum, ring) => sum + area(ring), 0);
  triangles.length = 0;
  gableRoof(g, outer, holes, eave, peak);
  let projected = 0;
  for (const face of triangles) {
    assert(face.every(([x, h, z]) => Number.isFinite(x + z) && h >= eave && h <= peak), id);
    // Vertical ends have zero plan area. Check each slope triangle in the
    // map's east/north coordinates, where north is negative scene z.
    const plan = face.map(([x, , z]) => [x, -z]);
    const size = area(plan);
    projected += size;
    if (size < 1e-8) continue;
    const x = (plan[0][0] + plan[1][0] + plan[2][0]) / 3;
    const y = (plan[0][1] + plan[1][1] + plan[2][1]) / 3;
    assert(inside(outer, x, y) && !holes.some(h => inside(h, x, y)), id + ' overhang');
  }
  assert(Math.abs(projected - footprint) < 1e-6, id + ': roof ' + projected + ' vs footprint ' + footprint);
  total += projected;
  courtyards += holes.length;
  count++;
}
assert(count > 0 && courtyards > 0, 'expected gabled buildings with courtyard coverage');
console.log('PASS  ' + count + ' gabled roofs, ' + courtyards + ' courtyard(s), ' + total.toFixed(2) + ' m² projected');
