import { deepFreeze } from './deep-freeze.js';

/**
 * Domain catalog: relationships, personalities, occasions and styles.
 * Pure data, shared by the content script, service worker and options page.
 */

/** @typedef {'male' | 'female'} Gender */

/**
 * A relationship decides the address pair. `call` is what the writer calls the
 * recipient (by the recipient's gender); `self` is how the writer refers to
 * themselves (by the writer's gender).
 * @typedef {{
 *   id: string,
 *   label: string,
 *   call: Record<Gender, string>,
 *   self: Record<Gender, string>,
 *   tone: string,
 *   regional?: Record<string, { call?: Partial<Record<Gender, string>>, self?: Partial<Record<Gender, string>> }>,
 * }} Relation
 */

/** @type {readonly Relation[]} */
export const RELATIONS = [];

/**
 * @typedef {{ id: string, label: string, summary: string, rules: readonly string[] }} Personality
 * @type {readonly Personality[]}
 */
export const PERSONALITIES = [];

/**
 * @typedef {{ id: string, label: string, solemn?: boolean }} Occasion
 * `solemn` occasions force no emoji and no humour.
 * @type {readonly Occasion[]}
 */
export const OCCASIONS = [];

/** @type {readonly { id: string, label: string, summary: string, instruction: string }[]} */
export const STYLES = [];

/** @type {readonly { id: string, label: string, instruction: string }[]} */
export const LENGTHS = [];

/** Bounds and default for the "theo số ký tự" length. */
export const LENGTH_CHARS = Object.freeze({ min: 20, max: 800, fallback: 200 });

/**
 * The sentence that tells the model how long to write.
 * @param {string} id  a LENGTHS id
 * @param {number} chars  used only when id is 'chars'
 */
export function lengthInstruction(id, chars) {
  if (id === 'chars') return `khoảng ${chars} ký tự (không quá ${Math.round(chars * 1.2)} ký tự, tính cả dấu cách và emoji)`;
  return findById(LENGTHS, id).instruction;
}

/** @type {readonly { id: string, label: string, instruction: string }[]} */
export const EMOJI_LEVELS = [];

/** @type {readonly { id: string, label: string, instruction: string }[]} */
export const REGIONS = [];

/** @type {readonly { id: string, label: string, instruction: string }[]} */
export const REFINEMENTS = [];

export const GENDERS = deepFreeze([
  { id: 'female', label: 'Nữ' },
  { id: 'male', label: 'Nam' },
]);

export const AGE_RANGES = deepFreeze([
  { id: 'under-18', label: 'Dưới 18' },
  { id: '18-24', label: '18–24' },
  { id: '25-34', label: '25–34' },
  { id: '35-49', label: '35–49' },
  { id: '50-plus', label: '50 trở lên' },
]);

/**
 * A template bundles a recipient with a writing personality and style.
 * `call`/`self` optionally override the relation's default address pair.
 * @typedef {{
 *   id: string,
 *   name: string,
 *   relationId: string,
 *   gender: Gender,
 *   personalityId: string,
 *   styleId: string,
 *   call?: string,
 *   self?: string,
 *   regionId?: string,
 *   active?: boolean,
 *   readComments?: boolean,
 *   autoRemember?: boolean,
 * }} Template
 */

/** @type {readonly Template[]} */
export const DEFAULT_TEMPLATES = [];

/**
 * Finds an item by id, falling back to the first entry.
 * @template {{ id: string }} T
 * @param {readonly T[]} list
 * @param {string | undefined} id
 * @returns {T}
 */
export function findById(list, id) {
  return list.find((item) => item.id === id) ?? list[0];
}

/** @param {string} word */
const capitalize = (word) => word.charAt(0).toLocaleUpperCase('vi') + word.slice(1);

