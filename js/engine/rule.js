// Detection rules built from clause tiles. Every placed tile is one clause,
// and all clauses must match for the rule to fire (they are joined by AND).
// An empty slot prints as Snort's loosest value: ip, any, or <>.

import { matchAddress, matchPort, matchDsize, SCANNER_IP } from './net.js';
import { decodeContent, serialize } from './snort.js';

export const SLOTS = ['proto', 'src', 'dir', 'dst', 'dport', 'content', 'dsize'];

/** Every tile in the game. id -> { slot, value }. */
export const TILES = {
  'proto:tcp': { slot: 'proto', value: 'tcp' },
  'proto:udp': { slot: 'proto', value: 'udp' },
  'src:ext': { slot: 'src', value: '$EXTERNAL_NET' },
  'src:home': { slot: 'src', value: '$HOME_NET' },
  'src:notscanner': { slot: 'src', value: `!${SCANNER_IP}` },
  'dir:to': { slot: 'dir', value: '->' },
  'dst:home': { slot: 'dst', value: '$HOME_NET' },
  'dst:ext': { slot: 'dst', value: '$EXTERNAL_NET' },
  'dport:6200': { slot: 'dport', value: '6200' },
  'dport:range': { slot: 'dport', value: '6000:6300' },
  'dport:4444': { slot: 'dport', value: '4444' },
  'dport:high': { slot: 'dport', value: '1024:' },
  'content:klp1': { slot: 'content', value: 'KLP1' },
  'content:klp2': { slot: 'content', value: 'KLP2' },
  'content:klp': { slot: 'content', value: 'KLP' },
  'dsize:lt64': { slot: 'dsize', value: '<64' },
  'dsize:lt200': { slot: 'dsize', value: '<200' },
  'dsize:gt400': { slot: 'dsize', value: '>400' },
};

export function tileFor(slot, value) {
  for (const [id, t] of Object.entries(TILES)) if (t.slot === slot && t.value === value) return id;
  return null;
}

/** A rule object. Slots hold a tile value or null. */
export function makeRule(slots = {}, meta = {}) {
  const r = {
    action: 'alert',
    proto: null,
    src: null,
    dir: null,
    dst: null,
    dport: null,
    content: null,
    dsize: null,
    msg: meta.msg || 'LOCAL Kelip backdoor command',
    classtype: meta.classtype || 'trojan-activity',
    sid: meta.sid || 1000001,
    rev: meta.rev || 1,
  };
  for (const s of SLOTS) if (slots[s] != null) r[s] = slots[s];
  return r;
}

export function cloneRule(rule) {
  return { ...rule };
}

export function sameClauses(a, b) {
  return SLOTS.every((s) => (a[s] ?? null) === (b[s] ?? null));
}

/** The clauses (non-empty slots) of a rule. */
export function clausesOf(rule) {
  return SLOTS.filter((s) => rule[s] != null);
}

/** Ports exist only for tcp and udp. A port tile without one of them is unreachable. */
export function isReachable(rule) {
  if (rule.dport != null && rule.proto !== 'tcp' && rule.proto !== 'udp') return false;
  for (const s of SLOTS) {
    if (rule[s] != null && !tileFor(s, rule[s])) return false;
  }
  return true;
}

/** Place a tile; returns a new rule. Removing the protocol also removes a port tile. */
export function placeTile(rule, tileId) {
  const t = TILES[tileId];
  if (!t) throw new Error(`unknown tile ${tileId}`);
  const r = cloneRule(rule);
  r[t.slot] = t.value;
  return r;
}

export function removeSlot(rule, slot) {
  const r = cloneRule(rule);
  r[slot] = null;
  if (slot === 'proto') r.dport = null;
  return r;
}

export function toSnort(rule) {
  return serialize(rule);
}

const contentCache = new Map();
function decoded(content) {
  if (!contentCache.has(content)) contentCache.set(content, decodeContent(content));
  return contentCache.get(content);
}

/**
 * Which clauses fail for this event.
 * Returns [] when the rule matches. For a non-match the list names the
 * clauses that let the event through (used for dawn explanations).
 * With dir null (<>) the header may match in either orientation.
 */
export function failedClauses(rule, e) {
  return explainMatch(rule, e).failed;
}

/**
 * failed: clauses that fail. reversed: true when the header was judged in the
 * swapped orientation (the event's dst/sport stand in the rule's src/dport
 * positions), so explanations must quote those fields.
 */
export function explainMatch(rule, e) {
  const opts = [];
  if (rule.proto && e.proto !== rule.proto) opts.push('proto');
  if (rule.content && !e.payload.includes(decoded(rule.content))) opts.push('content');
  if (rule.dsize && !matchDsize(rule.dsize, e.dsize)) opts.push('dsize');

  const fwd = [];
  if (!matchAddress(rule.src, e.src)) fwd.push('src');
  if (!matchAddress(rule.dst, e.dst)) fwd.push('dst');
  if (!matchPort(rule.dport, e.dport)) fwd.push('dport');

  const rev = [];
  if (!matchAddress(rule.src, e.dst)) rev.push('src');
  if (!matchAddress(rule.dst, e.src)) rev.push('dst');
  if (!matchPort(rule.dport, e.sport)) rev.push('dport');

  let header;
  let reversed = false;
  if (rule.dir === '->') {
    // One-way rule. If the other orientation would have matched better,
    // the direction clause is what let the event through.
    if (rev.length < fwd.length) {
      header = ['dir', ...rev];
      reversed = true;
    } else header = fwd;
  } else if (fwd.length === 0 || rev.length === 0) {
    header = [];
  } else if (fwd.length <= rev.length) {
    header = fwd;
  } else {
    header = rev;
    reversed = true;
  }
  const all = [...header, ...opts];
  return { failed: SLOTS.filter((s) => all.includes(s)), reversed };
}

export function matches(rule, e) {
  return failedClauses(rule, e).length === 0;
}

/** Share of events that satisfy one clause on its own. Used for "most specific clause". */
export function clauseShare(rule, slot, events) {
  if (rule[slot] == null || events.length === 0) return 1;
  const single = makeRule({ [slot]: rule[slot], ...(slot === 'dport' ? { proto: rule.proto } : {}) });
  if (slot === 'dir') {
    // The direction clause only means something together with the addresses.
    single.src = rule.src;
    single.dst = rule.dst;
  }
  let n = 0;
  for (const e of events) if (matches(single, e)) n++;
  return n / events.length;
}
