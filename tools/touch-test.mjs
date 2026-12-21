// Verify that on-screen controls remain reachable at common touch viewport sizes.
import assert from 'node:assert/strict';
import { launchChrome } from './chrome.mjs';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
const browser = await launchChrome(),
  errors = [];
mkdirSync('qa', { recursive: true });
const server = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(readFileSync('dist/index.html'));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = 'http://127.0.0.1:' + server.address().port + '/';
const dims = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [568, 320],
  [667, 375],
  [740, 360],
  [760, 590],
  [768, 1024],
  [850, 680],
  [910, 620],
  [1024, 768],
  [1150, 720],
  [1280, 800],
  [1680, 950],
];
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, permissions: [] });
  p.setDefaultTimeout(15000);
  p.on('pageerror', (e) => errors.push(e.message));

  await p.goto(base + '?walk=1&start=LM&lang=' + (process.argv[2] || 'zh'));
  await p.waitForSelector('#wJoin');
  await p.waitForSelector('#loading', { state: 'detached' });
  async function screen(stage, all = false) {
    for (const [width, height] of dims) {
      if (!all && ![320, 390, 568, 740, 768, 910, 1150, 1280].includes(width)) continue;
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(170);
      const info = await p.evaluate(() => {
        const visible = document.querySelector('#walk .w-sheet:not([hidden])');
        const within = visible || document.querySelector('#walk');
        const issues = [];
        for (const el of within.querySelectorAll('button,input,select,#wStick')) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          if (el.closest('#wResults') && !el.matches('button:first-child')) continue;
          const ok = el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
          if (!ok || r.x < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.top < 0) {
            issues.push([el.id || el.textContent?.trim().slice(0, 12), Math.floor(r.x), Math.floor(r.y)]);
          }
        }
        return issues;
      });
      if (info.length) errors.push({ stage, width, height, info });
      if ([320, 390, 568, 768, 1150].includes(width))
        await p.screenshot({ path: 'qa/check-' + stage + '-' + width + '.jpg', quality: 85 });
    }
    console.log('completed', stage);
  }
  await screen('lobby', true);
  await p.click('[data-type="code"]');
  await screen('invite');
  await p.click('[data-type="create"]');
  await p.click('#wConnect');
  await p.waitForFunction(() => window.twin.walk().connection === 'online');
  await screen('game', true);
  await p.click('#wTools');
  await screen('activities');
  await p.click('#wPassport');
  await screen('passport');
  await p.keyboard.press('Escape');
  await p.click('#wRoom');
  await screen('roster');
  await p.keyboard.press('Escape');
  await p.click('#wTalk');
  await screen('chat');
  await p.keyboard.press('Escape');
  await p.click('#wDestination');
  await p.fill('#wFind', 'LM 162');
  await p.click('#wResults [data-room="LM162"]');
  await p.click('#wPause');
  await screen('trip', true);
  await p.click('#wPause');
  await p.click('#wRun');
  await p.waitForFunction(() => window.twin.walk().arrived === 'LM162', null, { timeout: 28000 });
  await screen('class', true);
  await p.click('#wRadar');
  await screen('floor');
  await p.keyboard.press('Escape');
  await p.click('#wSeat');
  await screen('seats');
  await p.keyboard.press('Escape');
  await p.click('#wScreen');
  await p.click('[data-slide="3"]');
  await p.locator('#wBoardCanvas').waitFor();
  await screen('chalk');
  await p.keyboard.press('Escape');
  await p.click('#wExit');
  assert.deepEqual(errors, []);
  console.log('PASS touch targets in 12 views across 15 viewport sizes');
} finally {
  await browser.close();
  server.close();
}
