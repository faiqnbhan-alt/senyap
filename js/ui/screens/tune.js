// Brief and tune: one card of intelligence, then the rule built from tiles.
// The preview replays the rule on last night's traffic and shows only a count.

import { t } from '../i18n.js';
import { h, button } from '../dom.js';
import { TILES, SLOTS, placeTile, removeSlot, isReachable, matches, sameClauses, tileFor, toSnort } from '../../engine/rule.js';
import { campaignEvents, prehistoryEvents, replayArchive, endlessEvents } from '../../engine/campaign.js';

/** Worded form for sentences, e.g. "port 6200". */
export function syntaxOf(slot, value) {
  return t(`tune.syntax.${slot}`, value);
}

/** The raw Snort token a tile adds, e.g. 6200 or content:"KLP1"; */
export function tokenOf(slot, value) {
  if (slot === 'content') return `content:"${value}";`;
  if (slot === 'dsize') return `dsize:${value};`;
  return value;
}

/** The rule as one line of Snort, drawn as slots. Placed tiles in unlocked rules are buttons. */
export function ruleLine(rule, { editable = false, onRemove = null, compact = false, snapped = null } = {}) {
  const tok = (text, cls = '') => h(`span.tok${cls ? `.${cls}` : ''}`, text);
  const slot = (s, fallback) => {
    const v = rule[s];
    if (v == null) return h('span.tok.slot.empty', { title: t(`tiles.empty.${s}`) }, fallback);
    if (editable && onRemove) {
      return h('button.tok.slot.filled', { type: 'button', 'data-slot': s, 'aria-label': t('tune.remove', `${t(`tune.slots.${s}`)} ${v}`), onclick: () => onRemove(s) }, v);
    }
    return h('span.tok.slot.filled', v);
  };
  const opt = (s, render) => (rule[s] == null ? null : editable && onRemove ? h('button.tok.slot.filled', { type: 'button', 'data-slot': s, 'aria-label': t('tune.remove', render), onclick: () => onRemove(s) }, `${render};`) : tok(`${render};`, 'slot filled'));
  const parts = [
    tok(rule.action || 'alert', 'kw'),
    slot('proto', 'ip'),
    slot('src', 'any'),
    tok('any'),
    slot('dir', '<>'),
    slot('dst', 'any'),
    slot('dport', 'any'),
    tok('(', 'paren'),
    tok(`msg:"${rule.msg}";`, 'opt'),
    opt('content', `content:"${rule.content}"`),
    opt('dsize', `dsize:${rule.dsize}`),
    tok(`classtype:${rule.classtype};`, 'opt'),
    tok(`sid:${rule.sid};`, 'opt'),
    tok(`rev:${rule.rev};`, 'opt'),
    tok(')', 'paren'),
  ];
  const line = h(`div.snort${compact ? '.compact' : ''}`, { role: 'group', 'aria-label': t('tune.yourRule') });
  parts.forEach((p) => p && line.append(p, ' '));
  if (snapped) line.querySelector(`[data-slot="${snapped}"]`)?.classList.add('snap');
  return line;
}

function previousEvents(app, ctx) {
  if (ctx.mode === 'campaign' && ctx.n > 1) return campaignEvents(ctx.seed, ctx.n - 1, ctx.n - 1 === 6 ? [] : undefined);
  if (ctx.mode === 'endless' && ctx.level > 1) return endlessEvents(ctx.seed, ctx.level - 1);
  return null;
}

