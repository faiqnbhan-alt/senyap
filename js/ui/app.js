// The game controller: save data, modes, and the loop of one night
// (tune -> night -> triage -> dawn -> tool). Screens render into the panel.

import { t, setLanguage, lang } from './i18n.js';
import { load, save, defaultSave } from './store.js';
import { h, clear, button, prefersReducedMotion } from './dom.js';
import { Scene } from './scene.js';
import { Fx } from './fx.js';
import { Audio } from './audio.js';
import { hostById, hostByIp } from '../engine/world.js';
import { RULE_N1, RULE_HANDOVER, nightDef, trayFor, newRunSeed, pulledPorkGrant, CAMPAIGN } from '../engine/campaign.js';
import { cloneRule, sameClauses, TILES } from '../engine/rule.js';
import { addMatrix } from '../engine/classify.js';
import { tuneScreen } from './screens/tune.js';
import { nightScreen } from './screens/night.js';
import { triageScreen } from './screens/triage.js';
import { dawnScreen } from './screens/dawn.js';
import { toolsScreen } from './screens/tools.js';
import { checkScreen } from './screens/check.js';
import { titleScreen, endScreen } from './screens/title.js';
import { openCodex, openRecord } from './screens/dialogs.js';
import { endlessFlow, dailyFlow } from './screens/modes.js';

export class App {
  constructor() {
    this.params = new URLSearchParams(location.search);
    this.demo = this.params.get('demo') === '1';
    this.fast = this.params.get('fast') === '1';
    this.reduced = prefersReducedMotion();
    this.save = load();
    this.audio = new Audio();
    this.audio.muted = this.save.settings.muted;
    this.streak = 0;
    this.panel = document.getElementById('panel');
    this.stage = document.getElementById('stage');
    this.barTitle = document.getElementById('bar-title');
    this.barInfo = document.getElementById('bar-info');
    this.sr = document.getElementById('sr');
  }

