const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadChatAiWithMockFetch(fetchImpl, customNowFn, withoutPurifier = false, primaryFixtures = false) {
  const code = fs.readFileSync(path.resolve(__dirname, '..', '_archive', 'ia-liam', 'chat-ai.js'), 'utf8');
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
      if (String(url).startsWith('/data/ai-documents/')) {
        if (!primaryFixtures) return Promise.resolve({ok:false,status:404});
        return Promise.resolve({ok:true,json:async () => JSON.parse(fs.readFileSync(path.resolve(__dirname,'..',String(url).slice(1)),'utf8'))});
      }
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

  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'..','assets/js/liam-cards.js'),'utf8'),sandbox,{filename:'liam-cards.js'});
  vm.runInNewContext(code, sandbox, { filename: 'chat-ai.js' });
  return windowObj.__WG_TEST_AI;
}

test('chat-ai.js : appelle DeepSeek-V4.1-Flash-1017 avec max_tokens=8192 et affiche le thinking complet replié par défaut', async () => {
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
  assert.ok(html.includes('<details class="ai-thinking-box">'));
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

test('preuve primaire : les 13 pages de 89/PP sont envoyées ensemble, et non six fragments', async () => {
  const requests = [];
  const api = loadChatAiWithMockFetch(async (_url, options) => {
    requests.push(JSON.parse(options.body));
    return {ok:true,json:async () => ({choices:[{finish_reason:'stop',message:{content:'La LCPE est la loi sur l’évaluation environnementale, article 2(1).'}}]})};
  }, undefined, false, true);
  const question = 'Quels sont les articles précis de lois environnementales évoqués dans la décision CCE du 25 novembre 2026 (89/PP) ? Cite les paragraphes exacts.';
  const answer = await api.callAiDetailed([{role:'user',content:question}]);
  assert.equal(requests[0].model, 'DeepSeek-V4.1-Flash-1017');
  const system = requests[0].messages[0].content;
  for (let page = 1; page <= 13; page++) assert.ok(system.includes(`[PRIMARY SOURCE 89-pp-fr | PDF page ${page}]`));
  assert.match(system,/ALL PAGES SUPPLIED/);
  assert.match(system,/STRICT_PROOF_MODE/);
  assert.match(answer.answer,/5\.1\(1\)/);
  assert.match(answer.answer,/2\(1\)\(a\.2\), 2\(1\)\(a\.3\)/);
  assert.match(answer.answer,/90\(1\.1\), 90\(1\.2\), 90\(3\)/);
  assert.match(answer.answer,/§ 22, p\. 6/);
  assert.match(answer.answer,/§ 26, p\. 12/);
  assert.match(answer.answer,/§ 28, p\. 13/);
  assert.doesNotMatch(answer.answer,/loi sur l’évaluation environnementale|article 2\(1\)\./);
});

test('preuve primaire : seules les citations réellement présentes sur la page sont rendues', async () => {
  const api = loadChatAiWithMockFetch(async () => ({}), undefined, false, true);
  const evidence = await api.preparePrimaryEvidence('72-rsp');
  assert.equal(evidence.documents[0].id, '72-rsp-fr');
  const page = evidence.pages[0];
  const quote = page.text.replace(/\s+/g,' ').trim().slice(0,250);
  const valid = JSON.stringify({citations:[{source_id:page.id,page:page.page,quote,paragraph:999,commentary:'Fausse loi inventée'}]});
  const answer = api.validateEvidenceAnswer(valid,evidence,'Cite exactement');
  assert.ok(answer.includes(quote));
  assert.doesNotMatch(answer,/999|Fausse loi inventée/);
  for (const citations of [
    [{source_id:page.id,page:page.page,quote:'Une citation totalement inventée et sans aucun rapport avec le texte source.'}],
    [{source_id:page.id,page:999,quote}],
    [{source_id:'other',page:page.page,quote}],
    []
  ]) assert.match(api.validateEvidenceAnswer(JSON.stringify({citations}),evidence,'Cite exactement'), /Je ne peux pas fournir/);
});

test('précision sans document primaire : ne reprend jamais les articles inventés par le modèle', async () => {
  const api = loadChatAiWithMockFetch(async () => ({ok:true,json:async () => ({choices:[{finish_reason:'stop',message:{content:'Article 587 de la loi imaginaire, paragraphe 999.'}}]})}));
  const response = await api.callAiDetailed([{role:'user',content:'Cite les paragraphes exacts du rapport BAPE 371.'}]);
  assert.match(response.answer,/Je ne peux pas fournir/);
  assert.doesNotMatch(response.answer,/587|999/);
});

test('preuve primaire : repli documentaire exact si le réseau IA est indisponible', async () => {
  const api = loadChatAiWithMockFetch(async () => { throw new Error('offline'); }, undefined, false, true);
  const response = await api.callAiDetailed([{role:'user',content:'89/PP : articles précis des lois et paragraphes exacts ?'}]);
  assert.equal(response.profile,'sources');
  assert.match(response.answer,/5\.1\(1\)/);
  assert.match(response.answer,/#page=9/);
});

test('preuve primaire : couverture partielle signalée, pages entières, budget borné', async () => {
  const api = loadChatAiWithMockFetch(async () => ({}), undefined, false, true);
  const evidence = await api.preparePrimaryEvidence('62/DET articles environnementaux habitat espèces');
  const document = evidence.documents[0];
  assert.equal(document.pageCount,28);
  assert.ok(document.selectedPages.length < document.pageCount);
  assert.match(evidence.context,/PARTIAL COVERAGE/);
  assert.ok(evidence.pages.reduce((sum,page) => sum+page.text.length+250,0) <= 70000);
  const original = JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','data/ai-documents/62-det-fr.json'),'utf8'));
  for (const page of evidence.pages) assert.equal(page.text,original.pages.find(candidate => candidate.page === page.page).text);
});

test('fichiers primaires : empreintes PDF, pages et fiche éditoriale traçables', () => {
  const crypto = require('node:crypto');
  const root = path.resolve(__dirname,'..');
  const manifest = JSON.parse(fs.readFileSync(path.join(root,'data/ai-documents/manifest.json'),'utf8'));
  for (const entry of manifest.documents) {
    const pdf = fs.readFileSync(path.join(root,entry.pdf));
    assert.equal(crypto.createHash('sha256').update(pdf).digest('hex'),entry.sha256);
    const doc = JSON.parse(fs.readFileSync(path.join(root,entry.path),'utf8'));
    assert.equal(doc.pages.length,entry.pageCount);
    assert.deepEqual(doc.pages.map(page => page.page),Array.from({length:entry.pageCount},(_,i) => i+1));
  }
  const guide = JSON.parse(fs.readFileSync(path.join(root,'data/ai-documents/89-pp-reference.json'),'utf8'));
  const doc = JSON.parse(fs.readFileSync(path.join(root,'data/ai-documents/89-pp-fr.json'),'utf8'));
  assert.equal(guide.sourceSha256,doc.sha256);
  assert.equal(guide.entries.length,17);
  for (const item of [...guide.entries,...guide.anchors]) {
    const text = doc.pages.find(page => page.page === item.page).text.replace(/\s+/g,' ').trim();
    assert.ok(text.includes(item.quote));
  }
});

test('429 : délais décimaux, dates serveur et en-têtes invalides traités sans confusion', () => {
  const now = Date.parse('2026-12-03T10:00:00Z');
  const api = loadChatAiWithMockFetch(async () => ({}), () => now);
  assert.equal(api.parseRetryDelay({headers:new Headers({'Retry-After':'120.5'})},now),120500);
  assert.equal(api.parseRetryDelay({headers:new Headers({'Retry-After':'Thu, 31 Dec 2026 10:01:00 GMT','Date':'Thu, 31 Dec 2026 10:00:00 GMT'})},now),60000);
  assert.equal(api.parseRetryDelay({headers:new Headers({'Retry-After':'nonsense'})},now),60000);
  const delay = api.parseRetryDelay({headers:new Headers({'Retry-After':'2426099'})},now);
  assert.equal(delay,2426099000);
  const status = api.formatPriorityRetry(now+delay);
  assert.match(status,/délai prolongé/);
  assert.doesNotMatch(status,/2426099|2426099000/);
  assert.match(api.formatPriorityRetry(now+60000),/60 s/);
});

test('mode citations : le JSON et les références non vérifiées ne sont jamais affichés pendant le flux', async () => {
  const updates = [];
  const api = loadChatAiWithMockFetch(async () => streamedResponse([
    sse({reasoning_content:'Texte généré, non vérifié.'}),
    sse({content:'{"citations":[{"source_id":"inventé","page":999,'}),
    sse({content:'"quote":"Une fausse citation légale et un article totalement imaginaires."}]}'},'stop')
  ]),undefined,false,true);
  const response = await api.callAiDetailed([{role:'user',content:'Cite les paragraphes exacts de 72-RSP.'}], partial => updates.push(partial));
  assert.ok(updates.length >= 3);
  assert.ok(updates.every(partial => partial.answer === ''));
  assert.match(response.answer,/Je ne peux pas fournir/);
  assert.doesNotMatch(response.answer,/999|fausse citation/);
});

test('preuve documentaire : langue de la demande EN/ES conservée, titres français non réinventés', async () => {
  const api = loadChatAiWithMockFetch(async () => ({}),undefined,false,true);
  const evidence = await api.preparePrimaryEvidence('89/PP');
  const english = api.buildDecisionReferenceAnswer('Which exact articles of environmental laws appear in 89/PP?',evidence);
  assert.match(english,/Verified references/);
  assert.match(english,/Loi de 1994 sur la convention concernant les oiseaux migrateurs/);
  const spanish = api.buildDecisionReferenceAnswer('¿Cuáles son los artículos exactos de las leyes en 89/PP?',evidence);
  assert.match(spanish,/Referencias verificadas/);
  assert.match(spanish,/Loi canadienne sur la protection de l’environnement/);
});

test('bibliothèque texte : TXT individuels et fichier regroupé contiennent les mêmes pages que les JSON', () => {
  const root = path.resolve(__dirname,'..');
  const manifest = JSON.parse(fs.readFileSync(path.join(root,'data/ai-documents/manifest.json'),'utf8'));
  const bundle = fs.readFileSync(path.join(root,manifest.bundle),'utf8');
  const catalogue = fs.readFileSync(path.join(root,manifest.catalogue),'utf8');
  assert.equal(manifest.version,2);
  assert.equal(manifest.documents.length,10);
  for (const entry of manifest.documents) {
    const doc = JSON.parse(fs.readFileSync(path.join(root,entry.path),'utf8'));
    const txt = fs.readFileSync(path.join(root,entry.txt),'utf8');
    assert.ok(catalogue.includes(entry.txt));
    assert.ok(txt.includes(entry.sha256));
    assert.ok(bundle.includes(txt.trim()));
    for (const page of doc.pages) {
      assert.ok(txt.includes(`[DOCUMENT ${entry.id} | PAGE PDF ${page.page}/${doc.pages.length} |`));
      if (page.available) assert.ok(txt.includes(page.text));
      else assert.ok(txt.includes(page.unavailableReason));
    }
  }
});

test('bibliothèque texte : page de garde SEM exclue et coordonnées non reprises dans les transcriptions', () => {
  const root = path.resolve(__dirname,'..','data/ai-documents');
  const sem = JSON.parse(fs.readFileSync(path.join(root,'sem-revisee-fr.json'),'utf8'));
  assert.equal(sem.pages.length,15);
  assert.equal(sem.pages[0].available,false);
  assert.equal(sem.pages[0].text,'');
  assert.match(sem.pages[0].unavailableReason,/caviardage/);
  assert.ok(sem.pages.slice(1).every(page=>page.available));
  const petition = JSON.parse(fs.readFileSync(path.join(root,'0546-petition-fr.json'),'utf8'));
  assert.equal(petition.pages[0].available,false);
  assert.equal(petition.pages[1].available,false);
  for (const file of fs.readdirSync(root).filter(name=>/\.(txt|json)$/.test(name))) {
    const text = fs.readFileSync(path.join(root,file),'utf8');
    assert.doesNotMatch(text,/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/,file);
    assert.doesNotMatch(text,/\b[A-Z]\d[A-Z][ \t]?\d[A-Z]\d\b/,file);
  }
});

test('recherche documentaire : SEM, déterminations, Canada, BVG et faute BGV sont reconnus', async () => {
  const api = loadChatAiWithMockFetch(async () => ({}),undefined,false,true);
  for (const [query,expected] of [
    ['Ma SEM','sem-revisee-fr'],
    ['Ma communication révisée','sem-revisee-fr'],
    ['La détermination du Secrétariat','62-det-fr'],
    ['La première détermination du 3 juin','premiere-det-fr'],
    ['La réponse du Canada','72-rsp-fr'],
    ['Les réponses BGV','0546-eccc-fr'],
    ['Le texte de la pétition BVG','0546-petition-fr']
  ]) {
    const evidence = await api.preparePrimaryEvidence(query);
    assert.ok(evidence.documents.some(doc=>doc.id===expected),query);
  }
});

test('comparaison : les cinq pièces demandées restent représentées dans le budget de contexte', async () => {
  const api = loadChatAiWithMockFetch(async () => ({}),undefined,false,true);
  const evidence = await api.preparePrimaryEvidence('Compare ma SEM, la détermination, la réponse du Canada et les réponses BVG.');
  for (const id of ['sem-revisee-fr','62-det-fr','72-rsp-fr','0546-eccc-fr','0546-mpo-fr']) {
    assert.ok(evidence.documents.some(doc=>doc.id===id),id);
    assert.ok(evidence.pages.some(page=>page.id===id),id);
  }
  assert.ok(evidence.pages.reduce((sum,page)=>sum+page.text.length+250,0)<=70000);
  assert.match(evidence.context,/PARTIAL COVERAGE/);
  assert.ok(!evidence.pages.some(page=>page.id==='sem-revisee-fr' && page.page===1));
});

test('identifiant de dossier : SEM-26-003 ne remplace pas la décision explicitement demandée', async () => {
  const api = loadChatAiWithMockFetch(async () => ({}),undefined,false,true);
  const evidence = await api.preparePrimaryEvidence('Quels articles précis dans la décision 89/PP concernant la communication SEM-26-003 ?');
  assert.equal(evidence.documents.length,1);
  assert.equal(evidence.documents[0].id,'89-pp-fr');
  assert.equal(evidence.documents[0].selectedPages.length,13);
});

test('citation exacte : un marqueur de coordonnées omises ne devient pas une citation du PDF', () => {
  const api = loadChatAiWithMockFetch(async () => ({}));
  const quote='Cette phrase suffisamment longue contient [COORDONNEES_OMISES] et ne doit pas être citée comme le texte original.';
  const evidence={pages:[{id:'x',page:1,text:quote,pdf:'/assets/docs/example.pdf',title:'Exemple'}],documents:[],reference:null};
  const answer=api.validateEvidenceAnswer(JSON.stringify({citations:[{source_id:'x',page:1,quote}]}),evidence,'Cite exactement');
  assert.match(answer,/Je ne peux pas fournir/);
});


test('identité visible : Liam dans le titre, le badge et le bouton FR/EN/ES', () => {
  const api = loadChatAiWithMockFetch(async () => ({}));
  for (const [lang,title] of [
    ['fr','Liam Assistant'],
    ['en','Liam Assistant'],
    ['es','Liam Asistente']
  ]) {
    const strings = api.getLocalizedStrings(lang);
    assert.equal(strings.title,title);
    assert.equal(strings.badgeText,title);
    assert.match(strings.fabLabel,/Liam/);
  }
});

test('cartes Liam : 12 cartes éditoriales FR/EN/ES, 3 à 5 éléments, deux variantes sûres', () => {
  const api=loadChatAiWithMockFetch(async()=>{throw new Error('No network expected');});
  for (const lang of ['fr','en','es']) {
    for (const id of ['contact','press','act','share','profile','glossary','discover','timeline','capabilities','privacy','laws','petition']) {
      const card=api.getLiamCard(id,lang);
      assert.ok(card.rows.length>=3 && card.rows.length<=5,id);
      assert.ok(card.title && card.intro,id);
      assert.notEqual(card.title,api.getLiamCard(id,lang,1).title,id);
      assert.match(api.renderLiamCard(id,lang),new RegExp('data-liam-card="'+id+'"'));
      assert.match(api.renderLiamCard(id,lang,1),/liam-card--v1/);
      assert.ok(api.liamCardPlainText(id,lang).includes(card.title));
      assert.equal(api.renderLiamCard(id,lang).includes('undefined'),false,id);
      for (const row of card.rows) {
        if (row.href) assert.match(row.href,/^(?:\/(?!\/)|https:\/\/|mailto:|tel:)/);
      }
    }
  }
  assert.equal(api.getLiamCard('__proto__'),null);
  assert.equal(api.renderLiamCard('<script>alert(1)</script>'),'');
  assert.match(api.renderLiamCard('contact','fr','<script>'),/liam-card--v0/);
});

test('cartes Liam : coordonnées publiques, copie parentale et téléphone directement actionnables', () => {
  const api=loadChatAiWithMockFetch(async()=>({}));
  const contact=api.getLiamCard('contact');
  const email=contact.rows.find(row=>row.label.includes('Courriel'));
  assert.equal(email.href,'mailto:contact@williamguindon.me?cc=parents@williamguindon.me');
  assert.ok(contact.rows.some(row=>row.href==='tel:+15145651108'));
  assert.ok(contact.rows.some(row=>row.label==='Messenger' && !row.href));
  const press=api.getLiamCard('press');
  assert.match(press.rows[0].href,/cc=parents@williamguindon.me&subject=/);
  assert.ok(decodeURIComponent(press.rows[0].href).includes('Échéance :'));
  const source=fs.readFileSync(path.resolve(__dirname,'..','contact.html'),'utf8');
  assert.ok(source.includes(email.href));
  assert.ok(source.includes('tel:+15145651108'));
});

test('cartes Liam : nombreuses formulations directes reconnues sans appel IA', () => {
  const api=loadChatAiWithMockFetch(async()=>{throw new Error('No provider call');});
  for (const [query,id] of [
    ['Comment contacter William ?','contact'],['Je voudrais lui écrire par courriel','contact'],['Son téléphone ?','contact'],
    ['Coordonnées','contact'],['Je suis journaliste','press'],['Comment demander une entrevue ?','press'],
    ['Je veux aider','act'],['Comment agir ?','act'],['Je veux signer la pétition','act'],
    ['Comment partager le dossier ?','share'],['Qui est William ?','profile'],
    ['Le dictionnaire du dossier','glossary'],['Que veut dire ACEUM ?','glossary'],
    ['Je découvre le dossier','discover'],["C’est quoi le dossier ?",'discover'],
    ['Affiche une frise chronologique','timeline'],['Ce que Liam peut faire','capabilities'],
    ['Que peux-tu faire ?','capabilities'],["C’est quoi Liam ?",'capabilities'],
    ['Confidentialité du chat','privacy'],['Les lois','laws'],['La pétition BVG','petition'],
    ['How to contact William?','contact'],['I am a journalist','press'],['How can I help?','act'],
    ['Show the timeline','timeline'],['Discover the case','discover'],['Chat privacy','privacy'],['Soy periodista','press'],['What can Liam do?','capabilities'],['Who is William?','profile'],
    ['¿Cómo contactar a William?','contact'],['Quiero ayudar','act'],['¿Quién es William?','profile'],
    ['¿Cómo compartir el expediente?','share'],['Mostrar el diccionario','glossary'],['Quiero descubrir el expediente','discover'],
    ['Mostrar la cronología','timeline'],['¿Qué puede hacer Liam?','capabilities'],['Privacidad del chat','privacy'],['Ver las leyes','laws'],['Ver la petición BVG','petition']
  ]) {
    const selected=api.selectLiamCards(query);
    assert.ok(selected.ids.includes(id),query+' expected '+id+' got '+selected.ids.join(','));
    assert.equal(selected.local,true,query);
  }
});

test('cartes Liam : une analyse, citation, négation ou demande ambiguë ne court-circuite pas l’IA', () => {
  const api=loadChatAiWithMockFetch(async()=>({}));
  for (const query of [
    'Pourquoi la loi 93 a-t-elle été adoptée ?',
    'Compare les réponses de la pétition BVG avec la détermination',
    'Quels articles précis de la Loi sur les pêches sont cités dans 89/PP ?',
    'Quelles lois ont été violées ?',
    'Je ne veux pas contacter William',
    'Explain the legal impact of the petition',
    'Je suis journaliste et je souhaite une analyse juridique',
    'Raconte une histoire avec un téléphone',
    'Comment partager mon secret confidentiel ?',
    'x'.repeat(501)+' contact',
    'Quels documents consulter ?'
  ]) assert.equal(api.selectLiamCards(query).local,false,query);
  assert.equal(api.selectLiamCards('Je veux signer la pétition').ids.includes('petition'),false);
  assert.equal(api.selectLiamCards('Peux-tu aider à contacter William ?').ids.includes('act'),false);
});

test('cartes Liam : liens internes existants, sources datées et aucune promesse de signature ouverte', () => {
  const api=loadChatAiWithMockFetch(async()=>({}));
  const root=path.resolve(__dirname,'..');
  for (const lang of ['fr','en','es']) {
    for (const id of ['contact','press','act','share','profile','glossary','discover','timeline','capabilities','privacy','laws','petition']) {
      const card=api.getLiamCard(id,lang);
      for (const href of [...card.rows.map(row=>row.href),card.more].filter(Boolean)) {
        if (href.startsWith('/')) assert.ok(fs.existsSync(path.join(root,href.split('#')[0])),href);
      }
    }
  }
  assert.match(api.getLiamCard('timeline').intro,/pas un état en temps réel/);
  assert.match(api.getLiamCard('act').note,/si la signature est encore ouverte/);
  assert.match(api.getLiamCard('petition').note,/pages 1–2/);
  assert.equal(api.getLiamCard('timeline').rows.length,5);
});

test('contact : dix variantes distinctes, mêmes coordonnées et actions vérifiées',()=>{
  const api=loadChatAiWithMockFetch(async()=>({}));
  for (const lang of ['fr','en','es']) {
    const titles=new Set(),leads=new Set();
    const actions=card=>card.rows.map(row=>JSON.stringify([row.label,row.text,row.href,row.action,row.value])).sort().join('|');
    const expected=actions(api.getLiamCard('contact',lang));
    for(let variant=0;variant<10;variant++) {
      const card=api.getLiamCard('contact',lang,variant);
      titles.add(card.title);leads.add(card.intro);
      assert.equal(card.variant,variant);
      assert.equal(actions(card),expected);
      assert.match(api.renderLiamCard('contact',lang,variant),new RegExp('liam-card--v'+variant));
    }
    assert.equal(titles.size,10);assert.equal(leads.size,10);
    assert.equal(api.getLiamCard('contact',lang,10).variant,0);
  }
});

test('protocole cartes : identifiants fermés, jamais de HTML ni URL transmis par le modèle',()=>{
  const api=loadChatAiWithMockFetch(async()=>({}));
  assert.equal(api.parseCardRequest('*contact*'),'contact');
  assert.equal(api.parseCardRequest('{"card":"press"}'),'press');
  for(const input of ['contact','*__proto__*','*unknown*','{"card":"contact","url":"https://evil.test"}','{"card":"<script>"}','*contact* puis autre chose','["contact"]']) assert.equal(api.parseCardRequest(input),null,input);
  for(const partial of ['*','*con','*contact*','{','{"c','{"card":"con','{"card":"contact"}']) assert.equal(api.maskCardRequest(partial),'',partial);
  assert.equal(api.maskCardRequest('Bonjour, voici la réponse.'),'Bonjour, voici la réponse.');
  assert.equal(api.maskCardRequest('**Bonjour**'),'**Bonjour**');
});

test('sélection sémantique : le modèle peut demander *contact* sans exposer la commande au visiteur',async()=>{
  let sent;
  const api=loadChatAiWithMockFetch(async(_url,options)=>{
    sent=JSON.parse(options.body);
    return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:'*contact*'}}]})};
  });
  const progress=[];
  const result=await api.callAiDetailed([{role:'user',content:'Je souhaite échanger avec le jeune auteur de cette démarche.'}],partial=>progress.push(partial));
  assert.equal(result.cardRequest,'contact');
  assert.match(result.answer,/contact@williamguindon.me/);
  assert.ok(sent.messages[0].content.includes('PREPARED CARDS'));
  assert.ok(!progress.some(partial=>String(partial.answer).includes('*contact*')));
});

