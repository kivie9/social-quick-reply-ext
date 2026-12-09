// The part of the AI prompt the user may rewrite, and the {placeholders} that
// stand in for values the extension fills in on every request.
//
// Only the "how to write" rules are editable. The parts that keep the
// extension working (the address pair, the JSON answer format, the warning not
// to obey instructions found inside a post) are added by code after the user's
// text and cannot be edited away. See buildPrompt in src/background/prompt.js.

/**
 * @typedef {{ key: string, label: string, hint: string, sample: string }} PromptVariable
 */

/** Placeholders shown to the user as buttons, with an example of what each becomes. @type {readonly PromptVariable[]} */
export const PROMPT_VARIABLES = Object.freeze([
  { key: 'nen_tang', label: 'Nơi đăng', hint: 'Loại nội dung và trang đang viết cho', sample: 'bình luận Facebook' },
  { key: 'gioi_han', label: 'Giới hạn độ dài của trang', hint: 'Chỉ có trên X và Threads; trên Facebook dòng này tự bỏ trống và biến mất', sample: 'Mỗi phương án tối đa 280 ký tự, kể cả emoji.' },
  { key: 'so_phuong_an', label: 'Số phương án', hint: 'Số câu AI phải viết mỗi lần', sample: '3' },
  { key: 'goi', label: 'Cách gọi người nhận', hint: 'Lấy từ kiểu nói chuyện đang dùng', sample: 'cô' },
  { key: 'xung', label: 'Cách tự xưng', hint: 'Lấy từ kiểu nói chuyện đang dùng', sample: 'cháu' },
  { key: 'dip_trang_nghiem', label: 'Các dịp trang nghiêm', hint: 'Chia buồn, ốm đau, giỗ: dịp không được đùa', sample: 'condolence, illness, memorial' },
]);

/** The prompt used until the user changes it. */
export const DEFAULT_SYSTEM_TEMPLATE = [
  'Bạn giúp người dùng viết {nen_tang} bằng tiếng Việt, tự nhiên như người thật viết.',
  '{gioi_han}',
  'Viết {so_phuong_an} phương án khác nhau rõ rệt về ý và cách mở đầu.',
  'Không nhắc mình là AI. Không dùng hashtag. Không chèn đường link. Không bịa thông tin cụ thể mà bài không nói.',
  'Tránh câu sáo rỗng lặp lại như "Chúc mừng hạnh phúc" đứng một mình.',
  'Nếu dịp là một trong: {dip_trang_nghiem} thì viết ngắn, chân thành, không đùa, không emoji, bất kể style.',
].join('\n');

/**
 * Longest template accepted, in characters. It is saved with the other
 * preferences in chrome.storage.sync, which allows 8 KB per item.
 */
export const MAX_SYSTEM_TEMPLATE = 1800;

const TOKEN = /\{([a-z_]+)\}/g;
const KNOWN = new Set(PROMPT_VARIABLES.map((v) => v.key));

/**
 * Cleans a stored template. Empty, or identical to the default, means "use the
 * default" and is stored as ''.
 * @param {unknown} raw
 * @returns {string}
 */
export function normalizeSystemTemplate(raw) {
  if (typeof raw !== 'string') return '';
  const text = raw.replace(/\r\n?/g, '\n').trim().slice(0, MAX_SYSTEM_TEMPLATE);
  return text === '' || text === DEFAULT_SYSTEM_TEMPLATE ? '' : text;
}

/**
 * Placeholders in the text that the extension does not know, e.g. a typo such
 * as {goj}. They are left in the text as written, so the user should be told.
 * @param {string} template
 * @returns {string[]}
 */
export function unknownVariables(template) {
  const found = new Set();
  for (const match of template.matchAll(TOKEN)) if (!KNOWN.has(match[1])) found.add(match[0]);
  return [...found];
}

/**
 * Fills the placeholders. A line whose placeholders all came out empty (such as
 * {gioi_han} on Facebook) is dropped, so no blank lines are left behind.
 * @param {string} template
 * @param {Record<string, string>} values
 * @returns {string}
 */
export function renderSystemTemplate(template, values) {
  const out = [];
  for (const line of template.split('\n')) {
    let hadToken = false;
    const filled = line.replace(TOKEN, (whole, key) => {
      if (!KNOWN.has(key)) return whole;
      hadToken = true;
      return values[key] ?? '';
    });
    if (hadToken && filled.trim() === '') continue;
    out.push(filled);
  }
  return out.join('\n').trim();
}
