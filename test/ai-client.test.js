import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AiError,
  buildChatRequest,
  buildModelListRequest,
  classifyHttpError,
  errorDetail,
  extractChatText,
  parseModelList,
} from '../src/background/ai-client.js';
import { getProvider } from '../src/shared/providers.js';
import { loadTestCatalog } from './helpers/load-catalog.js';
loadTestCatalog();

const prompt = { system: 'SYS', user: 'USER' };
const generation = { maxOutputTokens: 100 };
// Dummy value for tests only; not a real credential.
const KEY = 'test-key-123';

describe('buildChatRequest', () => {
  it('builds a Gemini request with the key in a header, not the URL', () => {
    const { url, init } = buildChatRequest(
      getProvider('gemini'),
      { apiKey: KEY, model: 'models/gemini-x', baseUrl: 'https://g.example/v1beta/' },
      prompt,
      generation,
    );
    assert.equal(url, 'https://g.example/v1beta/models/gemini-x:generateContent');
    assert.ok(!url.includes(KEY));
    assert.equal(init.headers['x-goog-api-key'], KEY);
    const body = JSON.parse(init.body);
    assert.equal(body.systemInstruction.parts[0].text, 'SYS');
    assert.equal(body.generationConfig.responseMimeType, 'application/json');
  });

  it('builds an Anthropic request with the browser-access header', () => {
    const { url, init } = buildChatRequest(getProvider('anthropic'), { apiKey: KEY, model: 'm', baseUrl: 'https://a.example/v1' }, prompt, generation);
    assert.equal(url, 'https://a.example/v1/messages');
    assert.equal(init.headers['x-api-key'], KEY);
    assert.equal(init.headers['anthropic-dangerous-direct-browser-access'], 'true');
    assert.equal(JSON.parse(init.body).system, 'SYS');
  });

  it('builds an OpenAI-compatible request, omitting auth when there is no key', () => {
    const withKey = buildChatRequest(getProvider('openai'), { apiKey: KEY, model: 'm', baseUrl: 'https://o.example/v1' }, prompt, generation);
    assert.equal(withKey.url, 'https://o.example/v1/chat/completions');
    assert.equal(withKey.init.headers.Authorization, `Bearer ${KEY}`);
    const noKey = buildChatRequest(getProvider('custom'), { apiKey: '', model: 'm', baseUrl: 'http://localhost:11434/v1' }, prompt, generation);
    assert.equal(noKey.init.headers.Authorization, undefined);
  });
});

describe('extractChatText', () => {
  it('reads each provider format', () => {
    assert.equal(extractChatText('gemini', { candidates: [{ content: { parts: [{ text: 'a' }, { text: 'b' }] } }] }), 'ab');
    assert.equal(extractChatText('anthropic', { content: [{ type: 'text', text: 'c' }] }), 'c');
    assert.equal(extractChatText('openai', { choices: [{ message: { content: 'd' } }] }), 'd');
  });

  it('skips Gemini thought parts', () => {
    const json = { candidates: [{ content: { parts: [{ text: 'thinking', thought: true }, { text: 'answer' }] } }] };
    assert.equal(extractChatText('gemini', json), 'answer');
  });

  it('throws AiError on empty or blocked responses', () => {
    assert.throws(() => extractChatText('gemini', { promptFeedback: { blockReason: 'SAFETY' } }), AiError);
    assert.throws(() => extractChatText('openai', {}), AiError);
  });
});

describe('model lists', () => {
  it('filters Gemini models to those that generate content', () => {
    const json = {
      models: [
        { name: 'models/b', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/embed', supportedGenerationMethods: ['embedContent'] },
        { name: 'models/a', supportedGenerationMethods: ['generateContent'] },
      ],
    };
    assert.deepEqual(parseModelList('gemini', json), ['a', 'b']);
  });

  it('reads OpenAI-style lists', () => {
    assert.deepEqual(parseModelList('openai', { data: [{ id: 'z' }, { id: 'y' }] }), ['y', 'z']);
  });

  it('builds the list request for each kind', () => {
    assert.match(buildModelListRequest(getProvider('gemini'), { apiKey: KEY, model: '', baseUrl: 'https://g/v1beta' }).url, /\/models\?pageSize=/);
    assert.equal(buildModelListRequest(getProvider('groq'), { apiKey: KEY, model: '', baseUrl: 'https://q/v1' }).url, 'https://q/v1/models');
  });
});

describe('errors', () => {
  it('classifies HTTP failures', () => {
    assert.equal(classifyHttpError(401, ''), 'invalid-key');
    assert.equal(classifyHttpError(400, 'API key not valid'), 'invalid-key');
    assert.equal(classifyHttpError(404, ''), 'model-not-found');
    assert.equal(classifyHttpError(429, ''), 'rate-limited');
    assert.equal(classifyHttpError(400, 'bad field'), 'bad-request');
    assert.equal(classifyHttpError(503, ''), 'provider-error');
  });

  it('extracts the message and masks an echoed key', () => {
    const body = JSON.stringify({ error: { message: `Key ${KEY} is invalid` } });
    assert.equal(errorDetail(body, KEY, 100), 'Key *** is invalid');
    assert.equal(errorDetail('plain text error', KEY, 5), 'plain');
  });
});
