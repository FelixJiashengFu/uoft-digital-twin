// Inline the processed dataset into the viewer and write the two published pages in dist/.
// Usage: deno run -A tools/build.mjs [src/index.html data/campus.json dist/uoft-twin.html]   (or: node tools/build.mjs …)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const [src, data, out] = [
  process.argv[2] || join(ROOT, 'src', 'index.html'),
  process.argv[3] || join(ROOT, 'data', 'campus.json'),
  process.argv[4] || join(ROOT, 'dist', 'uoft-twin.html'),
];
const read = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
// Bundle the pinned renderer and its licence so both HTML files work without a CDN.
const three = join(ROOT, 'node_modules', 'three');
const engine =
  '/*\n' +
  read(join(three, 'LICENSE')) +
  '*/\n' +
  ['build/three.min.js', 'examples/js/loaders/GLTFLoader.js', 'examples/js/utils/SkeletonUtils.js']
    .map((path) => read(join(three, path)).replace(/<\/script/gi, '<\\/script'))
    .join('\n');
const asset = (file) => readFileSync(join(ROOT, 'data', file)).toString('base64');
const portraits = ['Kai', 'Mina', 'Jules', 'Robin', 'Guide'].map(
  (name) => 'data:image/png;base64,' + asset(name + '.png'),
);
function expand(path, parents = []) {
  if (parents.includes(path)) throw new Error('Cyclic include: ' + path);
  return read(path).replace(/\/\* @include ([a-z-]+\.(?:js|css)) \*\//g, (_, file) =>
    expand(join(dirname(path), file), [...parents, path]),
  );
}
const html = expand(src)
  .replace('__TWIN_ENGINE__', () => engine)
  .replace('__INTERIOR_REFERENCES__', () => read(join(ROOT, 'data', 'interior-sources.json')).trim().replaceAll('</', '<\\/'))
  .replace('__VENUE_PREVIEWS__', () => read(join(ROOT, 'data', 'interior-previews.json')).trim())
  .replace('__CAMPUS_CAST__', () => asset('students.glb'))
  .replace('__THEATRE_GEOMETRY__', () => asset('theatre.glb'))
  .replace('__TEACHING_DATA__', () => read(join(ROOT, 'data', 'teaching.json')).replaceAll('</', '<\\/'))
  .replace('__CAMPUS_PORTRAITS__', () => JSON.stringify(portraits));
// "</" inside the JSON would end the inline <script> element early
const payload = read(data).replaceAll('</', '<\\/');
if (!html.includes('__TWIN_DATA__')) throw new Error(`${src} has no __TWIN_DATA__ placeholder`);
const page = html.split('__TWIN_DATA__').join(payload);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, page);
console.log(out, Math.round(html.length / 1024), 'KB template +', Math.round(payload.length / 1024), 'KB data');

// a standalone copy with its own document skeleton, for opening locally
const standalone = out.replace('uoft-twin.html', 'index.html');
if (standalone !== out) {
  const skel =
    '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n' +
    '<style>body{margin:0}</style>\n';
  // The fragment starts with metadata and CSS. Chromium only discovers the
  // inline icon in <head>, otherwise it asks the host for /favicon.ico.
  const bodyStart = page.indexOf('<div id="app">');
  if (bodyStart < 0) throw new Error('Missing app container in template');
  const document = skel + page.slice(0, bodyStart) + '</head>\n<body>\n' + page.slice(bodyStart);
  writeFileSync(standalone, document + '\n</body>\n</html>\n');
  console.log(standalone);
}
