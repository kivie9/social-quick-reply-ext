/**
 * @typedef {Object} Logger
 * @property {(...args: unknown[]) => void} debug
 * @property {(...args: unknown[]) => void} info
 * @property {(...args: unknown[]) => void} warn
 * @property {(...args: unknown[]) => void} error
 */

/**
 * Creates a console logger with a fixed prefix. Debug and info output can be
 * switched off from config; warnings and errors are always shown.
 * @param {string} prefix
 * @param {{ verbose: boolean }} options
 * @returns {Logger}
 */
export function createLogger(prefix, { verbose }) {
  const tag = `[${prefix}]`;
  const noop = () => {};
  return Object.freeze({
    debug: verbose ? (...args) => console.debug(tag, ...args) : noop,
    info: verbose ? (...args) => console.info(tag, ...args) : noop,
    warn: (...args) => console.warn(tag, ...args),
    error: (...args) => console.error(tag, ...args),
  });
}
