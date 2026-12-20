// Check the production HTML in an isolated Chrome profile. With no URL, even
// the initial load runs offline. Pass a Pages URL to repeat against a deployment.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launchChrome } from './chrome.mjs';

const base = process.argv[2] || new URL('../dist/index.html', import.meta.url).href;
const browser = await launchChrome();
const errors = [];
let checks = 0;
function check(condition, description) {
  assert.ok(condition, description);
  console.log('PASS ', description);
  checks++;
}
try {
  const ctx = await browser.newContext({
    offline: !process.argv[2], reducedMotion: 'reduce', permissions: [],
    viewport: { width: 1440, height: 900 }, locale: 'en-CA',
  });
  const page = await ctx.newPage();
  const el = (css) => page.locator(css).first();
  const click = (css) => el(css).click({timeout: 4000});
  const visible = (css) => el(css).isVisible();
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text() + ' ' + m.location().url); });
  page.on('requestfailed', (r) => errors.push(r.url()));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(r.url()); });
  const load = async (query) => {
    await page.goto(base + '?' + query);
    await page.waitForFunction(() => window.twin?.frames > 2 && !document.querySelector('#loading'), null, {timeout: 18000});
  };
  const noon = 'at=2026-10-06T16:00:00Z';
  await load(noon);
  check(await el('#tlTime').textContent() === '12:00', 'Toronto replay time');
  await click('#lightBtn');
  await click('[data-sun=night]');
  check(await el('#tlTime').textContent() === '22:00', 'night preset');
  await click('#lightBtn');
  await click('[data-sun=noon]');
  check(/^13:/.test(await el('#tlTime').textContent()), 'solar noon preset');
  await page.fill('#q','Robarts');
  await page.keyboard.press('Tab');
  check(!await visible('#results'), 'Tab dismisses results');
  await page.fill('#q','化学');
  await page.keyboard.press('Enter');
  check((await el('.panel-head').innerText()).includes('Lash Miller'), 'Chinese search in English');
  await click('[data-action=compare]');
  check((await el('#compareA option:checked').innerText()).includes('Lash Miller'), 'selected building becomes A');
  await el('#compareB').selectOption({label:'University College'});
  await el('.cp-plot input').press('Home');
  await el('.cp-plot input').press('ArrowRight');
  check(await el('#tlTime').textContent() === '00:30' && await el('.cp-plot input').evaluate((e) => e === document.activeElement), 'keyboard scrubbing changes the clock without losing focus');
  await click('#langBtn');
  check(await visible('#comparison[lang=zh]') && await page.locator('.pair-pin:visible').count() === 2, 'bilingual comparison with both map pins');
  const exported = page.waitForEvent('download');
  await click('#compareCsv');
  const csv = readFileSync(await (await exported).path(), 'utf8').trim().split('\r\n');
  check(csv.length === 97 && csv[1].includes('simulation') && csv[2].includes('University College'), 'CSV export includes two full-day simulations');
  await click('#compareClose');
  await click('#pathsBtn');
  const from = await el('#pathA').inputValue();
  const to = await el('#pathB').inputValue();
  const length = await el('#pathResult .metric .v').textContent();
  check(parseInt(length) > 500 && parseInt(length) < 650 && await visible('#mapTrace'), 'Robarts to Convocation Hall with north-up plan');
  await click('#pathSwap');
  check(await el('#pathA').inputValue() === to && await el('#pathB').inputValue() === from && await el('#pathResult .metric .v').textContent() === length,'swap preserves distance');
  await click('#playPath');
  await page.waitForFunction(() => +document.querySelector('#progressPath').value > 0);
  await click('#playPath');
  await el('#progressPath').press('End');
  check(await visible('#tracker') && parseInt(await el('#metresPath').textContent()) === parseInt(length),'path animation, pause and scrubbing');
  await click('#collapsePanel');
  await click('#layerBtn');
  await click('#tgTrees');
  await click('#layerBtn');
  await click('[data-mode=height]');
  await click('#shareBtn');
  // Clipboard permission is denied in this context, so verify the fallback link.
  await el('#shareField').waitFor({ state: 'visible', timeout: 5000 });
  const link = new URL(await el('#shareField').inputValue());
  check(link.searchParams.get('a') === to && link.searchParams.get('b') === from && link.searchParams.get('panel') === 'hide','share link stores stable OSM ids and panel state');
  await load(link.search.slice(1));
  check(!await visible('#panel') && !await el('#tgTrees').isChecked() && await visible('[data-mode=height][aria-pressed=true]') &&
    await el('#pathB').inputValue() === from && await el('#tlTime').textContent() === '00:30', 'reopen link restores time, tool, layer and visibility');
  await click('#overviewBtn');
  await click('#pathClose');
  check(!await visible('#tracker') && !await visible('#pathResult'), 'closing removes the preview');
  await click('#tourBtn');
  await click('#tourNext');
  check((await el('#tourProg').innerText()).startsWith('2 /'), 'guided tour advances');
  await click('#tourStop');
  await page.keyboard.press('Escape');
  await click('#homeBtn');
  await click('#topBtn');
  check(await page.evaluate(() => window.twin.controls.pitch > 1.48), 'overhead camera');
  await load('tool=compare&at=2026-11-01T12:00:00Z&a=bad&b=bad&view=bad');
  check(await el('#compareA').inputValue() !== await el('#compareB').inputValue() &&
    await el('.cp-plot input').getAttribute('max') === '49', 'invalid ids recover and fall-back day has 50 samples');
  await click('#compareClose');
  await click('#collapsePanel');
  for (const [width, height] of [[320,568],[390,844],[568,320],[667,375],[681,390],[768,1024],[1024,768],[1440,900]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(150);
    const covered = await page.evaluate(() => {
      const controls = document.querySelectorAll('header button, #layerBtn, .seg button, #overviewBtn, #homeBtn, #topBtn, #compass, #play, #date, #speed, #nowBtn');
      return [...controls].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width && (r.right > innerWidth+1 || r.bottom > innerHeight+1 || r.left < -1 ||
          !el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2)));
      }).map(el=>el.id || el.dataset.mode);
    });
    check(!covered.length, `controls reachable at ${width}×${height} ${covered.join(', ')}`);
  }
  await page.setViewportSize({width:320,height:568});
  await load('lang=zh&tool=paths&a=station-St.+Patrick&b=station-Bloor-Yonge&'+noon);
  check(await visible('#fitPath') && await page.evaluate(() => window.twin.controls.dist > 3400), 'long route can zoom out far enough for a small screen');
  await click('#fitPath');
  check(!await visible('#panel') && await visible('#overviewBtn'), 'show full path frees the phone viewport');
  await click('#overviewBtn');
  check(await visible('#mapTrace'), 'reopen retained route');
  await click('#pathClose');
  await click('#layerBtn');
  check(await visible('#tgContext') && await visible('#tgLabels'), 'mobile map toggles');
  check(!errors.length,'no page, console or network errors ' + errors.join(', '));
  console.log(checks, 'workspace checks passed', process.argv[2] ? 'online' : 'offline');
} finally {
  await browser.close();
}
