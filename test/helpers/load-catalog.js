import fs from 'node:fs';
import { applyCatalogData, validateCatalog } from '../../src/shared/remote-catalog.js';

/** Loads the published catalog file, the same data the extension downloads, into the in-memory lists. */
export function loadTestCatalog() {
  const raw = JSON.parse(fs.readFileSync(new URL('../../site/catalog.json', import.meta.url), 'utf8'));
  applyCatalogData(validateCatalog(raw));
}