  async boot() {
    const urlLang = this.params.get('lang');
    await setLanguage(urlLang || this.save.settings.lang || 'en');
    document.body.classList.toggle('reduced', this.reduced);
    this.scene = new Scene(document.getElementById('scene'), { reduced: this.reduced });
    this.fx = new Fx(document.getElementById('fx'), { reduced: this.reduced });
    this.scene.start();
    this.buildBar();
    const unlock = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlock, { capture: true });
    window.addEventListener('keydown', unlock, { capture: true });
    window.__senyap = this; // for the screenshot and performance scripts
    const night = Number(this.params.get('night'));
    if (night >= 1 && night <= CAMPAIGN.length) {
      this.newCampaign(this.demo ? 'senyap-demo' : this.params.get('seed') || newRunSeed(), night);
      return this.campaignLoop();
    }
    return this.home();
  }

  // ---------------------------------------------------------------- chrome

  buildBar() {
    const bar = document.getElementById('bar-actions');
    clear(bar);
    this.muteBtn = button('', () => this.toggleMute(), 'ghost icon-btn', { 'aria-pressed': String(this.audio.muted) });
    this.langBtn = button('', () => this.toggleLang(), 'ghost', {});
    bar.append(
      button(t('ui.codex'), () => openCodex(this), 'ghost', { 'data-testid': 'codex' }),
      button(t('ui.recordShort'), () => openRecord(this), 'ghost', { 'data-testid': 'record', 'aria-label': t('ui.record'), title: t('ui.record') }),
      this.langBtn,
      this.muteBtn
    );
    this.refreshBar();
  }

  refreshBar() {
    this.muteBtn.textContent = this.audio.muted ? '♪̸' : '♪';
    this.muteBtn.setAttribute('aria-label', this.audio.muted ? t('ui.unmute') : t('ui.mute'));
    this.muteBtn.setAttribute('title', this.audio.muted ? t('ui.unmute') : t('ui.mute'));
    this.muteBtn.setAttribute('aria-pressed', String(this.audio.muted));
    this.langBtn.textContent = lang() === 'ms' ? 'EN' : 'BM';
    this.langBtn.setAttribute('aria-label', lang() === 'ms' ? 'English' : 'Bahasa Melayu');
    this.langBtn.setAttribute('title', lang() === 'ms' ? 'English' : 'Bahasa Melayu');
  }

  setBar(title, info = '') {
    this.barTitle.textContent = title;
    this.barInfo.textContent = info;
  }

  toggleMute() {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.muted);
    this.save.settings.muted = this.audio.muted;
    this.persist();
    this.refreshBar();
  }

  async toggleLang() {
    const next = lang() === 'ms' ? 'en' : 'ms';
    await setLanguage(next);
    this.save.settings.lang = next;
    this.persist();
    this.buildBar();
    if (this.onLanguage) this.onLanguage();
  }

  persist() {
    save(this.save);
  }

  announce(text) {
    this.sr.textContent = '';
    setTimeout(() => (this.sr.textContent = text), 30);
  }

  phase(name) {
    document.body.dataset.phase = name;
  }

  render(...nodes) {
    clear(this.panel);
    this.panel.scrollTop = 0;
    for (const n of nodes.flat()) if (n) this.panel.appendChild(n);
    const focus = this.panel.querySelector('[data-autofocus]');
    if (focus) focus.focus({ preventScroll: true });
  }

  /** Pace: shorter in ?fast=1 (screenshots), a little slower in ?demo=1 (video). */
  pace(ms) {
    if (this.fast) return Math.max(20, ms / 8);
    if (this.demo) return ms * 1.15;
    return ms;
  }

  // ---------------------------------------------------------------- codex and record

  unlock(key, example) {
    if (this.save.codex[key]) return false;
    this.save.codex[key] = { at: Date.now(), example: example || null };
    if (this.current) (this.current.newCodex ||= []).push(key);
    this.persist();
    return true;
  }

  hostName(ipOrId) {
    return (hostByIp(ipOrId) || hostById(ipOrId))?.name || ipOrId;
  }

  storyText(e) {
    const s = { ...e.story, hostName: this.hostName(e.story.host) };
    return t(`story.${e.story.key}`, s);
  }

  eventExample(e, nightLabel) {
    return t('codex.examples.event', { night: nightLabel, clock: e.clock, src: e.src, dst: e.dst, dport: e.dport, story: this.storyText(e) });
  }

  addTotals(res) {
    const tt = this.save.totals;
    const m = addMatrix(tt, res.matrix);
    Object.assign(tt, m);
    tt.closedByMistake += res.rows.filter((r) => r.handling === 'closedByMistake').length;
    tt.escalatedByMistake += res.rows.filter((r) => r.handling === 'escalatedByMistake').length;
    tt.nights += 1;
    this.persist();
  }

  // ---------------------------------------------------------------- home

  home() {
    document.body.classList.remove('dawn');
    this.current = null;
    this.scene.setDawn(false, 1200);
    this.scene.clearOutcome();
    this.audio.silence();
    this.setBar('');
    this.onLanguage = () => this.home();
    titleScreen(this);
  }

  newCampaign(seed, startAt = 1) {
    const rulesByNight = {};
    for (let n = 1; n < startAt; n++) rulesByNight[n] = cloneRule(n === 1 ? RULE_N1 : RULE_HANDOVER);
    this.save.campaign = {
      seed,
      next: startAt,
      rule: cloneRule(startAt <= 2 ? RULE_N1 : RULE_HANDOVER),
      rulesByNight,
      tools: [],
      granted: [],
      archiveUsed: false,
      scores: {},
      complete: false,
    };
    this.persist();
  }

  async startCampaign() {
    if (!this.save.campaign || this.save.campaign.complete) this.newCampaign(this.demo ? 'senyap-demo' : this.params.get('seed') || newRunSeed());
    return this.campaignLoop();
  }

  async runCheck(phase) {
    await checkScreen(this, phase);
  }

  // ---------------------------------------------------------------- campaign

  campaignCtx(n) {
    const c = this.save.campaign;
    const def = nightDef(n);
    let rule;
    if (def.start === 'n1') rule = cloneRule(RULE_N1);
    else if (def.start === 'handover') rule = cloneRule(RULE_HANDOVER);
    else rule = cloneRule(c.rule);
    const previous = n === 1 ? null : c.rulesByNight[n - 1] || c.rule;
    return {
      mode: 'campaign',
      n,
      def,
      key: def.key,
      seed: c.seed,
      locked: def.locked,
      rule,
      committed: previous ? cloneRule(previous) : null,
      tools: new Set(c.tools),
      tray: trayFor(n, c.granted),
      label: t('ui.nightLabel', n),
      name: t(`nights.${def.key}.name`),
      brief: t(`nights.${def.key}.brief`),
      newCodex: [],
    };
  }

  async campaignLoop() {
    for (;;) {
      const c = this.save.campaign;
      if (!c || c.next > CAMPAIGN.length) return this.finishCampaign();
      const n = c.next;
      // A tool choice left open when the player stopped after dawn.
      if (c.pendingTool) {
        document.body.classList.add('dawn');
        this.scene.setDawn(true, 600);
        await toolsScreen(this, { n: c.pendingTool, label: t('ui.nightLabel', c.pendingTool) });
        c.pendingTool = null;
        this.persist();
      }
      // PulledPork: one extra tile each night.
      if (c.tools.includes('pulledpork') && n > 1) {
        const marker = `night${n}`;
        if (!c.granted.includes(marker)) {
          const tile = pulledPorkGrant(n, c.granted.filter((g) => TILES[g]));
          c.granted.push(marker);
          if (tile) {
            c.granted.push(tile);
            this.pendingGrant = tile;
          }
          this.persist();
        }
      }
      const ctx = this.campaignCtx(n);
      const action = await this.playNight(ctx);
      if (action === 'replay') continue;
      if (action === 'home') return this.home();
    }
  }

  /** Commit the rule at the start of the night: rev goes up when the clauses changed. */
  commitRule(ctx) {
    const base = ctx.committed;
    if (base && !sameClauses(base, ctx.rule)) {
      ctx.rule.rev = base.rev + 1;
      this.unlock('sidRev', `sid ${ctx.rule.sid}: rev ${base.rev} → ${ctx.rule.rev}`);
    } else if (base) ctx.rule.rev = base.rev;
  }

  async playNight(ctx) {
    document.body.classList.remove('dawn');
    this.current = ctx;
    this.scene.clearOutcome();
    this.scene.setDawn(false, 800);
    this.audio.silence();
    this.setBar([ctx.label, ctx.name].filter(Boolean).join(' · '));
    this.onLanguage = null;
    const started = await tuneScreen(this, ctx);
    if (started === 'home') return 'home';
    this.audio.roomTone(true);
    if (ctx.def?.waves) await nightScreen(this, ctx, { waves: true });
    else await nightScreen(this, ctx);
    await triageScreen(this, ctx);
    const action = await dawnScreen(this, ctx);
    return this.afterDawn(ctx, action);
  }

  async afterDawn(ctx, action) {
    if (ctx.mode !== 'campaign') return action;
    const c = this.save.campaign;
    if (action === 'replay') return 'replay';
    // Save at the natural stopping point.
    c.rule = cloneRule(ctx.rule);
    c.rulesByNight[ctx.n] = cloneRule(ctx.lastRule || ctx.rule);
    c.scores[ctx.n] = ctx.result.score;
    c.next = ctx.n + 1;
    c.pendingTool = ctx.n < CAMPAIGN.length ? ctx.n : null;
    this.persist();
    if (action === 'home') return 'home';
    if (c.pendingTool) {
      await toolsScreen(this, ctx);
      c.pendingTool = null;
      this.persist();
    }
    return 'next';
  }

  async finishCampaign() {
    const c = this.save.campaign;
    if (c && !c.complete) {
      c.complete = true;
      const total = Object.values(c.scores).reduce((s, x) => s + x, 0);
      c.total = total;
      if (this.save.best.campaign == null || total > this.save.best.campaign) this.save.best.campaign = total;
      this.persist();
    }
    await endScreen(this);
  }

  async endless() {
    await endlessFlow(this);
  }

  async daily() {
    await dailyFlow(this);
  }

  resetCampaign() {
    this.save.campaign = null;
    this.persist();
  }

  wipe() {
    this.save = defaultSave();
    this.persist();
  }
}
