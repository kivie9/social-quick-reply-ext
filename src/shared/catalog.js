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
export const RELATIONS = deepFreeze([
  { id: 'stranger', label: 'Người lạ', call: { male: 'bạn', female: 'bạn' }, self: { male: 'mình', female: 'mình' }, tone: 'thân thiện, an toàn' },
  { id: 'friend', label: 'Bạn bè', call: { male: 'bạn', female: 'bạn' }, self: { male: 'mình', female: 'mình' }, tone: 'thân thiện' },
  { id: 'close-friend', label: 'Bạn thân', call: { male: 'mày', female: 'mày' }, self: { male: 'tao', female: 'tao' }, tone: 'tự nhiên, được trêu', regional: { central: { call: { male: 'mi', female: 'mi' }, self: { male: 'tau', female: 'tau' } } } },
  { id: 'elder-cousin', label: 'Anh/chị (họ, lớn tuổi hơn)', call: { male: 'anh', female: 'chị' }, self: { male: 'em', female: 'em' }, tone: 'thân, có thể đùa nhẹ' },
  { id: 'younger', label: 'Em (nhỏ tuổi hơn)', call: { male: 'em', female: 'em' }, self: { male: 'anh', female: 'chị' }, tone: 'âu yếm, dặn dò' },
  { id: 'uncle-aunt-paternal', label: 'Chú/cô (em của bố)', call: { male: 'chú', female: 'cô' }, self: { male: 'cháu', female: 'cháu' }, tone: 'lễ phép, thân', regional: { central: { call: { female: 'o' } } } },
  { id: 'uncle-aunt-maternal', label: 'Cậu/dì (em của mẹ)', call: { male: 'cậu', female: 'dì' }, self: { male: 'cháu', female: 'cháu' }, tone: 'lễ phép, thân' },
  { id: 'elder-relative', label: 'Bác (anh/chị của bố mẹ)', call: { male: 'bác', female: 'bác' }, self: { male: 'cháu', female: 'cháu' }, tone: 'kính trọng, lễ phép' },
  { id: 'grandparent', label: 'Ông/bà', call: { male: 'ông', female: 'bà' }, self: { male: 'cháu', female: 'cháu' }, tone: 'rất kính trọng' },
  { id: 'elder-neighbor', label: 'Người lớn tuổi (không họ hàng)', call: { male: 'chú', female: 'cô' }, self: { male: 'cháu', female: 'cháu' }, tone: 'lễ phép' },
  { id: 'teacher', label: 'Thầy/cô giáo', call: { male: 'thầy', female: 'cô' }, self: { male: 'em', female: 'em' }, tone: 'biết ơn, trang trọng' },
  { id: 'boss', label: 'Sếp, khách hàng', call: { male: 'anh', female: 'chị' }, self: { male: 'em', female: 'em' }, tone: 'lịch sự, ngắn gọn' },
  { id: 'colleague', label: 'Đồng nghiệp', call: { male: 'anh', female: 'chị' }, self: { male: 'em', female: 'em' }, tone: 'thân thiện' },
]);

/**
 * @typedef {{ id: string, label: string, summary: string, rules: readonly string[] }} Personality
 * @type {readonly Personality[]}
 */
