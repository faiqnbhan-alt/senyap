// The four classes, and the two rates that are easy to mix up.
// An event's class depends on two facts only: did an alert fire, and was
// there an incident? (Week 9, slide 59.) TP and FP describe an alert;
// TN and FN describe the absence of one.

export const CLASSES = ['TP', 'FP', 'FN', 'TN'];

export function classify(alerted, malicious) {
  if (alerted) return malicious ? 'TP' : 'FP';
  return malicious ? 'FN' : 'TN';
}

export function emptyMatrix() {
  return { TP: 0, FP: 0, FN: 0, TN: 0 };
}

export function addMatrix(a, b) {
  return { TP: a.TP + b.TP, FP: a.FP + b.FP, FN: a.FN + b.FN, TN: a.TN + b.TN };
}

/** events: [{ malicious }], alerted: Set of event ids */
export function matrixOf(events, alerted) {
  const m = emptyMatrix();
  for (const e of events) m[classify(alerted.has(e.id), e.malicious)]++;
  return m;
}

/** False positive rate = FP / (FP + TN): the share of harmless events that raised an alert. */
export function falsePositiveRate(m) {
  const d = m.FP + m.TN;
  return d === 0 ? null : m.FP / d;
}

/** Share of alerts that were real = TP / (TP + FP). Also called precision. */
export function shareOfAlertsReal(m) {
  const d = m.TP + m.FP;
  return d === 0 ? null : m.TP / d;
}

/** Share of attacks that raised an alert = TP / (TP + FN). Also called detection rate. */
export function shareOfAttacksAlerted(m) {
  const d = m.TP + m.FN;
  return d === 0 ? null : m.TP / d;
}

/** Standard error of a proportion, for "unchanged within sampling error". */
export function proportionSE(p, n) {
  if (n === 0 || p == null) return null;
  return Math.sqrt((p * (1 - p)) / n);
}
