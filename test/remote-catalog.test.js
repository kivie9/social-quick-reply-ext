import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CATALOG_SCHEMA, isCatalogLoaded, validateCatalog } from '../src/shared/remote-catalog.js';

const published = () => JSON.parse(fs.readFileSync(new URL('../site/catalog.json', import.meta.url), 'utf8'));

describe('published catalog file', () => {
  it('the file shipped with the site is valid', () => {
    assert.doesNotThrow(() => validateCatalog(published()));
  });

  it('nothing is loaded until a catalog has been applied', () => {
    assert.equal(isCatalogLoaded(), false);
  });

  it('rejects another schema version', () => {
    assert.throws(() => validateCatalog({ ...published(), schema: CATALOG_SCHEMA + 1 }), /schema/);
  });

  it('rejects duplicate ids', () => {
    const raw = published();
    raw.styles.push({ ...raw.styles[0] });
    assert.throws(() => validateCatalog(raw), /trùng id/);
  });

  it('rejects a template that names an unknown relation', () => {
    const raw = published();
    raw.defaultTemplates[0].relationId = 'no-such-relation';
    assert.throws(() => validateCatalog(raw), /không có trong relations/);
  });

  it('rejects a file without the ids the code needs', () => {
    const raw = published();
    raw.occasions = raw.occasions.filter((o) => o.id !== 'general');
    assert.throws(() => validateCatalog(raw), /thiếu mục "general"/);
  });

  it('rejects an empty instruction', () => {
    const raw = published();
    raw.styles[0].instruction = '   ';
    assert.throws(() => validateCatalog(raw), /instruction/);
  });
});
