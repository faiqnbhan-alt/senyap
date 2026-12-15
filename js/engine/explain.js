// Near misses: the one tile change that would have saved the night.
// Every candidate is replayed through the same engine with the simulated
// analyst, so the hint is derived, never written by hand.

import { SLOTS, TILES, placeTile, removeSlot, isReachable, sameClauses, matches } from './rule.js';
import { playNight } from './sim.js';

function alertedSet(rule, events) {
  const s = new Set();
  for (const e of events) if (matches(rule, e)) s.add(e.id);
  return s;
}

/**
 * events: tonight's events; rule: the rule that ran; tray: tile ids available.
 * Returns null, or { change, caught, lostAttacks, fpDelta, gain } where change is
 * { kind: 'remove', slot, value } or { kind: 'place', slot, value, replaced }.
 */
export function nearMiss(events, rule, tray, tools = new Set()) {
  const base = playNight(events, rule, { tools });
  const baseAlerts = alertedSet(rule, events);
  const cands = [];
  for (const slot of SLOTS) {
    // Removing the protocol would also drop a port tile: that is two changes, not one.
    if (slot === 'proto' && rule.dport != null) continue;
    if (rule[slot] != null) cands.push({ kind: 'remove', slot, value: rule[slot], rule: removeSlot(rule, slot) });
  }
  for (const id of tray) {
    const t = TILES[id];
    if (rule[t.slot] === t.value) continue;
    const r = placeTile(rule, id);
    if (!isReachable(r)) continue;
    cands.push({ kind: 'place', slot: t.slot, value: t.value, replaced: rule[t.slot], rule: r });
  }
  let best = null;
  for (const c of cands) {
    if (sameClauses(c.rule, rule)) continue;
    const changed = SLOTS.filter((s) => (c.rule[s] ?? null) !== (rule[s] ?? null));
    if (changed.length !== 1) continue;
    const res = playNight(events, c.rule, { tools });
    const gain = res.score - base.score;
    if (!best || gain > best.gain) best = { ...c, gain, res };
  }
  if (!best || best.gain < 60) return null;
  const now = alertedSet(best.rule, events);
  let caught = 0;
  let lostAttacks = 0;
  let fpDelta = 0;
  for (const e of events) {
    const a = baseAlerts.has(e.id);
    const b = now.has(e.id);
    if (e.malicious && !a && b) caught++;
    if (e.malicious && a && !b) lostAttacks++;
    if (!e.malicious) fpDelta += (b ? 1 : 0) - (a ? 1 : 0);
  }
  const { rule: _r, res: _res, ...change } = best;
  return { change, caught, lostAttacks, fpDelta, gain: best.gain };
}
