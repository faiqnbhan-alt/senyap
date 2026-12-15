// npm run shots
// Plays the whole campaign (plus endless, daily, codex, record and the check)
// at 1280x720 and 390x844 through real clicks, saves a screenshot of every
// phase in shots/<size>/, and fails on console errors, failed requests,
// text overflow or controls outside the screen.

import { chromium } from 'playwright';
import { mkdir, rm } from 'node:fs/promises';
import { startServer } from './serve.mjs';

const SIZES = [
  { name: '1280x720', width: 1280, height: 720 },
  { name: '390x844', width: 390, height: 844, mobile: true },
];
const LANG = process.env.LANG_PARAM || '';

const server = await startServer(0);
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();
const problems = [];
let shotCount = 0;

/** Runs in the page: text overflow and controls outside the screen. */
function layoutIssues([vw, vh]) {
  // vw, vh: the real screen size. On a phone the layout viewport grows to fit
  // content that is too wide, so window.innerWidth would hide the problem.
  const issues = [];
  if (window.innerWidth > vw + 1) issues.push(`layout viewport grew to ${window.innerWidth}px: something is wider than the ${vw}px screen`);
  if (document.documentElement.scrollWidth > vw + 1) issues.push(`page scrolls sideways (${document.documentElement.scrollWidth} > ${vw})`);
  const visible = (el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const scroller = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (/(auto|scroll)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1) return p;
    }
    return null;
  };
  const blockParent = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const d = getComputedStyle(p).display;
      if (d !== 'inline' && d !== 'contents') return p;
    }
    return null;
  };
  const roots = [...document.querySelectorAll('#panel, #bar, dialog[open]')];
  for (const root of roots) {
    for (const el of root.querySelectorAll('*')) {
      if (!visible(el) || el.closest('svg')) continue;
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!hasText) continue;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (s.display !== 'inline' && el.scrollWidth > el.clientWidth + 1 && !/(auto|scroll)/.test(s.overflowX)) {
        issues.push(`text overflows its box: <${el.tagName.toLowerCase()} class="${el.className}"> "${el.textContent.trim().slice(0, 40)}"`);
      }
      const bp = blockParent(el);
      if (bp) {
        const br = bp.getBoundingClientRect();
        const ps = getComputedStyle(bp);
        const right = br.right - parseFloat(ps.borderRightWidth || 0);
        if (r.right > right + 2 && !/(auto|scroll|hidden)/.test(ps.overflowX)) {
          issues.push(`text sticks out of <${bp.tagName.toLowerCase()} class="${bp.className}">: "${el.textContent.trim().slice(0, 40)}"`);
        }
      }
      if (r.right > vw + 1) issues.push(`text past the right edge: "${el.textContent.trim().slice(0, 40)}"`);
    }
  }
  for (const b of document.querySelectorAll('button, a[href], input, select, textarea')) {
    if (!visible(b)) continue;
    const r = b.getBoundingClientRect();
    if (r.left < -1 || r.right > vw + 1) issues.push(`control outside the screen sideways: "${b.textContent.trim().slice(0, 30)}"`);
    if ((r.top < -1 || r.bottom > vh + 1) && !scroller(b)) issues.push(`control below/above the screen and not in a scroll area: "${b.textContent.trim().slice(0, 30)}"`);
  }
  return [...new Set(issues)];
}

