// Demo mode: builds comment options locally, with no network call, so the UI
// and text insertion can be tested without an API key. Sentences use the
// resolved address pair ({call} / {self}; capitalised as {Call} / {Self}).
import { deepFreeze } from '../shared/deep-freeze.js';

/**
 * Keyword rules for guessing the occasion when the user picked "auto".
 * Solemn occasions come first so a sad post is never answered cheerfully.
 * @type {readonly { id: string, keywords: readonly string[] }[]}
 */
const OCCASION_RULES = deepFreeze([
  { id: 'condolence', keywords: ['qua đời', 'từ trần', 'tạ thế', 'vĩnh biệt', 'an nghỉ', 'đã mất', 'ra đi mãi mãi', 'chia buồn'] },
  { id: 'memorial', keywords: ['ngày giỗ', 'đám giỗ', 'giỗ'] },
  { id: 'illness', keywords: ['nằm viện', 'bệnh viện', 'phẫu thuật', 'ốm', 'bị bệnh', 'cấp cứu'] },
  { id: 'wedding', keywords: ['đám cưới', 'xe hoa', 'vu quy', 'thành hôn', 'lễ cưới', 'cưới'] },
  { id: 'engagement', keywords: ['đính hôn', 'ăn hỏi', 'dạm ngõ'] },
  { id: 'newborn', keywords: ['đầy tháng', 'thôi nôi', 'chào đời', 'mẹ tròn con vuông'] },
  { id: 'birthday', keywords: ['sinh nhật', 'tuổi mới', 'thổi nến'] },
  { id: 'new-home', keywords: ['tân gia', 'nhà mới'] },
  { id: 'graduation', keywords: ['tốt nghiệp', 'trúng tuyển', 'đỗ đại học', 'bảo vệ luận'] },
  { id: 'promotion', keywords: ['khai trương', 'lên chức', 'thăng chức', 'công việc mới'] },
  { id: 'anniversary', keywords: ['kỷ niệm', 'năm yêu', 'năm bên nhau'] },
  { id: 'holiday', keywords: ['tết', 'giáng sinh', 'noel', 'trung thu', 'năm mới'] },
  { id: 'travel', keywords: ['du lịch', 'check in', 'check-in', 'đi chơi', 'biển'] },
  { id: 'thanks', keywords: ['cảm ơn', 'cám ơn'] },
]);

/** @type {Readonly<Record<string, readonly string[]>>} */
const SENTENCES = deepFreeze({
  wedding: [
    '{Self} chúc mừng {call} nha! Chúc đôi uyên ương trăm năm hạnh phúc.',
    'Chúc mừng nhà {call} có hỷ sự! Chúc hai bạn trẻ bách niên giai lão.',
    'Đẹp đôi quá {call} ơi! {Self} chúc cả nhà luôn vui vẻ, hạnh phúc.',
  ],
  engagement: [
    '{Self} chúc mừng {call} nha! Sắp được ăn cỗ rồi.',
    'Chúc mừng {call}! Chúc hai bạn sớm về chung một nhà.',
    'Tin vui quá {call} ơi! {Self} chúc mọi việc suôn sẻ nhé.',
  ],
  birthday: [
    '{Self} chúc mừng sinh nhật {call}! Tuổi mới thật nhiều sức khỏe và niềm vui.',
    'Sinh nhật vui vẻ nha {call}! Chúc {call} tuổi mới mọi điều như ý.',
    'Chúc {call} có một sinh nhật thật ấm áp bên gia đình.',
  ],
  newborn: [
    '{Self} chúc mừng {call}! Chúc bé hay ăn chóng lớn.',
    'Bé xinh quá {call} ơi! Chúc mẹ khỏe, con ngoan.',
    'Chúc mừng nhà {call} có thêm thành viên mới, chúc bé luôn khỏe mạnh.',
  ],
  'new-home': [
    '{Self} chúc mừng {call} có nhà mới! Chúc an cư lạc nghiệp.',
    'Nhà đẹp quá {call} ơi! Chúc cả nhà vào nhà mới thật nhiều may mắn.',
    'Chúc mừng tân gia {call} nha, chúc gia đình luôn ấm êm.',
  ],
  graduation: [
    '{Self} chúc mừng {call}! Công sức bao năm đã được đền đáp rồi.',
    'Giỏi quá {call} ơi! Chúc {call} vững bước trên chặng đường mới.',
    'Chúc mừng {call} nha, tự hào quá!',
  ],
  promotion: [
    '{Self} chúc mừng {call}! Chúc {call} ngày càng thành công.',
    'Chúc mừng {call} nha, chúc mọi việc thuận lợi, phát đạt.',
    'Xứng đáng quá {call} ơi! Chúc {call} thêm nhiều thành công mới.',
  ],
  travel: [
    'Đẹp quá {call} ơi! {Self} cũng muốn đi ghê.',
    'Ảnh đẹp quá {call}! Chúc {call} có chuyến đi thật vui.',
    'Nhìn thích quá {call} ơi, đi chơi vui vẻ nhé!',
  ],
  anniversary: [
    '{Self} chúc mừng {call}! Chúc hai người mãi hạnh phúc như hôm nay.',
    'Chúc mừng ngày kỷ niệm {call} nha, chúc luôn yêu thương nhau.',
    'Dễ thương quá {call} ơi! Chúc thêm thật nhiều năm bên nhau.',
  ],
  holiday: [
    '{Self} chúc {call} và gia đình một dịp lễ thật vui và ấm áp.',
    'Chúc {call} và cả nhà ngày lễ vui vẻ, bình an.',
    'Chúc {call} nghỉ lễ thật vui và nhiều sức khỏe nha.',
  ],
  thanks: [
    '{Self} cảm ơn {call} nhiều nha!',
    'Quý quá {call} ơi, {self} cảm ơn {call}.',
    'Cảm ơn {call} đã chia sẻ, chúc {call} luôn vui khỏe.',
  ],
  condolence: [
    '{Self} xin chia buồn cùng {call} và gia đình.',
    '{Self} rất tiếc khi nghe tin này. Mong {call} và gia đình sớm vượt qua.',
    'Thành kính chia buồn cùng gia đình {call}.',
  ],
  illness: [
    '{Call} giữ gìn sức khỏe, mau khỏe lại nhé.',
    '{Self} chúc {call} sớm bình phục.',
    'Mong {call} mau khỏe, cần gì cứ nhắn {self} nha.',
  ],
  memorial: [
    '{Self} xin thắp nén tâm hương tưởng nhớ.',
    'Cầu mong người đã khuất được an nghỉ.',
    '{Self} xin chia sẻ cùng {call} và gia đình trong ngày giỗ.',
  ],
  general: [
    'Hay quá {call} ơi!',
    '{Self} thích bài này của {call} ghê.',
    'Chúc {call} một ngày thật vui nha.',
  ],
});

