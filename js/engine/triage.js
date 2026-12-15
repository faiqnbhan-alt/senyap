// The analyst's shift. Time pressure comes only from minutes: looking at
// evidence spends them, and there is no real-time countdown. A verdict needs
// at least one piece of evidence; tickets nobody opened stay unhandled.

import { BASE_COSTS, EVIDENCE_TYPES } from './evidence.js';

export const BUDGET = 60;

export class Triage {
  /**
   * tickets: from detect(); eventsById: Map id -> event; tools: Set of tool ids.
   */
  constructor({ tickets, eventsById, budget = BUDGET, tools = new Set() }) {
    this.tickets = tickets;
    this.byId = new Map(tickets.map((t) => [t.id, t]));
    this.eventsById = eventsById;
    this.budget = budget;
    this.used = 0;
    this.tools = tools;
    this.evidence = new Map(tickets.map((t) => [t.id, new Set()]));
    this.shared = new Map(tickets.map((t) => [t.id, new Set()]));
    this.verdicts = new Map();
    this.handledBy = new Map();
    this.spent = new Map(tickets.map((t) => [t.id, 0]));
    this.tier2Used = false;
    this.finished = false;
    this.log = [];
  }

  costOf(type) {
    const c = BASE_COSTS[type];
    if (this.tools.has('zeek') && (type === 'session' || type === 'transaction')) return c / 2;
    return c;
  }

  get minutesLeft() {
    return this.budget - this.used;
  }

  get cheapest() {
    return Math.min(...EVIDENCE_TYPES.map((t) => this.costOf(t)));
  }

  ticket(id) {
    const t = this.byId.get(id);
    if (!t) throw new Error(`no ticket ${id}`);
    return t;
  }

  /** Events behind a ticket (one per alert). */
  eventsOf(id) {
    return this.ticket(id).alerts.map((a) => this.eventsById.get(a.eventId));
  }

  isMalicious(id) {
    return this.eventsOf(id).some((e) => e.malicious);
  }

  has(id, type) {
    return this.evidence.get(id).has(type);
  }

  hasAnyEvidence(id) {
    return this.evidence.get(id).size > 0;
  }

  canBuy(id, type) {
    return !this.finished && !this.verdicts.has(id) && !this.has(id, type) && this.costOf(type) <= this.minutesLeft;
  }

  buy(id, type) {
    if (!this.canBuy(id, type)) throw new Error(`cannot buy ${type} for ${id}`);
    const cost = this.costOf(type);
    this.used += cost;
    this.spent.set(id, this.spent.get(id) + cost);
    this.evidence.get(id).add(type);
    this.log.push({ act: 'buy', id, type, cost });
    // SIEM correlation: evidence on one ticket informs the tickets linked to it.
    for (const other of this.ticket(id).links) {
      if (!this.verdicts.has(other) && !this.has(other, type)) {
        this.evidence.get(other).add(type);
        this.shared.get(other).add(type);
      }
    }
    return cost;
  }

  canDecide(id) {
    return !this.finished && !this.verdicts.has(id) && this.hasAnyEvidence(id);
  }

  decide(id, verdict) {
    if (verdict !== 'escalate' && verdict !== 'close') throw new Error(`bad verdict ${verdict}`);
    if (!this.canDecide(id)) throw new Error(`cannot decide ${id}`);
    this.verdicts.set(id, verdict);
    this.handledBy.set(id, 'analyst');
    this.log.push({ act: 'decide', id, verdict });
    return { correct: (verdict === 'escalate') === this.isMalicious(id) };
  }

  get tier2Available() {
    return this.tools.has('tier2') && !this.tier2Used && !this.finished;
  }

  /** Tier 2 on call: once per night, a senior analyst takes one ticket at no minute cost. */
  handToTier2(id) {
    if (!this.tier2Available || this.verdicts.has(id)) throw new Error('tier 2 not available');
    this.tier2Used = true;
    const verdict = this.isMalicious(id) ? 'escalate' : 'close';
    this.verdicts.set(id, verdict);
    this.handledBy.set(id, 'tier2');
    this.log.push({ act: 'tier2', id, verdict });
    return verdict;
  }

  /** Tickets that could still change: open and either decidable or affordable. */
  get actionable() {
    return this.tickets.filter((t) => !this.verdicts.has(t.id) && (this.hasAnyEvidence(t.id) || this.cheapest <= this.minutesLeft || this.tier2Available));
  }

  get isOver() {
    return this.finished || this.actionable.length === 0;
  }

  end() {
    this.finished = true;
  }

  verdictOf(id) {
    return this.verdicts.get(id) || 'unhandled';
  }

  /** Minutes spent on tickets with no attack in them. */
  get minutesOnFalsePositives() {
    let m = 0;
    for (const t of this.tickets) if (!this.isMalicious(t.id)) m += this.spent.get(t.id);
    return m;
  }
}
