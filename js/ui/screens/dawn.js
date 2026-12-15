// Dawn: the truth arrives. Every event flies to its cell: true negatives as a
// quick stream, then false positives, then true positives. Then the sound
// drops out and the false negatives turn over one at a time, each with the
// clause that let it through.

import { t } from '../i18n.js';
import { h, button, wait, glyph } from '../dom.js';
import { resolveNight } from '../../engine/resolve.js';
import { matrixOf, falsePositiveRate, shareOfAlertsReal, proportionSE, addMatrix, emptyMatrix } from '../../engine/classify.js';
import { generateNight } from '../../engine/events.js';
import { NORMAL_SPEC, trayFor } from '../../engine/campaign.js';
import { matches, TILES } from '../../engine/rule.js';
import { nearMiss } from '../../engine/explain.js';
import { syntaxOf, labelOf } from './tune.js';

const ORDER = ['TN', 'FP', 'TP'];

function ordinaryComparison(ctx, rule) {
  let m = emptyMatrix();
  for (let i = 0; i < 30; i++) {
    const ev = generateNight({ id: `o${i}`, night: 0, ...NORMAL_SPEC }, `${ctx.seed}:ordinary:${i}`);
    m = addMatrix(m, matrixOf(ev, new Set(ev.filter((e) => matches(rule, e)).map((e) => e.id))));
  }
  return m;
}

