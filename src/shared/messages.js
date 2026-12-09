/** Message types exchanged between the content script and the service worker. */
export const MESSAGE = Object.freeze({
  /** content → worker: generate comment options. */
  GENERATE: 'gogium/generate',
  /** content → worker: is the extension ready (consent + API key)? */
  STATUS: 'gogium/status',
  /** content → worker: open the options page. */
  OPEN_OPTIONS: 'gogium/open-options',
  /** worker → content: keyboard shortcut pressed. */
  OPEN_PANEL: 'gogium/open-panel',
});

/** Error codes returned by the worker; the UI maps them to Vietnamese text. */
export const ERROR_CODE = Object.freeze({
  NO_CONSENT: 'no-consent',
  NO_API_KEY: 'no-api-key',
  NO_PERMISSION: 'no-permission',
  BAD_REQUEST: 'bad-request',
  INVALID_KEY: 'invalid-key',
  MODEL_NOT_FOUND: 'model-not-found',
  RATE_LIMITED: 'rate-limited',
  TIMEOUT: 'timeout',
  NETWORK: 'network',
  BAD_RESPONSE: 'bad-response',
  PROVIDER_ERROR: 'provider-error',
  CATALOG_UNAVAILABLE: 'catalog-unavailable',
});
