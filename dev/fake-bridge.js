// Development only: an in-memory stand-in for the extension bridge so the
// panel can be exercised on the local test page without Chrome APIs or an AI key.
import { DEFAULT_TEMPLATES, OCCASIONS, findById, resolveAddress } from '../src/shared/catalog.js';
import { normalizeCustomChoice, normalizePersona, normalizePreferences } from '../src/shared/settings-model.js';
import { applyCatalogData, validateCatalog } from '../src/shared/remote-catalog.js';

// The catalog is loaded from the published file, the same data the extension downloads.
applyCatalogData(validateCatalog(await (await fetch('../site/catalog.json')).json()));

const DELAY_MS = 600;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @returns {import('../src/content/bridge.js').Bridge} */
export function createFakeBridge() {
  const persona = normalizePersona({ gender: 'female', region: 'south' });
  let templates = DEFAULT_TEMPLATES.map((t) => ({ ...t }));
  const bindings = {};
  let custom = normalizeCustomChoice({}, persona);
  let preferences = normalizePreferences({});
  let calls = 0;
  /** @type {Map<string, { text: string, vote: 'up' | 'down', occasionId: string, at: number }>} */
  const feedback = new Map();
  const picks = [];

  return {
    async getStatus() {
      return { ready: true, reason: null };
    },
    async generate(request) {
      await wait(DELAY_MS);
      calls += 1;
      console.info('[fake bridge] post read', JSON.stringify(request.post));
      const template = request.mode === 'template' ? templates.find((t) => t.id === request.templateId) : null;
      const { call, self } = template
        ? resolveAddress(template, persona.gender)
        : resolveAddress({ relationId: request.custom.relationId, gender: request.custom.gender }, persona.gender);
      const tag = request.refinementId ? ` (${request.refinementId} #${calls})` : '';
      return {
        occasionId: 'wedding',
        options: [
          `${self[0].toUpperCase()}${self.slice(1)} chúc mừng ${call} nha! Chúc hai em trăm năm hạnh phúc${tag}.`,
          `Dạ ${self} chúc mừng ${call} ạ. Em út mặc áo cưới xinh quá trời${tag}.`,
          `Chúc mừng nhà mình có thêm thành viên mới nha ${call}${tag}!`,
        ],
      };
    },
    async loadState() {
      return { templates, bindings: { ...bindings }, custom, persona, preferences, feedback: [...feedback.values()] };
    },
    async saveCustomChoice(choice) {
      custom = normalizeCustomChoice(choice, persona);
    },
    async recordPick(text) {
      picks.unshift(text);
      console.info('[fake bridge] picked', text);
    },
    async saveFeedback({ text, vote, occasionId }) {
      if (vote) feedback.set(text, { text, vote, occasionId, at: Date.now() });
      else feedback.delete(text);
      console.info('[fake bridge] feedback', vote, text);
    },
    async savePreferences(next) {
      preferences = normalizePreferences(next);
    },
    async addTemplate(template) {
      templates = [...templates, template];
    },
    async bindAuthor(key, binding) {
      if (binding) bindings[key] = { ...binding, updatedAt: Date.now() };
      else delete bindings[key];
    },
    async openOptions() {
      console.info('[fake bridge] open options');
    },
    onOpenPanelRequest() {},
    isAlive: () => true,
  };
}

export const FAKE_OCCASION_LABEL = findById(OCCASIONS, 'wedding').label;
