// Codex and personal record, shown in a modal dialog.

import { t, tv } from '../i18n.js';
import { h, button, clear, glyph } from '../dom.js';

function openDialog(app, title, body) {
  const dlg = document.getElementById('dialog');
  clear(dlg);
  const close = button(t('ui.close'), () => dlg.close(), 'ghost', { 'data-testid': 'dialog-close' });
  dlg.append(h('div.dialog-inner', h('div.row-between', h('h2.display', title), close), body));
  dlg.showModal();
  close.focus();
}

export function openCodex(app) {
  const entries = tv('codex.entries');
  const unlocked = Object.keys(entries).filter((k) => app.save.codex[k]);
  const body = unlocked.length
    ? h(
        'dl.codex',
        unlocked.flatMap((k) => {
          const e = entries[k];
          const ex = app.save.codex[k].example;
          return [
            h('dt', ['TP', 'FP', 'FN', 'TN'].includes(k) ? glyph(k, 14) : null, ' ', e.term),
            h(
              'dd',
              h('p', e.def),
              e.note ? h('p.note', e.note) : null,
              ex ? h('p.example', h('span.muted', `${t('codex.yourExample')}: `), ex) : null,
              h('p.muted.small', [e.slide && e.slide !== '–' ? t('codex.slide', e.slide) : null, e.source ? t('codex.source', e.source) : null].filter(Boolean).join(' · '))
            ),
          ];
        })
      )
    : h('p', t('codex.empty'));
  openDialog(app, t('codex.heading'), body);
}

export function openRecord(app) {
  const tt = app.save.totals;
  const cell = (cls) => h(`div.cell.c-${cls}`, h('div.cell-top', glyph(cls, 16), h('p.cell-name', app.save.codex[cls] ? t(`dawn.${cls}`) : '')), h('p.cell-count', String(tt[cls])));
  const matrix = h(
    'div.matrix.small',
    h('div.mh.corner'),
    h('div.mh.col', t('dawn.colAttack')),
    h('div.mh.col', t('dawn.colHarmless')),
    h('div.mh.row', t('dawn.rowAlert')),
    cell('TP'),
    cell('FP'),
    h('div.mh.row', t('dawn.rowNoAlert')),
    cell('FN'),
    cell('TN')
  );
  let habit;
  if (!tt.nights) habit = t('record.habitNone');
  else if (tt.FN > tt.FP) habit = t('record.habitFN');
  else if (tt.FP > tt.FN) habit = t('record.habitFP');
  else habit = t('record.habitEven');
  const best = app.save.best;
  const body = h(
    'div',
    h('p.label', t('record.matrix')),
    matrix,
    h('p.lead', { 'data-testid': 'habit' }, habit),
    h('p', t('record.nights', tt.nights)),
    h('p', t('record.closedByMistake', tt.closedByMistake)),
    h('p', t('record.escalatedByMistake', tt.escalatedByMistake)),
    h('p', t('record.bestCampaign', best.campaign ?? t('record.none'))),
    h('p', t('record.bestEndless', best.endless ?? t('record.none')))
  );
  openDialog(app, t('record.heading'), body);
}
