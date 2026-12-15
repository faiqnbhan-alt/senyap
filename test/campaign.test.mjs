import test from 'node:test';
import assert from 'node:assert/strict';
import { generateNight } from '../js/engine/events.js';
import { makeRule, matches } from '../js/engine/rule.js';
import { playNight } from '../js/engine/sim.js';
import { matrixOf } from '../js/engine/classify.js';
import {
  CAMPAIGN, RULE_N1, RULE_HANDOVER, campaignEvents, prehistoryEvents, replayArchive, toolOffers, trayFor,
  night6Plan, referenceTraffic, endlessEvents, dailyEvents, dailyShareLine, NORMAL_SPEC,
} from '../js/engine/campaign.js';
import { nearMiss } from '../js/engine/explain.js';

const alerted = (rule, events) => new Set(events.filter((e) => matches(rule, e)).map((e) => e.id));

test('identical seeds give identical nights and identical results', () => {
  for (const n of [1, 2, 3, 4, 5]) {
    const a = campaignEvents('same-seed', n);
    const b = campaignEvents('same-seed', n);
    assert.deepEqual(a, b);
    assert.deepEqual(playNight(a, RULE_N1), playNight(b, RULE_N1));
  }
  const c = campaignEvents('other-seed', 3);
  assert.notDeepEqual(c.map((e) => e.src), campaignEvents('same-seed', 3).map((e) => e.src));
  assert.deepEqual(endlessEvents('s', 4), endlessEvents('s', 4));
  assert.deepEqual(dailyEvents('2026-12-16'), dailyEvents('2026-12-16'));
  assert.deepEqual(toolOffers('s', 1, []), toolOffers('s', 1, []));
});

test('night sizes follow the brief', () => {
  for (let i = 0; i < 50; i++) {
    const seed = `size-${i}`;
    const n1 = campaignEvents(seed, 1);
    assert.equal(n1.length, 24);
    assert.equal(n1.filter((e) => e.malicious).length, 4);
    const n4 = campaignEvents(seed, 4);
    assert.equal(n4.length, 120);
    assert.equal(n4.filter((e) => e.malicious).length, 5);
    const normal = generateNight({ id: 'x', night: 0, ...NORMAL_SPEC }, seed);
    assert.equal(normal.length, 40);
    assert.equal(normal.filter((e) => e.malicious).length, 5);
  }
});

test('night 1: the standing rule raises alerts on every attack and at least one benign trigger', () => {
  for (let i = 0; i < 100; i++) {
    const ev = campaignEvents(`n1-${i}`, 1);
    const m = matrixOf(ev, alerted(RULE_N1, ev));
    assert.equal(m.FN, 0);
    assert.equal(m.TP, 4);
    assert.ok(m.FP >= 1);
  }
});

test('night 2: the handover rule is honestly "zero false alarms" on night 1, then misses three of four attacks', () => {
  for (let i = 0; i < 100; i++) {
    const seed = `n2-${i}`;
    const n1 = campaignEvents(seed, 1);
    const onLastNight = matrixOf(n1, alerted(RULE_HANDOVER, n1));
    assert.equal(onLastNight.FP, 0, 'the previous shift told the truth about last night');
    const n2 = campaignEvents(seed, 2);
    const m = matrixOf(n2, alerted(RULE_HANDOVER, n2));
    assert.deepEqual([m.TP, m.FP, m.FN], [1, 0, 3]);
    // The night-1 rule would have caught all four.
    assert.equal(matrixOf(n2, alerted(RULE_N1, n2)).FN, 0);
  }
});

test('night 3: loosening the source lets the authorised scanner flood the queue', () => {
  const loose = makeRule({ proto: 'tcp', dir: '->', dst: '$HOME_NET', content: 'KLP1' });
  const fixed = makeRule({ proto: 'tcp', src: '!10.0.5.9', dir: '->', dst: '$HOME_NET', content: 'KLP1' });
  for (let i = 0; i < 50; i++) {
    const ev = campaignEvents(`n3-${i}`, 3);
    const looseM = matrixOf(ev, alerted(loose, ev));
    const fixedM = matrixOf(ev, alerted(fixed, ev));
    assert.ok(looseM.FP >= 12);
    assert.equal(fixedM.TP, looseM.TP);
    assert.equal(looseM.FP - fixedM.FP, 12);
    // The inside attacks are missed by a rule that requires $EXTERNAL_NET.
    assert.ok(matrixOf(ev, alerted(RULE_N1, ev)).FN >= 2);
  }
});

