// Exercise audio using isolated Chrome profiles and Chrome's synthetic
// capture device. Never request real microphone access in automated checks.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const live = process.argv.includes('--live');
const server = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(readFileSync('dist/index.html'));
});
if (!live) await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = live
  ? 'https://felixjiashengfu.github.io/uoft-digital-twin/'
  : 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  headless: true,
  args: [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--mute-audio',
    '--ignore-gpu-blocklist',
    '--enable-gpu',
  ],
});
const errors = [];
const get = (p) => p.evaluate(() => window.twin.walk());
const voice = (p) => p.evaluate(() => window.twin.walk().voice);
async function open(name, room) {
  const p = await browser.newPage({ viewport: { width: 1130, height: 736 } });
  p.setDefaultTimeout(17000);
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(base + '?walk=1&lang=zh' + (room ? '#room=' + room : ''));
  await p.waitForSelector('#wName');
  await p.fill('#wName', name);
  if (!room) await p.click('[data-type="create"]');
  await p.click('#wConnect');
  await p.waitForFunction(() => window.twin.walk().connection === 'online');
  return p;
}
try {
  const a = await open('Pine');
  const b = await open('Oak', (await get(a)).room);
  await a.waitForFunction(() => window.twin.walk().peers.length === 1);
  for (const p of [a, b]) {
    assert.deepEqual(await voice(p), { active: false, mic: false, connected: 0 });
    await p.click('#wTools');
    await p.click('#wJoinVoice');
    await p.waitForFunction(() => window.twin.walk().voice.active);
  }
  await Promise.all([a, b].map((p) => p.waitForFunction(() => window.twin.walk().voice.connected === 1)));
  assert.equal((await voice(a)).mic, false);
  await a.click('#wToggleVoice');
  await b.waitForSelector('.walk-tag.speaking');
  await b.waitForFunction(() =>
    Array.from(document.querySelectorAll('audio')).some((el) =>
      el.srcObject?.getAudioTracks().some((track) => track.readyState === 'live' && !track.muted),
    ),
  );
  assert.equal((await voice(a)).mic, true);
  console.log('PASS synthetic audio connected, joined muted and received a remote audio track');
  await a.click('#wToggleVoice');
  await a.click('#wLeaveVoice');
  await b.waitForFunction(() => window.twin.walk().voice.connected === 0);
  assert.equal((await voice(a)).active, false);
  await b.click('#wLeaveVoice');
  assert.equal(await b.locator('audio').count(), 0);
  console.log('PASS voice mute, leave and remote track cleanup');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
}
