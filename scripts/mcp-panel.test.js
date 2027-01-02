/**
 * mcp-panel.test.js — garde-fou du panneau documentaire flottant.
 *
 * Vérifie que `assets/js/mcp-panel.js` (ex-`chat-ai.js`, assistant retiré le 28 décembre 2026) :
 *   1. crée bien la bulle flottante et le panneau contenant le serveur MCP ;
 *   2. n'émet AUCUN appel réseau vers un fournisseur de modèle ;
 *   3. répond à une tentative de clavardage par l'avis de retrait, sans requête.
 *
 * Le DOM est fourni par linkedom (devDependency) avec des substituts pour les API navigateur.
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');

const PANEL = path.join(__dirname, '..', 'assets', 'js', 'mcp-panel.js');
const AI_URL = /openai|anthropic|mistral|openrouter|googleapis|generativelanguage|huggingface|kepler|ovh\.net/i;

function waitFor(predicate, timeoutMs = 5000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = () => {
      let value = false;
      try { value = predicate(); } catch (_) { value = false; }
      if (value) return resolve(value);
      if (Date.now() - start > timeoutMs) return reject(new Error('délai dépassé'));
      setTimeout(tick, 25);
    };
    tick();
  });
}

function createPanelSandbox() {
  const { window } = parseHTML('<!doctype html><html lang="fr"><head></head><body><div id="ai-chat"></div></body></html>');
  const document = window.document;
  const calls = [];
  const store = new Map();
  const location = {
    pathname: '/', search: '', hash: '', href: 'https://williamguindon.me/', origin: 'https://williamguindon.me',
    protocol: 'https:', host: 'williamguindon.me', hostname: 'williamguindon.me'
  };

  const env = {
    location,
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear()
    },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    matchMedia: () => ({ matches: false, media: '', addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
    // Aucune minuterie récurrente : le panneau sonde l'état du site toutes les 2,5 s, ce qui
    // empêcherait la sortie du processus de test.
    setInterval: () => 0,
    clearInterval: () => {},
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
    fetch: (url) => {
      calls.push(String(url));
      return Promise.resolve({ ok: false, status: 503, headers: { get: () => null }, json: async () => ({}), text: async () => '' });
    },
    navigator: { clipboard: { writeText: async () => {} }, userAgent: 'node-test', language: 'fr-CA', languages: ['fr-CA'] },
    scrollTo: () => {},
    alert: (message) => { throw new Error('alert inattendue : ' + message); },
    BroadcastChannel: class { postMessage() {} close() {} },
    innerWidth: 1280,
    innerHeight: 900,
    devicePixelRatio: 1,
    WGIcons: { setLabel: (el, text) => { if (el) el.textContent = text; }, mount: () => {} },
    WGLiamCards: {
      ids: ['contact'],
      contact: { email: 'contact@williamguindon.me' },
      get: () => ({ id: 'contact', title: 'Contact', body: 'x' }),
      select: () => [], render: () => '', text: () => '', tools: () => '',
      tr: (_lang, fr) => fr, parse: () => null, mask: (s) => s
    }
  };

  for (const [key, value] of Object.entries(env)) {
    try {
      Object.defineProperty(window, key, { value, configurable: true, writable: true });
    } catch (_) {
      try { window[key] = value; } catch (_ignored) {}
    }
  }
  document.readyState = 'complete';
  try { Object.defineProperty(document, 'styleSheets', { value: [], configurable: true }); } catch (_) {}

  const context = vm.createContext(Object.assign(window, {
    window, document, console,
    setTimeout, clearTimeout, setInterval: window.setInterval, clearInterval: window.clearInterval,
    URL, URLSearchParams, TextEncoder, TextDecoder,
    location, navigator: window.navigator, localStorage: window.localStorage,
    fetch: window.fetch, requestAnimationFrame: window.requestAnimationFrame, matchMedia: window.matchMedia
  }));
  context.globalThis = context;

  const uncaught = [];
  const onError = (error) => uncaught.push(error);
  process.on('uncaughtException', onError);

  vm.runInContext(fs.readFileSync(PANEL, 'utf8'), context, { filename: 'mcp-panel.js' });

  return {
    window, document, calls, uncaught,
    dispose() { process.removeListener('uncaughtException', onError); }
  };
}

test('panneau documentaire : aucune IA, MCP visible, avis de retrait', async () => {
  const sandbox = createPanelSandbox();
  const { window, document, calls } = sandbox;
  try {
    const fab = await waitFor(() => document.querySelector('.floating-ai-btn'));
    assert.ok(fab, 'le bouton flottant doit exister');
    assert.match(fab.getAttribute('aria-label') || '', /MCP/i, 'le libellé renvoie aux outils MCP');

    fab.dispatchEvent(new window.Event('click'));
    await waitFor(() => document.body.innerHTML.includes('Connecter le serveur MCP'));

    const html = document.body.innerHTML;
    const mcpEndpoint = 'https://williamguindon.me/mcp';
    const hasExactMcpEndpoint = Array.from(document.querySelectorAll('a[href], code, pre, input'))
      .some((el) => el.getAttribute('href') === mcpEndpoint || el.value === mcpEndpoint || (el.textContent || '').trim() === mcpEndpoint);
    assert.ok(html.includes('Connecter le serveur MCP'), 'la carte MCP doit être affichée');
    assert.ok(hasExactMcpEndpoint, 'l\'URL du serveur MCP doit être affichée');
    assert.ok(html.includes('retiré du service'), 'la bannière de retrait doit être affichée');

    const form = document.querySelector('#ai-chat form') || document.querySelector('form');
    const input = document.querySelector('.ai-chat-input') || document.querySelector('textarea') || document.querySelector('input[type="text"]');
    assert.ok(form && input, 'le panneau conserve son formulaire');
    input.value = 'question de test';
    form.dispatchEvent(new window.Event('submit'));

    await waitFor(() => (document.body.innerHTML.match(/retiré du service/g) || []).length >= 2);

    const providerCalls = calls.filter((url) => AI_URL.test(url));
    assert.deepStrictEqual(providerCalls, [], 'aucun appel ne doit partir vers un fournisseur de modèle');
    const hasNoticeMcpEndpoint = Array.from(document.querySelectorAll('a[href], code, pre'))
      .some((el) => el.getAttribute('href') === mcpEndpoint || (el.textContent || '').trim() === mcpEndpoint);
    assert.ok(hasNoticeMcpEndpoint, 'l\'avis renvoie vers le MCP');
  } finally {
    sandbox.dispose();
  }
});

test('le fichier ne contient aucune origine d\'inférence ni moteur actif', () => {
  const source = fs.readFileSync(PANEL, 'utf8');
  assert.ok(/LIAM_ASSISTANT_RETIRED\s*=\s*true/.test(source), 'le drapeau de retrait doit être armé');
  assert.ok(/const OVH_CHAT_ENDPOINT = null;/.test(source), 'l\'endpoint de modèle doit être neutralisé');
  for (const origin of [
    'https://oai.endpoints.kepler.ai.cloud.ovh.net',
    'https://api.openai.com',
    'https://api.anthropic.com',
    'https://api.mistral.ai',
    'https://openrouter.ai',
    'https://generativelanguage.googleapis.com'
  ]) {
    assert.ok(!source.includes(origin), `origine encore présente : ${origin}`);
  }
});
