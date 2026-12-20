// Reproduce the README images from the offline distribution, with a fixed
// Toronto clock so the screenshots do not depend on the machine's time zone.
import { launchChrome } from './chrome.mjs';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'docs');
mkdirSync(OUT, { recursive: true });
const browser = await launchChrome();
try {
  const page = await browser.newPage({
    viewport: {width: 1440, height: 900}, locale: 'en-CA',
    reducedMotion: 'reduce', offline: true,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const base = pathToFileURL(join(ROOT, 'dist', 'index.html')).href;
  const shot = async (name, params = '', at = '2026-10-06T20:00:00Z') => {
    await page.goto(base + '?at=' + at + params);
    await page.waitForFunction(() => window.twin?.frames > 4 && !document.querySelector('#loading'));
    await page.screenshot({path:join(OUT, name + '.jpg'), type:'jpeg', quality:88});
    console.log(name);
  };
  await shot('overview');
  await shot('paths', '&tool=paths&a=w7991747&b=w330718925');
  await shot('compare', '&lang=zh&tool=compare&a=w1466900017&b=w7991747');
  await shot('street', '&view=428,0,345,95,0.35,0.92&panel=hide','2026-07-15T20:30:00Z');
  await shot('night', '&panel=hide&show=1110&view=20,0,170,847,0.59,0.55','2026-10-06T23:10:00Z');
  await shot('statue', '&place=w469550708&view=266.1,5.35,-162.8,43,0.6055,0.26', '2026-10-06T17:05:00Z');
  await page.setViewportSize({width:390,height:844});
  await shot('mobile', '&lang=zh&tool=paths&a=station-St.+George&b=w7991747');
  if (errors.length) throw new Error(errors.join('\n'));
} finally {
  await browser.close();
}
