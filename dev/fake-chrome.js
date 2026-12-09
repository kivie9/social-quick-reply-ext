// Development only: minimal in-memory stand-in for the chrome.* APIs the
// options page uses, so it can be previewed outside Chrome. Network calls
// still go to the real provider, so leave the key empty when previewing.
(() => {
  const listeners = [];
  const emit = (changes) => {
    if (Object.keys(changes).length > 0) for (const listener of listeners) listener(changes);
  };
  const createArea = () => {
    const data = {};
    return {
      get: async (key) => (key in data ? { [key]: structuredClone(data[key]) } : {}),
      set: async (items) => {
        const changes = {};
        for (const key of Object.keys(items)) changes[key] = { oldValue: data[key], newValue: structuredClone(items[key]) };
        Object.assign(data, structuredClone(items));
        emit(changes);
      },
      remove: async (keys) => {
        const changes = {};
        for (const key of [keys].flat()) {
          if (key in data) changes[key] = { oldValue: data[key] };
          delete data[key];
        }
        emit(changes);
      },
      clear: async () => {
        for (const key of Object.keys(data)) delete data[key];
      },
    };
  };
  window.chrome = {
    storage: { sync: createArea(), local: createArea(), onChanged: { addListener: (listener) => listeners.push(listener) } },
    permissions: (() => {
      // Stateful stand-in: nothing is granted until request() is called, so the
      // "Cấp quyền" buttons can be tried in the preview.
      const granted = new Set();
      const listeners = new Set();
      return {
        request: async ({ origins = [] } = {}) => {
          for (const origin of origins) granted.add(origin);
          for (const listener of listeners) listener({ origins });
          return true;
        },
        contains: async ({ origins = [] } = {}) => origins.every((origin) => granted.has(origin)),
        getAll: async () => ({ origins: [...granted] }),
        remove: async () => true,
        onAdded: { addListener: (fn) => listeners.add(fn) },
        onRemoved: { addListener: () => {} },
      };
    })(),
    runtime: { getManifest: () => ({ host_permissions: [] }) },
  };
})();
