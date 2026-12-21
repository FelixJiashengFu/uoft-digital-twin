// Two independent browser contexts and the actual Worker. --preview serves
// the checked-in HTML to these contexts only; --live loads the Pages build.
// Both opt-in integration modes use a fresh unguessable test room.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { launchChrome } from './chrome.mjs';
const preview = process.argv.includes('--preview'),
  live = process.argv.includes('--live');
const web = preview || live;
const base = 'https://felixjiashengfu.github.io/uoft-digital-twin/';
const file = resolve('dist/index.html');
const url = web ? base : pathToFileURL(file).href;
const html = () => readFileSync(file);
mkdirSync('qa', { recursive: true });
const browser = await launchChrome(),
  errors = [],
  network = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const read = (page) => page.evaluate(() => window.twin.walk());
const shot = (page, name) => page.screenshot({ path: 'qa/walk-' + name + '.jpg', quality: 94 });
const click = (page, id) => page.locator(id).first().click({ timeout: 6000 });
const wait = async (page, pred, label, timeout = 11000) => {
  const started = Date.now();
  let current;
  while (Date.now() - started < timeout) {
    current = await read(page);
    if (pred(current)) return current;
    await sleep(90);
  }
  throw new Error(label + ' timed out ' + JSON.stringify(current));
};
const check = (ok, msg) => {
  assert(ok, msg);
  console.log('PASS', msg);
};
async function open(href, width = 1440, height = 880, hasTouch = false) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch, permissions: [] });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on('pageerror', (e) => {
    errors.push(String(e));
    console.error(e);
  });
  page.on('console', (e) => {
    if (e.type() === 'error' || e.type() === 'warning') errors.push(e.text().slice(0, 250));
  });
  page.on('websocket', (ws) => network.push(ws.url()));
  if (preview) await page.route(base + '**', (r) => r.fulfill({ body: html(), contentType: 'text/html' }));
  await page.goto(href);
  await page.waitForFunction(() => window.twin?.walk && !document.querySelector('#loading'));
  return page;
}
try {
  const a = await open(url + '?lang=zh&walk=1');
  await wait(a, (s) => s.stage === 'lobby', 'Lobby');
  await sleep(360);
  await shot(a, 'lobby');
  for (let i = 3; i >= 0; i--) {
    await click(a, '[data-skin="' + i + '"]');
    assert.equal((await read(a)).avatar, i);
  }
  check(!network.length, 'Avatar preview opens without a socket');
  await a.fill('#wName', '阿澈');
  if (web) {
    await click(a, '[data-type="create"]');
    await click(a, '#wConnect');
    const first = await wait(a, (s) => s.connection === 'online', 'Create room');
    check(/^[A-HJ-NP-Z2-9]{10}$/.test(first.room), 'Random friend room');
    await click(a, '#wInvite');
    await a.locator('#wInviteLink').waitFor({ state: 'visible', timeout: 4000 });
    const invite = await a.locator('#wInviteLink').inputValue();
    check(
      invite.includes('#room=' + first.room) && !invite.includes('阿澈'),
      'Invitation contains only the room code',
    );
    await a.keyboard.press('Escape');
    const b = await open(invite, 1160, 820);
    check((await b.inputValue('#wCode')) === first.room, 'Invite opens the matching room');
    await click(b, '[data-skin="1"]');
    await b.fill('#wName', 'Mina');
    await click(b, '#wConnect');
    await wait(b, (s) => s.peers.length === 1 && s.connection === 'online', 'Join');
    await wait(a, (s) => s.peers[0]?.avatar === 1 && s.peers[0]?.name === 'Mina', 'Peer identity');
    check(
      network.length === 2 && network.every((u) => u.startsWith('wss://uoft-campus-walk.')),
      'Two independent WebSockets connected',
    );
    await sleep(1100);
    await shot(a, 'meeting');
    await shot(b, 'meeting-b');
    await b.keyboard.press('Enter');
    const line = '在化学楼见！ See you there 👋';
    await b.fill('#wMessage', line);
    await b.keyboard.press('Enter');
    await a.locator('#wLog').getByText(line).waitFor({ state: 'attached' });
    await b.keyboard.press('Escape');
    await click(b, '#wWave');
    await wait(a, (s) => s.peers[0]?.motion === 'Wave', 'Wave');
    await sleep(560);
    await shot(a, 'wave');
    await click(a, '#wTalk');
    await a.fill('#wMessage', '好，一起走吧！');
    await a.keyboard.press('Enter');
    await b.locator('#wLog').getByText('好，一起走吧！').waitFor({ state: 'attached' });
    await shot(a, 'chat');
    await a.keyboard.press('Escape');
    check(true, 'Bidirectional Chinese and English chat and a synced wave');
    await click(a, '#wRoom');
    await shot(a, 'people');
    await click(a, '.w-person button:last-child');
    await click(a, '#wRoster .w-close');
    await click(b, '#wTalk');
    await b.fill('#wMessage', '<b>Muted</b>');
    await b.keyboard.press('Enter');
    await sleep(360);
    assert(!(await a.locator('#wLog').textContent()).includes('Muted'));
    check(!(await b.locator('#wLog span b').count()), 'Muted text hidden and markup never interpreted');
    await b.keyboard.press('Escape');
    await click(a, '#wRoom');
    await click(a, '.w-person button:last-child');
    await click(a, '#wRoster .w-close');
    const old = await read(a);
    await a.keyboard.down('w');
    await wait(b, (s) => s.peers[0]?.speed > 1, 'Walking');
    await a.keyboard.down('Shift');
    await wait(b, (s) => s.peers[0]?.motion === 'Run', 'Running');
    await sleep(1230);
    await a.keyboard.up('Shift');
    await a.keyboard.up('w');
    const here = await read(a);
    await wait(
      b,
      (s) => s.peers[0]?.speed === 0 && Math.hypot(s.peers[0].x - here.x, s.peers[0].z - here.z) < 0.15,
      'Stop sync',
    );
    check(Math.hypot(here.x - old.x, here.z - old.z) > 3, 'Manual walking, running and remote stop');
    await click(b, '#wRoom');
    await click(b, '.w-person button:first-child');
    await wait(b, (s) => Math.hypot(s.x - here.x, s.z - here.z) < 3, 'Meet');
    await click(b, '#wRoom');
    await click(b, '.w-person button:nth-child(2)');
    await wait(b, (s) => s.trip?.kind === 'peer', 'Follow');
    await click(a, '#wDestination');
    await a.fill('#wFind', '带我去化学楼');
    await click(a, '#wResults [data-place="w1466900017"]');
    await wait(b, (s) => s.peers[0]?.to === 'w1466900017', 'Shared route');
    await wait(b, (s) => s.trip?.guide?.speed > 0, 'Shared guide');
    await sleep(3700);
    await shot(a, 'guide');
    await shot(b, 'following');
    const follow = await read(b);
    const leader = await read(a);
    check(
      Math.hypot(follow.trip.guide.x - leader.trip.guide.x, follow.trip.guide.z - leader.trip.guide.z) < 2,
      'One guide on both screens within two metres',
    );
    check(
      follow.trip.kind === 'peer' &&
        Math.hypot(follow.x - leader.x, follow.z - leader.z) < 5 &&
        Math.hypot(follow.x - here.x, follow.z - here.z) > 2,
      'Group walk behind a moving peer',
    );
    await click(a, '#wPause');
    const paused = await read(a);
    await sleep(450);
    check(paused.trip.paused && (await read(a)).trip.remaining === paused.trip.remaining, 'Guide pause');
    await click(a, '#wPause');
    await sleep(600);
    check((await read(a)).trip.remaining < paused.trip.remaining, 'Resume');
    await click(a, '#wStop');
    await wait(b, (s) => !s.trip?.guide, 'Guide removed');
    await b.context().setOffline(true);
    await wait(b, (s) => s.connection === 'offline' || s.connection === 'retry', 'Detect lost network');
    await wait(a, (s) => s.peers.length === 0, 'Temporarily disconnected');
    await b.context().setOffline(false);
    await wait(b, (s) => s.connection === 'online' && s.peers.length === 1, 'Recovered socket');
    await wait(a, (s) => s.peers.length === 1 && s.peers[0].name === 'Mina', 'Rejoined once');
    check(true, 'Offline/online reconnect without a duplicate avatar');
    await click(b, '#wExit');
    await wait(a, (s) => s.peers.length === 0, 'Cleanup on leave');
    await b.context().close();
    check(true, 'Peer and follow session removed on exit');
  } else {
    await click(a, '#wSolo');
    await wait(a, (s) => s.npcs >= 2, 'NPCs');
    await shot(a, 'solo');
    const npc = await a.locator('.walk-tag.npc:visible b').first().boundingBox();
    await a.mouse.click(npc.x + npc.width / 2, npc.y + npc.height + 44);
    await a.locator('#wPlaces').waitFor({ state: 'visible' });
    check(true, 'Tap a 3D student to ask for directions');
    await a.keyboard.press('Escape');
    await a.keyboard.down('w');
    await sleep(1040);
    await a.keyboard.up('w');
    check((await read(a)).z < 174, 'WASD walk');
    await a.keyboard.press('g');
    await wait(a, (s) => s.motion === 'Wave', 'Local wave');
    await click(a, '#wDestination');
    await a.fill('#wFind', 'LM 162');
    check((await a.locator('#wResults button').count()) === 1, 'Classroom code identifies a building');
    await click(a, '#wResults [data-place="w1466900017"]');
    await wait(a, (s) => s.trip?.kind === 'guide' && s.speed > 0, 'Guide');
    await sleep(1200);
    await shot(a, 'offline-guide');
    await a.keyboard.down('d');
    await sleep(390);
    await a.keyboard.up('d');
    check((await read(a)).trip?.paused, 'Manual controls interrupt the guide');
    await click(a, '#wPause');
    await wait(a, (s) => s.trip?.paused === false, 'Replan');
    await click(a, '#wStop');
  }
  await click(a, '#wRadar');
  const atlas = await a.locator('#wChart').boundingBox();
  const scale = Math.min(atlas.width / 1700, atlas.height / 1920);
  await a.mouse.click(atlas.x + atlas.width / 2 - 204 * scale, atlas.y + atlas.height / 2 + 165 * scale);
  await sleep(280);
  await shot(a, 'atlas');
  await click(a, '#wMapGo');
  await wait(a, (s) => s.trip?.to === 'w1466900017', 'Map selected chemistry building');
  await click(a, '#wStop');
  check(true, 'Expanded map selects the chemistry building and starts the guide');
  await click(a, '#wExit');
  check((await read(a)).stage === 'map', 'Exit returns to map');
  await a.goto(url + '?lang=zh&place=w330718925');
  await click(a, '[data-walk-to]');
  await click(a, '#wSolo');
  await click(a, '#wRun');
  await wait(a, (s) => s.trip?.to === 'w330718925' && s.speed > 4.5, 'Direct route');
  await wait(a, (s) => s.arrived === 'w330718925', 'Arrive outside Convocation Hall', 40000);
  await sleep(770);
  await shot(a, 'arrival');
  check((await read(a)).open, 'Guided arrival stays outside the building');
  await click(a, '#wExit');
  await a.locator('[data-walk-to]').waitFor();
  await a.context().close();
  if (!web) {
    const c = await open(url + '?walk=1&lang=zh', 390, 844, true);
    await click(c, '#wSolo');
    await shot(c, 'touch');
    const rect = await c.locator('#wStick').boundingBox();
    const touch = await c.context().newCDPSession(c);
    const thumb = (y) => [{ x: rect.x + rect.width / 2, y, id: 1, radiusX: 4, radiusY: 4 }];
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: thumb(rect.y + rect.height / 2),
    });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: thumb(rect.y + 3) });
    await sleep(1000);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await touch.detach();
    check((await read(c)).z < 174, 'Thumbstick moves the character');
    await click(c, '#wDestination');
    await shot(c, 'touch-guide');
    check(!network.length, 'Offline solo and guide never connected');
  }
  check(!errors.length, 'No JS, network or console errors • ' + errors.join(' / '));
} finally {
  if (errors.length) console.error(errors);
  await browser.close();
}
