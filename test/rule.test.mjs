import test from 'node:test';
import assert from 'node:assert/strict';
import { Rng } from '../js/engine/rng.js';
import { TILES, SLOTS, makeRule, placeTile, isReachable, matches, failedClauses } from '../js/engine/rule.js';
import { generateNight, BENIGN_KINDS, makeAttack, sampleAttackOpts, scannerProbe } from '../js/engine/events.js';

function randomEvent(rng) {
  const r = rng.next();
  if (r < 0.3) return { ...makeAttack(rng, { ...sampleAttackOpts(rng, { klp2: 0.3, range: 0.2, out: 0.3, big: 0.4, inside: 0.3 }), proto: rng.chance(0.2) ? 'udp' : 'tcp' }), id: 'x' };
  if (r < 0.4) return { ...scannerProbe(rng), id: 'x', malicious: false };
  const kind = rng.pick(Object.keys(BENIGN_KINDS));
  return { ...BENIGN_KINDS[kind](rng), id: 'x', malicious: false };
}

/** A random reachable rule built from random tiles. */
function randomRule(rng) {
  let rule = makeRule({});
  for (const id of rng.shuffle(Object.keys(TILES))) {
    if (rng.chance(0.35)) {
      const next = placeTile(rule, id);
      if (isReachable(next)) rule = next;
    }
  }
  return rule;
}

test('rule 9 (property): adding a clause never increases the number of matches', () => {
  const rng = new Rng('property-rule-9');
  const events = Array.from({ length: 400 }, () => randomEvent(rng));
  let checked = 0;
  for (let i = 0; i < 1500; i++) {
    const rule = randomRule(rng);
    const empty = SLOTS.filter((s) => rule[s] == null);
    for (const id of Object.keys(TILES)) {
      const t = TILES[id];
      if (rule[t.slot] != null) continue;
      const tighter = placeTile(rule, id);
      if (!isReachable(tighter)) continue;
      let before = 0;
      let after = 0;
      for (const e of events) {
        const a = matches(rule, e);
        const b = matches(tighter, e);
        if (b) assert.ok(a, `adding ${id} created a new match`);
        before += a;
        after += b;
      }
      assert.ok(after <= before);
      checked++;
    }
    assert.ok(empty.length >= 0);
  }
  assert.ok(checked > 3000, `checked ${checked} additions`);
});

test('rule 9 (property): the same holds on generated nights', () => {
  const rng = new Rng('property-nights');
  for (let n = 0; n < 40; n++) {
    const events = generateNight({ id: 'p', night: 0, n: 60, attacks: ['mix', 'mix', 'mix', 'mix', 'mix', 'mix'], scanner: 6 }, `prop:${n}`);
    const rule = randomRule(rng);
    for (const id of Object.keys(TILES)) {
      if (rule[TILES[id].slot] != null) continue;
      const tighter = placeTile(rule, id);
      if (!isReachable(tighter)) continue;
      const a = events.filter((e) => matches(rule, e)).length;
      const b = events.filter((e) => matches(tighter, e)).length;
      assert.ok(b <= a);
    }
  }
});

test('an empty rule matches every event', () => {
  const events = generateNight({ id: 'e', night: 0, n: 80, attacks: ['mix', 'mix'] }, 'empty');
  assert.ok(events.every((e) => matches(makeRule({}), e)));
});

test('direction: -> matches one way, <> both ways', () => {
  const inbound = { proto: 'tcp', src: '203.0.113.44', sport: 50000, dst: '10.0.1.10', dport: 6200, payload: 'KLP1', dsize: 4 };
  const outbound = { proto: 'tcp', src: '10.0.1.10', sport: 6200, dst: '203.0.113.44', dport: 50000, payload: 'KLP1', dsize: 4 };
  const oneWay = makeRule({ src: '$EXTERNAL_NET', dir: '->', dst: '$HOME_NET', proto: 'tcp', dport: '6200' });
  const bothWays = makeRule({ src: '$EXTERNAL_NET', dst: '$HOME_NET', proto: 'tcp', dport: '6200' });
  assert.ok(matches(oneWay, inbound));
  assert.ok(!matches(oneWay, outbound));
  assert.deepEqual(failedClauses(oneWay, outbound), ['dir']);
  assert.ok(matches(bothWays, inbound));
  assert.ok(matches(bothWays, outbound), '<> swaps addresses and ports together');
});

test('failedClauses names the clause that let an attack through', () => {
  const rule = makeRule({ proto: 'tcp', src: '$EXTERNAL_NET', dir: '->', dst: '$HOME_NET', dport: '6200', content: 'KLP1', dsize: '<64' });
  const e = { proto: 'tcp', src: '203.0.113.44', sport: 50000, dst: '10.0.1.10', dport: 4444, payload: 'KLP1 RUN id', dsize: 20 };
  assert.deepEqual(failedClauses(rule, e), ['dport']);
  assert.deepEqual(failedClauses(rule, { ...e, dport: 6200, dsize: 300 }), ['dsize']);
  assert.deepEqual(failedClauses(rule, { ...e, dport: 6200, payload: 'KLP2 RUN id' }), ['content']);
  assert.deepEqual(failedClauses(rule, { ...e, dport: 6200, src: '10.0.4.23' }), ['src']);
});

test('content is case-sensitive and decodes |hex|', () => {
  const r = makeRule({ content: 'uid=0|28|root|29|' });
  assert.ok(matches(r, { proto: 'tcp', src: '1.2.3.4', dst: '10.0.0.1', sport: 1, dport: 2, payload: 'x uid=0(root) y', dsize: 15 }));
  const k = makeRule({ content: 'KLP1' });
  assert.ok(!matches(k, { proto: 'tcp', src: '1.2.3.4', dst: '10.0.0.1', sport: 1, dport: 2, payload: 'klp1', dsize: 4 }));
});

test('ICMP has no ports, so port tiles are unreachable without tcp or udp', () => {
  assert.equal(isReachable(makeRule({ dport: '6200' })), false);
  assert.equal(isReachable(makeRule({ proto: 'udp', dport: '6200' })), true);
});
