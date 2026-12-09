// Downloads the published catalog and keeps the stored copy up to date.
// Only the service worker and the options page call this; the content script
// reads the stored copy through storage.js.

import { CATALOG_MAX_AGE_MS, applyCatalogData, fetchCatalog } from './remote-catalog.js';
import { getRemoteCatalog, setRemoteCatalog } from './storage.js';

/** After a failed download, do not try again for this long. */
const RETRY_AFTER_FAILURE_MS = 10 * 60 * 1000;

let inFlight = null;
let failedAt = 0;

/**
 * Downloads the catalog if the stored copy is missing or older than
 * CATALOG_MAX_AGE_MS. If the download fails, the stored copy stays in use.
 * @param {{ force?: boolean }} [options]
 * @returns {Promise<{ version: string, fetchedAt: number, data: any } | null>}
 */
export function refreshRemoteCatalog({ force = false } = {}) {
  inFlight ??= doRefresh(force).finally(() => {
    inFlight = null;
  });
  return inFlight;
}

/** @param {boolean} force */
async function doRefresh(force) {
  const cached = await getRemoteCatalog();
  const fresh = cached !== null && Date.now() - cached.fetchedAt < CATALOG_MAX_AGE_MS;
  if (!force && fresh) return cached;
  if (!force && Date.now() - failedAt < RETRY_AFTER_FAILURE_MS) return cached;
  try {
    const data = await fetchCatalog();
    const entry = { version: data.version, fetchedAt: Date.now(), data };
    await setRemoteCatalog(entry);
    applyCatalogData(data);
    failedAt = 0;
    return entry;
  } catch (error) {
    failedAt = Date.now();
    console.warn('[Gõ Giùm] Không tải được danh mục, dùng bản đã lưu', error);
    return cached;
  }
}
