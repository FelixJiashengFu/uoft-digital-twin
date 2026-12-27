// Two independent local clients. Start multiplayer's dev service on 127.0.0.1:8787 first.
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { launchChrome } from './chrome.mjs';
const html = readFileSync('dist/index.html');
const server = createServer((_, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
});
const live = process.argv.includes('--live');
if (!live) await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = live
  ? 'https://felixjiashengfu.github.io/uoft-digital-twin/?walk=1'
  : 'http://127.0.0.1:' + server.address().port + '/?walk=1';
const browser = await launchChrome();
const errors = [];
const state = (p) => p.evaluate(() => window.twin.walk());
const until = (p, check) => p.waitForFunction(check, undefined, { timeout: 55000 });
const pages = [];
async function client(url, width, height) {
  const p = await browser.newPage({ viewport: { width, height }, hasTouch: width < 500, permissions: [] });
  pages.push(p);
  p.on('pageerror', (e) => errors.push(e.message));
  p.setDefaultTimeout(15000);
  await p.goto(url);
  await p.waitForSelector('#loading', { state: 'detached' });
  return p;
}
mkdirSync('qa', { recursive: true });
try {
  const host = await client(base + '&start=RL&lang=zh', 1120, 720);
  await host.click('[data-type="create"]');
  await host.click('#wConnect');
  await host.waitForFunction(() => window.twin.walk().connection === 'online');
  const peer = await client(base + '&lang=en#room=' + (await state(host)).room, 390, 844);
  await peer.click('#wConnect');
  await host.waitForFunction(() => window.twin.walk().peers.length === 1);
  await host.click('#wRoom');
  await host.click('#wGather');
  await host.keyboard.press('Escape');
  await peer.click('#wAccept');
  await host.waitForFunction(() => window.twin.walk().peers[0]?.following);
  await host.keyboard.press('i');
  assert.equal(await host.locator('[data-mode=visit]').count(), 0);
  await host.click('[data-visit=RLREAD]');
  await host.click('#wRun');
  await until(host, () => window.twin.walk().arrived === 'RLREAD');
  await until(peer, () => window.twin.walk().venue === 'RLREAD' && !window.twin.walk().speed);
  for (const page of pages) {
    const s = await state(page);
    assert(s.open && s.floor === 4 && s.peers[0].space === 'RL:4' && s.venue === 'RLREAD');
    assert.equal(s.slide, null);
    assert(await page.isHidden('#wSeat'));
  }
  console.log('PASS independent desktop and mobile clients followed the door and lift to RL:4');
  await host.click('#wInspect');
  await host.click('#wFocusNext');
  assert.equal((await state(host)).detail, 1);
  assert.equal((await state(peer)).detail, null);
  await host.click('#wFocusDone');
  await host.click('#wTools');
  await host.click('#wWeather');
  await host.click('[data-weather="night"]');
  await peer.waitForFunction(() => window.twin.walk().weather === 'night');
  await peer.screenshot({ path: 'qa/reading-both.jpg', quality: 90 });
  // Traverse the new west wing, the upper lift stop and the room at the
  // end of the centre aisle. A separate client must see the same floor.
  async function reunion(key, level) {
    for (const p of pages) {
      await p.waitForFunction(
        ({ key, level }) => {
          const s = window.twin.walk();
          return (
            s.connection === 'online' &&
            s.open &&
            s.venue === key &&
            s.floor === level &&
            s.peers[0]?.space === 'RL:' + level &&
            !s.speed
          );
        },
        { key, level },
        { timeout: 62000 },
      );
      assert(await p.isHidden('#wSeat'));
    }
    console.log('PASS shared visit', key, 'at RL:' + level);
  }
  await host.click('#wNextInterior');
  await reunion('RLBOOTHS', 4);
  await host.click('#wNextInterior');
  await reunion('RLSTACKS', 5);
  await host.click('#wInteriors');
  await host.click('#ivFloors [data-level="3"]');
  await host.click('[data-visit=RLGROUP]');
  await reunion('RLGROUP', 3);
  await peer.screenshot({ path: 'qa/study-group-both.jpg', quality: 90 });
  await host.click('#wRadar');
  await host.locator('#wLevels button').first().click();
  await host.click('[data-room=RLCOMMONS]');
  await until(host, () => window.twin.walk().arrived === 'RLCOMMONS');
  await until(peer, () => window.twin.walk().venue === 'RLCOMMONS');
  assert.equal((await state(peer)).floor, 1);
  assert.equal((await state(peer)).connection, 'online');
  assert.deepEqual(errors, []);
  console.log('PASS private lens, shared night lighting and ground-floor reunion');
} catch (e) {
  for (const [i, p] of pages.entries()) {
    const s = await state(p).catch(() => null);
    if (s) console.log(i, s.connection, s.space, s.venue, s.trip, s.peers?.length);
    await p.screenshot({ path: 'qa/venue-room-failure-' + i + '.jpg' }).catch(() => {});
  }
  console.error(errors);
  throw e;
} finally {
  await browser.close();
  if (server.listening) server.close();
}