export const PERSONALITIES = deepFreeze([
  {
    id: 'polite',
    label: 'Lễ phép, hiền',
    summary: 'Nhẹ nhàng, kính trọng',
    rules: ['Câu đầy đủ chủ ngữ', 'Dùng "ạ", "dạ" khi nói với người lớn', 'Không tiếng lóng', 'Tối đa 1 emoji nhẹ nhàng như 🌸 hoặc ❤️'],
  },
  {
    id: 'funny',
    label: 'Hài hước, lầy',
    summary: 'Vui, trêu nhẹ',
    rules: ['Câu ngắn', 'Chơi chữ hoặc so sánh bất ngờ', 'Được dùng "trời ơi", "xỉu"', 'Không trêu ngoại hình hay chuyện nhạy cảm'],
  },
  {
    id: 'concise',
    label: 'Ngắn gọn, chân thành',
    summary: '1–2 câu, đi thẳng ý',
    rules: ['Tối đa 2 câu', 'Không mở đầu sáo rỗng', 'Không quá 1 emoji'],
  },
  {
    id: 'warm',
    label: 'Tình cảm, ấm áp',
    summary: 'Nhiều cảm xúc',
    rules: ['Nhắc một mong ước cụ thể, gắn với nội dung bài', 'Dùng từ như "thương", "mong"', 'Emoji ấm áp như ❤️ 🥰'],
  },
  {
    id: 'professional',
    label: 'Lịch sự công sở',
    summary: 'Chuyên nghiệp',
    rules: ['Không tiếng lóng', 'Không emoji mặt cười', 'Lời chúc gắn với công việc, sự nghiệp'],
  },
  {
    id: 'genz',
    label: 'Gen Z',
    summary: 'Trẻ, bắt trend',
    rules: ['Giọng trẻ, câu cảm thán', 'Viết tắt nhẹ, dễ hiểu; không teencode khó đọc', 'Có thể dùng 2–3 emoji'],
  },
  {
    id: 'elder',
    label: 'Người lớn, điềm đạm',
    summary: 'Giọng cô chú dặn dò',
    rules: ['Câu khuyên nhủ, chúc sức khỏe, bình an', 'Không emoji hoặc chỉ 👍'],
  },
  {
    id: 'poetic',
    label: 'Thơ vần',
    summary: 'Câu có vần',
    rules: ['Viết 2–4 câu lục bát hoặc vần đơn giản', 'Không ép vần làm sai nghĩa'],
  },
  {
    id: 'calm',
    label: 'Trầm tĩnh, sâu sắc',
    summary: 'Ít lời, nói một ý sâu',
    rules: ['Chọn một ý sâu sắc và nói ngắn gọn', 'Không dùng dấu chấm than liên tiếp', 'Không emoji hoặc chỉ 🙏'],
  },
  {
    id: 'energetic',
    label: 'Nhiệt huyết, năng động',
    summary: 'Sôi nổi, cổ vũ',
    rules: ['Câu ngắn, nhịp nhanh', 'Dùng "quá đỉnh", "chơi lớn" đúng lúc', 'Tối đa 2 emoji như 🔥 💪'],
  },
  {
    id: 'cute',
    label: 'Dễ thương, tinh nghịch',
    summary: 'Nhí nhảnh, dùng từ đáng yêu',
    rules: ['Dùng "nha", "nè", "hihi" vừa phải', 'Tối đa 2 emoji như 🥰 🐰', 'Không nũng nịu quá mức'],
  },
  {
    id: 'folksy',
    label: 'Bình dân, gần gũi',
    summary: 'Như hàng xóm trò chuyện',
    rules: ['Lời nói mộc, đời thường', 'Có thể nhắc đến bữa cơm, cảnh quê, chuyện nhà', 'Không dùng tiếng lóng mới'],
  },
]);

/**
 * @typedef {{ id: string, label: string, solemn?: boolean }} Occasion
 * `solemn` occasions force no emoji and no humour.
 * @type {readonly Occasion[]}
 */
export const OCCASIONS = deepFreeze([
  { id: 'auto', label: 'Tự nhận ra' },
  { id: 'wedding', label: 'Cưới hỏi' },
  { id: 'engagement', label: 'Đính hôn' },
  { id: 'birthday', label: 'Sinh nhật' },
  { id: 'newborn', label: 'Đầy tháng, thôi nôi' },
  { id: 'new-home', label: 'Tân gia' },
  { id: 'graduation', label: 'Tốt nghiệp, đỗ đạt' },
  { id: 'promotion', label: 'Lên chức, khai trương' },
  { id: 'travel', label: 'Khoe ảnh, du lịch' },
  { id: 'anniversary', label: 'Kỷ niệm' },
  { id: 'holiday', label: 'Lễ, Tết' },
  { id: 'thanks', label: 'Cảm ơn, hỏi thăm' },
  { id: 'condolence', label: 'Chia buồn', solemn: true },
  { id: 'illness', label: 'Ốm đau', solemn: true },
  { id: 'memorial', label: 'Giỗ', solemn: true },
  { id: 'general', label: 'Bình luận chung' },
]);

/** @type {readonly { id: string, label: string, summary: string, instruction: string }[]} */
export const STYLES = deepFreeze([
  { id: 'cheerful', label: 'Vui vẻ', summary: 'Tươi tắn, hào hứng, có thể thêm "haha", "quá trời"', instruction: 'tươi tắn, hào hứng, năng lượng tích cực, có thể dùng từ cảm thán vui' },
  { id: 'warm', label: 'Ấm áp', summary: 'Chân thành, quan tâm, như người thân hỏi han', instruction: 'chân thành, dịu dàng, thể hiện sự quan tâm thật lòng, ít chữ sáo rỗng' },
  { id: 'formal', label: 'Trang trọng', summary: 'Lịch sự, chỉnh tề, không tiếng lóng hay đùa', instruction: 'lịch sự, chỉnh tề, dùng từ chuẩn mực, không tiếng lóng, không đùa' },
  { id: 'cheeky', label: 'Bựa', summary: 'Đùa vui, trêu nhẹ, hơi lầy (không đụng chuyện nhạy cảm)', instruction: 'đùa vui, trêu nhẹ, hơi lầy, bất ngờ; không đụng chuyện nhạy cảm hay ngoại hình' },
  { id: 'rhyme', label: 'Thơ vần', summary: 'Viết thành câu có vần điệu, đọc lên có nhịp', instruction: 'viết thành 1–2 câu có vần điệu, có nhịp, tự nhiên, không gượng ép' },
  { id: 'encouraging', label: 'Động viên', summary: 'Khích lệ, tiếp thêm sức mạnh', instruction: 'khích lệ, tiếp thêm động lực, hướng về phía trước, không sáo rỗng' },
  { id: 'tender', label: 'Sâu lắng', summary: 'Nhẹ nhàng, gợi cảm xúc, ít đùa', instruction: 'nhẹ nhàng, sâu lắng, gợi cảm xúc, ít đùa cợt' },
  { id: 'sweet', label: 'Ngọt ngào', summary: 'Dịu dàng, lãng mạn nhẹ', instruction: 'ngọt ngào, dịu dàng, lãng mạn nhẹ, từ ngữ đáng yêu nhưng không sến quá' },
]);

