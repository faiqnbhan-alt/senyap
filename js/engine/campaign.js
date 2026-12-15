// The six-night campaign, endless nights, the daily shift and the tools.
// Each night is a spec for the event generator plus a starting rule.
// Specs set the scenario (who attacks, how much traffic); the rule and the
// analyst decide the result.

import { Rng, hashString } from './rng.js';
import { generateNight, makeAttack, NORMAL_MIX, sampleAttackOpts, BENIGN_KINDS } from './events.js';
import { makeRule, TILES, SLOTS, failedClauses, clauseShare, cloneRule } from './rule.js';

export const RULE_N1 = makeRule({ proto: 'tcp', src: '$EXTERNAL_NET', dir: '->', dst: '$HOME_NET', content: 'KLP1' }, { rev: 1 });
export const RULE_HANDOVER = makeRule({ proto: 'tcp', src: '$EXTERNAL_NET', dir: '->', dst: '$HOME_NET', dport: '6200', content: 'KLP1', dsize: '<64' }, { rev: 2 });

/** An ordinary night: 40 events, 5 attacks. */
export const NORMAL_SPEC = { n: 40, attacks: ['mix', 'mix', 'mix', 'mix', 'mix'], mix: NORMAL_MIX };
/** Payday: same attackers, same number of attacks, three times the normal traffic. */
export const PAYDAY_SPEC = { n: 120, attacks: ['mix', 'mix', 'mix', 'mix', 'mix'], mix: NORMAL_MIX };

const INSIDE = { magic: 'KLP1', port: '6200', big: false, inside: true };

export const CAMPAIGN = [
  {
    n: 1, key: 'n1', locked: true, start: 'n1',
    spec: { n: 24, attacks: ['std', 'std', 'std', 'std'], forced: ['invoice', 'report'], exclude: ['sandbox'] },
    trayAdd: [],
  },
  {
    n: 2, key: 'n2', locked: true, start: 'handover',
    spec: { n: 24, attacks: ['std', 'port', 'size', 'range'], exclude: ['sandbox'] },
    trayAdd: [],
  },
  {
    n: 3, key: 'n3', locked: false, start: 'carry',
    spec: { n: 40, attacks: ['std', 'mix', 'mix', { opts: INSIDE, t: 0.55 }, { opts: INSIDE, t: 0.93 }], mix: NORMAL_MIX, scanner: 12, scannerWindow: [0.04, 0.42] },
    trayAdd: ['proto:udp', 'src:home', 'dst:ext', 'dport:range', 'dport:4444', 'dsize:lt200', 'dsize:gt400'],
  },
  {
    n: 4, key: 'n4', locked: false, start: 'carry',
    spec: PAYDAY_SPEC,
    trayAdd: ['src:notscanner'],
  },
  {
    n: 5, key: 'n5', locked: false, start: 'carry', archive: true,
    spec: { n: 40, attacks: ['mix', 'mix', 'mix', 'mix', 'mix'], mix: { ...NORMAL_MIX, klp2: 0.6 } },
    trayAdd: ['content:klp2', 'content:klp'],
  },
  {
    n: 6, key: 'n6', locked: false, start: 'carry', waves: 3,
    spec: { n: 42, waves: 3, mix: { ...NORMAL_MIX, klp2: 0.3 } },
    trayAdd: ['dport:high'],
  },
];

export function nightDef(n) {
  return CAMPAIGN[n - 1];
}

export function nightSeed(runSeed, label) {
  return `${runSeed}:${label}`;
}

/** Tiles in the tray for campaign night n (cumulative), plus PulledPork grants. */
export function trayFor(n, granted = []) {
  const ids = new Set(['proto:tcp', 'src:ext', 'dir:to', 'dst:home', 'dport:6200', 'content:klp1', 'dsize:lt64']);
  for (const d of CAMPAIGN.slice(0, n)) for (const t of d.trayAdd) ids.add(t);
  for (const t of granted) ids.add(t);
  return Object.keys(TILES).filter((id) => ids.has(id));
}

