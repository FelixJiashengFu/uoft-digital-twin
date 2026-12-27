// Both distribution formats must include the same data and runtime.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const standalone = read('dist/index.html');
const fragment = read('dist/uoft-twin.html');
assert(standalone.replace('</head>\n<body>\n', '').includes(fragment));
const head = standalone.split('</head>')[0];
assert(head.includes('<link rel="icon" href="data:image/svg+xml,'));
assert(head.includes('<title>') && !head.includes('<div id="app">'));
assert(!/__(?:TWIN_DATA|TWIN_ENGINE|CAMPUS_CAST|CAMPUS_PORTRAITS)__|\/\* @include/.test(standalone));
assert(!/<script\b[^>]*\bsrc=|<link\b[^>]*https?:\/\//i.test(standalone.replace(/<link rel="icon"[^>]*>/, '')));
assert(standalone.includes('Copyright © 2010-2022 three.js authors'));
const scripts = [...standalone.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
assert.equal(scripts.length, 3);
for (const [, attrs, source] of scripts) {
  if (attrs.includes('application/json'))
    assert.deepEqual(JSON.parse(source), JSON.parse(read('data/campus.json')));
  else new Script(source);
}
console.log('PASS  Single-file build, embedded data, licence and JavaScript syntax');
const model = readFileSync(new URL('../data/students.glb', import.meta.url));
assert.equal(model.toString('ascii', 0, 4), 'glTF');
assert.equal(model.readUInt32LE(8), model.length);
const gltf = JSON.parse(model.toString('utf8', 20, 20 + model.readUInt32LE(12)));
assert.match(gltf.asset.generator, /Blender/);
assert.deepEqual(gltf.animations.map((c) => c.name).sort(), [
  'Cheer',
  'Clap',
  'Idle',
  'Run',
  'Sit',
  'Walk',
  'Wave',
]);
assert.equal(gltf.skins.length, 1);
assert.equal(gltf.skins[0].joints.length, 17);
assert(standalone.includes(model.toString('base64')));
for (const name of ['Kai', 'Mina', 'Jules', 'Robin', 'Guide']) {
  const actor = gltf.nodes.find((n) => n.name === name);
  assert.equal(actor.skin, 0);
  assert(
    gltf.meshes[actor.mesh].primitives.every((prim) =>
      ['JOINTS_0', 'WEIGHTS_0', 'COLOR_0'].every((k) => k in prim.attributes),
    ),
  );
  assert(
    standalone.includes(readFileSync(new URL('../data/' + name + '.png', import.meta.url)).toString('base64')),
  );
}
const hall = readFileSync(new URL('../data/theatre.glb', import.meta.url));
assert(standalone.includes(hall.toString('base64')));
const room = JSON.parse(hall.toString('utf8', 20, 20 + hall.readUInt32LE(12)));
assert.match(room.asset.generator, /Blender/);
assert.equal(room.nodes.filter((n) => n.name.startsWith('Frame ')).length, 96);
assert(!/__TEACHING_DATA__|__THEATRE_GEOMETRY__|__VENUE_PREVIEWS__|__INTERIOR_REFERENCES__/.test(standalone));
assert(standalone.includes(read('data/interior-previews.json').trim()));
const teaching = JSON.parse(read('data/teaching.json'));
const keys = teaching.buildings.flatMap((b) =>
  b.floors.flatMap((f) => Object.values(f.rooms).map((n) => b.code + n.toUpperCase())),
);
const previews = JSON.parse(read('data/interior-previews.json'));
assert.deepEqual(Object.keys(previews).sort(), keys.sort());
for (const key of keys) {
  const bytes = Buffer.from(previews[key], 'base64');
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', key);
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', key);
  assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, key);
}
assert(new Set(Object.values(previews)).size === keys.length, 'Each room must have its own rendered card');
console.log('PASS  Blender models, portraits, rig, seven actions and 96-seat lecture hall');
