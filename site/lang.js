// Vietnamese / English switch for the policy page. Without JS both
// versions stay on the page and the nav links scroll to them.
(() => {
  const KEY = 'gogium-lang';
  const articles = { vi: document.getElementById('vi'), en: document.getElementById('en') };
  const links = document.querySelectorAll('[data-lang]');
  if (!articles.vi || !articles.en || !links.length) return;

  const valid = (v) => (v === 'vi' || v === 'en' ? v : '');
  const stored = () => { try { return valid(localStorage.getItem(KEY)); } catch { return ''; } };

  function show(lang, { remember = true, scroll = false } = {}) {
    for (const [code, el] of Object.entries(articles)) el.hidden = code !== lang;
    for (const a of links) {
      const on = a.dataset.lang === lang;
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }
    document.documentElement.lang = lang;
    document.title = lang === 'en' ? 'Privacy policy | Gõ Giùm' : 'Chính sách quyền riêng tư | Gõ Giùm';
    const desc = document.querySelector('meta[name="description"]');
    if (desc) desc.content = lang === 'en'
      ? 'What Gõ Giùm reads, where it sends it and where it stores it. No server of our own, no analytics, no ads.'
      : 'Gõ Giùm đọc gì, gửi đi đâu và lưu ở đâu. Không máy chủ riêng, không analytics, không quảng cáo.';
    if (remember) { try { localStorage.setItem(KEY, lang); } catch { /* ignore */ } }
    if (history.replaceState) history.replaceState(null, '', `#${lang}`);
    if (scroll) window.scrollTo({ top: 0 });
  }

  for (const a of links) {
    a.addEventListener('click', (e) => { e.preventDefault(); show(a.dataset.lang, { scroll: true }); });
  }

  const fromHash = valid(location.hash.slice(1));
  show(fromHash || stored() || 'vi', { remember: false });
})();
