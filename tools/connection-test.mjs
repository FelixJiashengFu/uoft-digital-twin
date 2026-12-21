// Exercise pause, backpressure and recovery in a real game session using a
// local relay and an artificial delay. It never opens a public connection.
import { mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { launchChrome } from './chrome.mjs';
import assert from 'node:assert/strict';
import WebSocket, { WebSocketServer } from 'ws';
mkdirSync('qa', { recursive: true });
const browser = await launchChrome(),
  faults = [];
const app = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  const html = readFileSync('dist/index.html', 'utf8');
  res.end(html.replace('ws://127.0.0.1:8787/v2/walk', 'ws://127.0.0.1:' + app.address().port + '/delay'));
});
const proxy = new WebSocketServer({ server: app, path: '/delay', handleProtocols: () => 'campus-v2' });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let lag = false,
  held = 0,
  high = 0,
  connections = 0,
  stall;
const waiting = [];
proxy.on('connection', (client, req) => {
  const backend = new WebSocket(
    'ws://127.0.0.1:8787/v2/walk',
    req.headers['sec-websocket-protocol'].split(',').map((s) => s.trim()),
    { origin: 'http://127.0.0.1' },
  );
  const init = [];
  connections++;
  backend.on('open', () => {
    for (const raw of init) backend.send(raw);
  });
  client.on('message', (data) => {
    const raw = data.toString();
    if (backend.readyState === WebSocket.CONNECTING) init.push(raw);
    else if (backend.readyState === WebSocket.OPEN) {
      if (raw.startsWith('{') && JSON.parse(raw).type === 'move' && lag) held++;
      backend.send(raw);
    }
  });
  backend.on('message', (data) => {
    if (client.readyState !== WebSocket.OPEN) return;
    const raw = data.toString();
    if (lag) {
      waiting.push(() => client.send(raw));
      high = Math.max(high, waiting.length);
    } else client.send(raw);
  });
  backend.on('error', (e) => faults.push(e.message));
  backend.on('close', () => client.close());
  client.on('close', () => backend.close());
});
await new Promise((done) => app.listen(0, '127.0.0.1', done));
try {
  const p = await browser.newPage({ viewport: { width: 1270, height: 770 }, permissions: [] });
  const read = () => p.evaluate(() => window.twin.walk());
  p.on('pageerror', (e) => faults.push(e.message));
  p.setDefaultTimeout(14000);
  await p.goto('http://127.0.0.1:' + app.address().port + '/?walk=1&lang=zh&start=LM&to=LM162');
  await p.waitForSelector('#loading', { state: 'detached' });
  await p.click('[data-type=create]');
  await p.click('#wConnect');
  await p.waitForSelector('#wStartTogether');
  assert((await read()).trip.paused);
  await p.screenshot({ path: 'qa/ready.jpg', quality: 93 });
  await p.click('#wStartTogether');
  await p.click('#wRun');
  await p.waitForFunction(() => window.twin.walk().space === 'LM:1' && window.twin.walk().z < 3);
  lag = true;
  await wait(1860);
  stall = await read();
  await wait(1300);
  const paused = await read();
  assert.equal(stall.x, paused.x);
  assert.equal(stall.z, paused.z);
  assert(held > 0 && held <= 6);
  assert.equal(stall.connection, 'online');
  console.log('PASS bounded during delay', held, 'moves buffered,', high, 'delayed responses');
  lag = false;
  for (const flush of waiting) flush();
  await p.waitForFunction(() => window.twin.walk().arrived === 'LM162', null, { timeout: 28000 });
  assert.equal(connections, 1);
  assert.deepEqual(faults, []);
  console.log('PASS ready button, three-second delay, original socket and route to LM 162 recovered');
  await p.click('#wExit');
} finally {
  await browser.close();
  proxy.close();
  app.close();
}
