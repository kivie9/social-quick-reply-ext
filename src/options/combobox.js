// A text input with a dropdown of suggestions: pick one from the list, or just
// type something else and that text is the value. Plain DOM, no dependencies.

let counter = 0;

/**
 * Keeps a dropdown list on screen. The list is position:fixed, so the scrolling
 * form it sits in cannot clip it; it opens below the field, or above when
 * there is more room there, and is only as tall as the room it has.
 * @param {HTMLElement} list
 * @param {HTMLElement} anchor
 * @returns {() => void} call after the list is shown
 */
function followAnchor(list, anchor) {
  const GAP = 4;
  const MAX = 380;
  const MIN_WIDTH = 240;
  const MARGIN = 8;
  function place() {
    if (list.hidden) return;
    const box = anchor.getBoundingClientRect();
    const view = anchor.ownerDocument.defaultView;
    const below = view.innerHeight - box.bottom - GAP - MARGIN;
    const above = box.top - GAP - MARGIN;
    const up = below < Math.min(MAX, list.scrollHeight) && above > below;
    const room = Math.max(120, Math.min(MAX, up ? above : below));
    const width = Math.min(Math.max(box.width, MIN_WIDTH), view.innerWidth - 2 * MARGIN);
    list.style.left = `${Math.max(MARGIN, Math.min(box.left, view.innerWidth - width - MARGIN))}px`;
    list.style.width = `${width}px`;
    list.style.maxHeight = `${room}px`;
    if (up) {
      list.style.top = 'auto';
      list.style.bottom = `${view.innerHeight - box.top + GAP}px`;
    } else {
      list.style.bottom = 'auto';
      list.style.top = `${box.bottom + GAP}px`;
    }
  }
  const view = anchor.ownerDocument.defaultView;
  view?.addEventListener('scroll', place, true);
  view?.addEventListener('resize', place);
  return place;
}

/**
 * Lower-case without accents, so "chu" finds "Chú" and "dong nghiep" finds
 * "Đồng nghiệp".
 * @param {string} text
 */
export function fold(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLocaleLowerCase('vi');
}

/**
 * @param {HTMLInputElement} input
 * @param {() => readonly string[]} getItems  read on every open, so the list can change
 */
export function attachCombo(input, getItems) {
  const doc = input.ownerDocument;
  const id = `combo-${(counter += 1)}`;

  const wrap = doc.createElement('div');
  wrap.className = 'combo';
  input.before(wrap);
  wrap.append(input);

  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.className = 'combo-toggle';
  toggle.tabIndex = -1;
  toggle.setAttribute('aria-label', 'Mở danh sách gợi ý');
  toggle.textContent = '▾';

  const list = doc.createElement('ul');
  list.className = 'combo-list';
  list.id = id;
  list.setAttribute('role', 'listbox');
  list.hidden = true;
  wrap.append(toggle, list);
  const place = followAnchor(list, wrap);

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', id);
  input.autocomplete = 'off';

  /** @type {string[]} */
  let shown = [];
  let active = -1;

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    active = -1;
  }

  /** @param {number} index */
  function highlight(index) {
    active = index;
    [...list.children].forEach((item, i) => {
      item.classList.toggle('active', i === index);
      item.setAttribute('aria-selected', String(i === index));
    });
    list.children[index]?.scrollIntoView({ block: 'nearest' });
  }

  /** @param {string} value */
  function choose(value) {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    close();
    input.focus();
  }

  /** @param {boolean} all  show every item, not only those matching the typed text */
  function open(all) {
    const query = fold(input.value.trim());
    const items = getItems();
    shown = all || !query ? [...items] : items.filter((item) => fold(item).includes(query));
    if (shown.length === 0) {
      close();
      return;
    }
    list.replaceChildren(
      ...shown.map((item) => {
        const li = doc.createElement('li');
        li.setAttribute('role', 'option');
        li.textContent = item;
        if (item === input.value.trim()) li.classList.add('current');
        // mousedown, not click: the input must not lose focus before the pick lands.
        li.addEventListener('mousedown', (event) => {
          event.preventDefault();
          choose(item);
        });
        return li;
      }),
    );
    list.hidden = false;
    place();
    input.setAttribute('aria-expanded', 'true');
    const current = shown.indexOf(input.value.trim());
    highlight(all ? current : -1);
  }

  toggle.addEventListener('mousedown', (event) => {
    event.preventDefault();
    if (list.hidden) {
      input.focus();
      open(true);
    } else {
      close();
    }
  });
  input.addEventListener('input', () => {
    if (!list.hidden || input === doc.activeElement) open(false);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (list.hidden) {
        open(true);
        return;
      }
      const step = event.key === 'ArrowDown' ? 1 : -1;
      highlight((active + step + shown.length) % shown.length);
    } else if (event.key === 'Enter' && !list.hidden && active >= 0) {
      event.preventDefault();
      choose(shown[active]);
    } else if (event.key === 'Escape' && !list.hidden) {
      // Close the list only; do not let the form treat this as "cancel".
      event.stopPropagation();
      close();
    }
  });
  input.addEventListener('blur', close);
}

