// npm run perf
// Measures frame times while night 4's 120 events animate, at 1280x720,
// once at normal speed and once with Chrome's CPU throttled 4x (to stand in
// for a slower laptop). Frame times come from requestAnimationFrame.

import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const server = await startServer(0);
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch({ args: ['--enable-gpu-rasterization', '--ignore-gpu-blocklist'] });

async function measure(throttle) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await page.goto(`${base}/?night=4&seed=perf&nosw=1`);
  await page.waitForSelector('[data-testid=start-night]');
  if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await page.click('[data-testid=start-night]');
  await page.waitForTimeout(800);
  const result = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const times = [];
        let last = performance.now();
        const start = last;
        const inFlight = [];
        const tick = (now) => {
          times.push(now - last);
          last = now;
          const s = window.__senyap.scene;
          inFlight.push(s.travellers.filter((tr) => now >= tr.t0 && now <= tr.t0 + tr.dur).length);
          if (now - start < 8000) requestAnimationFrame(tick);
          else resolve({ times, events: s.travellers.length, maxInFlight: Math.max(...inFlight) });
        };
        requestAnimationFrame(tick);
      })
  );
  await context.close();
  const t = result.times.slice(5);
  const avg = t.reduce((s, x) => s + x, 0) / t.length;
  const sorted = t.slice().sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)];
  const slow = t.filter((x) => x > 1000 / 50).length / t.length;
  return { throttle, frames: t.length, fps: 1000 / avg, avgMs: avg, p95Ms: p95, over20ms: slow, events: result.events, maxInFlight: result.maxInFlight };
}

const rows = [];
for (const throttle of [1, 4]) rows.push(await measure(throttle));
const version = browser.version();
await browser.close();
server.close();

console.log('SENYAP scene performance, night 4 (120 events), 1280x720, 8 s sample after the night starts');
console.log(`Browser: Chromium ${version} (Playwright, headless) on this machine`);
for (const r of rows) {
  console.log(`CPU x${r.throttle}: ${r.fps.toFixed(1)} fps average, ${r.avgMs.toFixed(2)} ms/frame, p95 ${r.p95Ms.toFixed(2)} ms, frames over 20 ms: ${(r.over20ms * 100).toFixed(1)}%, events ${r.events}, at most ${r.maxInFlight} lights in flight`);
}
const ok = rows[0].fps >= 58;
console.log(ok ? 'PASS: holds 60 fps at normal speed.' : 'FAIL: below 58 fps average at normal speed.');
process.exit(ok ? 0 : 1);
