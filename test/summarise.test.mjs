import test from 'node:test';
import assert from 'node:assert/strict';
import { summarise } from '../tools/summarise.mjs';
import { resultLine } from '../js/ui/screens/check.js';

test('summarise counts players and averages before, after and gain', () => {
  const text = [
    'chat noise',
    'SENYAP-CHECK v1 pre=1/4 post=4/4 items=1000-1111 lang=en',
    'SENYAP-CHECK v1 pre=2/4 post=3/4 items=1100-1110 lang=ms',
    'SENYAP-CHECK v1 pre=2/4 post=3/4 items=1100-1110 lang=ms',
    '[12:01] Aina: SENYAP-CHECK v1 pre=NA post=2/4 items=NA-1010 lang=en',
    'SENYAP-CHECK v1 pre=3/4 post=NA items=1110-NA lang=en',
  ].join('\n');
  const s = summarise(text);
  assert.equal(s.players, 4, 'duplicates removed');
  assert.equal(s.withBoth, 2);
  assert.equal(s.avgPre, (1 + 2 + 3) / 3);
  assert.equal(s.avgPost, (4 + 3 + 2) / 3);
  assert.equal(s.avgGain, (3 + 1) / 2);
});

test('the line the game copies is the line the script reads', () => {
  const check = { pre: { answers: [1, 2, 0, 1], correct: [1, 2, 2, 1], score: 3 }, post: { answers: [1, 2, 2, 1], correct: [1, 2, 2, 1], score: 4 } };
  const line = resultLine(check, 'en');
  assert.equal(line, 'SENYAP-CHECK v1 pre=3/4 post=4/4 items=1101-1111 lang=en');
  const s = summarise(line);
  assert.equal(s.players, 1);
  assert.equal(s.avgGain, 1);
});