/**
 * Turns a <select> into a searchable list: type to narrow it, click or press
 * Enter to pick. Unlike attachCombo the value must be one of the options, so
 * leaving the box with other text puts the chosen option's name back. The
 * <select> stays in the page (hidden) and keeps working: its value, its
 * options and its change events are what other code reads and sets.
 * @param {HTMLSelectElement} select
 */
export function attachSelectSearch(select) {
  const doc = select.ownerDocument;
  const id = `combo-${(counter += 1)}`;

  const wrap = doc.createElement('div');
  wrap.className = 'combo';
  select.before(wrap);
  wrap.append(select);
  select.hidden = true;
  select.tabIndex = -1;

  const input = doc.createElement('input');
  input.type = 'text';
  input.className = 'combo-input';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', id);
  const label = select.closest('label');
  if (label) input.setAttribute('aria-label', label.textContent?.split('\n')[0].trim() ?? '');

  const toggle = doc.createElement('button');
  toggle.type = 'button';
  toggle.className = 'combo-toggle';
  toggle.tabIndex = -1;
  toggle.setAttribute('aria-label', 'Mở danh sách');
  toggle.textContent = '▾';

  const list = doc.createElement('ul');
  list.className = 'combo-list';
  list.id = id;
  list.setAttribute('role', 'listbox');
  list.hidden = true;
  wrap.append(input, toggle, list);
  const place = followAnchor(list, wrap);

  /** @type {HTMLOptionElement[]} */
  let shown = [];
  let active = -1;
  let typing = false;

  const chosenLabel = () => select.selectedOptions[0]?.textContent ?? '';
  function sync() {
    if (!typing) input.value = chosenLabel();
  }

  function close() {
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    active = -1;
    typing = false;
    sync();
  }

  /** @param {number} index */
  function highlight(index) {
    active = index;
    [...list.children].forEach((item, i) => {
      item.classList.toggle('active', i === index);
      item.setAttribute('aria-selected', String(i === index));
    });
    list.children[index]?.scrollIntoView({ block: 'nearest' });
  }

  /** @param {HTMLOptionElement} option */
  function choose(option) {
    select.value = option.value;
    select.dispatchEvent(new Event('input', { bubbles: true }));
    select.dispatchEvent(new Event('change', { bubbles: true }));
    close();
    input.focus();
  }

  /** @param {boolean} all  show every option, not only those matching what was typed */
  function open(all) {
    const query = fold(input.value.trim());
    const options = [...select.options];
    shown = all || !typing || !query ? options : options.filter((o) => fold(o.textContent ?? '').includes(query));
    list.replaceChildren(
      ...(shown.length === 0
        ? [Object.assign(doc.createElement('li'), { textContent: 'Không có kết quả', className: 'combo-empty' })]
        : shown.map((option) => {
            const li = doc.createElement('li');
            li.setAttribute('role', 'option');
            li.textContent = option.textContent;
            if (option.value === select.value) li.classList.add('current');
            li.addEventListener('mousedown', (event) => {
              event.preventDefault();
              choose(option);
            });
            return li;
          })),
    );
    list.hidden = false;
    place();
    input.setAttribute('aria-expanded', 'true');
    highlight(shown.findIndex((o) => o.value === select.value));
  }

  toggle.addEventListener('mousedown', (event) => {
    event.preventDefault();
    if (list.hidden) {
      input.focus();
      typing = false;
      open(true);
    } else {
      close();
    }
  });
  input.addEventListener('focus', () => input.select());
  input.addEventListener('mousedown', () => {
    if (list.hidden) {
      typing = false;
      open(true);
    }
  });
  input.addEventListener('input', () => {
    typing = true;
    open(false);
    if (shown.length > 0) highlight(0);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (list.hidden) {
        typing = false;
        open(true);
        return;
      }
      if (shown.length === 0) return;
      highlight((active + (event.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length);
    } else if (event.key === 'Enter' && !list.hidden) {
      event.preventDefault();
      if (active >= 0 && shown[active]) choose(shown[active]);
    } else if (event.key === 'Escape' && !list.hidden) {
      event.stopPropagation();
      close();
    }
  });
  input.addEventListener('blur', close);

  // Code elsewhere sets select.value and replaces its options directly; follow along.
  const descriptor = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  if (descriptor?.get && descriptor.set) {
    const { get, set } = descriptor;
    Object.defineProperty(select, 'value', {
      configurable: true,
      get() {
        return get.call(this);
      },
      set(value) {
        set.call(this, value);
        sync();
      },
    });
  }
  new MutationObserver(sync).observe(select, { childList: true });
  sync();
}
