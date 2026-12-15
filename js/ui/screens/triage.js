// Triage: the queue, evidence that costs minutes, and a verdict per ticket.

import { t } from '../i18n.js';
import { h, button } from '../dom.js';
import { detect, baselineFrom, baselineZ, BASELINE_Z } from '../../engine/detect.js';
import { Triage } from '../../engine/triage.js';
import { evidenceOf, EVIDENCE_TYPES, momentOf, pcapOf } from '../../engine/evidence.js';
import { CLASS_DESC } from '../../engine/snort.js';
import { campaignEvents, replayArchive } from '../../engine/campaign.js';
import { archivePast, labelOf } from './tune.js';

/** Snort's fast alert format, timestamped with the same packet time as the full capture. */
function fastAlert(a, rule, e) {
  const m = momentOf(e);
  const stamp = `${m.md}-${pcapOf(e).line.split(' ')[0]}`;
  if (a.origin === 'hids') return `${m.md} ${m.hms} Wazuh rule 100512 (level 10): ${a.msg.replace('Wazuh: ', '')}`;
  const ports = a.proto === 'icmp' ? `${a.src} -> ${a.dst}` : `${a.src}:${a.sport} -> ${a.dst}:${a.dport}`;
  return `${stamp}  [**] [1:${a.sid}:${rule.rev}] ${a.msg} [**] [Classification: ${CLASS_DESC[a.classtype]}] [Priority: ${a.priority}] {${a.proto.toUpperCase()}} ${ports}`;
}

function renderEvidence(app, type, data) {
  if (type === 'session') {
    return h('dl.kv.mono', Object.entries(data).flatMap(([k, v]) => [h('dt', k), h('dd', String(v))]));
  }
  if (type === 'transaction') {
    return h('pre.mono', data.map((l) => `${l.dir} ${l.text}`).join('\n'));
  }
  if (type === 'hostlog') {
    if (data === null) return h('p.note', t('triage.evidence.noAgent'));
    if (!data.length) return h('p.note', t('triage.evidence.nothing'));
    return h('pre.mono', data.join('\n'));
  }
  if (type === 'pcap') {
    return h('pre.mono', [data.line, t('triage.evidence.payloadBytes'), ...data.hex, '', t('triage.evidence.transcript'), ...data.transcript.map((l) => `${l.dir} ${l.text}`)].join('\n'));
  }
  return null;
}