/**
 * @typedef {{ id: string, label: string, summary: string, rules: readonly string[] }} PersonalityItem
 * @typedef {{ id: string, label: string, summary: string, instruction: string }} StyleItem
 * @typedef {{
 *   relations: Relation[], personalities: PersonalityItem[], styles: StyleItem[],
 *   overrides: { relations: Relation[], personalities: PersonalityItem[], styles: StyleItem[] },
 *   callWords: string[], selfWords: string[],
 *   hidden: { relations: string[], personalities: string[], styles: string[], callWords: string[], selfWords: string[] },
 * }} CustomCatalog
 * `overrides` holds edited copies of built-in entries, keyed by the built-in id.
 */

/** @returns {CustomCatalog} */
export function emptyCustomCatalog() {
  return {
    relations: [], personalities: [], styles: [],
    overrides: { relations: [], personalities: [], styles: [] },
    callWords: [], selfWords: [],
    hidden: { relations: [], personalities: [], styles: [], callWords: [], selfWords: [] },
  };
}

/**
 * What the user added next to the built-in recipient types, personalities,
 * styles and address words. Each context (content script, worker, options
 * page) loads it from storage into here before reading templates, so the
 * lookups below see it. Built-ins always come first.
 */
let custom = emptyCustomCatalog();

/** @param {CustomCatalog} catalog */
export function setCustomCatalog(catalog) {
  const empty = emptyCustomCatalog();
  custom = { ...empty, ...catalog, hidden: { ...empty.hidden, ...catalog.hidden }, overrides: { ...empty.overrides, ...catalog.overrides } };
}

/** A built-in list with the user's edited copies swapped in, same order and ids. */
const withOverrides = (builtIns, overrides) => builtIns.map((item) => overrides.find((o) => o.id === item.id) ?? item);

/** Built-in entries as the user has left them (edited copies included). */
export const builtInRelations = () => withOverrides(RELATIONS, custom.overrides.relations);
export const builtInPersonalities = () => withOverrides(PERSONALITIES, custom.overrides.personalities);
export const builtInStyles = () => withOverrides(STYLES, custom.overrides.styles);

export const allRelations = () => [...builtInRelations(), ...custom.relations];
export const allPersonalities = () => [...builtInPersonalities(), ...custom.personalities];
export const allStyles = () => [...builtInStyles(), ...custom.styles];

/**
 * True when the user has edited a built-in entry (it can be restored).
 * @param {'relations' | 'personalities' | 'styles'} kind
 * @param {string} id
 */
export const isOverridden = (kind, id) => custom.overrides[kind].some((o) => o.id === id);

/**
 * Entries the user switched off. They stay saved and keep working in templates
 * that already use them; they are just left out of the pickers.
 * @param {'relations' | 'personalities' | 'styles'} kind
 * @param {string} id
 */
export const isHidden = (kind, id) => custom.hidden[kind].includes(id);

/**
 * For a picker: what is switched on, plus `keepId` (what is already chosen) so
 * an old choice does not vanish. Never empty.
 * @template {{ id: string }} T
 * @param {'relations' | 'personalities' | 'styles'} kind
 * @param {T[]} list
 * @param {string} [keepId]
 * @returns {T[]}
 */
function visible(kind, list, keepId) {
  const shown = list.filter((item) => item.id === keepId || !isHidden(kind, item.id));
  return shown.length > 0 ? shown : list.slice(0, 1);
}

export const activePersonalities = (keepId) => visible('personalities', allPersonalities(), keepId);
export const activeStyles = (keepId) => visible('styles', allStyles(), keepId);

/** A template is on unless the user switched it off. @param {{ active?: boolean }} template */
export const isTemplateActive = (template) => template.active !== false;

/** Words people use to call the recipient, for the suggestion lists. */
export const BASE_CALL_WORDS = [];
/** Words people use for themselves. */
export const BASE_SELF_WORDS = [];

