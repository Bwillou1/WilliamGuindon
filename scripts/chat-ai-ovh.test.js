const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadChatAiWithMockFetch(fetchImpl, customNowFn, withoutPurifier = false) {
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
    DOMPurify: withoutPurifier ? undefined : { sanitize: (s) => s }
  };

  const documentObj = {
    readyState: 'complete',
    documentElement: { lang: 'fr', classList: { add() {}, remove() {}, contains() { return false; } }, style: { setProperty() {}, removeProperty() {} } },
    head: dummyElement(),
    body: dummyElement(),
    querySelector() { return dummyElement(); },
    createElement() { return dummyElement(); },
    getElementById() { return null; },
    addEventListener() {}
  };

  const FakeDate = function (...args) {
    return new Date(...args);
  };
  FakeDate.now = typeof customNowFn === 'function' ? customNowFn : () => Date.now();
  FakeDate.parse = Date.parse;
  FakeDate.UTC = Date.UTC;

  const sandbox = {
    window: windowObj,
    document: documentObj,
    Date: FakeDate,
    localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    sessionStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    navigator: { storage: {} },
    customElements: { get() { return true; } },
    AbortController,
    TextDecoder,
    ReadableStream,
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

test('chat-ai.js : appelle DeepSeek-V4.1-Flash-1017 avec max_tokens=8192 et affiche le thinking complet en ouvert', async () => {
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
              finish_reason: 'stop',
              message: {
                reasoning_content: 'Étape 1 : Vérification de la Notification 89/PP du 25 nov. 2026.',
                content: '<think>Étape 2 : Vérification de la signature de Paolo Solano.</think>\n### Réponse vérifiée\nLa Notification 89/PP a été signée le 25 novembre 2026.'
              }
            }
          ]
        };
      }
    };
  });

  const detailed = await api.callAiDetailed([
    { role: 'user', content: 'Qu’a décidé la CCE le 25 novembre 2026 ?' }
  ]);

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions');
  assert.equal(calls[0].opts.headers.Authorization, undefined);

  const payload = JSON.parse(calls[0].opts.body);
  assert.equal(payload.model, 'DeepSeek-V4.1-Flash-1017');
  assert.equal(payload.max_tokens, 8192);
  assert.equal(payload.temperature, 0.2);
  assert.equal(payload.top_p, 0.9);
  assert.equal(payload.frequency_penalty, 0.1);
  assert.equal(payload.stop, undefined);
  assert.equal(payload.response_format, undefined);
  assert.equal(payload.messages[0].role, 'system');
  assert.ok(payload.messages[0].content.includes('SEM-26-003'));

  // Le thinking complet (reasoning_content + <think>) est intégralement préservé et affiché ouvert
  assert.ok(detailed.reasoning.includes('Étape 1 : Vérification de la Notification 89/PP'));
  assert.ok(detailed.reasoning.includes('Étape 2 : Vérification de la signature de Paolo Solano.'));
  assert.ok(detailed.answer.includes('La Notification 89/PP a été signée le 25 novembre 2026.'));

  const html = api.renderReplyWithFullThinking(detailed.answer, detailed.reasoning, detailed.model);
  assert.ok(html.includes('<details class="ai-thinking-box" open>'));
  assert.ok(html.includes('Étape 1 : Vérification de la Notification 89/PP'));
  assert.ok(html.includes('Étape 2 : Vérification de la signature de Paolo Solano.'));

  // L'historique transmis aux tours suivants retire bien le bloc thinking pour préserver les jetons
  const stripped = api.stripPreviousThinkingFromHistory(html);
  assert.equal(stripped.includes('Étape 1'), false);
  assert.ok(stripped.includes('La Notification 89/PP a été signée le 25 novembre 2026.'));
});

test('chat-ai.js : relance automatiquement une continuation si finish_reason === length pour éviter toute coupure au milieu d’un mot', async () => {
  let callIndex = 0;
  const api = loadChatAiWithMockFetch(async (_url, _opts) => {
    callIndex += 1;
    if (callIndex === 1) {
      return {
        ok: true,
        status: 200,
        async json() {
          return {
            choices: [
              {
                finish_reason: 'length',
                message: {
                  reasoning_content: 'Analyse complète de l’article 24.27(4).',
                  content: 'Le Secrétariat de la CCE demande au Canada de présenter sa réponse dans les meilleurs'
                }
              }
            ]
          };
        }
      };
    }
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          choices: [
            {
              finish_reason: 'stop',
              message: {
                content: 'délais conformément à l’article 24.27(4)(b) de l’ACEUM.'
              }
            }
          ]
        };
      }
    };
  });

  const res = await api.callAiDetailed([{ role: 'user', content: 'Explique la conclusion de 89/PP.' }]);
  assert.equal(callIndex, 2);
  assert.equal(
    res.answer,
    'Le Secrétariat de la CCE demande au Canada de présenter sa réponse dans les meilleurs délais conformément à l’article 24.27(4)(b) de l’ACEUM.'
  );
  assert.ok(res.reasoning.includes('Analyse complète de l’article 24.27(4).'));
});

