// Real-time offline tour through every listed classroom using visible controls.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { launchChrome } from './chrome.mjs';
const data = JSON.parse(readFileSync('data/teaching.json'));
const browser = await launchChrome();
const p = await browser.newPage({ viewport: { width: 1120, height: 706 }, permissions: [] });
const failures = [];
p.setDefaultTimeout(15000);
mkdirSync('qa', { recursive: true });
p.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) failures.push(m.text().slice(0, 250));
});
p.on('pageerror', (e) => {
  failures.push(e.message);
  console.log(e.message);
});
p.on('request', (r) => {
  if (/^https?:/.test(r.url())) failures.push('Unexpected connection');
});
p.on('websocket', () => failures.push('Unexpected WebSocket'));
const report = () => p.evaluate(() => window.twin.walk());
const memory = () => p.evaluate(() => window.twin.graphics());
const shot = (name) => p.screenshot({ path: 'qa/teaching-' + name + '.jpg', quality: 90 });
const buildings =
  process.argv.length > 2 ? data.buildings.filter((b) => process.argv.includes(b.code)) : data.buildings;
const checked = [],
  counts = [];
try {
  await p.goto(pathToFileURL(resolve('dist/index.html')).href + '?lang=zh');
  await p.waitForSelector('#loading', { state: 'detached' });
  await p.fill('#q', '带我去 LM 162');
  await p.click('#result-0');
  await p.waitForSelector('#wSolo');
  assert.match(await p.innerText('#wSubtitle'), /LM 162/);
  await p.click('#wMap');
  for (const building of buildings) {
    const levels = building.floors.flatMap((f) =>
      Object.values(f.rooms).map((n) => ({ key: building.code + n.toUpperCase(), level: f.level })),
    );
    if (building.code === 'LM')
      levels.unshift(
        ...levels.splice(
          levels.findIndex((v) => v.key === 'LM162'),
          1,
        ),
      );
    await p.fill('#q', building.code);
    await p.click('#result-0');
    const first = levels[0].key;
    await p.locator('[data-class-key="' + first + '"]').waitFor();
    assert.equal(await p.locator('[data-class-key]').count(), levels.length);
    await shot(building.code + '-menu');
    await p.click('[data-class-key="' + first + '"]');
    assert.equal(await p.locator('#wStart').inputValue(), building.code);
    await p.click('#wSolo');
    await p.click('#wRun');
    for (const [j, { key, level }] of levels.entries()) {
      if (j > 0) {
        await p.click('#wDestination');
        if (j === 1) {
          await p.fill('#wFind', building.code + ' 9988');
          assert.equal(await p.locator('#wResults .w-no-room').count(), 1);
        }
        await p.fill('#wFind', '带我去 ' + key + ' 教室');
        await p.keyboard.press('Enter');
      }
      await p.waitForFunction((goal) => window.twin.walk().arrived === goal, key, { timeout: 48000 });
      const state = await report();
      assert.equal(state.floor, level);
      assert.equal(state.classroom, key);
      assert(state.open);
      assert.equal(state.connection, 'solo');
      assert.equal(state.trip, null);
      checked.push(key);
      console.log('PASS', key, 'on', level);
      if (data.venues[key]) {
        assert.equal(state.venue, key);
        await p.waitForSelector('#wInspect:visible');
        assert(await p.isHidden('#wSeat') && await p.isHidden('#wScreen'));
        if (j === 0) await shot(building.code + '-arrival');
      } else if (j === 0) {
        await p.click('#wScreen');
        await p.click('[data-slide="1"]');
        await p.keyboard.press('Escape');
        await p.waitForTimeout(550);
        await shot(building.code + '-demo');
        if (building.code === 'LM') {
          await p.click('#wTools');
          await p.click('#wPassport');
          await p.click('#wStampButton');
          assert((await report()).stamps.includes(key));
          await p.keyboard.press('Escape');
        }
      }
    }
    await p.click('#wRadar');
    await p.click('#wToCampus');
    await p.waitForFunction(() => !window.twin.walk().space && !window.twin.walk().trip, null, { timeout: 48000 });
    await p.click('#wExit');
    await p.waitForTimeout(480);
    assert.equal((await report()).stage, 'map');
    const stats = await memory();
    counts.push(stats);
    console.log('Restored map', building.code, stats.geometries, stats.textures, 'geometries and textures');
    assert.equal(await p.locator('.walk-tag').count(), 0);
    if (failures.length) throw Error(failures.join(', '));
  }
  assert.equal(new Set(checked).size, checked.length);
  assert.equal(checked.length, buildings.reduce((n, b) =>
    n + b.floors.reduce((m, f) => m + Object.keys(f.rooms).length, 0), 0));
  if (counts.length > 1) {
    assert(counts.at(-1).textures <= counts[0].textures + 8, 'Unexpected retained textures');
    assert(counts.at(-1).geometries <= counts[0].geometries + 12, 'Unexpected retained geometry');
  }
  console.log(
    'PASS',
    checked.length,
    'interiors,',
    buildings.length,
    'building entries and exits, projector scenes, offline isolation and graphics cleanup',
  );
} catch (err) {
  console.error('Failure at', await report(), failures);
  await shot('failure');
  throw err;
} finally {
  await browser.close();
}
