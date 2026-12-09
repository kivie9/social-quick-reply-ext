// Development only: minimal in-memory stand-in for the chrome.* APIs the
// options page uses, so it can be previewed outside Chrome. Network calls
// still go to the real provider, so leave the key empty when previewing.
(() => {
  const createArea = () => {
    const data = {};
    return {
      get: async (key) => (key in data ? { [key]: structuredClone(data[key]) } : {}),
      set: async (items) => {
        Object.assign(data, structuredClone(items));
      },
      remove: async (key) => {
        delete data[key];
      },
      clear: async () => {
        for (const key of Object.keys(data)) delete data[key];
      },
    };
  };
  window.chrome = {
    storage: { sync: createArea(), local: createArea(), onChanged: { addListener() {} } },
    permissions: {
      request: async () => true,
      contains: async () => true,
      getAll: async () => ({ origins: [] }),
      remove: async () => true,
    },
    runtime: { getManifest: () => ({ host_permissions: [] }) },
  };
})();