/** PulledPork: the next tile not yet in the tray. */
export const PULLEDPORK_ORDER = ['src:notscanner', 'content:klp', 'content:klp2', 'dport:range', 'dsize:lt200', 'dport:high', 'dport:4444', 'proto:udp', 'src:home', 'dsize:gt400', 'dst:ext'];
export function pulledPorkGrant(n, granted) {
  const have = new Set(trayFor(n, granted));
  return PULLEDPORK_ORDER.find((t) => !have.has(t)) || null;
}

// ---------------------------------------------------------------- tools

export const TOOLS = ['zeek', 'wazuh', 'aggregation', 'correlation', 'pulledpork', 'baseline', 'archive', 'tier2'];

/** Three tools the player does not have yet, the same for the same seed. */
export function toolOffers(runSeed, after, owned = []) {
  const rng = new Rng(`${runSeed}:offers:${after}`);
  const pool = TOOLS.filter((t) => !owned.includes(t));
  return rng.shuffle(pool).slice(0, Math.min(3, pool.length));
}

// ---------------------------------------------------------------- archive

/** The previous shift's nights, before the player started. Their rule was the handover rule. */
export const PREHISTORY = [1, 2, 3, 4].map((i) => ({
  label: `p${i}`,
  spec: { id: `p${i}`, night: -5 + i, n: 40, attacks: ['mix', 'mix', 'mix', 'mix'], mix: { ...NORMAL_MIX, klp2: 0.5 } },
  rule: RULE_HANDOVER,
}));

export function prehistoryEvents(runSeed) {
  return PREHISTORY.map((p) => ({ label: p.label, events: generateNight(p.spec, nightSeed(runSeed, p.label)), rule: p.rule }));
}

/**
 * Retrospective security analysis: run a rule over archived nights.
 * past: [{ label, events, rule (the rule that ran that night) }]
 * Returns per night the new matches (events the rule matches that raised no
 * alert at the time) and how many old alerts it raises again.
 */
export function replayArchive(rule, past) {
  return past.map(({ label, events, rule: original }) => {
    const found = [];
    let again = 0;
    for (const e of events) {
      const now = failedClauses(rule, e).length === 0;
      const then = failedClauses(original, e).length === 0;
      if (now && !then) found.push(e);
      if (now && then) again++;
    }
    return { label, found, again };
  });
}

// ---------------------------------------------------------------- campaign events

/** Events for a campaign night. Night 6 needs the rules in force before each wave. */
export function campaignEvents(runSeed, n, waveRules = []) {
  const d = nightDef(n);
  const seed = nightSeed(runSeed, `n${n}`);
  if (!d.waves) return generateNight({ id: `n${n}`, night: n, ...d.spec }, seed);
  return night6Events(seed, d.spec, waveRules, n);
}

// ---------------------------------------------------------------- night 6

/** Clauses an attacker can change without stopping being an attack. */
export const EVADABLE = ['content', 'dport', 'dsize', 'src', 'proto'];

function sampleOf(opts) {
  return makeAttack(new Rng('sample'), opts);
}

/** Change one attribute so the attack no longer satisfies that clause. */
export function evade(opts, slot, rule) {
  const o = { ...opts };
  switch (slot) {
    case 'content':
      o.magic = 'KXP3';
      break;
    case 'dport': {
      const candidates = [6200, 4444, 8081, 7000, 6201, 443];
      o.port = candidates.find((p) => failedClauses({ ...rule, proto: rule.proto }, { ...sampleOf({ ...o, port: p }) }).includes('dport')) ?? 8081;
      break;
    }
    case 'dsize':
      o.big = rule.dsize.startsWith('<');
      break;
    case 'src':
      if (rule.src === '$EXTERNAL_NET') o.inside = true;
      else if (rule.src === '$HOME_NET') o.inside = false;
      else return null; // !10.0.5.9: the attacker cannot become the scanner
      break;
    case 'proto':
      o.proto = rule.proto === 'tcp' ? 'udp' : 'tcp';
      break;
    default:
      return null;
  }
  return o;
}

/**
 * The attacker reads the rule and changes the attribute its most specific
 * clause depends on. Specificity is the share of reference traffic that
 * satisfies the clause alone: the smaller, the more specific.
 */
