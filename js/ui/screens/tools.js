// After each night: choose one of three tools.

import { t } from '../i18n.js';
import { h, button } from '../dom.js';
import { toolOffers } from '../../engine/campaign.js';

const CODEX_FOR = { zeek: 'zeek', wazuh: 'hids', aggregation: 'siem', correlation: 'siem', pulledpork: 'pulledpork', baseline: 'statistical', archive: 'rsa', tier2: 'tiers' };

/** owned: array of tool ids; seed and after decide the offer. Resolves with the tool id. */
export function chooseTool(app, { seed, after, owned, label }) {
  app.phase('tools');
  return new Promise((resolve) => {
    const offers = toolOffers(seed, after, owned);
    if (!offers.length) return resolve(null);
    const cards = offers.map((id) =>
      h(
        'li.card.tool',
        h('h3.display.small', t(`tools.${id}.name`)),
        h('p', t(`tools.${id}.desc`)),
        button(t('tools.choose'), () => {
          app.audio.tick();
          app.unlock(CODEX_FOR[id], null);
          if (id === 'wazuh' || id === 'pulledpork' || id === 'zeek') app.unlock('securityOnion', null);
          resolve(id);
        }, 'primary', { 'data-tool': id })
      )
    );
    const ownedList = owned.length ? h('p.note', `${t('tools.owned')}: ${owned.map((o) => t(`tools.${o}.name`)).join(', ')}`) : null;
    app.render(h('header.phase-head', h('p.kicker', label), h('h2.display', t('tools.heading'))), h('ul.tool-list', cards), ownedList);
    app.panel.querySelector('[data-tool]')?.focus({ preventScroll: true });
  });
}

export async function toolsScreen(app, ctx) {
  const c = app.save.campaign;
  const id = await chooseTool(app, { seed: c.seed, after: ctx.n, owned: c.tools, label: ctx.label });
  if (id) {
    c.tools.push(id);
    app.persist();
  }
  return id;
}
