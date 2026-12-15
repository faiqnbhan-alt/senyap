// Dawn: what really happened. Every value here is derived from the events,
// the rule and the analyst's verdicts. Nothing is scripted.

import { classify, emptyMatrix } from './classify.js';
import { explainMatch } from './rule.js';
import { hostByIp } from './world.js';

export const SCORE = {
  contained: 100, // attack contained because the analyst escalated it
  missed: -80, // attack that got through: no alert, closed by mistake, or never opened
  wrongEscalation: -30, // harmless ticket escalated
  perMinute: 2, // minutes left over, only if at least one attack was contained
  lateContained: 25, // archive attack found by retrospective analysis and escalated (the damage was already done)
};

/** What the attribute that a failed clause looked at actually was. */
export function actualValue(slot, e, reversed = false) {
  switch (slot) {
    case 'proto': return e.proto;
    case 'src': return reversed ? e.dst : e.src;
    case 'dst': return reversed ? e.src : e.dst;
    case 'dport': return reversed ? e.sport : e.dport;
    case 'dir': return `${e.src} -> ${e.dst}`;
    case 'content': return e.magic || null;
    case 'dsize': return e.dsize;
    default: return null;
  }
}

/** Which clauses let an event through, with what they required and what the event had. */
export function reasonsFor(rule, e) {
  if (!rule) return [];
  const { failed, reversed } = explainMatch(rule, e);
  // 'dir' already explains the swap; header fields are then read the way the rule watches.
  return failed.map((slot) => ({ slot, required: rule[slot], actual: actualValue(slot, e, reversed), reversed: reversed && slot !== 'dir' && slot !== 'proto' && slot !== 'content' && slot !== 'dsize' }));
}

/**
 * night: { events, rule, detection (from detect), triage (Triage) }
 * Returns rows (one per event), the matrix, score parts and totals.
 */
export function resolveNight({ events, rule, detection, triage, ruleOf = null }) {
  const ticketOfEvent = new Map();
  for (const t of triage.tickets) for (const a of t.alerts) if (a.origin !== 'archive') ticketOfEvent.set(a.eventId, t.id);

  const rows = [];
  const matrix = emptyMatrix();
  let contained = 0;
  let missed = 0;
  for (const e of events) {
    const tid = ticketOfEvent.get(e.id) || null;
    const alerted = tid !== null;
    const cls = classify(alerted, e.malicious);
    matrix[cls]++;
    const verdict = tid ? triage.verdictOf(tid) : null;
    const by = tid ? triage.handledBy.get(tid) || null : null;
    const isContained = e.malicious && verdict === 'escalate';
    if (e.malicious) {
      if (isContained) contained++;
      else missed++;
    }
    let handling = null;
    if (cls === 'TP') handling = verdict === 'escalate' ? 'contained' : verdict === 'close' ? 'closedByMistake' : 'neverOpened';
    if (cls === 'FP') {
      // A harmless alert that shared an aggregated ticket with an attack was escalated rightly, as part of that ticket.
      if (verdict === 'escalate') handling = triage.isMalicious(tid) ? 'escalatedWithAttack' : 'escalatedByMistake';
      else handling = verdict === 'close' ? 'closed' : 'unopened';
    }
    rows.push({
      event: e,
      ticketId: tid,
      alerted,
      cls,
      verdict,
      by,
      handling,
      contained: isContained,
      viaHids: detection.hidsEvent?.id === e.id,
      reasons: cls === 'FN' || (cls === 'TP' && detection.hidsEvent?.id === e.id) ? reasonsFor(ruleOf ? ruleOf(e) : rule, e) : [],
      host: hostByIp(e.dst) && hostByIp(e.dst).role !== 'scanner' ? hostByIp(e.dst) : hostByIp(e.src),
    });
  }

  let wrongEscalations = 0;
  let lateContained = 0;
  let archiveWrong = 0;
  const archive = [];
  for (const t of triage.tickets) {
    const v = triage.verdictOf(t.id);
    const mal = triage.isMalicious(t.id);
    const isArchive = t.alerts[0].origin === 'archive';
    if (isArchive) {
      for (const a of t.alerts) archive.push({ alert: a, event: triage.eventsById.get(a.eventId), verdict: v });
      if (v === 'escalate' && mal) lateContained++;
      if (v === 'escalate' && !mal) archiveWrong++;
    } else if (v === 'escalate' && !mal) {
      wrongEscalations++;
    }
  }

  const minutesLeft = triage.minutesLeft;
  const anyContained = contained + lateContained > 0;
  const parts = {
    contained: contained * SCORE.contained,
    missed: missed * SCORE.missed,
    wrongEscalations: (wrongEscalations + archiveWrong) * SCORE.wrongEscalation,
    lateContained: lateContained * SCORE.lateContained,
    minutes: anyContained ? minutesLeft * SCORE.perMinute : 0,
  };
  const score = Object.values(parts).reduce((s, x) => s + x, 0);
  return {
    rows,
    matrix,
    attacks: contained + missed,
    contained,
    missed,
    wrongEscalations: wrongEscalations + archiveWrong,
    lateContained,
    archive,
    minutesLeft,
    minutesOnFalsePositives: triage.minutesOnFalsePositives,
    parts,
    score,
  };
}
