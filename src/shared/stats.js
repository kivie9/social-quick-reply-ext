// Usage counters, kept only on this device. They hold counts and ids, never
// the text of a post or comment and never a person's name.

/** How many days of daily counts are kept. */
export const STATS_DAYS = 90;
/** Entries kept per breakdown (by style of talking, by site, by AI). */
const MAX_KEYS = 60;
const SITES = ['facebook', 'x', 'threads'];

/**
 * @typedef {{ gen: number, pick: number, send: number, err: number }} Counts
 * @typedef {{
 *   since: string,
 *   days: Record<string, Counts>,
 *   templates: Record<string, Counts>,
 *   platforms: Record<string, Counts>,
 *   ais: Record<string, Counts>,
 * }} Stats
 *
 * What happened, as reported by the worker (generate) and the page (pick).
 * `templateKey` is a template id, or 'custom' for the Tùy chỉnh tab; `ai` is
 * the label of the AI that answered, or 'demo'.
 * @typedef {{ type: 'generate', platform: string, templateKey: string, ai: string, ok: boolean, fallback: boolean }
 *   | { type: 'pick', platform: string, templateKey: string, sent: boolean }} StatEvent
 */

const emptyCounts = () => ({ gen: 0, pick: 0, send: 0, err: 0 });

/** @param {Date} date  @returns {string} local day as YYYY-MM-DD */
export function dayKey(date) {
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** @param {unknown} value @returns {Record<string, unknown>} */
const asObject = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? /** @type {Record<string, unknown>} */ (value) : {});

/** @param {unknown} raw @returns {Counts} */
function normalizeCounts(raw) {
  const v = asObject(raw);
  const n = (/** @type {unknown} */ x) => (Number.isFinite(Number(x)) && Number(x) > 0 ? Math.floor(Number(x)) : 0);
  return { gen: n(v.gen), pick: n(v.pick), send: n(v.send), err: n(v.err) };
}

/**
 * @param {unknown} raw
 * @param {(key: string) => boolean} keep
 * @returns {Record<string, Counts>}
 */
function normalizeMap(raw, keep) {
  /** @type {Record<string, Counts>} */
  const out = {};
  for (const [key, value] of Object.entries(asObject(raw))) {
    if (!keep(key) || Object.keys(out).length >= MAX_KEYS * 2) continue;
    out[key] = normalizeCounts(value);
  }
  return out;
}

/** @param {unknown} raw @returns {Stats} */
export function normalizeStats(raw) {
  const v = asObject(raw);
  const days = normalizeMap(v.days, (key) => /^\d{4}-\d{2}-\d{2}$/.test(key));
  const kept = Object.keys(days).sort().slice(-STATS_DAYS);
  /** @type {Record<string, Counts>} */
  const recent = {};
  for (const key of kept) recent[key] = days[key];
  const label = (/** @type {string} */ key) => key.length > 0 && key.length <= 60;
  return {
    since: typeof v.since === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.since) ? v.since : '',
    days: recent,
    templates: normalizeMap(v.templates, label),
    platforms: normalizeMap(v.platforms, (key) => SITES.includes(key)),
    ais: normalizeMap(v.ais, label),
  };
}

/**
 * Adds one event. Pure: returns a new Stats.
 * @param {Stats} stats
 * @param {StatEvent} event
 * @param {Date} now
 * @returns {Stats}
 */
export function recordEvent(stats, event, now) {
  const next = normalizeStats(stats);
  const today = dayKey(now);
  if (!next.since) next.since = today;
  const touch = (/** @type {Record<string, Counts>} */ map, /** @type {string} */ key) => {
    const slot = (map[key] ??= emptyCounts());
    return slot;
  };
  /** @type {Counts[]} */
  const slots = [touch(next.days, today)];
  if (SITES.includes(event.platform)) slots.push(touch(next.platforms, event.platform));
  const template = String(event.templateKey || 'custom').slice(0, 60);
  slots.push(touch(next.templates, template));
  if (event.type === 'generate') {
    slots.push(touch(next.ais, String(event.ai || 'demo').slice(0, 60)));
    // Every request counts as one; a failed one also counts as an error.
    for (const slot of slots) {
      slot.gen += 1;
      if (!event.ok) slot.err += 1;
    }
  } else {
    for (const slot of slots.slice(0, 3)) {
      slot.pick += 1;
      if (event.sent) slot.send += 1;
    }
  }
  return normalizeStats(next);
}

/**
 * Totals and the last `days` days, oldest first, for display.
 * @param {Stats} stats
 * @param {Date} now
 * @param {number} days
 */
export function summarize(stats, now, days) {
  const total = emptyCounts();
  for (const counts of Object.values(stats.days)) {
    total.gen += counts.gen;
    total.pick += counts.pick;
    total.send += counts.send;
    total.err += counts.err;
  }
  const series = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = dayKey(date);
    series.push({ day: key, ...(stats.days[key] ?? emptyCounts()) });
  }
  return { total, series };
}