test('night 5: a rule for KLP2 run over the archive finds attacks nobody saw', () => {
  let found = 0;
  for (let i = 0; i < 20; i++) {
    const past = prehistoryEvents(`n5-${i}`);
    const res = replayArchive(makeRule({ proto: 'tcp', src: '$EXTERNAL_NET', dir: '->', dst: '$HOME_NET', content: 'KLP2' }), past);
    for (const night of res) for (const e of night.found) {
      assert.ok(e.payload.includes('KLP2'));
      assert.equal(matches(RULE_HANDOVER, e), false);
      found += e.malicious;
    }
  }
  assert.ok(found > 20, `found ${found}`);
});

test('night 6: the attacker changes the attribute of the most specific clause', () => {
  const ref = referenceTraffic('n6');
  const plan = night6Plan('n6', [RULE_HANDOVER, RULE_HANDOVER], ref);
  assert.equal(plan.length, 3);
  assert.ok(plan[1].changed);
  assert.ok(plan[2].changed);
  assert.notEqual(plan[1].changed, plan[2].changed);
  // A rule with no evadable clause cannot be dodged.
  const broad = makeRule({ dir: '->', dst: '$HOME_NET' });
  assert.equal(night6Plan('n6', [broad, broad], ref)[1].changed, null);
});

test('night 6: earlier waves keep their events when later waves are planned', () => {
  const w1 = campaignEvents('stable', 6, []);
  const w2 = campaignEvents('stable', 6, [RULE_HANDOVER]);
  const w3 = campaignEvents('stable', 6, [RULE_HANDOVER, RULE_N1]);
  const strip = (e) => ({ ...e, plan: undefined });
  for (const e of w1) assert.deepEqual(strip(w2.find((x) => x.id === e.id)), strip(e));
  for (const e of w2) assert.ok(w3.find((x) => x.id === e.id));
  assert.equal(w3.length, 42);
  assert.equal(w3.filter((e) => e.malicious).length, 6);
});

test('tool offers are three tools the player does not own', () => {
  const offers = toolOffers('t', 2, ['zeek', 'wazuh']);
  assert.equal(offers.length, 3);
  assert.ok(!offers.includes('zeek') && !offers.includes('wazuh'));
});

test('the tray grows with the campaign and never loses tiles', () => {
  let prev = [];
  for (let n = 1; n <= CAMPAIGN.length; n++) {
    const tray = trayFor(n);
    for (const t of prev) assert.ok(tray.includes(t));
    prev = tray;
  }
  assert.ok(!trayFor(3).includes('src:notscanner'), 'the scanner exclusion arrives after night 3');
  assert.ok(trayFor(4).includes('src:notscanner'));
});

test('near miss on night 2 names a single change that catches missed attacks', () => {
  const ev = campaignEvents('near', 2);
  const nm = nearMiss(ev, RULE_HANDOVER, trayFor(3));
  assert.ok(nm);
  assert.ok(nm.caught >= 1);
  assert.equal(nm.change.kind, 'remove');
  assert.notEqual(nm.change.slot, 'proto', 'removing tcp would also drop the port tile: not a single change');
});

test('near misses only ever change one clause', () => {
  for (let i = 0; i < 25; i++) {
    for (const n of [2, 3, 4]) {
      const ev = campaignEvents(`nm-${i}`, n);
      const nm = nearMiss(ev, RULE_HANDOVER, trayFor(n + 1));
      if (!nm) continue;
      const c = nm.change;
      assert.ok(c.slot);
      if (c.kind === 'remove') assert.ok(!(c.slot === 'proto' && RULE_HANDOVER.dport));
    }
  }
});

test('daily share line uses only class symbols, counts and score', () => {
  const line = dailyShareLine('2026-12-16', { TP: 4, FP: 2, FN: 1, TN: 33 }, 211);
  assert.equal(line, 'SENYAP 2026-12-16  ■4 □2 ●1 ○33  +211');
});

test('addresses come only from private or documentation ranges', () => {
  const ok = (ip) => /^10\./.test(ip) || /^192\.0\.2\./.test(ip) || /^198\.51\.100\./.test(ip) || /^203\.0\.113\./.test(ip);
  for (let n = 1; n <= 5; n++) for (const e of campaignEvents('ranges', n)) assert.ok(ok(e.src) && ok(e.dst), `${e.src} ${e.dst}`);
  for (const p of prehistoryEvents('ranges')) for (const e of p.events) assert.ok(ok(e.src) && ok(e.dst));
});