async function run(size) {
  const dir = `shots/${size.name}${LANG ? `-${LANG}` : ''}`;
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: 1, hasTouch: !!size.mobile, isMobile: !!size.mobile });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base }).catch(() => {});
  const page = await context.newPage();
  const log = (kind, text) => problems.push(`[${size.name}] ${kind}: ${text}`);
  page.on('console', (m) => { if (m.type() === 'error') log('console error', m.text()); });
  page.on('pageerror', (e) => log('page error', e.message));
  page.on('requestfailed', (r) => log('request failed', `${r.url()} ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 400) log('HTTP error', `${r.status()} ${r.url()}`); });
  page.on('request', (r) => { if (!r.url().startsWith(base) && !r.url().startsWith('data:')) log('external request', r.url()); });

  let n = 0;
  const shot = async (name) => {
    n++;
    shotCount++;
    await page.waitForTimeout(120);
    await page.screenshot({ path: `${dir}/${String(n).padStart(2, '0')}-${name}.png` });
    for (const issue of await page.evaluate(layoutIssues, [size.width, size.height])) log(`layout @ ${name}`, issue);
  };
  const click = async (sel) => {
    const el = page.locator(sel).first();
    await el.scrollIntoViewIfNeeded();
    await el.click();
  };
  const phase = (p) => page.waitForFunction((x) => document.body.dataset.phase === x, p, { timeout: 30000 });

  await page.goto(`${base}/?fast=1&nosw=1&seed=shots${LANG ? `&lang=${LANG}` : ''}`);
  await page.waitForSelector('[data-testid=start]');
  await shot('title');

  // Before-check: answer it with a mix of right and wrong answers.
  await click('[data-testid=check-pre]');
  await shot('check-pre-question');
  for (const a of [0, 2, 1, 0]) await click(`[data-answer="${a}"]`);
  await shot('check-pre-result');
  await click('[data-testid=check-done]');
  await click('[data-testid=start]');

  for (let night = 1; night <= 6; night++) {
    await phase('tune');
    await page.waitForTimeout(500); // let the morning palette fade back to night
    if (night === 3) {
      for (const s of ['src', 'dport', 'dsize']) await click(`button.tok.slot[data-slot="${s}"]`);
    }
    if (night === 4) await click('[data-tile="src:notscanner"]');
    if (night === 5) {
      await click('[data-tile="content:klp"]');
      await click('[data-testid=archive-run]');
    }
    await shot(`n${night}-tune`);
    await click('[data-testid=start-night]');
    if (night === 6) {
      for (let w = 1; w <= 2; w++) {
        await page.waitForSelector('[data-testid=keep-rule]', { timeout: 30000 });
        if (w === 1) {
          await shot('n6-wave-over');
          await click('[data-testid=edit-rule]');
          await phase('tune');
          await click('[data-tile="content:klp1"]');
          await shot('n6-retune');
          await click('[data-testid=start-night]');
        } else {
          await click('[data-testid=keep-rule]');
        }
      }
    } else {
      await page.waitForTimeout(500);
      await shot(`n${night}-night`);
    }
    await phase('triage');
    await page.waitForTimeout(150);
    await shot(`n${night}-triage`);

    // Work the queue through the real buttons. Night 3: close the first attack by mistake.
    const tickets = await page.evaluate(() => window.__senyap.current.triage.tickets.map((t) => ({ id: t.id, bad: window.__senyap.current.triage.isMalicious(t.id) })));
    let decided = 0;
    let mistake = night === 3;
    for (const tk of tickets) {
      const left = await page.evaluate(() => window.__senyap.current.triage.minutesLeft);
      const open = await page.evaluate((id) => !window.__senyap.current.triage.verdicts.has(id), tk.id);
      if (!open) continue;
      if (left < 2) break;
      await click(`[data-ticket="${tk.id}"]`);
      const types = ['transaction', 'session', 'hostlog'];
      for (const ty of types) {
        const btn = page.locator(`.detail [data-evidence="${ty}"]:not([disabled])`);
        if (await btn.count()) {
          await btn.first().click();
          break;
        }
      }
      const canDecide = await page.locator('.detail [data-verdict="close"]:not([disabled])').count();
      if (!canDecide) {
        if (size.mobile) await click('[data-testid=back-to-queue]');
        continue;
      }
      let verdict = tk.bad ? 'escalate' : 'close';
      if (mistake && tk.bad) {
        verdict = 'close';
        mistake = false;
      }
      await click(`.detail [data-verdict="${verdict}"]`);
      decided++;
      if (decided === 1) await shot(`n${night}-verdict`);
      if (size.mobile) await click('[data-testid=back-to-queue]');
    }
    await click('[data-testid=end-shift]');
    if (await page.locator('[data-testid=confirm-end]').count()) {
      await shot(`n${night}-end-confirm`);
      await click('[data-testid=confirm-end]');
    }
    await phase('dawn');
    await page.waitForTimeout(700);
    await shot(`n${night}-dawn-reveal`);
    await page.waitForSelector('[data-action="next"]', { timeout: 60000 });
    await page.waitForTimeout(300);
    await shot(`n${night}-dawn`);
    await page.evaluate(() => document.querySelector('.summary')?.scrollIntoView({ block: 'end' }));
    await shot(`n${night}-dawn-summary`);
    await click('[data-action="next"]');
    if (night < 6) {
      await page.waitForSelector('[data-tool]');
      await shot(`n${night}-tools`);
      const preferred = ['zeek', 'wazuh', 'aggregation', 'correlation', 'baseline', 'tier2', 'pulledpork', 'archive'];
      const offered = await page.$$eval('[data-tool]', (bs) => bs.map((b) => b.dataset.tool));
      const pick = preferred.find((p) => offered.includes(p)) || offered[0];
      await click(`[data-tool="${pick}"]`);
    }
  }

  // Campaign end and after-check
  await page.waitForSelector('[data-testid=check-post]');
  await shot('campaign-end');
  await click('[data-testid=check-post]');
  for (const a of [1, 2, 2, 1]) await click(`[data-answer="${a}"]`);
  await click('[data-testid=copy-line]');
  await shot('check-post-result');
  const line = await page.textContent('[data-testid=result-line]');
  if (!/^SENYAP-CHECK v1 pre=\d\/4 post=\d\/4 items=[01]{4}-[01]{4} lang=\w+$/.test(line.trim())) log('check line', `unexpected result line: ${line}`);
  await click('[data-testid=check-done]');
  await page.waitForSelector('[data-testid=endless]');
  await shot('title-after-campaign');

  await click('[data-testid=codex]');
  await shot('codex');
  await click('[data-testid=dialog-close]');
  await click('[data-testid=record]');
  await shot('record');
  await click('[data-testid=dialog-close]');

  // One endless night and today's shift
  await click('[data-testid=endless]');
  await phase('tune');
  await shot('endless-tune');
  await click('[data-testid=start-night]');
  await phase('triage');
  await click('[data-testid=end-shift]');
  if (await page.locator('[data-testid=confirm-end]').count()) await click('[data-testid=confirm-end]');
  await page.waitForSelector('[data-action="home"]', { timeout: 60000 });
  await shot('endless-dawn');
  await click('[data-action="home"]');
  await page.waitForSelector('[data-testid=daily]');
  await click('[data-testid=daily]');
  await phase('tune');
  await click('[data-testid=start-night]');
  await phase('triage');
  await click('[data-testid=end-shift]');
  if (await page.locator('[data-testid=confirm-end]').count()) await click('[data-testid=confirm-end]');
  await page.waitForSelector('[data-testid=daily-line]', { timeout: 60000 });
  await page.evaluate(() => document.querySelector('[data-testid=daily-line]').scrollIntoView({ block: 'center' }));
  await shot('daily-dawn');
  const daily = await page.textContent('[data-testid=daily-line]');
  if (!/^SENYAP \d{4}-\d{2}-\d{2} {2}■\d+ □\d+ ●\d+ ○\d+ {2}[+-]\d+$/.test(daily.trim())) log('daily line', `unexpected: ${daily}`);
  await click('[data-action="home"]');

  // Language switch, then back
  await click('#bar-actions button:nth-child(3)');
  await page.waitForTimeout(200);
  await shot('title-language');
  await click('#bar-actions button:nth-child(3)');

  // Reload: progress and record survive
  await page.reload();
  await page.waitForSelector('[data-testid=endless]');

  // Keyboard: every control can be reached and shows focus
  await page.keyboard.press('Tab');
  const focusVisible = await page.evaluate(() => {
    const el = document.activeElement;
    return el && el !== document.body && getComputedStyle(el).outlineStyle !== 'none';
  });
  if (!focusVisible) log('keyboard', 'first Tab does not show a visible focus outline');
  await shot('keyboard-focus');

  await context.close();
}

try {
  for (const size of SIZES) await run(size);
} catch (err) {
  problems.push(`script failed: ${err.stack || err.message}`);
} finally {
  await browser.close();
  server.close();
}

console.log(`Saved ${shotCount} screenshots under shots/.`);
if (problems.length) {
  console.log(`${problems.length} problem(s):`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log('No console errors, no failed requests, no text overflow, no controls outside the screen.');
