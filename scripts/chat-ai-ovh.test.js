const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadChatAiWithMockFetch(fetchImpl) {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'assets', 'js', 'chat-ai.js'), 'utf8');
  const timers = [];

  const dummyElement = () => ({
    className: '',
    innerHTML: '',
    style: {},
    classList: { add() {}, remove() {}, contains() { return false; } },
    setAttribute() {},
    appendChild() {},
    addEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; }
  });

  const windowObj = {
    __WG_ENABLE_AI_TEST_HOOK: true,
    location: { pathname: '/index.html', hostname: 'williamguindon.me', search: '', hash: '', protocol: 'https:' },
    addEventListener() {},
    DOMPurify: { sanitize: (s) => s }
  };

  const documentObj = {
    readyState: 'complete',
    head: dummyElement(),
    body: dummyElement(),
    querySelector() { return dummyElement(); },
    createElement() { return dummyElement(); },
    getElementById() { return null; },
    addEventListener() {}
  };

  const sandbox = {
    window: windowObj,
    document: documentObj,
    localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    navigator: { storage: {} },
    customElements: { get() { return true; } },
    AbortController,
    fetch: (url, opts) => {
      if (String(url).includes('/data/site-state.json')) {
        return Promise.resolve({ ok: true, json: async () => ({ disableAI: false }) });
      }
      return fetchImpl(url, opts);
    },
    setTimeout: (fn, ms) => {
      const id = timers.push(fn);
      return id;
    },
    clearTimeout: () => {},
    setInterval: () => 1,
    clearInterval: () => {},
    console
  };

  vm.runInNewContext(code, sandbox, { filename: 'chat-ai.js' });
  return windowObj.__WG_TEST_AI;
}

test('chat-ai.js : appelle DeepSeek-V4.1-Flash-1017 en direct sur OVHcloud avec les paramètres exacts et nettoie <think>', async () => {
  const calls = [];
  const api = loadChatAiWithMockFetch(async (url, opts) => {
    calls.push({ url, opts });
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          choices: [
            {
              message: {
                content: '<think>Raisonnement interne à masquer</think>\n### Réponse vérifiée\nLa Notification 89/PP a été signée le 25 novembre 2026.'
              }
            }
          ]
        };
      }
    };
  });

  const answer = await api.callGroq([
    { role: 'user', content: 'Qu’a décidé la CCE le 25 novembre 2026 ?' }
  ]);

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions');
  // Mode anonyme par IP du visiteur : aucun en-tête Authorization ne doit être envoyé
  assert.equal(calls[0].opts.headers.Authorization, undefined);

  const payload = JSON.parse(calls[0].opts.body);
  assert.equal(payload.model, 'DeepSeek-V4.1-Flash-1017');
  assert.equal(payload.max_tokens, 4096);
  assert.equal(payload.temperature, 0.2);
  assert.equal(payload.top_p, 0.9);
  assert.equal(payload.frequency_penalty, 0.1);
  assert.equal(payload.stop, undefined);
  assert.equal(payload.response_format, undefined);
  assert.equal(payload.messages[0].role, 'system');
  assert.ok(payload.messages[0].content.includes('SEM-26-003'));

  // Le bloc <think> interne est bien nettoyé
  assert.equal(answer.includes('<think>'), false);
  assert.ok(answer.includes('La Notification 89/PP a été signée le 25 novembre 2026.'));
});

test('chat-ai.js : effectue la rotation de modèle OVH sur HTTP 429 puis bascule sur /api/groq-chat si OVH échoue', async () => {
  const modelsTried = [];
  const apiRotate = loadChatAiWithMockFetch(async (_url, opts) => {
    const body = JSON.parse(opts.body);
    modelsTried.push(body.model);
    if (body.model === 'DeepSeek-V4.1-Flash-1017') {
      return { ok: false, status: 429, async json() { return { error: 'rate limit' }; } };
    }
    return {
      ok: true,
      status: 200,
      async json() {
        return { choices: [{ message: { content: 'Réponse via modèle OVH de rotation' } }] };
      }
    };
  });

  const rotatedAnswer = await apiRotate.callGroq([{ role: 'user', content: 'Qu’est-ce que le rapport BAPE 371 ?' }]);
  assert.deepEqual(modelsTried, ['DeepSeek-V4.1-Flash-1017', 'gpt-oss-120b']);
  assert.equal(rotatedAnswer, 'Réponse via modèle OVH de rotation');

  // Simulation d'un blocage réseau / CORS sur OVHcloud -> repli transparent vers /api/groq-chat
  const endpointsCalled = [];
  const apiFallback = loadChatAiWithMockFetch(async (url, _opts) => {
    endpointsCalled.push(url);
    if (String(url).includes('ovh.net')) {
      throw new TypeError('Failed to fetch');
    }
    return {
      ok: true,
      status: 200,
      async json() {
        return { answer: 'Réponse servie par le Worker de secours Groq' };
      }
    };
  });

  const fallbackAnswer = await apiFallback.callGroq([{ role: 'user', content: 'Résumé de la Loi 93 ?' }]);
  assert.equal(endpointsCalled[0], 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions');
  assert.equal(endpointsCalled[1], '/api/groq-chat');
  assert.equal(fallbackAnswer, 'Réponse servie par le Worker de secours Groq');
});
