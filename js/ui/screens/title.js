// Title and campaign end. Play starts with one click.

import { t } from '../i18n.js';
import { h, button } from '../dom.js';
import { CAMPAIGN } from '../../engine/campaign.js';

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function titleScreen(app) {
  app.phase('title');
  const c = app.save.campaign;
  const done = c?.complete || app.save.best.campaign != null;
  const inProgress = c && !c.complete && c.next > 1;
  let confirming = false;

  const draw = () => {
    const primary = inProgress
      ? button(t('title.continue', Math.min(c.next, CAMPAIGN.length)), () => app.startCampaign(), 'primary big', { 'data-testid': 'start', 'data-autofocus': '' })
      : button(t('title.start'), () => { if (c?.complete) app.resetCampaign(); app.startCampaign(); }, 'primary big', { 'data-testid': 'start', 'data-autofocus': '' });
    const items = [
      h('header.title-head', h('h1.wordmark', t('meta.title')), h('p.tagline', t('meta.tagline')), h('p.pitch', t('meta.pitch'))),
      h('div.actions.stack', primary),
    ];
    if (!app.save.check.pre && !inProgress && !done) {
      items.push(h('div.actions.stack', button(t('title.checkFirst'), async () => { await app.runCheck('pre'); app.home(); }, 'secondary', { 'data-testid': 'check-pre' }), h('p.hint', t('title.checkFirstNote'))));
    }
    if (done) {
      const today = todayStr();
      const daily = app.save.daily[today];
      items.push(
        h('p.note', t('title.campaignDone')),
        h(
          'div.actions.stack',
          button(t('title.endless'), () => app.endless(), 'secondary', { 'data-testid': 'endless' }),
          button(t('title.daily'), () => app.daily(), 'secondary', { 'data-testid': 'daily' }),
          daily ? h('p.hint.mono', t('title.dailyDone', daily.line)) : null,
          !app.save.check.post ? button(t('title.afterCheck'), async () => { await app.runCheck('post'); app.home(); }, 'ghost', { 'data-testid': 'check-post' }) : null
        )
      );
    }
    if (inProgress || done) {
      items.push(
        confirming
          ? h('div.confirm', h('p', t('title.restartConfirm')), h('div.actions', button(t('ui.continue'), () => { app.resetCampaign(); app.startCampaign(); }, 'primary'), button(t('ui.back'), () => { confirming = false; draw(); }, 'ghost')))
          : h('div.actions', button(t('title.restart'), () => { confirming = true; draw(); }, 'ghost small', { 'data-testid': 'restart' }))
      );
    }
    app.render(...items);
  };
  draw();
}

export async function endScreen(app) {
  const c = app.save.campaign;
  app.setBar(t('meta.title'));
  await new Promise((resolve) => {
    app.render(
      h('header.phase-head', h('h2.display', t('end.heading'))),
      h('p.total', t('end.total', c?.total ?? 0)),
      h('p', t('end.unlock')),
      !app.save.check.post ? h('section.card.paper', h('p', t('end.checkPrompt')), h('div.actions', button(t('title.afterCheck'), () => resolve('check'), 'primary', { 'data-testid': 'check-post', 'data-autofocus': '' }), button(t('check.skip'), () => resolve('skip'), 'ghost'))) : h('div.actions', button(t('ui.continue'), () => resolve('skip'), 'primary', { 'data-autofocus': '' }))
    );
  }).then(async (r) => {
    if (r === 'check') await app.runCheck('post');
  });
  app.home();
}

export { todayStr };
