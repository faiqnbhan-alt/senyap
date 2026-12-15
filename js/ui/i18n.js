// Text lookup. English is the base; other languages fall back to it per key.
import en from '../../content/en.js';

let current = en;
let currentLang = 'en';
const loaded = { en };

export async function setLanguage(lang) {
  if (!loaded[lang]) {
    try {
      loaded[lang] = (await import(`../../content/${lang}.js`)).default;
    } catch {
      loaded[lang] = en;
    }
  }
  current = loaded[lang];
  currentLang = lang;
  document.documentElement.lang = lang === 'ms' ? 'ms' : 'en';
}

export function lang() {
  return currentLang;
}

function lookup(table, path) {
  let v = table;
  for (const k of path) {
    if (v == null) return undefined;
    v = v[k];
  }
  return v;
}

/** t('summary.score', 120) -> string. Functions receive the extra arguments. */
export function t(key, ...args) {
  const path = key.split('.');
  let v = lookup(current, path);
  if (v === undefined) v = lookup(en, path);
  if (v === undefined) {
    console.error(`missing text: ${key}`);
    return key;
  }
  return typeof v === 'function' ? v(...args) : v;
}

/** Raw value (arrays, objects) with English fallback. */
export function tv(key) {
  const path = key.split('.');
  const v = lookup(current, path);
  return v === undefined ? lookup(en, path) : v;
}