const SOLEMN = new Set(['condolence', 'illness', 'memorial']);

/** @param {string} value */
const capitalise = (value) => value.charAt(0).toLocaleUpperCase('vi') + value.slice(1);

/** @param {string} value */
const lowerFirst = (value) => value.charAt(0).toLocaleLowerCase('vi') + value.slice(1);

/**
 * Guesses the occasion from the post text.
 * @param {string} text
 * @returns {string}
 */
export function detectOccasion(text) {
  const lower = text.toLocaleLowerCase('vi');
  return OCCASION_RULES.find((rule) => rule.keywords.some((k) => lower.includes(k)))?.id ?? 'general';
}

/**
 * @param {string} template
 * @param {{ call: string, self: string }} address
 */
export function fillAddress(template, { call, self }) {
  return template
    .replaceAll('{Call}', capitalise(call))
    .replaceAll('{Self}', capitalise(self))
    .replaceAll('{call}', call)
    .replaceAll('{self}', self);
}

/**
 * @param {string} sentence
 * @param {string | null} refinementId
 * @param {boolean} solemn
 */
function refine(sentence, refinementId, solemn) {
  switch (refinementId) {
    case 'shorter':
      return sentence.match(/^.*?[.!?](?=\s|$)/u)?.[0] ?? sentence;
    case 'funnier':
      return solemn ? sentence : `${sentence} 😄`;
    case 'formal':
      return sentence.startsWith('Dạ') ? sentence : `Dạ, ${lowerFirst(sentence)}`;
    default:
      return sentence;
  }
}

/**
 * @param {{
 *   choice: import('./request.js').ResolvedChoice,
 *   post: import('./request.js').PostContext,
 *   refinementId: string | null,
 *   previousOptions: string[],
 *   optionsCount: number,
 * }} input
 * @returns {{ occasionId: string, options: string[] }}
 */
export function demoComments({ choice, post, refinementId, previousOptions, optionsCount }) {
  const occasionId = choice.occasion.id === 'auto' ? detectOccasion(post.text) : choice.occasion.id;
  const filled = (SENTENCES[occasionId] ?? SENTENCES.general).map((s) => fillAddress(s, choice));
  const solemn = SOLEMN.has(occasionId);
  const options = Array.from({ length: Math.min(optionsCount, filled.length) }, (_, index) => {
    const sentence = filled[(index + rotation(filled, refinementId, previousOptions)) % filled.length];
    return refine(sentence, refinementId, solemn);
  });
  return { occasionId, options };
}

/**
 * "Viết khác" starts one after the sentence that was shown first last time,
 * so every press visibly changes the list.
 * @param {string[]} filled
 * @param {string | null} refinementId
 * @param {string[]} previousOptions
 */
function rotation(filled, refinementId, previousOptions) {
  if (refinementId !== 'again' || previousOptions.length === 0) return 0;
  const first = previousOptions[0].toLocaleLowerCase('vi');
  const shown = filled.findIndex((s) => first.includes(s.slice(0, 12).toLocaleLowerCase('vi')));
  return shown + 1;
}
