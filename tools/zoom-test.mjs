// Exercise the real orbit controller with deterministic frame intervals.
// Keep mouse zoom smooth after a slow frame when leaving interior mode.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const source = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
const start = source.indexOf('const TwinControls =');
const end = source.indexOf('\n})();', start);
assert(start > 0 && end > start);
const dom = { style: {}, addEventListener() {} };
const Controls = Function('THREE', 'window', source.slice(start, end + 6) + '\nreturn TwinControls;')(THREE, dom);
const controls = new Controls(new THREE.PerspectiveCamera(), dom, {
  cast: () => null,
  groundY: () => 0,
  bounds: { minX: -10000, minZ: -10000, maxX: 10000, maxZ: 10000 },
  minDist: 2,
  maxDist: 5000,
  minPitch: 0.02,
});
const notch = 0.26;
for (const direction of [1, -1]) {
  for (const frames of [
    [1 / 60],
    [0.1, 1 / 60, 1 / 60, 1 / 60],
    [1 / 60, 0.09, 0.025, 0.023],
    [1 / 120, 1 / 50, 1 / 20],
  ]) {
    controls.jumpTo({ dist: 900 });
    controls.zoomBy(direction * notch);
    let elapsed = 0,
      almost,
      count = 0,
      peak = 0;
    while (controls.zoomPending !== 0 && count < 200) {
      const last = controls.dist;
      const dt = frames[count % frames.length];
      controls.update(dt);
      count++;
      elapsed += dt;
      const movement = direction * Math.log(controls.dist / last);
      assert(movement >= 0, 'zoom reversed without input');
      peak = Math.max(peak, movement / notch);
      if (!almost && Math.abs(controls.zoomPending) < notch * 0.05) almost = elapsed;
    }
    assert(peak < 0.15, 'oversized frame after delay ' + peak);
    assert.equal(controls.zoomPending, 0);
    assert(Math.abs(Math.log(controls.dist / 900) - direction * notch) < 0.00011);
    assert(almost >= 0.2 && almost < 0.45, 'elapsed ' + almost);
  }
}
controls.jumpTo({ dist: 900 });
controls.zoomBy(-notch);
controls.update(0.1);
controls.zoomBy(2 * notch);
for (let i = 0; i < 100; i++) controls.update(1 / 60);
assert(Math.abs(Math.log(controls.dist / 900) - notch) < 0.00011, 'reversing the wheel');
controls.zoomBy(0.52);
controls.jumpTo({ dist: 311 });
controls.update(0.08);
assert.equal(controls.dist, 311);
console.log('PASS zoom bounds and anchor travel at steady and irregular frame intervals');
