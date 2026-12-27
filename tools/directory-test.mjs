// Browser regression for building filters, public room links, bilingual UI
// and continuity when moving directly between floors. No test-only controls.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchChrome } from './chrome.mjs';

const data = JSON.parse(readFileSync('data/teaching.json', 'utf8'));
const base = process.argv.includes('--live')
  ? 'https://felixjiashengfu.github.io/uoft-digital-twin/'
  : pathToFileURL(resolve(process.argv[2] || 'dist/index.html')).href;
mkdirSync('qa', { recursive: true });
const browser = await launchChrome();
const errors = [];
const page = await browser.newPage({ viewport: { width: 1296, height: 900 }, permissions: [] });
page.setDefaultTimeout(28000);
page.on('pageerror', (err) => errors.push(err.message));
page.on('request', (req) => {
  if (base.startsWith('file:') && /^https?:/.test(req.url())) errors.push(req.url());
});
page.on('websocket', () => errors.push('Unexpected room connection'));
const shot = (name) => page.screenshot({ path: 'qa/directory-' + name + '.jpg', quality: 91 });
const waitRoom = (key) => page.waitForFunction((id) => window.twin?.walk().classroom === id, key);
const all = async (code) => {
  await page.selectOption('#ivBuilding', code);
};
const cards = () => page.locator('[data-visit]').evaluateAll((nodes) => nodes.map((n) => n.dataset.visit));
const gate = () => page.waitForSelector('#interiorsDialog[open]');
async function checkSize(tag) {
  await page.waitForSelector('#ivList img');
  await page
    .locator('#ivList img')
    .first()
    .evaluate((i) => i.decode());
  const bounds = await page.evaluate(() => {
    const box = document.querySelector('#interiorsDialog');
    const list = document.querySelector('#ivList');
    const get = (id) => document.querySelector(id).getBoundingClientRect();
    const a = get('#ivBuilding'),
      b = get('#ivMode');
    return [
      box.scrollWidth - box.clientWidth,
      list.scrollWidth - list.clientWidth,
      list.clientHeight,
      a.right <= b.left || a.bottom <= b.top || b.bottom <= a.top,
      a.width,
    ];
  });
  assert(
    bounds[0] <= 1 && bounds[1] <= 1 && bounds[2] >= 104 && bounds[3] && bounds[4] >= 79,
    tag + ' ' + JSON.stringify(bounds),
  );
  await shot(tag);
}
try {
  await page.goto(base + '?lang=zh&interiors=1');
  await gate();
  assert.equal((await cards()).length, Object.keys(data.venues).length);
  assert.match(await page.innerText('.iv-head'), /132.*288/);
  await checkSize('all-zh');
  await page.fill('#ivFind', '竖琴');
  assert((await cards()).includes('EJHARP'));
  await page.fill('#ivFind', 'Lash Miller 3F');
  assert.deepEqual((await cards()).sort(), ['LMRESONANCE', 'LMSPECTRA']);
  for (const b of data.buildings) {
    await all(b.code);
    const foot = await page.getAttribute('#ivReferences', 'href');
    assert(foot.endsWith('interior-sources.md#' + b.code.toLowerCase()));
    const levels = page.locator('#ivFloors [data-level]');
    assert((await page.locator('#ivNotes a').count()) >= 1, b.code);
    if (b.code === 'PB') {
      await page.click('#ivNotes summary');
      assert.equal(await page.locator('#ivNotes a:visible').count(), 2);
      await shot('pharmacy-sources');
    }
    assert.equal(await levels.count(), b.floors.length + 1);
    const expected = b.floors.flatMap((f) => Object.values(f.rooms).map((n) => b.code + n.toUpperCase()));
    assert.deepEqual(await cards(), expected);
    assert.equal(await page.locator('#ivList img').count(), expected.length);
    for (const floor of b.floors) {
      await page.click('#ivFloors [data-level="' + floor.level + '"]');
      assert.deepEqual(
        await cards(),
        Object.values(floor.rooms).map((n) => b.code + n.toUpperCase()),
      );
      if (b.code === 'LM' && floor.level === 3) await checkSize('chemistry-3');
    }
  }
  console.log('PASS all building and floor filters');
  await page.click('#ivReset');
  await page.click('[data-group="lecture"]');
  await page.click('[data-visit="LM162"]');
  await waitRoom('LM162');
  await page.waitForSelector('#wSeat:visible');
  await shot('lecture');
  await page.click('#wInteriors');
  await gate();
  assert.equal(await page.inputValue('#ivBuilding'), 'LM');
  await page.click('[data-visit="LMFOYER"]');
  await waitRoom('LMFOYER');
  await page.click('#wNextInterior');
  await waitRoom('LMRESONANCE');
  await page.keyboard.press(']');
  await waitRoom('LMSPECTRA');
  await page.keyboard.press('[');
  await waitRoom('LMRESONANCE');
  await page.click('#wInspect');
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => window.twin.walk().detail === 2);
  await page.keyboard.press('Escape');
  await page.click('#wRadar');
  await page.waitForSelector('#wLevels [aria-current]');
  assert.equal(await page.locator('#wLevels button').count(), 5);
  await shot('floor');
  await page.keyboard.press('Escape');
  await page.click('#wExit');
  await page.waitForFunction(() => window.twin.walk().stage === 'map');
  await page.fill('#q', 'BA');
  await page.click('#result-0');
  await page.click('[data-inside="BA"]');
  await gate();
  assert.equal(await page.inputValue('#ivBuilding'), 'BA');
  await checkSize('building-zh');
  await page.keyboard.press('Escape');
  for (const [width, height, lang] of [
    [390, 844, 'zh'],
    [360, 740, 'en'],
    [768, 1024, 'zh'],
    [844, 390, 'en'],
    [640, 360, 'zh'],
    [320, 568, 'en'],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(base + '?interiors=1&building=RL&floor=4&lang=' + lang);
    await gate();
    assert.deepEqual(await cards(), ['RLREAD', 'RLBOOTHS']);
    await checkSize('rl-' + width + '-' + lang);
    await page.click('[data-visit="RLBOOTHS"]');
    await waitRoom('RLBOOTHS');
    await page.waitForSelector('#wNextInterior');
    const fit = await page.evaluate(() => {
      const r = document.querySelector('#wClassTools').getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
    });
    assert(fit, 'cropped controls ' + width);
    await page.click('#wNextInterior');
    await waitRoom('RLSTACKS');
    await page.click('#wRadar');
    await page.waitForSelector('#wLevels button');
    await shot('map-' + width);
  }
  await page.goto(base + '?interiors=1&building=XX&floor=99&lang=en');
  await gate();
  assert.equal(await page.inputValue('#ivBuilding'), '');
  await page.goto(base + '?lang=zh&visit=CHHALL');
  await waitRoom('CHHALL');
  await page.waitForSelector('#wScreen');
  assert.deepEqual(errors, []);
  console.log('PASS gallery links, keyboard, floor cycling, lectures and six small viewports');
} catch (err) {
  console.error(errors);
  await shot('failure').catch(() => {});
  throw err;
} finally {
  await browser.close();
}