/** @param {readonly string[]} base @param {readonly string[]} extra */
const unique = (base, extra) => [...new Set([...base, ...extra])];
/** Suggestions for the call and self boxes: switched-off words are left out. */
export const callWords = () => unique(BASE_CALL_WORDS, custom.callWords).filter((w) => !custom.hidden.callWords.includes(w));
export const selfWords = () => unique(BASE_SELF_WORDS, custom.selfWords).filter((w) => !custom.hidden.selfWords.includes(w));
/** @param {'callWords' | 'selfWords'} kind @param {string} word */
export const isWordHidden = (kind, word) => custom.hidden[kind].includes(word);

/**
 * The words for a relation in a region: Trung says "o" for the father's sister
 * and "mi/tau" between close friends, where Bắc and Nam say "cô" and "mày/tao".
 * @param {Relation} relation
 * @param {string} [regionId]
 * @returns {{ call: Record<Gender, string>, self: Record<Gender, string> }}
 */
export function wordsFor(relation, regionId) {
  const local = (regionId && relation.regional?.[regionId]) || {};
  return {
    call: { ...relation.call, ...local.call },
    self: { ...relation.self, ...local.self },
  };
}

/**
 * What the user picks to say who they write to. A relation whose word depends
 * on the recipient's gender ("chú/cô") is split in two ("Chú", "Cô"), so the
 * relation and the gender are one choice and cannot disagree. Relations that
 * use one word for both ("bạn", "bác") stay a single choice.
 * @typedef {{ id: string, label: string, relationId: string, gender: Gender | null }} RelationChoice
 * @param {string} [regionId]  the regional voice, which can change the words
 * @param {string} [keepId]  a relation to keep listed even if switched off
 * @returns {RelationChoice[]}
 */
export function relationChoices(regionId, keepId) {
  return buildRelationChoices(regionId, visible('relations', allRelations(), keepId));
}

/**
 * @param {string | undefined} regionId
 * @param {Relation[]} relations
 * @returns {RelationChoice[]}
 */
function buildRelationChoices(regionId, relations) {
  const choices = [];
  for (const relation of relations) {
    const call = wordsFor(relation, regionId).call;
    if (call.male === call.female) {
      choices.push({ id: `${relation.id}:any`, label: relation.label, relationId: relation.id, gender: null });
      continue;
    }
    for (const gender of /** @type {const} */ (['male', 'female'])) {
      const word = call[gender];
      // "Chú/cô (em của bố)" → "Chú (em của bố)" / "Cô (em của bố)"
      const split = relation.label.match(/^[^/]+\/\S+(.*)$/);
      const label = split ? `${capitalize(word)}${split[1]}` : `${relation.label} · gọi ${word}`;
      choices.push({ id: `${relation.id}:${gender}`, label, relationId: relation.id, gender });
    }
  }
  return choices;
}

/**
 * The choice id matching a saved relation and gender.
 * @param {string} relationId
 * @param {Gender} gender
 * @param {string} [regionId]
 */
export function relationChoiceId(relationId, gender, regionId) {
  const all = buildRelationChoices(regionId, allRelations());
  const options = all.filter((c) => c.relationId === relationId);
  return (options.find((c) => c.gender === gender) ?? options[0] ?? all[0]).id;
}

/** @param {string} choiceId  @param {string} [regionId]  @returns {RelationChoice} */
export function findRelationChoice(choiceId, regionId) {
  const all = buildRelationChoices(regionId, allRelations());
  return all.find((c) => c.id === choiceId) ?? all[0];
}

/**
 * Resolves the address pair for a template given the writer's gender.
 * @param {Template} template
 * @param {Gender} writerGender
 * @param {string} [regionId]  the writer's own region, used when the template sets none
 * @returns {{ call: string, self: string, relation: Relation }}
 */
export function resolveAddress(template, writerGender, regionId) {
  const relation = findById(allRelations(), template.relationId);
  const recipientGender = template.gender === 'male' ? 'male' : 'female';
  const selfGender = writerGender === 'male' ? 'male' : 'female';
  const words = wordsFor(relation, template.regionId ?? regionId);
  return {
    relation,
    call: template.call?.trim() || words.call[recipientGender],
    self: template.self?.trim() || words.self[selfGender],
  };
}
