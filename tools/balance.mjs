// npm run balance
// Plays at least 500 seeds per strategy through the real engine with the
// simulated "careful" analyst, prints the table and fails unless the
// balance shape from the brief holds.

import { generateNight } from '../js/engine/events.js';
import { makeRule } from '../js/engine/rule.js';
import { playNight } from '../js/engine/sim.js';
import { NORMAL_SPEC, PAYDAY_SPEC } from '../js/engine/campaign.js';
import { addMatrix, emptyMatrix, falsePositiveRate, shareOfAlertsReal, shareOfAttacksAlerted, proportionSE } from '../js/engine/classify.js';

const SEEDS = Number(process.env.SEEDS || 500);
const POLICY = process.env.POLICY || 'careful';

const CORE = { proto: 'tcp', src: '$EXTERNAL_NET', dir: '->', dst: '$HOME_NET' };
const STRATEGIES = {
  'No rule': null,
  'Alert on everything': makeRule({}),
  'Protocol + direction + content': makeRule({ ...CORE, content: 'KLP1' }),
  'The same, plus port': makeRule({ ...CORE, content: 'KLP1', dport: '6000:6300' }),
  'All five clauses': makeRule({ ...CORE, content: 'KLP1', dport: '6000:6300', dsize: '<64' }),
};
const MIDDLE = 'Protocol + direction + content';

function run(spec, label) {
  const out = {};
  for (const [name, rule] of Object.entries(STRATEGIES)) {
    let total = 0;
    let sq = 0;
    let m = emptyMatrix();
    let minutesFp = 0;
    for (let i = 0; i < SEEDS; i++) {
      const events = generateNight({ id: label, night: 0, ...spec }, `balance:${label}:${i}`);
      const res = playNight(events, rule, { policy: POLICY });
      total += res.score;
      sq += res.score * res.score;
      m = addMatrix(m, res.matrix);
      minutesFp += res.minutesOnFalsePositives;
    }
    const mean = total / SEEDS;
    const sd = Math.sqrt(Math.max(0, sq / SEEDS - mean * mean));
    out[name] = { mean, se: sd / Math.sqrt(SEEDS), matrix: m, fpr: falsePositiveRate(m), real: shareOfAlertsReal(m), det: shareOfAttacksAlerted(m), minutesFp: minutesFp / SEEDS };
  }
  return out;
}

const pct = (x) => (x == null ? '   -  ' : `${(x * 100).toFixed(1).padStart(5)}%`);
const normal = run(NORMAL_SPEC, 'normal');
const payday = run(PAYDAY_SPEC, 'payday');

console.log(`SENYAP balance: ${SEEDS} seeds per strategy per night type, analyst policy "${POLICY}"`);
console.log('Strategy                         | Normal night        | Night 4 (3x traffic)');
console.log('                                 | score   real  FPR   | score   real  FPR');
for (const name of Object.keys(STRATEGIES)) {
  const a = normal[name];
  const b = payday[name];
  console.log(`${name.padEnd(33)}| ${a.mean.toFixed(0).padStart(5)} ${pct(a.real)} ${pct(a.fpr)} | ${b.mean.toFixed(0).padStart(5)} ${pct(b.real)} ${pct(b.fpr)}`);
}
console.log('real = TP / (TP + FP), the share of alerts that were real. FPR = FP / (FP + TN).');
console.log(`Share of attacks that raised an alert (middle rule): normal ${pct(normal[MIDDLE].det)}, night 4 ${pct(payday[MIDDLE].det)}`);
console.log(`Minutes per night spent on false positives (middle rule): normal ${normal[MIDDLE].minutesFp.toFixed(1)}, night 4 ${payday[MIDDLE].minutesFp.toFixed(1)}`);

const checks = [];
const check = (ok, text) => checks.push({ ok, text });
check(normal['No rule'].mean < 0, `No rule scores below zero on a normal night (${normal['No rule'].mean.toFixed(0)})`);
check(normal['Alert on everything'].mean < 0, `Alert on everything scores below zero on a normal night (${normal['Alert on everything'].mean.toFixed(0)})`);
check(payday['No rule'].mean < 0 && payday['Alert on everything'].mean < 0, 'Both extremes also score below zero on night 4');
const mid = normal[MIDDLE].mean;
check(mid > normal['No rule'].mean && mid > normal['Alert on everything'].mean && mid > normal['All five clauses'].mean, `Middle rule (${mid.toFixed(0)}) beats both extremes and all five clauses on a normal night`);
const realN = normal[MIDDLE].real;
const realP = payday[MIDDLE].real;
check(realP < realN - 0.1, `Middle rule: share of alerts that were real falls on night 4 (${pct(realN)} -> ${pct(realP)})`);
const fN = normal[MIDDLE];
const fP = payday[MIDDLE];
const nBenignN = fN.matrix.FP + fN.matrix.TN;
const nBenignP = fP.matrix.FP + fP.matrix.TN;
const se = Math.sqrt(proportionSE(fN.fpr, nBenignN) ** 2 + proportionSE(fP.fpr, nBenignP) ** 2);
check(Math.abs(fN.fpr - fP.fpr) <= 2 * se, `Middle rule: false positive rate unchanged within sampling error (${pct(fN.fpr)} vs ${pct(fP.fpr)}, 2 SE = ${(2 * se * 100).toFixed(2)} points)`);

let failed = 0;
for (const c of checks) {
  console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.text}`);
  if (!c.ok) failed++;
}
if (failed) {
  console.log(`${failed} balance check(s) failed.`);
  process.exit(1);
}
console.log('All balance checks passed.');