test('anticapture.js : tous les floutages et blocages anti-capture d’écran sont neutralisés', () => {
  const code = fs.readFileSync(path.resolve(__dirname, '..', 'assets', 'js', 'anticapture.js'), 'utf8');
  const win = {};
  vm.runInNewContext(code, { window: win }, { filename: 'anticapture.js' });
  assert.equal(typeof win.AntiCapture.protect, 'function');
  assert.equal(typeof win.AntiCapture.blurAll, 'function');
  assert.equal(code.includes('blur(28px)'), false);
  assert.equal(code.includes('PrintScreen'), false);
});

test('chat-ai.js : effectue la rotation de modèle OVH sur HTTP 429 sans relais serveur tiers', async () => {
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

  const rotatedAnswer = await apiRotate.callAi([{ role: 'user', content: 'Qu’est-ce que le rapport BAPE 371 ?' }]);
  assert.deepEqual(modelsTried, ['DeepSeek-V4.1-Flash-1017', 'gpt-oss-120b']);
  assert.equal(rotatedAnswer, 'Réponse via modèle OVH de rotation');

  // Un échec réseau ne déclenche aucun relais serveur.
  const endpointsCalled = [];
  const chat = loadChatAiWithMockFetch(async url => {
    endpointsCalled.push(url);
    throw new TypeError('Failed to fetch');
  });
  await assert.rejects(chat.callAi([{ role: 'user', content: 'Résumé de la Loi 93 ?' }]));
  assert.ok(endpointsCalled.every(url => url === 'https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions'));

});

test('chat-ai.js : revient automatiquement à DeepSeek-V4.1-Flash-1017 dès que la minute de quota 429 est écoulée', async () => {
  let fakeNow = 1_000_000;
  let blockDeepSeek = true;
  const sequence = [];

  const api = loadChatAiWithMockFetch(
    async (_url, opts) => {
      const body = JSON.parse(opts.body);
      sequence.push(body.model);
      if (body.model === 'DeepSeek-V4.1-Flash-1017' && blockDeepSeek) {
        return {
          ok: false,
          status: 429,
          headers: new Headers(),
          async json() { return { error: 'rate limit' }; }
        };
      }
      return {
        ok: true,
        status: 200,
        async json() {
          return { choices: [{ message: { content: `Réponse de ${body.model}` } }] };
        }
      };
    },
    () => fakeNow
  );

  // 1. t = 0 s : DeepSeek renvoie 429 -> bascule sur gpt-oss-120b et met DeepSeek en pause 60 s
  const r1 = await api.callAi([{ role: 'user', content: 'Question 1' }]);
  assert.equal(r1, 'Réponse de gpt-oss-120b');
  assert.deepEqual(sequence, ['DeepSeek-V4.1-Flash-1017', 'gpt-oss-120b']);

  // 2. t = +30 s (minute non écoulée) : appelle directement gpt-oss-120b sans gaspiller un aller-retour 429
  sequence.length = 0;
  fakeNow += 30_000;
  const r2 = await api.callAi([{ role: 'user', content: 'Question 2' }]);
  assert.equal(r2, 'Réponse de gpt-oss-120b');
  assert.deepEqual(sequence, ['gpt-oss-120b']);

  // 3. t = +61 s (minute écoulée) : revient AUTOMATIQUEMENT au plus puissant (DeepSeek-V4.1-Flash-1017) en n° 1
  sequence.length = 0;
  fakeNow += 31_000;
  blockDeepSeek = false;
  const r3 = await api.callAi([{ role: 'user', content: 'Question 3' }]);
  assert.equal(r3, 'Réponse de DeepSeek-V4.1-Flash-1017');
  assert.deepEqual(sequence, ['DeepSeek-V4.1-Flash-1017']);
});

