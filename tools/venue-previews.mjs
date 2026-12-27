// Regenerate the small, offline gallery from the checked-in 3D scenes.
// Run "npm run build" before and after. Use an isolated copy with the HUD
// hidden for the capture only. No browser profile or external assets needed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchChrome } from './chrome.mjs';

const data = JSON.parse(readFileSync('data/teaching.json', 'utf8'));
const previewPath = 'data/interior-previews.json';
const previews = JSON.parse(readFileSync(previewPath, 'utf8'));
const keys = process.argv.slice(2);
const browser = await launchChrome();
const page = await browser.newPage({ viewport: { width: 1056, height: 660 }, deviceScaleFactor: 1 / 3 });
page.setDefaultTimeout(18000);
let error;
page.on('pageerror', (e) => {
  error = e;
  console.error(e);
});
mkdirSync('qa', { recursive: true });
const sample = resolve('qa/preview-camera.html');
const html = readFileSync('dist/index.html', 'utf8');
writeFileSync(
  sample,
  html.replace(
    '</head>',
    '<style>#wGame,#walkTags,#foot,#wTransition,#loading {display:none!important}</style></head>',
  ),
);
try {
  for (const key of Object.keys(data.venues)) {
    if (keys.length && !keys.includes(key)) continue;
    await page.goto(pathToFileURL(sample).href + '?lang=en&visit=' + key);
    await page.waitForFunction((k) => window.twin?.walk().venue === k, key);
    await page.waitForSelector('#loading', { state: 'detached' });
    await page.waitForFunction(() => window.twin.frames >= 4);
    await page.waitForTimeout(400);
    if (error) throw error;
    const bytes = await page.screenshot({ type: 'jpeg', quality: 78 });
    if (bytes.length < 2600) throw Error('Empty preview for ' + key);
    previews[key] = bytes.toString('base64');
    console.log(key, bytes.length);
  }
  writeFileSync(
    previewPath,
    JSON.stringify(Object.fromEntries(Object.keys(data.venues).map((k) => [k, previews[k]])), null, 2) + '\n',
  );
} finally {
  await browser.close();
}
