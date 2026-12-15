// Regression tests for findings from the concept review.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRule } from '../js/engine/rule.js';
import { reasonsFor } from '../js/engine/resolve.js';
import { hostLogOf, sessionOf, pcapOf, momentOf, transactionOf } from '../js/engine/evidence.js';
import { campaignEvents, endlessEvents, dailyEvents, prehistoryEvents, RULE_N1 } from '../js/engine/campaign.js';
import { playNight } from '../js/engine/sim.js';
import { detect } from '../js/engine/detect.js';
import { Triage } from '../js/engine/triage.js';
import { resolveNight } from '../js/engine/resolve.js';
import en from '../content/en.js';
import ms from '../content/ms.js';

test('"what let it through" quotes the fields the rule actually checked (<> read the other way)', () => {
  const rule = makeRule({ proto: 'tcp', src: '$HOME_NET', dst: '$EXTERNAL_NET', dport: '6200' });
  const e = { proto: 'tcp', src: '203.0.113.44', sport: 51234, dst: '10.0.1.10', dport: 6200, payload: 'KLP1 RUN id', dsize: 20 };
  const [r] = reasonsFor(rule, e);
  assert.equal(r.slot, 'dport');
  assert.equal(r.actual, 51234, 'never "required 6200, used 6200"');
  assert.equal(r.reversed, true);
  assert.notEqual(String(r.actual), r.required);
});

test('every FN reason names a value different from what the rule required', () => {
  for (let i = 0; i < 40; i++) {
    for (const n of [2, 3, 4, 5]) {
      for (const e of campaignEvents(`fnr-${i}`, n)) {
        if (!e.malicious) continue;
        for (const r of reasonsFor(makeRule({ proto: 'tcp', src: '$HOME_NET', dst: '$EXTERNAL_NET', dport: '6200', dsize: '<64', content: 'KLP1' }), e)) {
          if (r.slot === 'dport') assert.notEqual(String(r.actual), r.required);
        }
      }
    }
  }
});

test('syslog dates are real calendar dates in every mode, and roll over after midnight', () => {
  const nights = [...[1, 2, 3, 4, 5].map((n) => campaignEvents('dates', n)), endlessEvents('dates', 7), dailyEvents('2026-12-16'), ...prehistoryEvents('dates').map((p) => p.events)];
  for (const events of nights) {
    for (const e of events) {
      for (const line of hostLogOf(e) || []) {
        const m = /^<\d+>(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) ([ \d]\d) (\d\d):(\d\d):(\d\d) /.exec(line);
        assert.ok(m, line);
        assert.ok(Number(m[2]) >= 1 && Number(m[2]) <= 31, line);
      }
    }
  }
  const late = { night: 1, id: 'x', sport: 1, t: 0.9, dsize: 1 };
  const early = { ...late, t: 0.1 };
  assert.equal(momentOf(late).day, momentOf(early).day + 1, 'events after midnight belong to the next day');
});

test('session, capture and alert share one clock; Zeek ts is epoch seconds', () => {
  for (const e of campaignEvents('clock', 3)) {
    const s = sessionOf(e);
    assert.match(s.ts, /^\d{10}\.\d{6}$/);
    assert.equal(pcapOf(e).line.slice(0, 8), momentOf(e).hms);
  }
});

test('the ticket clock and every evidence time agree to the minute; the daily shift logs its real date', () => {
  for (const n of [1, 2, 3, 4, 5]) {
    for (const e of campaignEvents('minute', n)) {
      assert.equal(momentOf(e).hms.slice(0, 5), e.clock, `${e.id}`);
      assert.equal(pcapOf(e).line.slice(0, 5), e.clock);
    }
  }
  const d = dailyEvents('2026-12-16');
  const early = d.find((e) => e.t < 0.2);
  const log = (hostLogOf(early) || ['<30>Dec 16 '])[0];
  assert.match(log, /Dec 16 /);
});

test('Zeek service comes from the protocol, not the port; SSH usernames are never in transaction data', () => {
  for (const e of campaignEvents('svc', 3)) {
    const s = sessionOf(e);
    if (e.kind === 'kelip' || e.kind === 'scan' || e.kind === 'x11') assert.equal(s.service, '-');
    if (e.kind === 'backup') assert.ok(!transactionOf(e).some((l) => /user/i.test(l.text)));
  }
});

test('an unopened false positive is never labelled a true positive', () => {
  const events = campaignEvents('unopened', 1);
  const detection = detect(events, RULE_N1);
  const triage = new Triage({ tickets: detection.tickets, eventsById: new Map(events.map((e) => [e.id, e])) });
  triage.end();
  const res = resolveNight({ events, rule: RULE_N1, detection, triage });
  for (const r of res.rows) {
    if (r.cls === 'FP') assert.equal(r.handling, 'unopened');
    if (r.cls === 'TP') assert.equal(r.handling, 'neverOpened');
  }
  assert.ok(!/true positive/i.test(en.dawn.handling.unopened));
});

test('the Malay content has every key the English content has', () => {
  const missing = [];
  const walk = (a, b, path) => {
    for (const k of Object.keys(a)) {
      if (!(k in b)) missing.push(`${path}${k}`);
      else if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) walk(a[k], b[k], `${path}${k}.`);
      else if (Array.isArray(a[k])) assert.equal(a[k].length, b[k].length, `${path}${k} length`);
    }
  };
  walk(en, ms, '');
  assert.deepEqual(missing, []);
  for (let i = 0; i < en.check.pre.length; i++) {
    assert.equal(ms.check.pre[i].correct, en.check.pre[i].correct);
    assert.equal(ms.check.post[i].correct, en.check.post[i].correct);
  }
});

test('playing still works after the review fixes', () => {
  const res = playNight(campaignEvents('after', 2), RULE_N1);
  assert.equal(res.matrix.FN, 0);
});