/** @type {readonly { id: string, label: string, instruction: string }[]} */
export const LENGTHS = deepFreeze([
  { id: 'tiny', label: 'Vài chữ', instruction: 'cực ngắn, chỉ vài từ (dưới 10 từ)' },
  { id: 'short', label: '1 câu', instruction: 'đúng 1 câu' },
  { id: 'medium', label: '2–3 câu', instruction: '2 đến 3 câu' },
  { id: 'long', label: 'Đoạn ngắn', instruction: 'một đoạn ngắn 4–5 câu' },
  { id: 'xlong', label: 'Dài', instruction: 'một bài dài 6–8 câu, chia 2 đoạn ngắn, có chi tiết cụ thể từ bài đăng' },
  { id: 'chars', label: 'Theo số ký tự…', instruction: '' },
]);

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
export const EMOJI_LEVELS = deepFreeze([
  { id: 'none', label: 'Không', instruction: 'không dùng emoji' },
  { id: 'few', label: 'Ít', instruction: 'tối đa 1–2 emoji' },
  { id: 'many', label: 'Nhiều', instruction: 'có thể dùng 3–4 emoji' },
]);

/** @type {readonly { id: string, label: string, instruction: string }[]} */
export const REGIONS = deepFreeze([
  { id: 'north', label: 'Bắc', instruction: 'giọng miền Bắc (bố mẹ, vui quá, nhé)' },
  { id: 'central', label: 'Trung', instruction: 'giọng miền Trung, nhẹ nhàng, dễ hiểu với mọi miền' },
  { id: 'south', label: 'Nam', instruction: 'giọng miền Nam (ba má, quá trời, nha, nè)' },
]);

/** @type {readonly { id: string, label: string, instruction: string }[]} */
export const REFINEMENTS = deepFreeze([
  { id: 'again', label: 'Viết khác', instruction: 'Viết 3 phương án mới, khác hẳn các phương án trước.' },
  { id: 'shorter', label: 'Ngắn hơn', instruction: 'Viết ngắn hơn các phương án trước.' },
  { id: 'funnier', label: 'Vui hơn', instruction: 'Viết vui hơn các phương án trước (trừ khi dịp trang nghiêm).' },
  { id: 'formal', label: 'Trang trọng hơn', instruction: 'Viết trang trọng, lịch sự hơn các phương án trước.' },
]);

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
export const DEFAULT_TEMPLATES = deepFreeze([
  { id: 'tpl-stranger', name: 'Người lạ', relationId: 'stranger', gender: 'female', personalityId: 'polite', styleId: 'warm' },
  { id: 'tpl-close-friend', name: 'Bạn thân', relationId: 'close-friend', gender: 'female', personalityId: 'funny', styleId: 'cheeky' },
  { id: 'tpl-relative', name: 'Cô chú họ hàng', relationId: 'uncle-aunt-paternal', gender: 'female', personalityId: 'polite', styleId: 'warm' },
  { id: 'tpl-elder', name: 'Bác, người lớn tuổi', relationId: 'elder-relative', gender: 'male', personalityId: 'polite', styleId: 'formal' },
  { id: 'tpl-boss', name: 'Sếp', relationId: 'boss', gender: 'male', personalityId: 'professional', styleId: 'formal' },
  { id: 'tpl-friend', name: 'Bạn bè', relationId: 'friend', gender: 'male', personalityId: 'energetic', styleId: 'cheerful' },
  { id: 'tpl-elder-cousin', name: 'Anh chị họ', relationId: 'elder-cousin', gender: 'male', personalityId: 'calm', styleId: 'encouraging' },
  { id: 'tpl-younger', name: 'Em nhỏ', relationId: 'younger', gender: 'female', personalityId: 'cute', styleId: 'tender' },
  { id: 'tpl-teacher', name: 'Thầy cô cũ', relationId: 'teacher', gender: 'female', personalityId: 'polite', styleId: 'formal' },
  { id: 'tpl-colleague', name: 'Đồng nghiệp', relationId: 'colleague', gender: 'female', personalityId: 'energetic', styleId: 'encouraging' },
  { id: 'tpl-grandparent', name: 'Ông bà', relationId: 'grandparent', gender: 'female', personalityId: 'folksy', styleId: 'tender' },
]);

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
export const BASE_CALL_WORDS = deepFreeze(['bạn', 'anh', 'chị', 'em', 'chú', 'cô', 'cậu', 'dì', 'bác', 'ông', 'bà', 'thầy', 'mợ', 'thím', 'dượng', 'mày', 'mi', 'o']);
/** Words people use for themselves. */
export const BASE_SELF_WORDS = deepFreeze(['mình', 'em', 'anh', 'chị', 'cháu', 'con', 'tớ', 'tôi', 'tao', 'tau']);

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
