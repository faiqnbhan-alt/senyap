// Before-and-after check: four scenario questions before night 1 and four
// parallel ones after night 6. Results stay on the device; the copy line is
// anonymous: SENYAP-CHECK v1 pre=a/4 post=b/4 items=xxxx-xxxx lang=en

import { t, tv, lang } from '../i18n.js';
import { h, button, copyText } from '../dom.js';

export function resultLine(check, language) {
  const fmt = (r) => (r ? `${r.score}/${r.answers.length}` : 'NA');
  const bits = (r) => (r ? r.answers.map((a, i) => (a === r.correct[i] ? '1' : '0')).join('') : 'NA');
  return `SENYAP-CHECK v1 pre=${fmt(check.pre)} post=${fmt(check.post)} items=${bits(check.pre)}-${bits(check.post)} lang=${language}`;
}

export function checkScreen(app, phase) {
  app.phase('check');
  return new Promise((resolve) => {
    const qs = tv(`check.${phase}`);
    const answers = [];
    app.setBar(t('check.heading', phase));

    const ask = (i) => {
      if (i >= qs.length) return finish();
      const q = qs[i];
      app.render(
        h('header.phase-head', h('p.kicker', t('check.progress', i + 1, qs.length)), h('h2.display', t('check.heading', phase))),
        i === 0 ? h('p.hint', t('check.intro')) : null,
        h('p.question', { tabindex: '-1', 'data-autofocus': '' }, q.q),
        h(
          'div.answers',
          q.a.map((text, j) =>
            button(text, () => {
              answers.push(j);
              ask(i + 1);
            }, 'answer', { 'data-answer': j })
          )
        ),
        h('div.actions', button(t('check.skip'), () => resolve('skipped'), 'ghost small', { 'data-testid': 'check-skip' }))
      );
    };

    const finish = () => {
      const correct = qs.map((q) => q.correct);
      const score = answers.reduce((s, a, i) => s + (a === correct[i] ? 1 : 0), 0);
      app.save.check[phase] = { answers, correct, score, at: Date.now() };
      app.persist();
      const pre = app.save.check.pre;
      const post = app.save.check.post;
      const line = resultLine(app.save.check, lang());
      const status = h('p.note', { role: 'status' });
      const summary = phase === 'pre' ? t('check.result', score, qs.length) : pre ? t('check.both', pre.score, post.score, qs.length) : t('check.onlyPost', post.score, qs.length);
      const why = phase === 'pre' ? h('p.note', t('check.noAnswersYet')) : null;
      app.render(
        h('header.phase-head', h('h2.display', t('check.heading', phase))),
        h('p.total', summary),
        why,
        phase === 'post' ? h('pre.mono.result-line', { 'data-testid': 'result-line' }, line) : null,
        phase === 'post'
          ? h('div.actions', button(t('check.copyLine'), async () => {
              const ok = await copyText(line);
              status.textContent = ok ? t('ui.copied') : t('ui.copyFailed');
            }, 'secondary', { 'data-testid': 'copy-line' }))
          : null,
        status,
        h('div.actions', button(t('check.done'), () => resolve('done'), 'primary', { 'data-testid': 'check-done', 'data-autofocus': '' }))
      );
    };

    ask(0);
  });
}