test('preuve exacte : une commande de carte ne contourne jamais la validation des citations',async()=>{
  const api=loadChatAiWithMockFetch(async()=>({ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:'*contact*'}}]})}));
  const result=await api.callAiDetailed([{role:'user',content:'Cite exactement les paragraphes de cette loi.'}]);
  assert.equal(result.cardRequest,null);
  assert.match(result.answer,/Je ne peux pas fournir/);
});

test('cartes Liam : lignes de page dépliables sur place, courriels et téléphones restent directs', () => {
  const api=loadChatAiWithMockFetch(async()=>({}));
  const laws=api.renderLiamCard('laws','fr');
  // Chaque ligne de page devient un bouton de dépliage + un panneau caché
  // contenant la destination, l'ouverture explicite et la copie.
  assert.match(laws,/data-liam-expand/);
  assert.match(laws,/class="liam-row-panel"[^>]*hidden/);
  assert.ok(laws.includes('href="/assets/docs/89-pp_fr.pdf#page=6"'),'ancre primaire 89/PP page 6 présente');
  assert.ok(laws.includes('liam-row-open'),'ouverture explicite');
  assert.ok(laws.includes('data-liam-copy='),'copie du lien');
  const panelRef=laws.match(/aria-controls="([^"]+)"/);
  assert.ok(panelRef,'aria-controls');
  assert.ok(laws.includes('id="'+panelRef[1]+'"'),'panneau référencé présent');
  assert.equal(laws.includes('undefined'),false);
  // Courriel et téléphone : aucune ligne dépliable, une ancre directe chacun
  // (le sélecteur navigateur du contrat exige une correspondance unique).
  const contact=api.renderLiamCard('contact','fr');
  assert.doesNotMatch(contact,/data-liam-expand/);
  assert.equal((contact.match(/<a href="mailto:contact@williamguindon\.me\?cc=parents@williamguindon\.me/g)||[]).length,1);
  assert.equal((contact.match(/<a href="tel:\+15145651108"/g)||[]).length,1);
  // Barres de progression : uniquement sur les ratios réels, valeurs finies.
  const act=api.renderLiamCard('act','fr');
  assert.match(act,/liam-ratio" aria-hidden="true" style="--p:32\.5%"/);
  assert.doesNotMatch(act,/NaN|undefined/);
  const live=api.renderLiamCard('live','fr');
  assert.match(live,/style="--p:40%"/);
  // L'hydratation des widgets est exposée à la galerie.
  assert.equal(typeof api.hydrateLiamWidgets,'function');
  // Deux rendus successifs ne partagent aucun identifiant de panneau.
  const en=api.renderLiamCard('laws','en');
  const idsFr=[...laws.matchAll(/id="(liam-panel-\d+)"/g)].map(m=>m[1]);
  const idsEn=[...en.matchAll(/id="(liam-panel-\d+)"/g)].map(m=>m[1]);
  assert.ok(idsFr.length>=3,'panneaux sur la carte lois');
  assert.equal(idsFr.filter(id=>idsEn.includes(id)).length,0);
});
