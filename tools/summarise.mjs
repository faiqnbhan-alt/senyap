// node tools/summarise.mjs results.txt
// Reads lines copied from the game's "Copy my result" button, for example:
//   SENYAP-CHECK v1 pre=2/4 post=4/4 items=0101-1111 lang=en
// and prints the number of players, the average before and after, and the
// average gain (over players who did both checks). Other lines are ignored,
// so you can paste a whole group chat into the file.

import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const LINE = /SENYAP-CHECK v1 pre=(\d+|NA)(?:\/(\d+))? post=(\d+|NA)(?:\/(\d+))? items=([01]+|NA)-([01]+|NA) lang=(\w+)/;

export function summarise(text) {
  const rows = [];
  const seen = new Set();
  for (const raw of text.split(/\r?\n/)) {
    const m = LINE.exec(raw);
    if (!m) continue;
    const key = m[0];
    if (seen.has(key)) continue; // the same line pasted twice
    seen.add(key);
    rows.push({
      pre: m[1] === 'NA' ? null : Number(m[1]),
      post: m[3] === 'NA' ? null : Number(m[3]),
      outOf: Number(m[2] || m[4] || 4),
      lang: m[7],
    });
  }
  const avg = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);
  const pres = rows.filter((r) => r.pre != null).map((r) => r.pre);
  const posts = rows.filter((r) => r.post != null).map((r) => r.post);
  const both = rows.filter((r) => r.pre != null && r.post != null);
  return {
    players: rows.length,
    withPre: pres.length,
    withPost: posts.length,
    withBoth: both.length,
    avgPre: avg(pres),
    avgPost: avg(posts),
    avgGain: avg(both.map((r) => r.post - r.pre)),
    outOf: rows[0]?.outOf ?? 4,
  };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const file = process.argv[2];
  if (!file) {
    console.error('Usage: node tools/summarise.mjs results.txt');
    process.exit(2);
  }
  const s = summarise(await readFile(file, 'utf8'));
  const f = (x) => (x == null ? 'n/a' : x.toFixed(2));
  console.log(`Players: ${s.players} (before-check: ${s.withPre}, after-check: ${s.withPost}, both: ${s.withBoth})`);
  console.log(`Average before: ${f(s.avgPre)} / ${s.outOf}`);
  console.log(`Average after:  ${f(s.avgPost)} / ${s.outOf}`);
  console.log(`Average gain (players with both): ${f(s.avgGain)}`);
}
