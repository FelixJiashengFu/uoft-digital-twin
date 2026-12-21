// Browser integration. Use --live only for an isolated room on the published site.
// No production traffic by default. Start multiplayer's dev service first.
import { launchChrome } from './chrome.mjs';
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import assert from 'node:assert/strict';
const args = process.argv.slice(2),
  preview = args.includes('--preview'),
  live = args.includes('--live');
const count = args.includes('--squad') ? 4 : 2;
const university = 'https://felixjiashengfu.github.io/uoft-digital-twin/';
const building = args.includes('--lift') ? 'SS' : 'LM',
  goal = building === 'SS' ? 'SS2102' : 'LM162';
const browser = await launchChrome();
const html = () => readFileSync('dist/index.html');
const server = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html());
});
if (!preview && !live) await new Promise((done) => server.listen(0, '127.0.0.1', done));
const base = preview || live ? university : 'http://127.0.0.1:' + server.address().port + '/';
const get = (p) => p.evaluate(() => window.twin.walk());
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync('qa', { recursive: true });
const shot = (p, label) => p.screenshot({ path: 'qa/team-' + label + '.jpg', quality: 91 });
const errors = [],
  tabs = [],
  events = [];
const check = (value, label) => {
  assert(value, label);
  console.log('PASS', label);
};
async function tab(url, i) {
  const viewport = [
    { width: 1392, height: 826 },
    { width: 1180, height: 740 },
    { width: 390, height: 844 },
    { width: 932, height: 620 },
  ][i];
  const p = await browser.newPage({ viewport, hasTouch: i === 2, permissions: [] });
  tabs.push(p);
  p.on('pageerror', (e) => {
    errors.push(e.stack);
    console.error(e.stack?.slice(0, 700));
  });
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) {
      console.log(m.type(), m.text().slice(0, 280));
      errors.push(m.text().slice(0, 150));
    }
  });
  p.on('websocket', (w) => {
    w.on('framereceived', ({ payload }) => {
      try {
        const d = JSON.parse(payload);
        if (['portal', 'correct', 'miss', 'cycle', 'seatBusy', 'slow', 'invite', 'welcome'].includes(d.type))
          events.push({ i, type: d.type, space: d.space });
      } catch {}
    });
  });
  p.setDefaultTimeout(16000);
  if (preview) await p.route(base + '**', (r) => r.fulfill({ body: html(), contentType: 'text/html' }));
  await p.goto(url);
  await p.waitForSelector('#wConnect');
  await p.waitForSelector('#loading', { state: 'detached' });
  return p;
}
const all = async () => Promise.all(tabs.map(get));
const follow = async (p) => {
  await p.click('#wRoom');
  await p.click('.w-person button:nth-child(2)');
};
try {
  const a = await tab(base + '?lang=zh&walk=1', 0);
  await a.selectOption('#wStart', building);
  await a.click('[data-dye="4"]');
  await a.click('[data-type="create"]');
  await a.click('#wConnect');
  await a.waitForFunction(() => window.twin.walk().connection === 'online');
  const room = (await get(a)).room;
  for (let i = 1; i < count; i++) {
    const p = await tab(base + '?lang=' + (i === 3 ? 'en' : 'zh') + '&walk=1#room=' + room, i);
    await p.click('[data-skin="' + (i === 1 ? 3 : i - 1) + '"]');
    await p.click('#wConnect');
    await p.waitForFunction((n) => window.twin.walk().peers.length === n, i);
    await pause(370);
  }
  const b = tabs[1];
  await pause(500);
  check(
    (await all()).every((s) => s.peers.length === count - 1 && s.connection === 'online'),
    count + ' independent clients connected',
  );
  await a.click('#wTools');
  await a.click('#wWeather');
  await a.click('[data-weather="sunset"]');
  await b.waitForFunction(() => window.twin.walk().weather === 'sunset');
  await b.keyboard.press('p');
  await b.click('#wPhotoPose');
  await pause(740);
  const download = b.waitForEvent('download');
  await b.click('#wShutter');
  await (await download).saveAs('qa/group-photo.png');
  await b.keyboard.press('Escape');
  check(readFileSync('qa/group-photo.png').readUInt32BE(16) >= 1750, 'shared weather and full resolution photo');
  await a.click('#wTools');
  await a.click('#wPassport');
  await a.click('[data-stop="' + goal + '"]');
  await a.click('#wRally');
  await b.waitForFunction((key) => window.twin.walk().rally === key, goal);
  await a.keyboard.press('Escape');
  await a.click('#wRoom');
  await a.click('#wGather');
  await a.keyboard.press('Escape');
  await Promise.all(tabs.slice(1).map((p) => p.click('#wAccept')));
  await a.waitForFunction(() => window.twin.walk().peers.every((v) => v.following));
  await a.click('#wDestination');
  await a.fill('#wFind', goal);
  await a.click('#wResults [data-room="' + goal + '"]');
  await a.click('#wRun');
  let first = new Set(),
    arrived = false;
  for (let j = 0; j < 230; j++) {
    const states = await all(),
      [A, B] = states;
    if (j % 15 === 0)
      console.log(
        'Travel',
        states.map((s) => [s.name, s.space || 'campus', s.classroom, s.x, s.z, s.speed]),
      );
    assert(states.every((s) => s.open && s.connection === 'online' && s.peers.length === count - 1));
    if (B.space && !first.has(B.space)) {
      first.add(B.space);
      await shot(b, 'foyer-' + B.space.replace(':', ''));
    }
    if (B.space && j % 21 === 0) await shot(b, 'in' + j);
    if (states.every((s) => s.classroom === goal && s.speed === 0) && !A.trip) {
      arrived = true;
      break;
    }
    await pause(225);
  }
  await pause(650);
  await shot(a, 'arrival');
  await shot(b, 'friend');
  if (count > 2) await shot(tabs[2], 'phone-arrival');
  check(arrived && first.size === (building === 'SS' ? 2 : 1), 'whole party inside ' + goal + ' via marked floors');
  const formation = await all();
  for (const s of formation)
    for (const q of formation)
      if (s !== q) assert(Math.hypot(q.x - s.x, q.z - s.z) > 0.69, 'separate arrival positions');
  check(
    formation.every((s) => s.peers.every((v) => v.space === s.space)),
    'formation and remote floor agreement',
  );
  await a.click('#wTools');
  await a.click('#wPassport');
  await a.click('#wStampButton');
  await b.waitForFunction((key) => window.twin.walk().stamps.includes(key), goal);
  await shot(a, 'passport');
  const card = a.waitForEvent('download');
  await a.click('#wCard');
  await (await card).saveAs('qa/postcard.png');
  await a.keyboard.press('Escape');
  check(
    (await all()).every((s) => s.stamps.includes(goal) && !s.rally),
    'verified group stamp and saved postcard',
  );
  await b.click('#wRadar');
  await b.waitForSelector('#wLevels small:visible');
  const friendsOnFloor = await b.locator('#wLevels small:visible').innerText();
  check(
    friendsOnFloor === String(count - 1) && (await b.locator('#wNotice').isHidden()),
    'floor map counts companions and dismisses the previous notice',
  );
  await b.keyboard.press('Escape');
  if (args.includes('--reconnect')) {
    await b.context().setOffline(true);
    await a.waitForFunction((n) => window.twin.walk().peers.length === n, count - 2);
    await pause(900);
    await b.context().setOffline(false);
    await b.waitForFunction(
      () => window.twin.walk().connection === 'online' && window.twin.walk().trip?.kind === 'peer',
    );
    check((await get(b)).stamps.includes(goal), 'reconnected and resumed companion and stamps');
  }
  await a.click('#wSeat');
  await shot(a, 'seatmap');
  await a.click('[data-seat="41"]');
  await a.waitForFunction(() => window.twin.walk().seat === 41);
  await b.waitForFunction(() => window.twin.walk().peers.some((v) => v.seat === 41));
  await b.click('#wSeat');
  assert(await b.locator('[data-seat="41"]').isDisabled());
  await b.click('#wSitBeside');
  await b.waitForFunction(() => window.twin.walk().seat === 40);
  await pause(860);
  await shot(a, 'seated');
  await a.click('#wTools');
  await a.click('[data-gesture="clap"]');
  await pause(500);
  await shot(b, 'clapping');
  check(
    (await get(a)).peers.some((v) => v.seat === 40),
    'adjacent seats, occupation and gestures',
  );
  await a.click('#wScreen');
  await a.click('[data-slide="1"]');
  await b.waitForFunction(() => window.twin.walk().slide?.page === 1);
  await pause(690);
  await shot(b, 'model');
  await a.click('[data-slide="2"]');
  await a.click('[data-vote="2"]');
  await b.click('#wScreen');
  await b.click('[data-vote="2"]');
  await a.waitForFunction(() => window.twin.walk().slide?.counts[2] === 2);
  await shot(b, 'votes');
  assert((await a.innerText('[data-vote="2"]')).includes('(2)'));
  await pause(390);
  await a.click('[data-slide="3"]');
  await b.waitForFunction(() => window.twin.walk().slide?.page === 3);
  async function draw(page, shape, colour, u, v, x, y) {
    await page.click('[data-ink="' + shape + '"]');
    await page.click('[data-pen="' + colour + '"]');
    const { x: left, y: top, width, height } = await page.locator('#wBoardCanvas').boundingBox();
    await page.mouse.move(left + width * u, top + height * v);
    await page.mouse.down();
    await page.mouse.move(left + width * x, top + height * y, { steps: 6 });
    await page.mouse.up();
  }
  await draw(a, 'hex', 0, 0.37, 0.5, 0.545, 0.5);
  await b.waitForFunction(() => window.twin.walk().slide?.lines === 1);
  await draw(b, 'line', 2, 0.545, 0.5, 0.705, 0.5);
  await a.waitForFunction(() => window.twin.walk().slide?.lines === 2);
  await shot(a, 'blackboard');
  await b.click('#wUndo');
  await a.waitForFunction(() => window.twin.walk().slide?.lines === 1);
  await draw(b, 'line', 1, 0.545, 0.5, 0.728, 0.5);
  await a.waitForFunction(() => window.twin.walk().slide?.lines === 2);
  const sketch = a.waitForEvent('download');
  await a.click('#wBoardSave');
  await (await sketch).saveAs('qa/blackboard.png');
  check(
    readFileSync('qa/blackboard.png').readUInt32BE(16) === 1920,
    'classroom chalk layers, undo and local export',
  );
  await b.keyboard.press('Escape');
  await a.keyboard.press('Escape');
  await shot(b, 'chalk-stage');
  await a.click('#wTalk');
  await a.click('[data-channel="near"]');
  await a.fill('#wMessage', 'Study group · ' + goal);
  await a.keyboard.press('Enter');
  await b
    .locator('#wLog')
    .getByText('Study group · ' + goal)
    .waitFor({ state: 'attached' });
  await a.keyboard.press('Escape');
  console.log('PASS shared screen, voting and classroom chat');
  await b.click('#wSeat');
  await a.click('#wSeat');
  await follow(b);
  await a.click('#wRadar');
  await a.click('#wToCampus');
  await Promise.all(tabs.map((p) => p.waitForFunction(() => !window.twin.walk().space, null, { timeout: 56000 })));
  check(
    (await all()).every((s) => !s.space && !s.slide && !s.seat && s.connection === 'online'),
    'party returned outside',
  );
  const corrected = events.filter((e) => e.type === 'correct');
  console.log('Corrections received and recovered', corrected.length);
  check(
    !events.some((e) => ['miss', 'cycle', 'seatBusy', 'slow'].includes(e.type)) && corrected.length < 5,
    'no rejected actions or repeated rubber-banding',
  );
  check(errors.length === 0, 'no browser errors or warnings');
} catch (error) {
  console.log('Last events', events.slice(-18));
  for (const [i, p] of tabs.entries()) {
    await shot(p, 'failure' + i).catch(() => {});
    const s = await get(p).catch(() => null);
    if (s) {
      delete s.room;
      console.log(i, s);
    }
  }
  throw error;
} finally {
  await browser.close();
  if (server.listening) server.close();
}