export function mostSpecificEvadable(rule, opts, reference) {
  const sample = sampleOf(opts);
  const failing = new Set(failedClauses(rule, sample));
  const cands = EVADABLE.filter((s) => rule[s] != null && !failing.has(s) && evade(opts, s, rule) !== null);
  if (cands.length === 0) return null;
  cands.sort((a, b) => clauseShare(rule, a, reference) - clauseShare(rule, b, reference) || EVADABLE.indexOf(a) - EVADABLE.indexOf(b));
  return cands[0];
}

export function night6Plan(seed, waveRules, reference) {
  const rng = new Rng(`${seed}:plan`);
  let opts = { magic: 'KLP1', port: '6200', big: false, inside: false, proto: 'tcp' };
  const plan = [{ wave: 1, opts: { ...opts }, changed: null }];
  for (let w = 2; w <= 3; w++) {
    const rule = waveRules[w - 2];
    if (!rule) break;
    const slot = mostSpecificEvadable(rule, opts, reference);
    if (slot) opts = evade(opts, slot, rule);
    plan.push({ wave: w, opts: { ...opts }, changed: slot });
  }
  void rng;
  return plan;
}

/** Reference traffic for specificity: an ordinary night with this seed. */
export function referenceTraffic(seed) {
  return generateNight({ id: 'ref', night: 0, ...NORMAL_SPEC }, `${seed}:reference`);
}

function night6Events(seed, spec, waveRules, n) {
  const reference = referenceTraffic(seed);
  const plan = night6Plan(seed, waveRules, reference);
  // Always lay out all three waves so event times and ids never shift;
  // waves the attacker has not planned yet are filtered out below.
  const attacks = [];
  for (let w = 1; w <= 3; w++) {
    const p = plan[Math.min(w, plan.length) - 1];
    attacks.push({ opts: p.opts, wave: w }, { opts: p.opts, wave: w });
  }
  const events = generateNight({ id: `n${n}`, night: n, ...spec, attacks }, seed);
  // Only waves the attacker has already planned are real; later waves are hidden until planned.
  const known = plan.length;
  return events.filter((e) => e.wave <= known).map((e) => ({ ...e, plan: plan[e.wave - 1] }));
}

// ---------------------------------------------------------------- endless and daily

export function endlessSpec(level, seed) {
  const rng = new Rng(`${seed}:endless:${level}`);
  const payday = level > 2 && rng.chance(0.2);
  const n = Math.min(140, (40 + 8 * (level - 1)) * (payday ? 2 : 1));
  const attacks = Math.min(10, 4 + Math.ceil(level / 2));
  const mix = {
    klp2: Math.min(0.5, 0.05 + 0.05 * level),
    range: 0.15,
    out: Math.min(0.45, 0.22 + 0.03 * level),
    big: Math.min(0.45, 0.28 + 0.02 * level),
    inside: Math.min(0.3, 0.05 * (level - 1)),
  };
  const scanner = level > 1 && rng.chance(0.3) ? rng.int(6, 12) : 0;
  return { n, attacks: Array(attacks).fill('mix'), mix, scanner, payday };
}

export const INTEGRITY = { start: 100, perMissed: 10, perWrongEscalation: 3 };

export function endlessEvents(seed, level) {
  const spec = endlessSpec(level, seed);
  return generateNight({ id: `e${level}`, night: 100 + level, ...spec }, `${seed}:e${level}`);
}

export function dailySeed(dateStr) {
  return `daily-${dateStr}`;
}

export function dailyEvents(dateStr) {
  const seed = dailySeed(dateStr);
  const spec = endlessSpec(3, seed);
  // Logs carry the real calendar date of the shift (the evening of dateStr).
  return generateNight({ id: 'd', night: 50, ...spec }, seed).map((e) => ({ ...e, date: dateStr }));
}

/** Four symbols plus counts, spoiler-free: no times, hosts, ports or clauses. */
export function dailyShareLine(dateStr, matrix, score) {
  return `SENYAP ${dateStr}  ■${matrix.TP} □${matrix.FP} ●${matrix.FN} ○${matrix.TN}  ${score >= 0 ? '+' : ''}${score}`;
}

export function newRunSeed(now = Date.now()) {
  return `run-${hashString(String(now)).toString(36)}`;
}

export { SLOTS, cloneRule, sampleAttackOpts, BENIGN_KINDS };
