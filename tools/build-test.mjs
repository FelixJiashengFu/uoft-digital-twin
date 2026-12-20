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
assert(!/__(?:TWIN_DATA|TWIN_ENGINE)__|\/\* @include/.test(standalone));
assert(!/<script\b[^>]*\bsrc=|<link\b[^>]*https?:\/\//i.test(standalone.replace(/<link rel="icon"[^>]*>/, '')));
assert(standalone.includes('Copyright © 2010-2022 three.js authors'));
const scripts = [...standalone.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)];
assert.equal(scripts.length, 3);
for (const [,attrs,source] of scripts) {
  if (attrs.includes('application/json')) assert.deepEqual(JSON.parse(source), JSON.parse(read('data/campus.json')));
  else new Script(source);
}
console.log('PASS  Single-file build, embedded data, licence and JavaScript syntax');
