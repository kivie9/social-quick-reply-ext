import { generateComments, getReadiness } from './generate.js';
import { AiError } from './ai-client.js';
import { ERROR_CODE, MESSAGE } from '../shared/messages.js';
import { hasConsent } from '../shared/storage.js';
import { refreshRemoteCatalog } from '../shared/catalog-sync.js';

// Keep the published catalog current; does nothing unless the stored copy is older than 6 hours.
void refreshRemoteCatalog();

/** Sites the content script runs on; keep in sync with manifest.json content_scripts. */
export const CONTENT_ORIGINS = Object.freeze([
  'https://www.facebook.com',
  'https://web.facebook.com',
  'https://x.com',
  'https://twitter.com',
  'https://www.threads.com',
  'https://www.threads.net',
]);

/**
 * Accepts messages only from this extension's own content script running on
 * one of the supported sites. Rejects anything from other extensions or sites.
 * @param {chrome.runtime.MessageSender} sender
 */
function isTrustedContentSender(sender) {
  if (sender.id !== chrome.runtime.id) return false;
  const url = sender.url ?? sender.tab?.url ?? '';
  return CONTENT_ORIGINS.some((origin) => url === origin || url.startsWith(`${origin}/`));
}

/** @param {unknown} error */
function toErrorResponse(error) {
  if (error instanceof AiError) return { ok: false, error: { code: error.code, detail: error.detail } };
  console.error('[Gõ Giùm] Unexpected error', error);
  return { ok: false, error: { code: ERROR_CODE.PROVIDER_ERROR, detail: '' } };
}

/**
 * @param {any} message
 * @returns {Promise<object>}
 */
async function handleMessage(message) {
  switch (message?.type) {
    case MESSAGE.STATUS:
      return { ok: true, data: await getReadiness() };
    case MESSAGE.GENERATE:
      return { ok: true, data: await generateComments(message.payload) };
    case MESSAGE.OPEN_OPTIONS:
      await chrome.runtime.openOptionsPage();
      return { ok: true, data: null };
    default:
      return { ok: false, error: { code: ERROR_CODE.BAD_REQUEST, detail: 'unknown message' } };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!isTrustedContentSender(sender)) return false;
  handleMessage(message).then(sendResponse, (error) => sendResponse(toErrorResponse(error)));
  return true; // keep the channel open for the async response
});

chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === chrome.runtime.OnInstalledReason.INSTALL && !(await hasConsent())) {
    await chrome.runtime.openOptionsPage();
  }
});

chrome.action.onClicked.addListener(() => {
  void chrome.runtime.openOptionsPage();
});

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== 'open-panel') return;
  const tabId = tab?.id ?? (await chrome.tabs.query({ active: true, currentWindow: true }))[0]?.id;
  if (tabId === undefined) return;
  try {
    await chrome.tabs.sendMessage(tabId, { type: MESSAGE.OPEN_PANEL });
  } catch {
    // The active tab is not a supported site or has no content script; nothing to do.
  }
});
