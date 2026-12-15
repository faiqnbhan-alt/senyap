// npm run size
// Total size of everything a player's browser downloads (the files the
// service worker caches plus the page itself). The brief's limit is 2 MB.

import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, join } from 'node:path';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const sw = await readFile(join(ROOT, 'sw.js'), 'utf8');
const list = JSON.parse(`[${/const FILES = \[([\s\S]*?)\];/.exec(sw)[1].replace(/'/g, '"').replace(/,\s*$/, '')}]`)
  .map((f) => (f === './' ? 'index.html' : f));
const files = [...new Set([...list, 'sw.js'])];
let total = 0;
const rows = [];
for (const f of files) {
  const s = await stat(join(ROOT, f));
  total += s.size;
  rows.push([f, s.size]);
}
rows.sort((a, b) => b[1] - a[1]);
for (const [f, n] of rows.slice(0, 8)) console.log(`${(n / 1024).toFixed(1).padStart(7)} KB  ${f}`);
console.log(`${files.length} files, ${(total / 1024).toFixed(1)} KB in total (limit 2048 KB).`);
process.exit(total < 2 * 1024 * 1024 ? 0 : 1);