export async function dawnScreen(app, ctx) {
  const res = resolveNight({ events: ctx.events, rule: ctx.rule, detection: ctx.detection, triage: ctx.triage, ruleOf: ctx.ruleOf });
  ctx.result = res;
  app.addTotals(res);
  app.phase('dawn');
  const known = (k) => !!app.save.codex[k];
  const night = ctx.n ?? ctx.level ?? '';

  app.scene.setOutcome(res.rows);
  app.audio.roomTone(false);
  app.audio.birds(true);
  app.scene.setDawn(true, app.fast ? 50 : 3200);
  app.setBar(`${ctx.label} · ${t('dawn.heading')}`);
  document.body.classList.add('dawn');

  let skipping = false;
  const pause = async (ms) => {
    if (skipping) return wait(app.fast ? 0 : 10);
    return wait(app.pace(ms));
  };

  // Matrix
  const cells = {};
  const make = (cls) => {
    const name = h('p.cell-name', known(cls) ? t(`dawn.${cls}`) : '');
    const gloss = h('p.cell-gloss', known(cls) ? t(`dawn.gloss.${cls}`) : '');
    const count = h('p.cell-count', '0');
    const tokens = h('div.tokens');
    const detail = h('p.cell-detail');
    const el = h(`div.cell.c-${cls}`, { 'data-cell': cls }, h('div.cell-top', glyph(cls, 16), name), gloss, count, tokens, detail);
    cells[cls] = { el, name, gloss, count, tokens, detail, n: 0, named: known(cls), shown: 0 };
    return el;
  };
  const matrix = h(
    'div.matrix.sticky',
    { role: 'table', 'aria-label': t('dawn.heading') },
    h('div.mh.corner'),
    h('div.mh.col', t('dawn.colAttack')),
    h('div.mh.col', t('dawn.colHarmless')),
    h('div.mh.row', t('dawn.rowAlert')),
    make('TP'),
    make('FP'),
    h('div.mh.row', t('dawn.rowNoAlert')),
    make('FN'),
    make('TN')
  );
  const fnList = h('ol.fn-list', { 'aria-live': 'polite' });
  const after = h('div.after');
  const skipBtn = button(t('dawn.skip'), () => { skipping = true; skipBtn.disabled = true; }, 'ghost small', { 'data-testid': 'skip-dawn' });
  app.render(h('header.phase-head', h('p.kicker', ctx.label), h('h2.display', t('dawn.heading'))), matrix, fnList, after, h('div.actions.dawn-skip', skipBtn));

  const name = (cls, row) => {
    const c = cells[cls];
    if (c.named) return;
    c.named = true;
    c.name.textContent = t(`dawn.${cls}`);
    c.gloss.textContent = t(`dawn.gloss.${cls}`);
    c.el.classList.add('just-named');
    const ex = row ? app.eventExample(row.event, night) : null;
    app.unlock(cls, ex);
    if (cls === 'FP' && row) app.unlock('benignTrigger', ex);
  };

  const land = (cls, row) => {
    const c = cells[cls];
    c.n++;
    c.count.textContent = String(c.n);
    if (c.shown < 48) {
      c.tokens.append(glyph(cls, 9));
      c.shown++;
    }
    if (row) name(cls, row);
  };

  await pause(1400);

  for (const cls of ORDER) {
    const rows = res.rows.filter((r) => r.cls === cls);
    if (!rows.length) continue;
    const stagger = cls === 'TN' ? Math.min(45, 1600 / rows.length) : cls === 'FP' ? Math.min(260, 2400 / rows.length) : 380;
    const flights = rows.map((r, i) => {
      const from = app.scene.windowPoint(r.host?.id);
      const rect = cells[cls].el.getBoundingClientRect();
      const to = { x: rect.left + rect.width / 2 + (Math.random() - 0.5) * rect.width * 0.4, y: rect.top + rect.height * 0.6 };
      return app.fx.fly(from, to, { kind: cls, delay: skipping ? 0 : app.pace(i * stagger), dur: skipping ? 120 : app.pace(cls === 'TN' ? 550 : 750) }).then(() => {
        land(cls, i === 0 ? r : null);
        if (!skipping && cls === 'TP') r.contained ? app.audio.bell(2, 0.18) : app.audio.thud();
        if (!skipping && cls === 'FP') app.audio.paper();
      });
    });
    await Promise.all(flights);
    // Handling details for alerts
    if (cls === 'TP' || cls === 'FP') {
      const counts = {};
      for (const r of rows) {
        const k = r.viaHids ? `viaHids|${r.handling}` : r.handling;
        counts[k] = (counts[k] || 0) + 1;
        if (r.handling === 'closedByMistake') app.unlock('closedByMistake', app.eventExample(r.event, night));
      }
      const label = (k) => (k.startsWith('viaHids|') ? `${t('dawn.handling.viaHids')}, ${t(`dawn.handling.${k.split('|')[1]}`)}` : t(`dawn.handling.${k}`));
      cells[cls].detail.textContent = Object.entries(counts).map(([k, n]) => `${n} ${label(k)}`).join(' · ');
    }
    await pause(cls === 'TN' ? 500 : 700);
  }

  for (const r of res.rows.filter((x) => x.viaHids)) {
    fnList.append(h('li.card.hids-card', h('p', t('dawn.hidsSaved', { hostName: r.host?.name })), r.reasons.map((x) => h('p.reason', t('reason', x)))));
  }

  // The sound drops out. Then the false negatives turn over one at a time.
  const fns = res.rows.filter((r) => r.cls === 'FN');
  app.audio.silence();
  await pause(fns.length ? 1600 : 600);
  if (!fns.length) {
    after.append(h('p.lead', t('dawn.noneMissed')));
    // An alert only helps if someone acts on it (detecting is not stopping).
    const stillThrough = res.rows.filter((r) => r.cls === 'TP' && !r.contained).length;
    if (stillThrough) after.append(h('p', t('dawn.alertedButMissed', stillThrough)));
  }
  for (const r of fns) {
    if (r.host) app.scene.highlight(r.host.id, true);
    const c = { clock: r.event.clock, src: r.event.src, dst: r.event.dst, dport: r.event.dport, hostName: r.host?.name || r.event.dst };
    const card = h(
      'li.card.fn-card',
      { 'data-fn': r.event.id },
      h('div.face.back', glyph('FN', 22)),
      h(
        'div.face.front',
        h('p.fn-head.mono', t('dawn.fnCard', c)),
        h('p.reason-label', t('dawn.reasonLabel')),
        r.reasons.map((x) => h('p.reason', t('reason', x))),
        h('p.fn-story', t('dawn.fnStory', c)),
        r.host && !r.host.agent ? h('p.note', t('dawn.fnNoAgent')) : null
      )
    );
    fnList.append(card);
    card.scrollIntoView({ block: 'nearest', behavior: app.reduced ? 'auto' : 'smooth' });
    await pause(500);
    card.classList.add('open');
    land('FN', r);
    app.announce(t('a11y.fn', `${t('dawn.fnCard', c)} ${r.reasons.map((x) => t('reason', x)).join(' ')}`));
    await pause(2600);
    if (r.host) app.scene.highlight(r.host.id, false);
  }
  if (fns.length) {
    const stillThrough = res.rows.filter((r) => r.cls === 'TP' && !r.contained).length;
    after.append(h('p.lead.quiet', t('dawn.quiet', fns.length)));
    if (stillThrough) after.append(h('p', t('dawn.alertedButMissed', stillThrough)));
    if (app.unlock('conservative', null)) after.append(h('p.callout', t('dawn.conservative')));
  }
  await pause(900);
  if (!skipping) app.audio.bell(0, 0.14);
  skipBtn.parentElement?.remove();
  matrix.classList.remove('sticky');

  // The night in numbers
  const p = res.parts;
  const lines = [
    [t('summary.contained', res.contained, res.attacks), p.contained, 'contained'],
    [t('summary.missed', res.missed), p.missed, 'missed'],
    [t('summary.wrong', res.wrongEscalations), p.wrongEscalations, 'wrongEscalations'],
  ];
  if (res.lateContained || ctx.def?.archive) lines.push([t('summary.late', res.lateContained), p.lateContained, 'lateContained']);
  lines.push([`${t('summary.minutes', res.minutesLeft)}${p.minutes === 0 && res.minutesLeft > 0 ? ` ${t('summary.noBonus')}` : ''}`, p.minutes, 'minutes']);
  const table = h(
    'table.score',
    h('tbody', lines.map(([label, pts, key]) => h('tr', h('td', label), h('td.muted', t(`summary.parts.${key}`)), h('td.num', `${pts >= 0 ? '+' : ''}${pts}`))))
  );
  const blocks = [h('h3.label', t('summary.heading')), table, h('p.total', { 'data-testid': 'score' }, t('summary.score', res.score))];

  const n = ctx.n;
  if (ctx.mode !== 'campaign' || n >= 3) blocks.push(h('p', t('summary.fpMinutes', res.minutesOnFalsePositives)));

  if (ctx.mode !== 'campaign' || n >= 4) {
    const m = res.matrix;
    blocks.push(h('p.mono.rate', t('summary.fpr', m.FP, m.TN)), h('p.mono.rate', t('summary.real', m.TP, m.FP)));
    if (n === 4) {
      const rule = ctx.lastRule || ctx.rule;
      const ref = ordinaryComparison(ctx, rule);
      const fprNow = falsePositiveRate(m);
      const fprRef = falsePositiveRate(ref);
      const se = Math.sqrt((proportionSE(fprNow, m.FP + m.TN) || 0) ** 2 + (proportionSE(fprRef, ref.FP + ref.TN) || 0) ** 2);
      const same = fprNow != null && fprRef != null && Math.abs(fprNow - fprRef) <= 2 * se + 1e-9;
      blocks.push(h('p', t('summary.compareHead'), ' ', t('summary.compare', fprRef, shareOfAlertsReal(ref))));
      const realNow = shareOfAlertsReal(m);
      const realRef = shareOfAlertsReal(ref);
      if (m.FP <= 1 || realNow == null || realRef == null || realRef >= 0.9) {
        blocks.push(h('p.callout', t('summary.baseRateTight', fprNow), m.FN > 0 ? ` ${t('summary.tightPrice', m.FN)}` : ''));
      } else if (realNow < realRef) {
        blocks.push(h('p.callout', t('summary.baseRate', same, fprNow, fprRef, realNow, realRef)));
      } else {
        blocks.push(h('p.callout', t('summary.baseRateNoFall', realNow, realRef)));
      }
      app.unlock('fpr', t('codex.examples.plain', { text: t('summary.fpr', m.FP, m.TN) }));
      app.unlock('shareReal', t('codex.examples.plain', { text: t('summary.real', m.TP, m.FP) }));
      app.unlock('baseRate', null);
    }
  }

  if (ctx.def?.archive && ctx.archiveReplay) {
    const found = res.archive;
    const nightsWith = ctx.archiveReplay.filter((r) => r.found.length).map((r) => r.label);
    const again = ctx.archiveReplay.reduce((s, r) => s + r.again, 0);
    blocks.push(h('h3.label', t('summary.archiveHead')), h('p', t('summary.archiveFound', found.length, null)));
    const byNight = new Map(ctx.archiveReplay.map((r) => [labelOf(r.label), []]));
    for (const a of found) byNight.get(a.alert.archiveNight)?.push(a);
    blocks.push(h('ul.archive-list', [...byNight].filter(([, arr]) => arr.length).map(([label, arr]) => h('li', t('archive.perNight', label, arr.length, arr.filter((x) => x.event.malicious).length)))));
    if (again) blocks.push(h('p', t('summary.archiveAgain', again)));
    if (nightsWith.some((l) => l.startsWith('n'))) blocks.push(h('p.note', t('summary.archiveSeen')));
    app.unlock('rsa', null);
  }

  if (ctx.def?.waves && ctx.events.length) {
    const plans = {};
    for (const e of ctx.events) if (e.plan) plans[e.plan.wave] = e.plan;
    for (const w of [2, 3]) {
      const pl = plans[w];
      if (!pl) continue;
      blocks.push(h('p', pl.changed ? t('summary.waves', w, t(`summary.attrs.${pl.changed}`)) : t('summary.waveNone', w)));
    }
    app.unlock('evasion', null);
  }

  if (!ctx.def?.waves) {
    // Near misses may use the tiles the player will have tomorrow.
    const tray = ctx.mode === 'campaign' ? trayFor(Math.min(6, ctx.n + 1), app.save.campaign.granted.filter((g) => TILES[g])) : ctx.tray || [];
    const nm = nearMiss(ctx.events, ctx.rule, tray, ctx.tools);
    if (nm) {
      const c = nm.change;
      blocks.push(h('p.callout.near', t('summary.nearMiss', { kind: c.kind, syntax: syntaxOf(c.slot, c.value), old: c.replaced ? syntaxOf(c.slot, c.replaced) : null, caught: nm.caught, lost: nm.lostAttacks, fpDelta: nm.fpDelta, gain: nm.gain })));
    }
  }

  if (ctx.newCodex?.length) {
    const terms = ctx.newCodex.map((k) => t(`codex.entries.${k}.term`)).join(', ');
    blocks.push(h('p.note.codex-new', t('summary.newCodex', terms)));
  }

  return new Promise((resolve) => {
    // The morning palette stays through the tool choice; the next night clears it.
    const done = (action) => resolve(action);
    const actions = [];
    if (ctx.dawnActions) {
      for (const [label, action, cls] of ctx.dawnActions(res)) actions.push(button(label, () => done(action), cls, { 'data-action': action }));
    } else {
      const last = ctx.n >= 6;
      actions.push(button(last ? t('summary.finish') : t('summary.tools'), () => done('next'), 'primary big', { 'data-action': 'next', 'data-autofocus': '' }));
      actions.push(button(t('summary.replay'), () => done('replay'), 'secondary', { 'data-action': 'replay' }));
      actions.push(button(t('summary.stop'), () => done('home'), 'ghost', { 'data-action': 'home' }));
    }
    after.append(h('section.summary', blocks), h('div.actions', actions));
    actions[0].focus({ preventScroll: true });
    after.scrollIntoView({ block: 'start', behavior: app.reduced ? 'auto' : 'smooth' });
  });
}
