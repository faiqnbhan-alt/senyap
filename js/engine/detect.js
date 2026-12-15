// From events and a rule to the alert queue.
// The network rule (Snort) raises one alert per matching event.
// Tools change what reaches the analyst, never which events are malicious.

import { matches } from './rule.js';
import { CLASSTYPES } from './snort.js';
import { hostByIp } from './world.js';

/**
 * events: night events, rule: the player's rule, tools: Set of tool ids.
 * extra: { archive: [{ event, night }] } for retrospective alerts.
 * Returns { alerts, tickets, nidsMatched: Set, hidsEvent }.
 */
export function detect(events, rule, tools = new Set(), extra = {}) {
  const alerts = [];
  const nidsMatched = new Set();
  for (const e of events) {
    // rule === null means no network detector at all. ruleOf lets night 6
    // use the rule that was in force when each event happened.
    const r = extra.ruleOf ? extra.ruleOf(e) : rule;
    if (r && matches(r, e)) {
      nidsMatched.add(e.id);
      alerts.push(alertFor(e, r, 'nids'));
    }
  }
  // Wazuh agent (HIDS): once per night, the first attack the network rule
  // missed on a host with an agent raises a host alert instead.
  let hidsEvent = null;
  if (tools.has('wazuh')) {
    hidsEvent = events.find((e) => e.malicious && !nidsMatched.has(e.id) && hostByIp(e.dst)?.agent) || null;
    if (hidsEvent) alerts.push(alertFor(hidsEvent, rule, 'hids'));
  }
  for (const { event, night } of extra.archive || []) {
    const a = alertFor(event, rule, 'archive');
    a.archiveNight = night;
    alerts.push(a);
  }
  alerts.sort((a, b) => (a.origin === 'archive') - (b.origin === 'archive') || a.t - b.t);
  const tickets = buildTickets(alerts, tools);
  return { alerts, tickets, nidsMatched, hidsEvent };
}

/** The host agent describes what it saw on the host, which depends on the attack. */
function hidsMessage(e) {
  if (e.story?.big) return 'Wazuh: new root-owned file in /tmp, not from a package';
  if (e.proto === 'udp') return 'Wazuh: process from /tmp received network traffic';
  return 'Wazuh: process from /tmp accepted a network connection';
}

export function alertFor(e, rule, origin) {
  const hids = origin === 'hids';
  return {
    id: `${origin}:${e.id}`,
    eventId: e.id,
    origin,
    t: e.t,
    clock: e.clock,
    sid: hids ? 'wazuh-100512' : rule.sid,
    msg: hids ? hidsMessage(e) : rule.msg,
    classtype: hids ? 'trojan-activity' : rule.classtype,
    priority: CLASSTYPES[hids ? 'trojan-activity' : rule.classtype] || 3,
    proto: e.proto,
    src: e.src,
    sport: e.sport,
    dst: e.dst,
    dport: e.dport,
  };
}

/**
 * Tickets are what the queue shows. Without SIEM aggregation each alert is
 * one ticket. With aggregation, alerts with the same sid, source and
 * destination collapse into one ticket with a count.
 * With SIEM correlation, tickets that share a source address are linked.
 */
export function buildTickets(alerts, tools = new Set()) {
  const tickets = [];
  const byKey = new Map();
  for (const a of alerts) {
    const key = `${a.origin}|${a.sid}|${a.src}|${a.dst}`;
    if (tools.has('aggregation') && a.origin !== 'hids' && byKey.has(key)) {
      byKey.get(key).alerts.push(a);
      continue;
    }
    const t = { id: `T${tickets.length + 1}`, alerts: [a], links: [] };
    tickets.push(t);
    byKey.set(key, t);
  }
  if (tools.has('correlation')) {
    for (const t of tickets) {
      t.links = tickets.filter((o) => o !== t && o.alerts[0].src === t.alerts[0].src).map((o) => o.id);
    }
  }
  return tickets;
}

/** Baseline (statistical data): mark tickets whose size is far outside the normal range. */
export function baselineFrom(events) {
  const xs = events.map((e) => Math.log(Math.max(1, e.dsize)));
  const n = xs.length;
  const mean = xs.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, n - 1));
  return { mean, sd, n };
}

export function baselineZ(base, e) {
  if (!base || base.sd === 0) return 0;
  return (Math.log(Math.max(1, e.dsize)) - base.mean) / base.sd;
}

export const BASELINE_Z = 2;
