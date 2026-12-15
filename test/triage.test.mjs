import test from 'node:test';
import assert from 'node:assert/strict';
import { detect, buildTickets } from '../js/engine/detect.js';
import { Triage } from '../js/engine/triage.js';
import { resolveNight, SCORE } from '../js/engine/resolve.js';
import { campaignEvents, RULE_N1, RULE_HANDOVER } from '../js/engine/campaign.js';
import { makeRule } from '../js/engine/rule.js';
import { evidenceOf, sessionOf, BASE_COSTS } from '../js/engine/evidence.js';
import { playNight } from '../js/engine/sim.js';

function setup(seed, n, rule, tools = new Set()) {
  const events = campaignEvents(seed, n);
  const detection = detect(events, rule, tools);
  const triage = new Triage({ tickets: detection.tickets, eventsById: new Map(events.map((e) => [e.id, e])), tools });
  return { events, detection, triage };
}

test('evidence costs: session 2, transaction 4, host log 4, full packet capture 8', () => {
  assert.deepEqual(BASE_COSTS, { session: 2, transaction: 4, hostlog: 4, pcap: 8 });
  const { triage } = setup('cost', 1, RULE_N1);
  const t = triage.tickets[0].id;
  triage.buy(t, 'session');
  triage.buy(t, 'pcap');
  assert.equal(triage.minutesLeft, 50);
  assert.throws(() => triage.buy(t, 'session'), /cannot buy/);
});

test('Zeek halves session and transaction evidence only', () => {
  const { triage } = setup('zeek', 1, RULE_N1, new Set(['zeek']));
  assert.equal(triage.costOf('session'), 1);
  assert.equal(triage.costOf('transaction'), 2);
  assert.equal(triage.costOf('hostlog'), 4);
  assert.equal(triage.costOf('pcap'), 8);
});

test('a verdict needs evidence, and minutes cannot go below zero', () => {
  const { triage } = setup('need', 3, makeRule({ proto: 'tcp', dir: '->', dst: '$HOME_NET', content: 'KLP1' }));
  const ids = triage.tickets.map((t) => t.id);
  assert.throws(() => triage.decide(ids[0], 'close'), /cannot decide/);
  for (const id of ids) for (const type of ['pcap', 'transaction', 'session']) if (triage.canBuy(id, type)) triage.buy(id, type);
  assert.ok(triage.minutesLeft >= 0);
  assert.ok(triage.used <= 60);
});

test('session data never contains payload content', () => {
  for (const e of campaignEvents('sess', 3)) {
    const s = JSON.stringify(sessionOf(e));
    assert.ok(!s.includes('KLP'), 'no content in session data');
    assert.ok('id.orig_h' in sessionOf(e) && 'id.resp_p' in sessionOf(e) && 'proto' in sessionOf(e));
  }
});

test('full packet capture contains the payload bytes; hosts without an agent have no log', () => {
  const ev = campaignEvents('pcap', 2).find((e) => e.malicious);
  const p = evidenceOf(ev, 'pcap');
  assert.ok(p.hex.join('\n').includes('KLP1'.slice(0, 4)));
  const noAgent = { ...ev, dst: '10.0.4.50' };
  assert.equal(evidenceOf(noAgent, 'hostlog'), null);
});

test('syslog PRI = facility * 8 + severity on every host log line', () => {
  for (let n = 1; n <= 5; n++) {
    for (const e of campaignEvents('pri', n)) {
      const lines = evidenceOf(e, 'hostlog') || [];
      for (const l of lines) {
        const pri = Number(/^<(\d+)>/.exec(l)[1]);
        assert.ok(pri >= 0 && pri <= 191);
        assert.ok(pri % 8 >= 1 && pri % 8 <= 6, `severity in range: ${l}`);
      }
    }
  }
});

test('SIEM aggregation collapses same sid/source/destination; correlation links same source', () => {
  const a = (id, src, dst) => ({ id, eventId: id, origin: 'nids', sid: 1000001, src, dst, t: 0 });
  const alerts = [a('1', '10.0.5.9', '10.0.1.10'), a('2', '10.0.5.9', '10.0.1.10'), a('3', '10.0.5.9', '10.0.1.20'), a('4', '203.0.113.44', '10.0.1.10')];
  assert.equal(buildTickets(alerts).length, 4);
  const agg = buildTickets(alerts, new Set(['aggregation']));
  assert.equal(agg.length, 3);
  assert.equal(agg[0].alerts.length, 2);
  const cor = buildTickets(alerts, new Set(['correlation']));
  assert.deepEqual(cor[0].links, ['T2', 'T3']);
  assert.deepEqual(cor[3].links, []);
});

test('correlation shares evidence with linked tickets for free', () => {
  const rule = makeRule({ proto: 'tcp', dir: '->', dst: '$HOME_NET', content: 'KLP1' });
  const { triage } = setup('corr', 3, rule, new Set(['correlation']));
  const scan = triage.tickets.find((t) => t.alerts[0].src === '10.0.5.9');
  triage.buy(scan.id, 'session');
  assert.equal(triage.minutesLeft, 58);
  for (const id of scan.links) assert.ok(triage.canDecide(id));
});

test('Tier 2 takes one ticket per night at no cost and decides it correctly', () => {
  const { triage } = setup('t2', 1, RULE_N1, new Set(['tier2']));
  const t = triage.tickets[0];
  const v = triage.handToTier2(t.id);
  assert.equal(v, triage.isMalicious(t.id) ? 'escalate' : 'close');
  assert.equal(triage.minutesLeft, 60);
  assert.throws(() => triage.handToTier2(triage.tickets[1].id));
});

test('Wazuh turns the first missed attack on a host with an agent into a host alert', () => {
  for (let i = 0; i < 30; i++) {
    const events = campaignEvents(`wz-${i}`, 2);
    const plain = detect(events, RULE_HANDOVER);
    const withHids = detect(events, RULE_HANDOVER, new Set(['wazuh']));
    const missedOnAgent = events.filter((e) => e.malicious && !plain.nidsMatched.has(e.id));
    if (withHids.hidsEvent) {
      assert.equal(withHids.tickets.length, plain.tickets.length + 1);
      assert.ok(missedOnAgent.includes(withHids.hidsEvent));
    }
  }
});

test('score: +100 contained, -80 missed, -30 wrong escalation, +2 per minute left if anything was contained', () => {
  const { events, detection, triage } = setup('score', 1, RULE_N1);
  for (const t of triage.tickets) {
    triage.buy(t.id, 'session');
    triage.decide(t.id, 'escalate');
  }
  triage.end();
  const res = resolveNight({ events, rule: RULE_N1, detection, triage });
  const wrong = triage.tickets.filter((t) => !triage.isMalicious(t.id)).length;
  assert.equal(res.contained, 4);
  assert.equal(res.parts.contained, 4 * SCORE.contained);
  assert.equal(res.parts.wrongEscalations, wrong * SCORE.wrongEscalation);
  assert.equal(res.parts.minutes, res.minutesLeft * 2);
  assert.equal(res.score, 400 + wrong * -30 + res.minutesLeft * 2);
});

test('no minute bonus when nothing was contained', () => {
  const res = playNight(campaignEvents('none', 1), null);
  assert.equal(res.parts.minutes, 0);
  assert.equal(res.score, 4 * SCORE.missed);
});
