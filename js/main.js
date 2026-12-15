import { App } from './ui/app.js';

const app = new App();
app.boot().catch((err) => {
  console.error(err);
});

// Work offline after the first load (network first, cache as fallback).
// Same origin only; the game makes no external requests.
const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
if ('serviceWorker' in navigator && secure && !new URLSearchParams(location.search).has('nosw')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