export function tuneScreen(app, ctx, { wave = null } = {}) {
  app.phase('tune');
  if (!wave) {
    app.unlock('snortRule', t('codex.examples.rule', { rule: toSnort(ctx.rule) }));
    app.unlock('homeNet', null);
    app.unlock('securityOnion', null);
  }
  return new Promise((resolve) => {
    const prev = previousEvents(app, ctx);
    const lastRule = ctx.committed;
    let message = '';
    let archiveView = null;
    let toolView = null;

    const count = (rule, events) => events.reduce((n, e) => n + (matches(rule, e) ? 1 : 0), 0);

    function update(rule, note = '') {
      ctx.rule = rule;
      message = note;
      draw();
    }

    // Drag a tile onto the rule line to snap it into its slot (tap works too).
    let drag = null;
    let suppressClick = false;
    function startDrag(ev, id, el) {
      // Touch keeps scrolling the panel; on touch screens a tap places the tile.
      if (ev.pointerType === 'touch' || (ev.button !== undefined && ev.button !== 0)) return;
      drag = { id, x: ev.clientX, y: ev.clientY, el, ghost: null, pointerId: ev.pointerId };
    }
    function moveDrag(ev) {
      if (!drag) return;
      const dx = ev.clientX - drag.x;
      const dy = ev.clientY - drag.y;
      if (!drag.ghost && Math.hypot(dx, dy) > 8) {
        drag.ghost = h('div.drag-ghost', h('code', tokenOf(TILES[drag.id].slot, TILES[drag.id].value)));
        document.body.append(drag.ghost);
        app.panel.querySelector('.snort')?.classList.add('drop-target');
      }
      if (drag.ghost) {
        ev.preventDefault();
        drag.ghost.style.transform = `translate(${ev.clientX + 6}px, ${ev.clientY + 6}px)`;
      }
    }
    function endDrag(ev) {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (!d.ghost) return;
      d.ghost.remove();
      const zone = app.panel.querySelector('.snort');
      zone?.classList.remove('drop-target');
      const r = zone?.getBoundingClientRect();
      if (r && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top - 20 && ev.clientY <= r.bottom + 20) {
        const tile = TILES[d.id];
        if (ctx.rule[tile.slot] !== tile.value) onTile(d.id);
      }
      // The click that follows a drag must not toggle the tile again.
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 50);
    }
    const cancelDrag = () => {
      if (drag?.ghost) drag.ghost.remove();
      drag = null;
    };
    window.addEventListener('pointermove', moveDrag, { passive: false });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', cancelDrag);
    const finish = (value) => {
      cancelDrag();
      window.removeEventListener('pointermove', moveDrag);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', cancelDrag);
      resolve(value);
    };

    let snapped = null;
    function onTile(id) {
      if (suppressClick) return;
      const tile = TILES[id];
      snapped = tile.slot;
      if (ctx.rule[tile.slot] === tile.value) {
        snapped = null;
        update(removeSlot(ctx.rule, tile.slot), tile.slot === 'proto' && ctx.rule.dport ? t('tune.portNeedsProto') : '');
        return;
      }
      let next = placeTile(ctx.rule, id);
      if (!isReachable(next) && tile.slot === 'dport') next = placeTile(next, 'proto:tcp');
      app.audio.tick();
      update(next);
    }

    function onRemove(slot) {
      const hadPort = slot === 'proto' && ctx.rule.dport != null;
      update(removeSlot(ctx.rule, slot), hadPort ? t('tune.portNeedsProto') : '');
    }

    function runArchive() {
      const past = archivePast(app, ctx);
      const res = replayArchive(ctx.rule, past);
      archiveView = h(
        'ul.archive-list',
        res.map((r) => h('li', t('archive.perNight', labelOf(r.label), r.found.length, null)))
      );
      draw();
    }

    function runArchiveTool() {
      const c = app.save.campaign;
      const past = [];
      for (let n = 1; n < ctx.n; n++) past.push({ label: `n${n}`, events: campaignEvents(ctx.seed, n, n === 6 ? [] : undefined), rule: c.rulesByNight[n] });
      const res = replayArchive(ctx.rule, past);
      let caught = 0;
      let extra = 0;
      for (const r of res) for (const e of r.found) e.malicious ? caught++ : extra++;
      c.archiveUsed = true;
      app.persist();
      toolView = h('p.note', t('archive.toolResult', caught, extra));
      draw();
    }

    function draw() {
      const editable = !ctx.locked;
      const rev = ctx.committed && !sameClauses(ctx.committed, ctx.rule) ? ctx.committed.rev + 1 : ctx.rule.rev;
      const shown = { ...ctx.rule, rev };
      const header = wave
        ? h('header.phase-head', h('p.kicker', `${ctx.label} · ${t('night.wave', wave)}`), h('h2.display', t('night.editRule')))
        : h('header.phase-head', h('p.kicker', ctx.label), h('h2.display', ctx.name));

      const intel = wave
        ? null
        : h('section.card.paper.intel', h('p.card-label', t('intel')), h('p.brief', ctx.brief));

      let note = null;
      if (!wave && ctx.mode === 'campaign' && (ctx.n === 1 || ctx.n === 2)) {
        note = h('section.card.note', h('p.card-label', t('handover.label')), h('p', t(`handover.n${ctx.n}`)));
      } else if (!wave && ctx.mode === 'campaign' && ctx.n === 3) {
        note = h('p.note', t('handover.unlocked'));
      }
      const grant = app.pendingGrant && !wave ? h('p.note.grant', t('tools.granted', syntaxOf(TILES[app.pendingGrant].slot, TILES[app.pendingGrant].value))) : null;

      const ruleBox = h(
        'section.rule-box',
        h('div.row-between', h('h3.label', t('tune.yourRule')), ctx.locked ? h('span.badge', t('tune.locked')) : h('span.rev', t('tune.revNote', ctx.rule.rev, rev))),
        ruleLine(shown, { editable, onRemove, snapped }),
        editable ? h('p.hint', t('tune.every')) : null,
        message ? h('p.note', { role: 'status' }, message) : null
      );

      let tray = null;
      if (editable) {
        const groups = SLOTS.map((s) => {
          const ids = ctx.tray.filter((id) => TILES[id].slot === s);
          if (!ids.length) return null;
          return h(
            'div.tray-group',
            h('p.tray-label', t(`tune.slots.${s}`)),
            h(
              'div.tiles',
              ids.map((id) => {
                const tile = TILES[id];
                const placed = ctx.rule[tile.slot] === tile.value;
                return h(
                  'button.tile',
                  { type: 'button', 'aria-pressed': String(placed), 'data-tile': id, class: placed ? 'placed' : '', onclick: () => onTile(id), onpointerdown: (ev) => startDrag(ev, id) },
                  h('code', tokenOf(tile.slot, tile.value)),
                  h('span.gloss', t(`tiles.${id}`))
                );
              })
            )
          );
        });
        tray = h('section.tray', h('h3.label', t('tune.tray')), groups);
      }

      let preview;
      if (prev) {
        const n = count(ctx.rule, prev);
        const was = lastRule ? count(lastRule, prev) : null;
        preview = h('p.preview', { role: 'status' }, t('tune.preview', n), was != null && !sameClauses(lastRule, ctx.rule) ? ` ${t('tune.previewWas', was)}` : '');
      } else {
        preview = h('p.preview', t('tune.previewNone'));
      }

      const extras = [];
      if (!wave && ctx.def?.archive) {
        extras.push(h('section.card.archive', h('p.card-label', t('archive.heading')), button(t('tune.archiveRun'), runArchive, 'secondary', { 'data-testid': 'archive-run' }), archiveView));
      }
      if (!wave && ctx.mode === 'campaign' && ctx.tools.has('archive') && ctx.n > 1) {
        const used = app.save.campaign.archiveUsed;
        extras.push(h('section.card.archive', button(t('tune.archiveTool'), runArchiveTool, 'secondary', { disabled: used && !toolView ? true : null, 'data-testid': 'archive-tool' }), toolView || (used ? h('p.note', t('tune.archiveDone')) : null)));
      }

      const start = button(wave ? t('night.nextWave', wave) : t('tune.start'), () => {
        app.pendingGrant = null;
        finish('start');
      }, 'primary big', { 'data-testid': 'start-night', 'data-autofocus': '' });

      app.render(header, intel, note, grant, ruleBox, preview, ...extras, tray, h('div.actions.sticky-start', start));
    }

    draw();
  });
}

export function labelOf(label) {
  if (label.startsWith('p')) return t('summary.prevShift', Number(label.slice(1)));
  return t('summary.yourNight', Number(label.slice(1)));
}

/** The archive for night 5: the previous shift's nights and the player's nights 1 to 4. */
export function archivePast(app, ctx) {
  const c = app.save.campaign;
  const past = prehistoryEvents(ctx.seed);
  for (let n = 1; n < ctx.n; n++) {
    past.push({ label: `n${n}`, events: campaignEvents(ctx.seed, n), rule: c.rulesByNight[n] || (n === 1 ? c.rule : c.rule) });
  }
  return past;
}

export { tileFor };
