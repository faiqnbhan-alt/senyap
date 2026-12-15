// A simulated analyst, used by the balance check, the near-miss hint and tests.
// Policy "careful": work the queue top to bottom; for each ticket pull session
// data, then transaction data, then decide correctly. Session data alone
// carries no content, so it cannot settle a verdict on its own.

import { detect } from './detect.js';
import { Triage } from './triage.js';
import { resolveNight } from './resolve.js';

export const POLICIES = {
  careful: ['session', 'transaction'],
  quick: ['transaction'],
};

export function botTriage(triage, policy = 'careful') {
  const steps = POLICIES[policy];
  for (const t of triage.tickets) {
    if (triage.verdicts.has(t.id)) continue;
    for (const type of steps) {
      if (!triage.has(t.id, type) && triage.canBuy(t.id, type)) triage.buy(t.id, type);
    }
    const complete = steps.every((type) => triage.has(t.id, type));
    if (!complete) {
      if (triage.tier2Available) {
        triage.handToTier2(t.id);
        continue;
      }
      break; // out of minutes: the rest stay unhandled
    }
    triage.decide(t.id, triage.isMalicious(t.id) ? 'escalate' : 'close');
  }
  triage.end();
  return triage;
}

/** Play one night with a fixed rule and the bot analyst. */
export function playNight(events, rule, { tools = new Set(), policy = 'careful', archive = [] } = {}) {
  const detection = detect(events, rule, tools, { archive });
  const eventsById = new Map(events.map((e) => [e.id, e]));
  for (const { event } of archive) eventsById.set(event.id, event);
  const triage = new Triage({ tickets: detection.tickets, eventsById, tools });
  botTriage(triage, policy);
  return resolveNight({ events, rule, detection, triage });
}