test('chat-ai.js : charge dynamiquement llms.txt et llms-full.txt et injecte les extraits pertinents dans le prompt système anglais', async () => {
  const ovhPayloads = [];
  const realLlmsTxt = fs.readFileSync(path.resolve(__dirname, '..', 'llms.txt'), 'utf8');
  const realLlmsFullTxt = fs.readFileSync(path.resolve(__dirname, '..', 'llms-full.txt'), 'utf8');

  const api = loadChatAiWithMockFetch(async (url, opts) => {
    if (String(url).endsWith('/llms.txt')) {
      return { ok: true, status: 200, async text() { return realLlmsTxt; } };
    }
    if (String(url).endsWith('/llms-full.txt')) {
      return { ok: true, status: 200, async text() { return realLlmsFullTxt; } };
    }
    ovhPayloads.push(JSON.parse(opts.body));
    return {
      ok: true,
      status: 200,
      async json() {
        return { choices: [{ finish_reason: 'stop', message: { content: 'Réponse sourcée depuis llms-full.txt' } }] };
      }
    };
  });

  const loaded = await api.ensureLlmsCorpusLoaded();
  assert.equal(loaded, true);

  const excerpts = api.retrieveRelevantCorpusExcerpts('Que révèle le rapport 385380-701620 sur Vincent Ngan et le lobbyisme ?', '/lobby.html');
  assert.ok(excerpts.includes('VERIFIED EXCERPTS FROM OFFICIAL SITE DOCUMENTS'));
  assert.ok(excerpts.includes('385380-701620') || excerpts.includes('Vincent Ngan'));

  await api.callAiDetailed([
    { role: 'user', content: 'Que révèle le rapport 385380-701620 sur Vincent Ngan et le lobbyisme ?' }
  ]);
  assert.equal(ovhPayloads.length, 1);
  assert.equal(ovhPayloads[0].model, 'DeepSeek-V4.1-Flash-1017');
  assert.ok(ovhPayloads[0].messages[0].content.includes('ROLE & LEGAL DISCLAIMER:'));
  assert.ok(ovhPayloads[0].messages[0].content.includes('VERIFIED EXCERPTS FROM OFFICIAL SITE DOCUMENTS'));
});

test('chat-ai.js & site : verrouillage moteur sans clés API perso, politique pré-chat présente, liens expirés et Mode simple retirés', () => {
  const chatCode = fs.readFileSync(path.resolve(__dirname, '..', 'assets', 'js', 'chat-ai.js'), 'utf8');
  // Moteur verrouillé sans sélecteur BYO-AI ni formulaire d'import de fichier
  assert.equal(chatCode.includes('id="ai-provider"'), false);
  assert.equal(chatCode.includes('unpkg.com/deep-chat'), false);
  assert.equal(chatCode.includes('type="file"'), false);
  // Politique avant clavardage + mention d'acceptation à l'envoi
  assert.equal(chatCode.includes('id="ai-policy-gate"'), true);
  assert.equal(chatCode.includes('En envoyant, vous acceptez les'), true);
  assert.equal(chatCode.includes('By sending, you accept the'), true);
  assert.equal(chatCode.includes('Al enviar, acepta las'), true);
  // Retrait du Gemini Custom Gem expiré et de la carte ai.html
  assert.equal(chatCode.includes('1yFZ47fwfqXd-CDL5Cefcue-c7rTXmeIq'), false);
  assert.equal(chatCode.includes('Registre Documentaire IA (ai.html)'), false);

  // Retrait du Mode simple sur l'ensemble des pages d'accueil et du CSS
  for (const htmlFile of ['index.html', 'en/index.html', 'es/index.html']) {
    const html = fs.readFileSync(path.resolve(__dirname, '..', htmlFile), 'utf8');
    assert.equal(html.includes('js-toggle-simple-mode'), false, `Bouton mode simple résiduel dans ${htmlFile}`);
    assert.equal(html.includes('id="synthese-rapide"'), false, `Bloc synthese-rapide résiduel dans ${htmlFile}`);
  }
  const styleCss = fs.readFileSync(path.resolve(__dirname, '..', 'style.css'), 'utf8');
  assert.equal(styleCss.includes('body.mode-simple'), false);
});




