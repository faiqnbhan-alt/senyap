// Endless nights (until network integrity reaches zero) and Tonight's shift
// (one seed per calendar date, the same for everyone).

import { t } from '../i18n.js';
import { h, button, copyText } from '../dom.js';
import { RULE_N1, trayFor, endlessEvents, endlessSpec, dailyEvents, dailyShareLine, dailySeed, INTEGRITY, newRunSeed, referenceTraffic } from '../../engine/campaign.js';
import { cloneRule } from '../../engine/rule.js';
import { chooseTool } from './tools.js';
import { todayStr } from './title.js';

export async function endlessFlow(app) {
  const seed = app.demo ? 'senyap-demo-endless' : newRunSeed();
  let rule = cloneRule(RULE_N1);
  let committed = null;
  const tools = [];
  let integrity = INTEGRITY.start;
  let total = 0;
  for (let level = 1; ; level++) {
    const spec = endlessSpec(level, seed);
    const ctx = {
      mode: 'endless',
      level,
      seed,
      locked: false,
      rule: cloneRule(rule),
      committed: committed ? cloneRule(committed) : null,
      tools: new Set(tools),
      tray: trayFor(6),
      label: t('ui.endlessLabel', level),
      name: t('nights.endless.name'),
      brief: t('nights.endless.brief', level, spec.attacks.length),
      makeEvents: () => endlessEvents(seed, level),
      baselineEvents: referenceTraffic(seed),
      newCodex: [],
      dawnActions: () => [[t('ui.continue'), 'next', 'primary big'], [t('summary.stop'), 'home', 'ghost']],
    };
    const action = await app.playNight(ctx);
    const res = ctx.result;
    if (!res) return app.home();
    total += res.score;
    integrity -= res.missed * INTEGRITY.perMissed + res.wrongEscalations * INTEGRITY.perWrongEscalation;
    rule = cloneRule(ctx.rule);
    committed = cloneRule(ctx.rule);
    if (integrity <= 0) {
      if (app.save.best.endless == null || total > app.save.best.endless) app.save.best.endless = total;
      app.persist();
      await new Promise((resolve) => {
        app.render(
          h('header.phase-head', h('h2.display', t('nights.endless.name'))),
          h('p.lead', t('endless.over', level, total)),
          h('p', t('endless.best', app.save.best.endless)),
          h('div.actions', button(t('endless.again'), () => resolve('again'), 'primary', { 'data-autofocus': '' }), button(t('ui.menu'), () => resolve('home'), 'ghost'))
        );
      }).then((r) => (r === 'again' ? endlessFlow(app) : app.home()));
      return;
    }
    if (action === 'home') {
      if (app.save.best.endless == null || total > app.save.best.endless) app.save.best.endless = total;
      app.persist();
      return app.home();
    }
    app.setBar(t('ui.endlessLabel', level), t('endless.integrity', integrity));
    const id = await chooseTool(app, { seed, after: `e${level}`, owned: tools, label: t('endless.integrity', integrity) });
    if (id) tools.push(id);
  }
}

export async function dailyFlow(app) {
  const date = todayStr();
  const seed = dailySeed(date);
  const ctx = {
    mode: 'daily',
    level: 0,
    seed,
    locked: false,
    rule: cloneRule(RULE_N1),
    committed: null,
    tools: new Set(),
    tray: trayFor(6),
    label: t('ui.dailyLabel', date),
    name: t('nights.daily.name'),
    brief: t('nights.daily.brief'),
    makeEvents: () => dailyEvents(date),
    baselineEvents: referenceTraffic(seed),
    newCodex: [],
    dawnActions: () => [[t('ui.menu'), 'home', 'primary']],
  };
  const already = app.save.daily[date];
  await new Promise((resolve) => {
    // The share line is shown on the dawn summary through dawnActions below.
    ctx.dawnActions = (res) => {
      const line = dailyShareLine(date, res.matrix, res.score);
      if (!already) {
        app.save.daily[date] = { line, score: res.score };
        app.persist();
      }
      queueMicrotask(() => {
        const after = app.panel.querySelector('.after .actions');
        if (after) {
          const status = h('p.note', { role: 'status' });
          const nodes = [
            h('pre.mono.result-line', { 'data-testid': 'daily-line' }, line),
            h('p.note', t('daily.legend')),
            already ? h('p.note', t('daily.already')) : null,
            h('div.actions', button(t('daily.share'), async () => { status.textContent = (await copyText(line)) ? t('ui.copied') : t('ui.copyFailed'); }, 'secondary', { 'data-testid': 'daily-copy' })),
            status,
          ].filter(Boolean);
          after.before(...nodes);
        }
      });
      return [[t('ui.menu'), 'home', 'primary']];
    };
    resolve();
  });
  await app.playNight(ctx);
  app.home();
}
