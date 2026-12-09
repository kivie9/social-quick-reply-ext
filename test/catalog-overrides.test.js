import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCustomCatalog } from '../src/shared/settings-model.js';
import {
  allPersonalities,
  allRelations,
  allStyles,
  isOverridden,
  resolveAddress,
  setCustomCatalog,
  wordsFor,
  findRelationChoice,
  RELATIONS,
} from '../src/shared/catalog.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

describe('built-in catalog entries can be edited', () => {
  it('keeps overrides only for built-in ids', () => {
    const catalog = normalizeCustomCatalog({
      overrides: {
        relations: [{ id: 'friend', label: 'Bạn cũ', call: { male: 'bạn', female: 'bạn' }, self: { male: 'mình', female: 'mình' }, tone: 'thân' }, { id: 'nope', label: 'Lạ', call: 'x' }],
        styles: [{ id: 'cheerful', label: 'Vui hết cỡ', summary: 'Vui', instruction: 'vui hết cỡ' }],
      },
    });
    assert.equal(catalog.overrides.relations.length, 1);
    assert.equal(catalog.overrides.styles.length, 1);
    assert.equal(catalog.overrides.personalities.length, 0);
  });

  it('swaps the edited copy in for the built-in one, same id and position', () => {
    setCustomCatalog(normalizeCustomCatalog({
      overrides: { styles: [{ id: 'cheerful', label: 'Vui hết cỡ', summary: 'Vui', instruction: 'vui hết cỡ' }] },
    }));
    const styles = allStyles();
    assert.equal(styles[0].id, 'cheerful');
    assert.equal(styles[0].label, 'Vui hết cỡ');
    assert.equal(isOverridden('styles', 'cheerful'), true);
    assert.equal(isOverridden('styles', 'warm'), false);
    setCustomCatalog(normalizeCustomCatalog({}));
    assert.equal(allStyles()[0].label, 'Vui vẻ');
  });

  it('keeps the male and female words of an edited relation', () => {
    setCustomCatalog(normalizeCustomCatalog({
      overrides: { relations: [{ id: 'uncle-aunt-paternal', label: 'Chú/cô (em của bố)', call: { male: 'chú', female: 'cô' }, self: { male: 'cháu', female: 'cháu' }, tone: 'lễ phép' }] },
    }));
    const relation = allRelations().find((r) => r.id === 'uncle-aunt-paternal');
    assert.equal(relation.call.male, 'chú');
    assert.equal(relation.call.female, 'cô');
    assert.equal(relation.tone, 'lễ phép');
    setCustomCatalog(normalizeCustomCatalog({}));
  });

  it('feeds the edited words into the address used by the prompt', () => {
    setCustomCatalog(normalizeCustomCatalog({
      overrides: { relations: [{ id: 'friend', label: 'Bạn bè', call: { male: 'ông', female: 'bà' }, self: { male: 'cháu', female: 'cháu' }, tone: 'thân' }] },
    }));
    const { call, self } = resolveAddress({ relationId: 'friend', gender: 'female' }, 'male');
    assert.equal(call, 'bà');
    assert.equal(self, 'cháu');
    assert.equal(wordsFor(RELATIONS.find((r) => r.id === 'friend')).call.male, 'bạn');
    assert.ok(findRelationChoice('friend:female'));
    setCustomCatalog(normalizeCustomCatalog({}));
  });

  it('applies edited personality rules', () => {
    setCustomCatalog(normalizeCustomCatalog({
      overrides: { personalities: [{ id: 'polite', label: 'Lễ phép', summary: 'Ngắn', rules: ['Một câu'] }] },
    }));
    assert.deepEqual(allPersonalities()[0].rules, ['Một câu']);
    setCustomCatalog(normalizeCustomCatalog({}));
  });
});