test('chat-ai.js : sans DOMPurify, restaure l’historique en texte seulement', () => {
  const chat = loadChatAiWithMockFetch(async () => ({ ok: false }), undefined, true);
  const target = { innerHTML: 'inchangé', textContent: '' };
  const malicious = '<img src=x onerror=alert(1)>';
  chat.restoreHistoryContent(target, { html: malicious, text: malicious });
  assert.equal(target.innerHTML, 'inchangé');
  assert.equal(target.textContent, malicious);
  chat.restoreHistoryContent(target, { html: '<script>alert(1)</script>' });
  assert.equal(target.innerHTML, 'inchangé');
  assert.equal(target.textContent, '<script>alert(1)</script>');
});

test('chat-ai.js : le nettoyage d’historique ne décode pas récursivement les entités', () => {
  const chat = loadChatAiWithMockFetch(async () => ({ ok: false }));
  assert.equal(chat.stripPreviousThinkingFromHistory('&amp;lt;script&amp;gt;'), '&amp;lt;script&amp;gt;');
});

test('chat-ai.js : identité neutre et responsabilité explicite dans les trois langues', () => {
  const chat = loadChatAiWithMockFetch(async () => ({ ok: false }));
  for (const [lang, primary] of [['fr', 'sources primaires'], ['en', 'primary sources'], ['es', 'fuentes primarias']]) {
    const ui = chat.getLocalizedStrings(lang);
    assert.doesNotMatch(ui.badgeText + ui.policyBullets.join(' '), /DeepSeek|gpt-oss|Qwen/i);
    assert.ok(ui.policyBullets.join(' ').includes(primary));
    assert.ok(ui.sendConsentHtml.includes(primary));
    assert.doesNotMatch(ui.thinkingTitle + ui.pillsSummary, /\p{Emoji_Presentation}/u);
  }
  const reply = chat.renderReplyWithFullThinking('Réponse', 'Raisonnement', 'DeepSeek-V4.1-Flash-1017');
  assert.doesNotMatch(reply, /DeepSeek/);
  assert.match(reply, /<svg/);
});

test('chat-ai.js : les seuils responsive suivent la largeur disponible sans cumul', () => {
  const chat = loadChatAiWithMockFetch(async () => ({ ok: false }));
  const query = '(max-width: 960px) and (min-width: 40em)';
  assert.equal(chat.shiftWidthMediaQuery(query, 600, 16), '(max-width: 1560px) and (min-width: 77.5em)');
  assert.equal(chat.shiftWidthMediaQuery(query, 0, 16), query);
  assert.equal(chat.shiftWidthMediaQuery('(prefers-reduced-motion: reduce)', 600, 16), '(prefers-reduced-motion: reduce)');
});

