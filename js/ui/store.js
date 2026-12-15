// localStorage, wrapped so private browsing or full storage never breaks play.

const KEY = 'senyap.v1';

export function defaultSave() {
  return {
    version: 1,
    settings: { muted: false, lang: 'en' },
    campaign: null,
    codex: {},
    totals: { TP: 0, FP: 0, FN: 0, TN: 0, closedByMistake: 0, escalatedByMistake: 0, nights: 0 },
    best: { campaign: null, endless: null },
    daily: {},
    check: { pre: null, post: null },
  };
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const data = JSON.parse(raw);
    if (!data || data.version !== 1) return defaultSave();
    return { ...defaultSave(), ...data, settings: { ...defaultSave().settings, ...data.settings } };
  } catch {
    return defaultSave();
  }
}

export function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
