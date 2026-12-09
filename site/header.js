// Keeps the fixed header's height in a CSS variable, so the page below it is not hidden.
(() => {
  const header = document.querySelector('.top');
  if (!header || !('ResizeObserver' in window)) return;
  const update = () => document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`);
  new ResizeObserver(update).observe(header);
  update();
})();
