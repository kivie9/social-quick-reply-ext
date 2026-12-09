// Classic content script. Manifest V3 cannot load content scripts as ES
// modules, so this file only imports the real entry point as a module.
(async () => {
  try {
    const { start } = await import(chrome.runtime.getURL('src/content/main.js'));
    start();
  } catch (error) {
    console.error('[Gõ Giùm] Could not load the content module.', error);
  }
})();
