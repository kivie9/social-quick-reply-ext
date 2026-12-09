// Interactive demo on the landing page. Static data only: no network, no AI.

const AUTHOR = 'Thu Hà';

/** @typedef {'polite' | 'casual'} Register */

const RELATIONS = Object.freeze([
  { id: 'aunt', label: 'Cháu họ', call: 'cô', self: 'cháu', register: /** @type {Register} */ ('polite') },
  { id: 'friend', label: 'Bạn thân', call: 'mày', self: 'tao', register: /** @type {Register} */ ('casual') },
  { id: 'staff', label: 'Nhân viên', call: 'chị', self: 'em', register: /** @type {Register} */ ('polite') },
]);

// {call}/{self} are filled in; {Call}/{Self} start a sentence.
const OCCASIONS = Object.freeze([
  {
    id: 'wedding',
    label: 'Đám cưới',
    post: 'Hôm nay con gái mình lên xe hoa rồi mọi người ơi! Cảm ơn cả nhà đã đến chung vui.',
    lines: {
      polite: [
        '{Self} chúc mừng {call} có thêm con rể ạ! Chúc hai em trăm năm hạnh phúc.',
        'Cô dâu xinh quá {call} ơi. {Self} chúc gia đình mình luôn vui vẻ ạ.',
        '{Self} chúc hai bạn trẻ đầu bạc răng long, chúc mừng cả nhà {call} ạ 💐',
      ],
      casual: [
        'Ê gả con gái rồi á, nhanh ghê! Chúc hai đứa nhỏ hạnh phúc nha 🎉',
        'Cô dâu xinh y chang mẹ luôn {call} ơi 😆',
        'Chúc mừng nha, bữa nào kể {self} nghe vụ đám cưới đi.',
      ],
    },
  },
  {
    id: 'birthday',
    label: 'Sinh nhật',
    post: 'Thêm một tuổi mới. Cảm ơn mọi người đã nhớ tới mình 🎂',
    lines: {
      polite: [
        '{Self} chúc {call} sinh nhật vui vẻ, luôn mạnh khỏe và trẻ đẹp ạ!',
        'Chúc mừng sinh nhật {call}! Chúc {call} tuổi mới thật nhiều niềm vui ạ.',
        '{Self} chúc {call} tuổi mới bình an, mọi việc đều suôn sẻ ạ 🎂',
      ],
      casual: [
        'Sinh nhật vui vẻ nha {call}! Già thêm tuổi rồi đó 🎂',
        'Chúc {call} tuổi mới ăn nhiều không mập, tiền vô như nước 😆',
        'Hpbd {call}! Tối nay {self} bao trà sữa nha.',
      ],
    },
  },
  {
    id: 'graduation',
    label: 'Tốt nghiệp',
    post: 'Con trai mình tốt nghiệp đại học rồi, cả nhà vui quá!',
    lines: {
      polite: [
        '{Self} chúc mừng em nhà {call} ạ! Bao năm {call} vất vả giờ được đền đáp rồi.',
        'Chúc mừng {call} và em ạ, chúc em sớm tìm được việc ưng ý.',
        '{Self} chúc mừng gia đình {call}, em giỏi quá ạ 🎓',
      ],
      casual: [
        'Thằng nhỏ ra trường rồi hả, nhanh thiệt! Chúc mừng nha 🎓',
        '{Call} nuôi con giỏi ghê, chúc mừng cả nhà nha!',
        'Ra trường rồi thì kêu nó bao {self} một chầu đi 😆',
      ],
    },
  },
  {
    id: 'condolence',
    label: 'Chia buồn',
    post: 'Bố mình đã ra đi thanh thản sáng nay. Cảm ơn mọi người đã luôn quan tâm.',
    lines: {
      polite: [
        '{Self} xin chia buồn cùng {call} và gia đình. Mong bác được yên nghỉ.',
        '{Self} rất tiếc khi hay tin. {Call} giữ gìn sức khỏe ạ.',
        'Thành kính phân ưu cùng gia đình {call}.',
      ],
      casual: [
        '{Self} rất tiếc. {Call} giữ sức khỏe nha, cần gì cứ gọi {self}.',
        'Chia buồn với {call} và gia đình. Bác đi thanh thản rồi.',
        '{Self} thương {call} nhiều. Mấy hôm nay nghỉ ngơi chút nha.',
      ],
    },
  },
]);

const TEXT = Object.freeze({
  sheetLabel: (relation, occasion) => `Gọi ${relation.call}, xưng ${relation.self}. ${occasion.label}.`,
  hint: 'Bấm một câu để điền vào ô bình luận.',
  filled: 'Đã điền. Trên Facebook, bạn đọc lại rồi nhấn Enter để gửi.',
  placeholder: 'Viết bình luận…',
});

const TYPE_DELAY_MS = 18;

/** @param {string} id */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

/** @param {string} text */
const capitalize = (text) => text.charAt(0).toLocaleUpperCase('vi') + text.slice(1);

/** @param {string} line @param {{ call: string, self: string }} relation */
function fill(line, relation) {
  return line
    .replaceAll('{Call}', capitalize(relation.call))
    .replaceAll('{Self}', capitalize(relation.self))
    .replaceAll('{call}', relation.call)
    .replaceAll('{self}', relation.self);
}

const state = { relation: RELATIONS[0], occasion: OCCASIONS[0], typing: 0 };
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/**
 * @template {{ id: string, label: string }} T
 * @param {HTMLElement} host @param {string} name @param {readonly T[]} items @param {(item: T) => void} onPick
 */
function renderChips(host, name, items, onPick) {
  host.replaceChildren(
    ...items.map((item, index) => {
      const label = document.createElement('label');
      label.className = 'chip';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = item.id;
      input.checked = index === 0;
      input.addEventListener('change', () => onPick(item));
      const span = document.createElement('span');
      span.textContent = item.label;
      label.append(input, span);
      return label;
    }),
  );
}

/** @param {string} text */
function showComment(text) {
  const box = $('comment-text');
  const run = ++state.typing;
  box.classList.toggle('empty', text === '');
  if (text === '' || reducedMotion.matches) {
    box.textContent = text || TEXT.placeholder;
    return;
  }
  const chars = [...text];
  let shown = 0;
  const step = () => {
    if (run !== state.typing) return;
    shown += 1;
    box.textContent = chars.slice(0, shown).join('');
    if (shown < chars.length) window.setTimeout(step, TYPE_DELAY_MS);
  };
  step();
}

function render() {
  const { relation, occasion } = state;
  $('post-author').textContent = AUTHOR;
  $('post-text').textContent = occasion.post;
  $('sheet-label').textContent = TEXT.sheetLabel(relation, occasion);
  $('hint').textContent = TEXT.hint;
  showComment('');

  const list = $('suggestions');
  list.replaceChildren(
    ...occasion.lines[relation.register].map((line) => {
      const text = fill(line, relation);
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = text;
      button.addEventListener('click', () => {
        for (const other of list.querySelectorAll('button')) other.removeAttribute('aria-pressed');
        button.setAttribute('aria-pressed', 'true');
        showComment(text);
        $('hint').textContent = TEXT.filled;
      });
      item.append(button);
      return item;
    }),
  );
}

renderChips($('relation-chips'), 'relation', RELATIONS, (relation) => {
  state.relation = relation;
  render();
});
renderChips($('occasion-chips'), 'occasion', OCCASIONS, (occasion) => {
  state.occasion = occasion;
  render();
});
render();