test('site : absence de blocages F12/capture et du moteur Mode simple résiduel', () => {
  const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');
  for (const file of ['assets/js/security-guard.js', 'assets/js/theme-core.js', 'ai.html', 'en/ai.html', 'es/ai.html', 'reciprocite.html', 'en/reciprocite.html', 'es/reciprocite.html', 'transmission-sem26003.html', 'commentaires.html']) {
    assert.doesNotMatch(read(file), /key\s*===\s*['"]F12['"]|keyCode\s*===\s*123|triggerScreenshotBlur|triggerWhiteout/, file);
  }
  assert.doesNotMatch(read('assets/js/theme-core.js'), /function (?:applyGlobalSimpleMode|initGlobalSimpleMode)/);
});

test('confidentialité : distingue les prestataires tiers, l’historique local et leurs politiques', () => {
  const chat = loadChatAiWithMockFetch(async () => ({ ok: false }));
  for (const lang of ['fr', 'en', 'es']) {
    const bullets = chat.getLocalizedStrings(lang).policyBullets.join(' ');
    assert.doesNotMatch(bullets, /nos serveurs|nuestros servidores|processed statelessly/i);
    assert.ok(bullets.includes('OVHcloud'));
    assert.doesNotMatch(bullets, /Groq|Cloudflare/);
    const prefix = lang === 'fr' ? '' : lang + '/';
    const privacy = fs.readFileSync(path.resolve(__dirname, '..', prefix + 'privacy.html'), 'utf8');
    const links = Array.from(privacy.matchAll(/href="([^"]+)"/g), match => match[1]);
    assert.ok(links.some(href => href === 'https://docs.ovhcloud.com/en/guides/public-cloud/ai-machine-learning/ai-endpoints-getting-started'));
    assert.ok(privacy.includes('localStorage'));
    const charter = fs.readFileSync(path.resolve(__dirname, '..', prefix + 'ia-ethique.html'), 'utf8');
    assert.doesNotMatch(charter, /<h2>8\.[^<]*BYO-API/);
  }
});

function streamedResponse(chunks) {
  const encoder = new TextEncoder();
  return {
    ok: true, status: 200,
    headers: new Headers({ 'Content-Type': 'text/event-stream' }),
    body: new ReadableStream({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
        controller.close();
      }
    })
  };
}

function sse(delta, finish = null) {
  return 'data: ' + JSON.stringify({ choices: [{ delta, finish_reason: finish }] }) + '\r\n\r\n';
}

test('flux SSE : raisonnement et réponse progressifs, UTF-8 et événements fragmentés', async () => {
  const api = loadChatAiWithMockFetch(async () => {});
  const wire = ': heartbeat\r\n\r\n' + sse({ reasoning_content: 'Vérification ' }) + sse({ reasoning: 'des pièces.' }) + sse({ content: 'Réponse ' }) + sse({ content: 'vérifiée.' }, 'stop') + 'data: [DONE]\r\n\r\n';
  const encoder = new TextEncoder();
  const bytes = encoder.encode(wire);
  // Découper octet par octet exerce aussi les caractères accentués fragmentés.
  const response = { headers: new Headers({ 'Content-Type': 'text/event-stream; charset=utf-8' }), body: new ReadableStream({start(c) { for (const byte of bytes) c.enqueue(new Uint8Array([byte])); c.close(); }}) };
  const updates = [];
  const result = await api.readAiCompletion(response, partial => updates.push({ ...partial }));
  assert.equal(updates[0].reasoning, 'Vérification');
  assert.equal(updates[0].answer, '');
  assert.equal(updates[1].reasoning, 'Vérification des pièces.');
  assert.equal(updates[2].answer, 'Réponse');
  assert.equal(result.choices[0].message.content, 'Réponse vérifiée.');
  assert.equal(result.choices[0].finish_reason, 'stop');
});

test('flux : refuse une coupure sans fin, un JSON malformé et une erreur du fournisseur', async () => {
  const api = loadChatAiWithMockFetch(async () => {});
  for (const wire of [sse({ content: 'Incomplet' }), 'data: {invalide}\n\n', 'data: {"error":{"message":"interruption"}}\n\n']) {
    await assert.rejects(api.readAiCompletion(streamedResponse([wire])));
  }
});

test('flux : ne fabrique pas de réflexion quand le fournisseur n’en transmet pas', async () => {
  const api = loadChatAiWithMockFetch(async () => streamedResponse([sse({ content: 'Réponse seule' }, 'stop')]));
  const updates = [];
  const result = await api.callAiDetailed([{ role: 'user', content: 'Question' }], partial => updates.push(partial));
  assert.equal(result.answer, 'Réponse seule');
  assert.equal(result.reasoning, '');
  assert.equal(result.profile, 'priority');
  assert.ok(updates.every(partial => partial.reasoning === ''));
});

test('flux : raisonnement inline reçu avant la réponse finale', async () => {
  const api = loadChatAiWithMockFetch(async () => {});
  const updates = [];
  await api.readAiCompletion(streamedResponse([sse({ content: '<think>Élément transmis' }), sse({ content: '</think>Réponse' }, 'stop')]), p => updates.push(p));
  assert.equal(updates[0].reasoning, 'Élément transmis');
  assert.equal(updates[0].answer, '');
  assert.equal(updates[1].answer, 'Réponse');
});

test('contexte : conserve le début et les échanges récents, bornés à 24 messages / 28 000 caractères', () => {
  const api = loadChatAiWithMockFetch(async () => {});
  const messages = [{ role: 'system', content: 'Ne pas reprendre ce système' }, { role: 'user', content: 'Essentiel du début' }];
  for (let i = 0; i < 60; i++) messages.push({ role: i % 2 ? 'assistant' : 'user', content: `Échange ${i} ` + 'x'.repeat(1300) });
  messages.push({ role: 'user', content: 'Dernière question' });
  const selected = api.selectConversationMessages(messages);
  assert.equal(selected[0].content, 'Essentiel du début');
  assert.equal(selected.at(-1).content, 'Dernière question');
  assert.ok(selected.length > 4 && selected.length <= 24);
  assert.ok(selected.reduce((sum, m) => sum + m.content.length, 0) <= 28000);
  assert.ok(selected.every(m => m.role !== 'system'));
  const cleaned = api.selectConversationMessages([{ role: 'user', content: 'Début' }, { role: 'assistant', content: '<think>Ancienne réflexion</think>Réponse' }]);
  assert.equal(cleaned[1].content, 'Réponse');
});

test('contexte : limite aussi les messages individuels et traite une liste vide', () => {
  const api = loadChatAiWithMockFetch(async () => {});
  assert.equal(api.selectConversationMessages([]).length, 0);
  const selected = api.selectConversationMessages([{role:'user',content:'a'.repeat(9000)}, {role:'assistant',content:'b'.repeat(9000)}]);
  assert.equal(selected[0].content.length, 4000);
  assert.equal(selected[1].content.length, 7000);
});

test('429 : respecte une date HTTP Retry-After et ne sollicite pas les modèles suspendus', async () => {
  let now = Date.parse('2026-12-03T10:00:00Z');
  let calls = 0;
  const api = loadChatAiWithMockFetch(async () => {
    calls++;
    return { ok: false, status: 429, headers: new Headers({'Retry-After':'Thu, 03 Dec 2026 10:02:00 GMT'}) };
  }, () => now);
  const messages = [{role:'user',content:'Question'}];
  await assert.rejects(api.callAiDetailed(messages));
  assert.equal(calls, 4);
  now += 61000;
  await assert.rejects(api.callAiDetailed(messages));
  assert.equal(calls, 4);
  now += 60000;
  await assert.rejects(api.callAiDetailed(messages));
  assert.equal(calls, 8);
});

test('400 : compatibilité JSON sans streaming, sans recours à un autre fournisseur', async () => {
  const requests = [];
  const api = loadChatAiWithMockFetch(async (_url, options) => {
    const body = JSON.parse(options.body);
    requests.push(body);
    if (body.stream) return {ok:false,status:400};
    return {ok:true, json:async () => ({choices:[{message:{content:'Réponse JSON'},finish_reason:'stop'}]})};
  });
  const result = await api.callAiDetailed([{role:'user',content:'Question'}]);
  assert.equal(result.answer, 'Réponse JSON');
  assert.equal(requests[0].stream, true);
  assert.equal(requests[1].stream, false);
  assert.equal(requests[1].max_tokens, 4096);
});

test('suppression du relais : aucun appel dans le chat ou les lecteurs ; documentation publiée cohérente', () => {
  for (const file of ['assets/js/chat-ai.js', 'assets/js/pdf-viewer.js', 'assets/js/viewer-embedpdf.js']) {
    assert.doesNotMatch(fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8'), /groq|api\/groq-chat/i);
  }
  for (const lang of ['', 'en/', 'es/']) {
    for (const name of ['terms', 'privacy', 'ia-ethique', 'dependances-licences']) {
      assert.doesNotMatch(fs.readFileSync(path.resolve(__dirname, '..', lang + name + '.html'), 'utf8'), /groq/i);
    }
  }
  for (const lang of ['fr','en','es']) {
    assert.doesNotMatch(fs.readFileSync(path.resolve(__dirname,'..','data/i18n-txt/llms-'+lang+'.txt'),'utf8'), /groq/i);
  }
});

test('429 : Retry-After zéro autorise immédiatement la prochaine question', async () => {
  let calls = 0;
  const api = loadChatAiWithMockFetch(async () => { calls++; return {ok:false,status:429,headers:new Headers({'Retry-After':'0'})}; });
  await assert.rejects(api.callAiDetailed([{role:'user',content:'Question'}]));
  await assert.rejects(api.callAiDetailed([{role:'user',content:'Question suivante'}]));
  assert.equal(calls,8);
});

test('lecteur PDF : traduction Google disponible, ou erreur explicite (jamais un faux succès)', async () => {
  const code = fs.readFileSync(path.resolve(__dirname,'..','assets/js/pdf-viewer.js'),'utf8');
  const start = code.indexOf('  async function requestRobustTranslation(');
  const end = code.indexOf('  async function translateCurrentPage(',start);
  const functionCode = code.slice(start,end) + '\nrequestRobustTranslation;';
  const urls = [];
  let available = true;
  const translate = vm.runInNewContext(functionCode, {
    AbortController,
    setTimeout: () => 1,
    clearTimeout: () => {},
    fetch: async url => {
      urls.push(url);
      if (!available) throw new Error('Réseau indisponible');
      return {ok:true,json:async () => [[['Translation']]]};
    }
  });
  assert.equal(await translate('Texte documentaire','en'),'Translation');
  available = false;
  await assert.rejects(translate('Texte documentaire','en'), /Services de traduction indisponibles/);
  assert.ok(urls.every(url => new URL(url).hostname === 'translate.googleapis.com'));
});
