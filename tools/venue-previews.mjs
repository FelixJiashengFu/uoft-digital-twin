// Regenerate offline cards using the shipped renderer. The isolated capture
// page hides the HUD. It uses the same controls and camera as a solo visit.
// Run "npm run build" before and after. Optional arguments select room keys.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { launchChrome } from './chrome.mjs';

const data = JSON.parse(readFileSync('data/teaching.json', 'utf8'));
const previewPath = 'data/interior-previews.json';
const previews = JSON.parse(readFileSync(previewPath, 'utf8'));
const keys = process.argv.slice(2);
const all = data.buildings.flatMap((b) =>
  b.floors.flatMap((f) => Object.values(f.rooms).map((n) => b.code + n.toUpperCase())),
);
const capture = keys.length ? keys : all;
for (const key of capture) if (!all.includes(key)) throw Error('No such room: ' + key);
const close = new Set([
  'GOCOURT',
  'PBATRIUM',
  'LMSTUDIO',
  'ESROCKS',
  'RBBOOKS',
  'SSFOLIO',
  'GOFILM',
  'GOCARDIO',
  'EJLISTEN',
  'BACIRCUITS',
  'BAPROJECTS',
  'BAROBOTS',
  'LMSPECTRA',
  'ESFIELD',
  'ESHERBARIUM',
  'DAMATERIALS',
  'GBMATERIALS',
  'GBWATER',
  'SFTRADITION',
  'RBMANUSCRIPT',
  'RBBINDINGS',
  'RBDIGITIZE',
  'GBBRIDGE',
  'SFPOWER',
  'DAFABRICATION',
  'VARAIL',
  'EJHARP',
  'SSADVISING',
  'MSSTUDENT',
  'PBPRACTICE',
  'KXVAULT',
  'ABLIGHT',
  'RLMATERIAL',
  'ESEARTH',
  'BTTICKETS',
  'LWATRIUM',
  'VALEGENDS',
  'INLOBBY',
  'MYTERRACE',
  'KXCARRELS',
  'KXCHAPEL',
  'EXWAIT',
  'FISTEWART',
  'FIMATH',
  'EXGREEN',
  'SULOCKERS',
]);
const browser = await launchChrome();
const page = await browser.newPage({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 / 3 });
page.setDefaultTimeout(20000);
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
    '<style>#wGame,#walkTags,#foot,#wTransition,#loading,#ivList img{display:none!important}</style></head>',
  ),
);
const url = pathToFileURL(sample).href;
try {
  for (const [i, key] of capture.entries()) {
    if (i === 0) {
      await page.goto(url + '?lang=en&visit=' + key);
      await page.waitForSelector('#loading', { state: 'detached' });
    } else {
      await page.keyboard.press('i');
      await page.waitForSelector('#ivBuilding');
      if ((await page.inputValue('#ivBuilding')) !== key.slice(0, 2))
        await page.selectOption('#ivBuilding', key.slice(0, 2));
      await page.click('[data-visit="' + key + '"]');
    }
    await page.waitForFunction((k) => window.twin?.walk().classroom === k, key);
    await page.waitForFunction(() => window.twin.frames >= 4);
    if (close.has(key)) {
      await page.keyboard.press('n');
      await page.waitForFunction(() => window.twin.walk().detail === 0);
    }
    await page.waitForTimeout(i ? 220 : 475);
    if (error) throw error;
    const shot = await page.screenshot({ type: 'png' });
    const encoded = await page.evaluate(async (image) => {
      const source = new Image();
      source.src = 'data:image/png;base64,' + image;
      await source.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 200;
      canvas.getContext('2d').drawImage(source, 0, 0, 320, 200);
      const result = canvas.toDataURL('image/webp', 0.672);
      if (!result.startsWith('data:image/webp;base64,')) throw Error('WebP encoding unavailable');
      return result.split(',')[1];
    }, shot.toString('base64'));
    const length = Buffer.from(encoded, 'base64').length;
    if (length < 1080) throw Error('Empty preview for ' + key);
    previews[key] = encoded;
    console.log(key, length);
  }
  writeFileSync(
    previewPath,
    JSON.stringify(Object.fromEntries(all.map((key) => [key, previews[key]])), null, 2) + '\n',
  );
} finally {
  await browser.close();
}
