// Exercise the shipped gallery through controls, without a network or a test-only camera API.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchChrome } from './chrome.mjs';
const data = JSON.parse(readFileSync('data/teaching.json', 'utf8'));
const keys = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(data.venues);
const browser = await launchChrome();
const p = await browser.newPage({ viewport: { width: 1152, height: 720 }, deviceScaleFactor: 0.75 });
const failures = [];
p.on('pageerror', (e) => {
  failures.push(e.stack);
  console.error(e.stack);
});
p.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) failures.push(m.text().slice(0, 220));
});
p.on('request', (r) => {
  if (/^https?:/.test(r.url())) failures.push('Network request ' + r.url());
});
p.on('websocket', () => failures.push('Unexpected WebSocket'));
p.setDefaultTimeout(16000);
mkdirSync('qa', { recursive: true });
const url = pathToFileURL(resolve('dist/index.html')).href;
const state = () => p.evaluate(() => window.twin.walk());
const graphics = () => p.evaluate(() => window.twin.graphics());
const shot = (id) => p.screenshot({ path: 'qa/' + id + '.jpg', quality: 91 });
const choose = async (key) => {
  const building = key.slice(0, 2);
  if ((await p.inputValue('#ivBuilding')) !== building) await p.selectOption('#ivBuilding', building);
  await p.click('[data-visit="' + key + '"]');
  await p.waitForFunction((key) => window.twin?.walk().classroom === key, key);
  await p.waitForSelector('#wInspect:visible');
};
try {
  await p.goto(url + '?lang=zh');
  await p.waitForSelector('#loading', { state: 'detached' });
  await p.click('#interiorsBtn');
  await p.waitForSelector('#ivList button');
  assert.equal(await p.locator('[data-visit]').count(), Object.keys(data.venues).length);
  await shot('gallery-zh');
  await p.click('[data-group="lecture"]');
  assert.equal(await p.locator('[data-visit]').count(), 38);
  await p.click('[data-group="read"]');
  await p.fill('#ivFind', 'Robarts');
  assert.equal(
    await p.locator('[data-visit]').count(),
    Object.keys(data.venues).filter((k) => k.startsWith('RL') && data.venues[k].group === 'read').length,
  );
  await p.fill('#ivFind', '9999999');
  assert.equal(await p.locator('[data-visit]').count(), 0);
  await p.fill('#ivFind', '');
  await p.click('[data-group="featured"]');
  const stats = [];
  let views = 0;
  for (const [i, key] of keys.entries()) {
    if (i) await p.click('#wInteriors');
    await choose(key);
    let s = await state();
    assert(s.open && s.firstPerson && s.connection === 'solo' && s.venue === key, JSON.stringify(s));
    assert(!s.slide && s.seat === undefined);
    assert((await p.isHidden('#wSeat')) && (await p.isHidden('#wScreen')));
    await p.waitForTimeout(535);
    await shot('view-' + key);
    const sample = await graphics();
    stats.push(sample);
    assert(sample.calls < 400 && sample.triangles > 3000 && sample.triangles < 950000, key + ' geometry budget');
    await p.click('#wInspect');
    const count = (await state()).detailCount;
    assert(count >= 2);
    views += count;
    for (let j = 0; j < count; j++) {
      if (j) await p.keyboard.press('ArrowRight');
      await p.waitForFunction((i) => window.twin.walk().detail === i, j);
      const detail = await state();
      assert.deepEqual([detail.x, detail.z, detail.space], [s.x, s.z, s.space]);
      await p.waitForTimeout(130);
      await shot('detail' + j + '-' + key);
    }
    await p.click('#wFocusIn');
    assert((await state()).detailZoom > 1);
    await p.click('#wFocusOut');
    assert(Math.abs((await state()).detailZoom - 1) < 0.001);
    await p.keyboard.press('Escape');
    assert.equal((await state()).detail, null);
    if (failures.length) throw Error(failures.join('\n'));
    console.log('PASS', key, sample.calls, 'draws,', sample.triangles, 'triangles,', sample.textures, 'textures');
  }
  if (keys.length > 1) {
    await p.keyboard.press('i');
    await choose(keys[0]);
    await p.waitForTimeout(550);
    const repeat = await graphics();
    assert(
      repeat.textures <= stats[0].textures + 3 && repeat.geometries <= stats[0].geometries + 4,
      'Retained resources ' + JSON.stringify([repeat, stats[0]]),
    );
  }
  await p.click('#wInspect');
  await p.click('#wFocusWalk');
  await p.waitForFunction(() => window.twin.walk().detail === null && !window.twin.walk().trip);
  assert((await state()).firstPerson && (await state()).open);
  await p.click('#wRadar');
  await p.waitForSelector('#wFloorRooms button');
  await shot('venue-plan');
  await p.keyboard.press('Escape');
  await p.keyboard.press('v');
  assert.equal((await state()).firstPerson, false);
  await p.keyboard.down('w');
  await p.waitForTimeout(600);
  await p.keyboard.up('w');
  assert((await state()).open);
  await p.click('#wExit');
  await p.waitForFunction(() => window.twin.walk().stage === 'map');
  assert.equal(await p.locator('.walk-tag').count(), 0);
  assert.deepEqual(failures, []);
  console.log(
    'PASS gallery filters,',
    keys.length,
    'interiors,',
    views,
    'viewpoints, floor map, offline isolation and graphics cleanup',
  );
} catch (e) {
  console.error(await state().catch(() => {}), failures);
  await shot('venue-failure');
  throw e;
} finally {
  await browser.close();
}
