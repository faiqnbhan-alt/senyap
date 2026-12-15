import test from 'node:test';
import assert from 'node:assert/strict';
import { classify, matrixOf, falsePositiveRate, shareOfAlertsReal, shareOfAttacksAlerted } from '../js/engine/classify.js';
import { makeRule } from '../js/engine/rule.js';
import { detect } from '../js/engine/detect.js';
import { Triage } from '../js/engine/triage.js';
import { resolveNight } from '../js/engine/resolve.js';

test('truth table: class depends only on (alert fired, incident)', () => {
  assert.equal(classify(true, true), 'TP');
  assert.equal(classify(true, false), 'FP');
  assert.equal(classify(false, true), 'FN');
  assert.equal(classify(false, false), 'TN');
});

test('TP and FP only ever describe an alert; TN and FN only its absence', () => {
  for (const alerted of [true, false]) {
    for (const malicious of [true, false]) {
      const c = classify(alerted, malicious);
      assert.equal(['TP', 'FP'].includes(c), alerted);
      assert.equal(['TN', 'FN'].includes(c), !alerted);
    }
  }
});

test('rule 8: FPR = FP/(FP+TN) and share real = TP/(TP+FP), never swapped', () => {
  const m = { TP: 3, FP: 9, FN: 1, TN: 87 };
  assert.equal(falsePositiveRate(m), 9 / 96);
  assert.equal(shareOfAlertsReal(m), 3 / 12);
  assert.equal(shareOfAttacksAlerted(m), 3 / 4);
  assert.notEqual(falsePositiveRate(m), shareOfAlertsReal(m));
  assert.equal(falsePositiveRate({ TP: 1, FP: 0, FN: 0, TN: 0 }), null);
  assert.equal(shareOfAlertsReal({ TP: 0, FP: 0, FN: 2, TN: 5 }), null);
});

test('rule 8: tripling benign traffic keeps FPR and lowers the share of real alerts', () => {
  const normal = { TP: 5, FP: 4, FN: 0, TN: 46 };
  const payday = { TP: 5, FP: 12, FN: 0, TN: 138 };
  assert.equal(falsePositiveRate(normal), falsePositiveRate(payday));
  assert.ok(shareOfAlertsReal(payday) < shareOfAlertsReal(normal));
});

const ATTACK = { id: 'a', t: 0.1, clock: '23:00', night: 1, kind: 'kelip', proto: 'tcp', src: '203.0.113.44', sport: 50000, dst: '10.0.1.10', dport: 6200, payload: 'KLP1 RUN id', dsize: 20, malicious: true, magic: 'KLP1', initiator: 'src', story: { key: 'kelip', op: 'RUN id', reply: 'x', magic: 'KLP1', host: 'web', inside: false, big: false } };
const BENIGN = { id: 'b', t: 0.2, clock: '23:40', night: 1, kind: 'invoice', proto: 'tcp', src: '198.51.100.20', sport: 80, dst: '10.0.3.12', dport: 51000, payload: 'Order lamp post KLP1-220', dsize: 1200, malicious: false, magic: null, initiator: 'dst', story: { key: 'invoice', part: 'KLP1-220', host: 'payroll', site: 'lamps.example' } };
const QUIET = { ...BENIGN, id: 'c', payload: 'hello', story: { key: 'web', site: 'news.example', host: 'payroll', title: 't' }, kind: 'web' };
const MISSED = { ...ATTACK, id: 'd', payload: 'KLP2 RUN id', magic: 'KLP2' };
const RULE = makeRule({ proto: 'tcp', src: '$EXTERNAL_NET', dir: '->', dst: '$HOME_NET', content: 'KLP1' });

function night(verdicts) {
  const events = [ATTACK, BENIGN, QUIET, MISSED];
  const detection = detect(events, RULE);
  const triage = new Triage({ tickets: detection.tickets, eventsById: new Map(events.map((e) => [e.id, e])) });
  for (const t of triage.tickets) {
    const v = verdicts[t.alerts[0].eventId];
    if (v) {
      triage.buy(t.id, 'session');
      triage.decide(t.id, v);
    }
  }
  triage.end();
  return resolveNight({ events, rule: RULE, detection, triage });
}

test('rule 3: a true positive closed by mistake is still a true positive', () => {
  const res = night({ a: 'close', b: 'close' });
  const row = res.rows.find((r) => r.event.id === 'a');
  assert.equal(row.cls, 'TP');
  assert.equal(row.handling, 'closedByMistake');
  assert.equal(row.contained, false);
  assert.equal(res.matrix.TP, 1);
  assert.equal(res.matrix.FN, 1, 'only the attack with no alert is a false negative');
  assert.equal(res.missed, 2, 'both the closed TP and the FN got through');
});

test('rule 3: unopened true positives stay TP, never FN', () => {
  const res = night({});
  const row = res.rows.find((r) => r.event.id === 'a');
  assert.equal(row.cls, 'TP');
  assert.equal(row.handling, 'neverOpened');
});

test('rule 4: a benign trigger that matched the rule is a false positive', () => {
  const res = night({ a: 'escalate', b: 'close' });
  const row = res.rows.find((r) => r.event.id === 'b');
  assert.equal(row.cls, 'FP');
  assert.equal(row.handling, 'closed');
});

test('rule 5: an attack is contained only when the analyst escalates it', () => {
  const closed = night({ a: 'close' });
  assert.equal(closed.contained, 0);
  const escalated = night({ a: 'escalate' });
  assert.equal(escalated.contained, 1);
});

test('matrixOf counts each event once', () => {
  const events = [ATTACK, BENIGN, QUIET, MISSED];
  const m = matrixOf(events, new Set(['a', 'b']));
  assert.deepEqual(m, { TP: 1, FP: 1, FN: 1, TN: 1 });
});
