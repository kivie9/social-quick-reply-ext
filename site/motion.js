// Scroll-reveal motion. Progressive enhancement: without JS (or with
// prefers-reduced-motion) every element stays visible and static.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  document.documentElement.classList.add('js');

  const groups = [
    '.block h2',
    '.steps li',
    '.features > div',
    '.ticks li',
    '.privacy > p',
    '.policy article > *',
  ];

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  );

  for (const selector of groups) {
    document.querySelectorAll(selector).forEach((el, i) => {
      el.classList.add('reveal');
      el.style.setProperty('--d', `${Math.min(i % 4, 3) * 70}ms`);
      io.observe(el);
    });
  }
})();
