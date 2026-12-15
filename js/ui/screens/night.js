// The night: traffic flows for about 12 seconds. Matching events ring the
// bell and drop a slip into the queue. Everything else passes in silence;
// only the number of silent events is shown.

import { t } from '../i18n.js';
import { h, button, wait } from '../dom.js';
import { matches, cloneRule, sameClauses } from '../../engine/rule.js';
import { campaignEvents } from '../../engine/campaign.js';
import { ruleLine, tuneScreen } from './tune.js';

function playSegment(app, ctx, events, rule, { label, duration }) {
  app.phase('night');
  return new Promise((resolve) => {
    const matched = new Set(events.filter((e) => matches(rule, e)).map((e) => e.id));
    let bells = ctx.bellCount || 0;
    let silent = ctx.silentCount || 0;
    const bellsEl = h('p.counter.bells', t('night.bells', bells));
    const silentEl = h('p.counter.silent', t('night.silent', silent));
    const slips = h('ol.slips', { 'aria-label': t('triage.heading') });
    for (const s of ctx.slipsSoFar || []) slips.append(s.cloneNode(true));
    const skip = button(t('night.skip'), () => app.scene.skipNight(), 'secondary', { 'data-testid': 'skip-night', 'data-autofocus': '' });
    app.render(
      h('header.phase-head', h('p.kicker', ctx.label), h('h2.display', label)),
      ruleLine(rule, { compact: true }),
      h('div.counters', bellsEl, silentEl),
      h('p.hint', t('night.silentNote')),
      slips,
      h('div.actions', skip)
    );
    let pending = 0;
    app.scene.playNight(events, matched, {
      duration: app.pace(duration),
      travel: app.fast ? 60 : 1500,
      onSensor: (e, isMatch, skipping) => {
        if (isMatch) {
          bells++;
          ctx.bellCount = bells;
          bellsEl.textContent = t('night.bells', bells);
          const slip = h('li.slip', h('span.clock', e.clock), ' ', h('span', rule.msg));
          slips.prepend(slip);
          (ctx.slipsSoFar ||= []).unshift(slip.cloneNode(true));
          if (!skipping) {
            app.audio.bell(0, 0.22);
            app.audio.paper();
            app.announce(t('a11y.bell', rule.msg, e.clock));
            const r = slips.getBoundingClientRect();
            pending++;
            app.fx.fly(app.scene.sensorPoint(), { x: r.left + 40, y: r.top + 10 }, { kind: 'slip', dur: 600 }).then(() => pending--);
          }
        } else {
          silent++;
          ctx.silentCount = silent;
          silentEl.textContent = t('night.silent', silent);
        }
      },
      onDone: async () => {
        await wait(pending ? 500 : 0);
        resolve(matched);
      },
    });
  });
}

export async function nightScreen(app, ctx, { waves = false } = {}) {
  ctx.bellCount = 0;
  ctx.silentCount = 0;
  ctx.slipsSoFar = [];
  app.commitRule(ctx);
  if (!waves) {
    ctx.events = ctx.makeEvents ? ctx.makeEvents() : campaignEvents(ctx.seed, ctx.n);
    ctx.lastRule = cloneRule(ctx.rule);
    await playSegment(app, ctx, ctx.events, ctx.rule, { label: t('night.heading'), duration: 11000 });
    return;
  }
  // Night 6: three waves. Before waves 2 and 3 the attacker reads the rule in force.
  ctx.waveRules = [];
  const ruleOfWave = {};
  for (let w = 1; w <= 3; w++) {
    ctx.waveRules.push(cloneRule(ctx.rule));
    ruleOfWave[w] = cloneRule(ctx.rule);
    const all = campaignEvents(ctx.seed, ctx.n, ctx.waveRules.slice(0, w - 1));
    const these = all.filter((e) => e.wave === w).map((e) => ({ ...e, t: (e.t - (w - 1) / 3) * 3 }));
    await playSegment(app, ctx, these, ctx.rule, { label: t('night.wave', w), duration: 5200 });
    if (w < 3) {
      const choice = await new Promise((resolve) => {
        app.render(
          h('header.phase-head', h('p.kicker', ctx.label), h('h2.display', t('night.wave', w))),
          h('p.lead', t('night.waveOver', w, ctx.bellCount)),
          h('p.hint', t('night.waveHint')),
          ruleLine(ctx.rule, { compact: true }),
          h(
            'div.actions',
            button(t('night.keepRule'), () => resolve('keep'), 'primary', { 'data-testid': 'keep-rule', 'data-autofocus': '' }),
            button(t('night.editRule'), () => resolve('edit'), 'secondary', { 'data-testid': 'edit-rule' })
          )
        );
      });
      if (choice === 'edit') {
        const before = cloneRule(ctx.rule);
        await tuneScreen(app, { ...ctx, committed: before, locked: false, get rule() { return ctx.rule; }, set rule(r) { ctx.rule = r; } }, { wave: w + 1 });
        if (!sameClauses(before, ctx.rule)) ctx.rule.rev = before.rev + 1;
      }
    }
  }
  ctx.events = campaignEvents(ctx.seed, ctx.n, ctx.waveRules.slice(0, 2));
  ctx.ruleOfWave = ruleOfWave;
  ctx.ruleOf = (e) => ruleOfWave[e.wave] || ctx.rule;
  ctx.lastRule = cloneRule(ctx.rule);
}
