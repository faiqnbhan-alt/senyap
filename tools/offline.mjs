// node tools/offline.mjs
// Loads the game once (the service worker caches it), cuts the network,
// reloads, and starts night 1. Fails if anything needed the network.

import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const server = await startServer(0);
const base = `http://localhost:${server.address().port}`;
const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${base}/`);
await page.waitForSelector('[data-testid=start]');
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForTimeout(1500); // let the install step finish caching
await page.reload();
await page.waitForSelector('[data-testid=start]');
await page.evaluate(() => navigator.serviceWorker.ready);
await context.setOffline(true);
server.close();
await page.reload();
await page.waitForSelector('[data-testid=start]', { timeout: 10000 });
await page.click('[data-testid=start]');
await page.waitForSelector('[data-testid=start-night]', { timeout: 10000 });
await page.click('#bar-actions button:nth-child(3)'); // Malay content must also be cached
await page.waitForTimeout(500);
const lang = await page.evaluate(() => document.documentElement.lang);
await browser.close();
const ok = errors.length === 0 && lang === 'ms';
console.log(ok ? 'PASS: offline reload works, night 1 starts, Malay loads from the cache.' : `FAIL: ${errors.join('; ')} lang=${lang}`);
process.exit(ok ? 0 : 1);
