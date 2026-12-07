// Render the README screenshots in headless Chrome on a summer afternoon: the campus overview,
// a street close-up (lane markings, crosswalks, streetcar tracks) and a statue with its panel.
// Usage: deno run -A --unsafe-proto tools/shots.mjs   → docs/*.jpg
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs');
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(pathToFileURL(join(ROOT, 'dist', 'index.html')).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.twin && window.twin.frames > 5, null, { timeout: 60000 });
// 15 July, 16:30
await page.evaluate(() => {
  const date = document.querySelector('#date'), slider = document.querySelector('#slider');
  date.value = '2026-07-15'; date.dispatchEvent(new Event('change'));
  slider.value = String(16 * 60 + 30); slider.dispatchEvent(new Event('input'));
});
await page.waitForTimeout(3500); // intro flight
const shot = (name) => page.screenshot({ path: join(OUT, name), type: 'jpeg', quality: 84 });
await shot('overview.jpg');

const jump = (v) => page.evaluate((v) => {
  const c = window.twin.controls;
  c.jumpTo({ ...v, target: new c.target.constructor(...v.target) });
}, v);
// College Street at University Avenue: crosswalks, double yellow line, lane lines and the 506 streetcar tracks
await jump({ target: [428, 0, 345], dist: 95, yaw: 0.35, pitch: 0.92 });
await page.waitForTimeout(800);
await shot('street.jpg');

// a statue from the search, with its details panel
await page.fill('#q', 'Equestrian Edward');
await page.keyboard.press('Enter');
await page.waitForTimeout(2600);
await shot('statue.jpg');

await browser.close();
console.log(errors.length ? errors : 'no page errors', '→', OUT);
