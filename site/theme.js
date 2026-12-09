// Light/dark theme. Runs in <head> so the saved choice applies before first
// paint. No saved choice means "follow the system" (CSS media query).
(() => {
  const KEY = 'gogium-theme';
  const root = document.documentElement;
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const saved = () => {
    try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : ''; } catch { return ''; }
  };
  const current = () => saved() || (system.matches ? 'dark' : 'light');
  const apply = () => { const v = saved(); if (v) root.dataset.theme = v; else delete root.dataset.theme; };
  apply();

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const sync = () => {
      const dark = current() === 'dark';
      btn.setAttribute('aria-pressed', String(dark));
      btn.setAttribute('aria-label', dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối');
      btn.title = dark ? 'Giao diện sáng' : 'Giao diện tối';
    };
    btn.addEventListener('click', () => {
      const next = current() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, next); } catch { /* private mode: still switch for this visit */ }
      root.dataset.theme = next;
      sync();
    });
    system.addEventListener('change', () => { apply(); sync(); });
    sync();
  });
})();
