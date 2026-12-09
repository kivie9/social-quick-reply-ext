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
 * }} Relation
 */

/** @type {readonly Relation[]} */
export const RELATIONS = deepFreeze([
  { id: 'stranger', label: 'Người lạ', call: { male: 'bạn', female: 'bạn' }, self: { male: 'mình', female: 'mình' }, tone: 'thân thiện, an toàn' },
  { id: 'friend', label: 'Bạn bè', call: { male: 'bạn', female: 'bạn' }, self: { male: 'mình', female: 'mình' }, tone: 'thân thiện' },
  { id: 'close-friend', label: 'Bạn thân', call: { male: 'mày', female: 'mày' }, self: { male: 'tao', female: 'tao' }, tone: 'tự nhiên, được trêu' },
  { id: 'elder-cousin', label: 'Anh/chị (họ, lớn tuổi hơn)', call: { male: 'anh', female: 'chị' }, self: { male: 'em', female: 'em' }, tone: 'thân, có thể đùa nhẹ' },
  { id: 'younger', label: 'Em (nhỏ tuổi hơn)', call: { male: 'em', female: 'em' }, self: { male: 'anh', female: 'chị' }, tone: 'âu yếm, dặn dò' },
  { id: 'uncle-aunt-paternal', label: 'Chú/cô (em của bố)', call: { male: 'chú', female: 'cô' }, self: { male: 'cháu', female: 'cháu' }, tone: 'lễ phép, thân' },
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

/** @type {readonly { id: string, label: string }[]} */
export const STYLES = deepFreeze([
  { id: 'cheerful', label: 'Vui vẻ' },
  { id: 'warm', label: 'Ấm áp' },
  { id: 'formal', label: 'Trang trọng' },
  { id: 'cheeky', label: 'Bựa' },
  { id: 'rhyme', label: 'Thơ vần' },
]);

/** @type {readonly { id: string, label: string, instruction: string }[]} */
export const LENGTHS = deepFreeze([
  { id: 'short', label: '1 câu', instruction: 'đúng 1 câu' },
  { id: 'medium', label: '2–3 câu', instruction: '2 đến 3 câu' },
  { id: 'long', label: 'Đoạn', instruction: 'một đoạn ngắn 4–5 câu' },
]);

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
 * }} Template
 */

/** @type {readonly Template[]} */
export const DEFAULT_TEMPLATES = deepFreeze([
  { id: 'tpl-stranger', name: 'Người lạ', relationId: 'stranger', gender: 'female', personalityId: 'polite', styleId: 'warm' },
  { id: 'tpl-close-friend', name: 'Bạn thân', relationId: 'close-friend', gender: 'female', personalityId: 'funny', styleId: 'cheeky' },
  { id: 'tpl-relative', name: 'Cô chú họ hàng', relationId: 'uncle-aunt-paternal', gender: 'female', personalityId: 'polite', styleId: 'warm' },
  { id: 'tpl-elder', name: 'Bác, người lớn tuổi', relationId: 'elder-relative', gender: 'male', personalityId: 'polite', styleId: 'formal' },
  { id: 'tpl-boss', name: 'Sếp', relationId: 'boss', gender: 'male', personalityId: 'professional', styleId: 'formal' },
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

/**
 * Resolves the address pair for a template given the writer's gender.
 * @param {Template} template
 * @param {Gender} writerGender
 * @returns {{ call: string, self: string, relation: Relation }}
 */
export function resolveAddress(template, writerGender) {
  const relation = findById(RELATIONS, template.relationId);
  const recipientGender = template.gender === 'male' ? 'male' : 'female';
  const selfGender = writerGender === 'male' ? 'male' : 'female';
  return {
    relation,
    call: template.call?.trim() || relation.call[recipientGender],
    self: template.self?.trim() || relation.self[selfGender],
  };
}