export function triageScreen(app, ctx) {
  app.phase('triage');
  return new Promise((resolve) => {
    // Night 5: retrospective matches from the archive join the bottom of the queue.
    const archive = [];
    if (ctx.def?.archive && ctx.mode === 'campaign') {
      const res = replayArchive(ctx.rule, archivePast(app, ctx));
      ctx.archiveReplay = res;
      for (const r of res) for (const e of r.found) archive.push({ event: e, night: labelOf(r.label) });
    }
    const detection = detect(ctx.events, ctx.rule, ctx.tools, { archive, ruleOf: ctx.ruleOf });
    const eventsById = new Map(ctx.events.map((e) => [e.id, e]));
    for (const a of archive) eventsById.set(a.event.id, a.event);
    const triage = new Triage({ tickets: detection.tickets, eventsById, tools: ctx.tools });
    ctx.detection = detection;
    ctx.triage = triage;
    ctx.feedback = new Map();
    const base = ctx.tools.has('baseline') ? baselineFrom(ctx.baselineEvents || campaignEvents(ctx.seed, Math.max(1, (ctx.n || 2) - 1))) : null;
    let selected = null;
    let confirmEnd = false;
    const wide = () => window.matchMedia('(min-width: 900px)').matches;

    const unusual = (ticket) => base && ticket.alerts.some((a) => Math.abs(baselineZ(base, eventsById.get(a.eventId))) > BASELINE_Z);

    function finish() {
      triage.end();
      app.setBar(`${ctx.label} · ${ctx.name}`);
      resolve();
    }

    function minutesText() {
      return t('triage.minutes', triage.minutesLeft, triage.budget);
    }

    function buy(id, type) {
      triage.buy(id, type);
      if (type === 'hostlog') app.unlock('syslogSeverity', null);
      app.unlock(type === 'hostlog' ? 'hostlog' : type, null);
      app.audio.paper();
      draw();
    }

    function decide(id, verdict) {
      const { correct } = triage.decide(id, verdict);
      const evs = triage.eventsOf(id);
      const mal = evs.find((e) => e.malicious);
      const e = mal || evs[0];
      // A harmless alert is a benign trigger: the rule worked as written (rule 4).
      const why = mal ? app.storyText(e) : `${app.storyText(e)} ${t('matched.trigger')}`;
      let text;
      if (verdict === 'escalate') text = correct ? t('feedback.rightEscalate', why) : t('feedback.wrongEscalate', why);
      else text = correct ? t('feedback.rightClose', why) : t('feedback.wrongClose', why);
      const ticket = triage.ticket(id);
      if (!mal && ticket.alerts[0].priority === 1 && app.unlock('priority', t('codex.examples.alert', { night: ctx.n ?? ctx.level ?? '', clock: e.clock, sid: ticket.alerts[0].sid, src: e.src, dst: e.dst, dport: e.dport }))) {
        text += ` ${t('feedback.priority')}`;
      }
      if (verdict === 'escalate' && mal) app.unlock('escalation', null);
      ctx.feedback.set(id, { text, correct });
      if (correct) {
        app.streak++;
        app.audio.bell(app.streak, 0.26);
      } else {
        app.streak = 0;
        app.audio.thud();
      }
      next();
    }

    function tier2(id) {
      const v = triage.handToTier2(id);
      app.unlock('tiers', null);
      ctx.feedback.set(id, { text: t('feedback.tier2', v), correct: true });
      app.audio.tick();
      next();
    }

    function next() {
      if (triage.isOver) {
        draw();
        return;
      }
      draw();
    }

    function nextOpen(fromId) {
      const list = triage.tickets;
      const i = list.findIndex((tk) => tk.id === fromId);
      const after = [...list.slice(i + 1), ...list.slice(0, i)];
      return after.find((tk) => !triage.verdicts.has(tk.id))?.id || null;
    }

    function ticketRow(ticket) {
      const a = ticket.alerts[0];
      const v = triage.verdicts.get(ticket.id);
      const by = triage.handledBy.get(ticket.id);
      const tags = [];
      if (ticket.alerts.length > 1) tags.push(h('span.tag', { title: t('triage.aggregatedNote', ticket.alerts.length) }, t('triage.count', ticket.alerts.length)));
      if (a.origin === 'archive') tags.push(h('span.tag', t('triage.tags.archive', a.archiveNight)));
      if (a.origin === 'hids') tags.push(h('span.tag', t('triage.tags.hids')));
      if (unusual(ticket)) tags.push(h('span.tag.unusual', t('triage.tags.unusual')));
      if (ticket.links.length) tags.push(h('span.tag', t('triage.tags.linked', ticket.links.length)));
      const status = v ? (by === 'tier2' ? t('triage.status.tier2') : t(`triage.status.${v}`)) : '';
      return h(
        'li',
        h(
          'button.ticket',
          { type: 'button', class: `${selected === ticket.id ? 'selected' : ''} ${v ? `done ${v}` : ''}`, 'aria-current': selected === ticket.id ? 'true' : null, 'data-ticket': ticket.id, onclick: () => { selected = ticket.id; draw(true); } },
          h('span.prio', { class: `p${a.priority}`, title: t('triage.priority', a.priority) }),
          h('span.t-clock', a.clock),
          h('span.t-main', h('span.t-msg', a.msg), h('span.t-flow.mono', a.proto === 'icmp' ? `${a.src} → ${a.dst}` : `${a.src} → ${a.dst}:${a.dport}`)),
          h('span.t-tags', tags),
          status ? h('span.t-status', status) : null
        )
      );
    }

    function detail(ticket) {
      const a = ticket.alerts[0];
      const id = ticket.id;
      const done = triage.verdicts.has(id);
      const ev = triage.eventsOf(id)[0];
      const rule = ctx.ruleOf ? ctx.ruleOf(ev) : ctx.rule;
      const notes = [];
      if (a.origin === 'hids') notes.push(h('p.note', t('triage.hidsNote')));
      if (a.origin === 'archive') notes.push(h('p.note', t('triage.archiveNote', a.archiveNight)));
      if (unusual(ticket)) notes.push(h('p.note', t('triage.unusualNote')));
      if (ticket.links.length) notes.push(h('p.note', t('triage.linkedNote', ticket.links.length)));
      const evButtons = EVIDENCE_TYPES.map((type) => {
        const have = triage.has(id, type);
        const shared = triage.shared.get(id).has(type);
        return button(
          [h('span.ev-name', h('span', t(`triage.evidence.${type}`)), h('span.ev-what', t(`triage.evidenceWhat.${type}`))), h('span.cost', have ? (shared ? t('triage.evidence.shared') : '✓') : t('triage.evidence.cost', triage.costOf(type)))],
          () => buy(id, type),
          `evidence${have ? ' have' : ''}`,
          { disabled: have || !triage.canBuy(id, type) ? true : null, 'data-evidence': type }
        );
      });
      const shown = EVIDENCE_TYPES.filter((type) => triage.has(id, type)).map((type) =>
        h('section.evidence-out', h('h4', t(`triage.evidence.${type}`)), renderEvidence(app, type, evidenceOf(ev, type)))
      );
      const fb = ctx.feedback.get(id);
      const verdicts = done
        ? null
        : h(
            'div.verdicts',
            button(t('triage.escalate'), () => decide(id, 'escalate'), 'primary', { disabled: triage.canDecide(id) ? null : true, 'data-verdict': 'escalate' }),
            button(t('triage.close'), () => decide(id, 'close'), 'secondary', { disabled: triage.canDecide(id) ? null : true, 'data-verdict': 'close' }),
            triage.tier2Available ? button(t('triage.tier2'), () => tier2(id), 'ghost', { 'data-verdict': 'tier2' }) : null
          );
      return h(
        'section.detail',
        { 'aria-label': a.msg },
        wide() ? null : button(t('triage.backToQueue'), () => { selected = null; draw(); }, 'ghost small', { 'data-testid': 'back-to-queue' }),
        h('p.alert-head', h('span.prio', { class: `p${a.priority}` }), h('span', t('triage.priority', a.priority))),
        h('pre.mono.alert-line', fastAlert(a, rule, ev)),
        notes,
        ticket.alerts.length > 1 ? h('p.note', t('triage.aggregatedNote', ticket.alerts.length)) : null,
        h('div.evidence-buttons', evButtons),
        ctx.tools.has('zeek') ? h('p.hint', t('triage.zeekNote')) : null,
        shown,
        !done && !triage.hasAnyEvidence(id) ? h('p.hint', t('triage.needEvidence')) : null,
        verdicts,
        done ? null : h('p.hint', t('triage.verdictHint')),
        fb ? h('p.feedback', { class: fb.correct ? 'right' : 'wrong', role: 'status' }, fb.text) : null,
        done && nextOpen(id) ? button(t('triage.nextTicket'), () => { selected = nextOpen(id); draw(true); }, 'secondary', { 'data-testid': 'next-ticket' }) : null
      );
    }

    function draw(focusDetail = false) {
      app.setBar(`${ctx.label} · ${ctx.name}`, t('triage.minutesShort', triage.minutesLeft));
      const open = triage.tickets.filter((tk) => !triage.verdicts.has(tk.id)).length;
      const over = triage.isOver;
      if (selected && triage.verdicts.has(selected) && !wide() && !ctx.feedback.get(selected)) selected = null;
      const clock = h('div.clock-row', h('p.minutes', { 'data-testid': 'minutes', 'aria-live': 'polite' }, minutesText()), button(t('triage.endShift'), () => {
        if (open > 0 && !over && !confirmEnd) {
          confirmEnd = true;
          draw();
          return;
        }
        finish();
      }, over ? 'primary' : 'secondary', { 'data-testid': 'end-shift' }));
      const confirm = confirmEnd && !over ? h('div.confirm', h('p', t('triage.endShiftConfirm', open)), h('div.actions', button(t('ui.continue'), () => finish(), 'primary', { 'data-testid': 'confirm-end' }), button(t('ui.back'), () => { confirmEnd = false; draw(); }, 'ghost'))) : null;
      const list = triage.tickets.length
        ? h('div', h('p.queue-count', t('triage.queueCount', triage.tickets.length, open)), h('ol.queue', { 'aria-label': t('triage.heading') }, triage.tickets.map(ticketRow)))
        : h('p.lead', t('triage.empty'));
      const key = h('p.score-key', t('triage.scoreKey'));
      const outNote = triage.minutesLeft < triage.cheapest && open ? h('p.note', t('triage.outOfMinutes')) : null;
      const sel = selected ? triage.ticket(selected) : null;
      const header = h('header.phase-head', h('p.kicker', ctx.label), h('h2.display', t('triage.heading')));
      if (wide()) {
        app.render(header, clock, key, confirm, outNote, h('div.triage-grid', h('div.queue-col', list), h('div.detail-col', sel ? detail(sel) : h('p.hint', triage.tickets.length ? t('triage.pick') : ''))));
      } else if (sel) {
        app.render(clock, detail(sel));
      } else {
        app.render(header, clock, key, confirm, outNote, triage.tickets.length <= 1 && triage.tickets.length ? h('p.hint', t('triage.nearlyEmpty')) : null, list);
      }
      if (focusDetail) app.panel.querySelector('.detail [data-evidence]:not([disabled]), .detail button')?.focus({ preventScroll: false });
    }

    if (!triage.tickets.length) app.unlock('alert', null);
    else {
      const a = triage.tickets[0].alerts[0];
      const e = eventsById.get(a.eventId);
      app.unlock('alert', t('codex.examples.alert', { night: ctx.n ?? ctx.level ?? '', clock: e.clock, sid: a.sid, src: e.src, dst: e.dst, dport: e.dport }));
    }
    selected = wide() && triage.tickets.length ? triage.tickets[0].id : null;
    draw();
    app.audio.roomTone(true);
    window.addEventListener('resize', function onR() {
      if (triage.finished) return window.removeEventListener('resize', onR);
      draw();
    });
  });
}
