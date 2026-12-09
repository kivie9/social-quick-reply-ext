import { countOccurrences } from './text-match.js';

/**
 * @typedef {import('./strategies.js').InsertStrategy} InsertStrategy
 *
 * @typedef {'success' | 'failed' | 'manual' | 'error'} RunStatus
 *
 * @typedef {Object} RunResult
 * @property {string} strategyId
 * @property {RunStatus} status
 * @property {string} detail
 * @property {number} durationMs
 *
 * @typedef {Object} RunDeps
 * @property {(element: HTMLElement) => string} readText
 * @property {(element: HTMLElement) => void} prepare   Focus and place the caret.
 * @property {number} timeoutMs
 * @property {number} pollMs
 * @property {() => number} [now]
 * @property {(ms: number) => Promise<void>} [sleep]
 */

const defaultNow = () => Date.now();
const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Polls `predicate` until it returns true or the timeout passes.
 * @param {() => boolean} predicate
 * @param {{ timeoutMs: number, pollMs: number, now?: () => number, sleep?: (ms: number) => Promise<void> }} options
 * @returns {Promise<boolean>}
 */
export async function waitFor(predicate, { timeoutMs, pollMs, now = defaultNow, sleep = defaultSleep }) {
  const deadline = now() + timeoutMs;
  for (;;) {
    if (predicate()) return true;
    if (now() >= deadline) return false;
    await sleep(pollMs);
  }
}

/**
 * Runs one strategy and verifies the result by checking that the editor now
 * contains one more copy of `text` than before.
 * @param {InsertStrategy} strategy
 * @param {HTMLElement} element
 * @param {string} text
 * @param {RunDeps} deps
 * @returns {Promise<RunResult>}
 */
export async function runStrategy(strategy, element, text, deps) {
  const now = deps.now ?? defaultNow;
  const startedAt = now();
  const finish = (status, detail) => ({
    strategyId: strategy.id,
    status,
    detail,
    durationMs: Math.round(now() - startedAt),
  });

  try {
    deps.prepare(element);
    const before = countOccurrences(deps.readText(element), text);
    const outcome = await strategy.insert(element, text);
    const detail = outcome.detail ?? '';

    if (!strategy.verifiable) {
      return finish(outcome.ok ? 'manual' : 'failed', detail);
    }

    const inserted = await waitFor(
      () => countOccurrences(deps.readText(element), text) > before,
      { timeoutMs: deps.timeoutMs, pollMs: deps.pollMs, now, sleep: deps.sleep },
    );
    return finish(inserted ? 'success' : 'failed', detail);
  } catch (error) {
    const message = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    return finish('error', message);
  }
}

/**
 * Tries strategies in order and stops at the first one that either verifiably
 * succeeds or hands over to the user (manual paste).
 * @param {readonly InsertStrategy[]} strategies
 * @param {HTMLElement} element
 * @param {string} text
 * @param {RunDeps} deps
 * @returns {Promise<RunResult[]>}
 */
export async function runUntilSuccess(strategies, element, text, deps) {
  const results = [];
  for (const strategy of strategies) {
    const result = await runStrategy(strategy, element, text, deps);
    results.push(result);
    if (result.status === 'success' || result.status === 'manual') break;
  }
  return results;
}
