import test from 'node:test';
import assert from 'node:assert/strict';
import { TILES, SLOTS, makeRule, isReachable, toSnort, matches } from '../js/engine/rule.js';
import { validate, decodeContent } from '../js/engine/snort.js';
import { generateNight } from '../js/engine/events.js';
import { RULE_N1, RULE_HANDOVER } from '../js/engine/campaign.js';

/** Every combination of at most one tile per slot. */
function* allRules() {
  const options = SLOTS.map((s) => [null, ...Object.values(TILES).filter((t) => t.slot === s).map((t) => t.value)]);
  const idx = SLOTS.map(() => 0);
  while (true) {
    const slots = {};
    SLOTS.forEach((s, i) => (slots[s] = options[i][idx[i]]));
    yield makeRule(slots, { rev: 1 + (idx.reduce((a, b) => a + b, 0) % 9) });
    let k = 0;
    while (k < SLOTS.length) {
      idx[k]++;
      if (idx[k] < options[k].length) break;
      idx[k] = 0;
      k++;
    }
    if (k === SLOTS.length) return;
  }
}

test('every reachable tile combination prints one valid line of Snort that parses back to the same rule', () => {
  const events = generateNight({ id: 's', night: 0, n: 60, attacks: ['mix', 'mix', 'mix', 'mix', 'mix'], scanner: 5 }, 'snort-roundtrip');
  let reachable = 0;
  let unreachable = 0;
  for (const rule of allRules()) {
    if (!isReachable(rule)) {
      unreachable++;
      continue;
    }
    reachable++;
    const line = toSnort(rule);
    assert.ok(!line.includes('\n'), 'one line');
    const v = validate(line);
    assert.ok(v.ok, `${line}\n${v.errors.join('; ')}`);
    for (const s of SLOTS) assert.equal(v.rule[s], rule[s], `${s} round-trips in ${line}`);
    assert.equal(v.rule.sid, rule.sid);
    assert.equal(v.rule.rev, rule.rev);
    for (const e of events.slice(0, 12)) assert.equal(matches(v.rule, e), matches(rule, e));
  }
  assert.ok(reachable > 1000, `reachable combinations: ${reachable}`);
  assert.ok(unreachable > 0);
});

test('the campaign rules are valid Snort with local SIDs from 1000001', () => {
  for (const r of [RULE_N1, RULE_HANDOVER]) {
    const v = validate(toSnort(r));
    assert.ok(v.ok, v.errors.join('; '));
    assert.ok(r.sid >= 1000001);
  }
  assert.equal(
    toSnort(RULE_N1),
    'alert tcp $EXTERNAL_NET any -> $HOME_NET any (msg:"LOCAL Kelip backdoor command"; content:"KLP1"; classtype:trojan-activity; sid:1000001; rev:1;)'
  );
});

test("the brief's example rule validates", () => {
  const line = 'alert tcp $EXTERNAL_NET any -> $HOME_NET any (msg:"LOCAL id check returned root"; content:"uid=0|28|root|29|"; classtype:bad-unknown; sid:1000001; rev:1;)';
  const v = validate(line);
  assert.ok(v.ok, v.errors.join('; '));
  assert.equal(decodeContent(v.rule.content), 'uid=0(root)');
});

test('the validator rejects broken rules', () => {
  const bad = [
    'alert tcp $EXTERNAL_NET any -> $HOME_NET any (msg:"x"; sid:1000001; rev:1)',
    'alert tcp $EXTERNAL_NET any => $HOME_NET any (msg:"x"; sid:1000001; rev:1;)',
    'alert ip any any -> any 6200 (msg:"x"; sid:1000001; rev:1;)',
    'alert tcp any any -> any 70000 (msg:"x"; sid:1000001; rev:1;)',
    'alert tcp any any -> any 6300:6000 (msg:"x"; sid:1000001; rev:1;)',
    'alert tcp any any -> any any (msg:"x"; content:"|2|"; sid:1000001; rev:1;)',
    'alert tcp any any -> any any (msg:"a;b"; sid:1000001; rev:1;)',
    'alert tcp any any -> any any (msg:"x"; classtype:made-up; sid:1000001; rev:1;)',
    'alert tcp any any -> any any (msg:"x"; sid:498; rev:8;)',
    'alert tcp any any -> any any (msg:"x"; rev:1;)',
    'alert tcp 10.0.0.300 any -> any any (msg:"x"; sid:1000001; rev:1;)',
  ];
  for (const line of bad) assert.equal(validate(line).ok, false, line);
});

test('the slide 5 typesetting backslashes would be invalid Snort', () => {
  const typeset = 'alert ip any any -> any any (msg:"GPL ATTACK\\_RESPONSE id check returned root"; content:"uid=0|28|root|29|"; classtype:bad-unknown; sid:1000002; rev:8;)';
  assert.equal(validate(typeset).ok, false);
});
