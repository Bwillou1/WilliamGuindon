const fs = require('fs');
const path = require('path');
const http = require('http');
const { createRequire } = require('module');
const assert = require('node:assert/strict');
const testRequire = createRequire(path.join(process.cwd(), '.cache/ai-browser/smoke.cjs'));
const { chromium } = testRequire('playwright-core');
const chromiumPackage = testRequire('@sparticuz/chromium');
const binary = chromiumPackage.default;
const root = process.cwd();
const types = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.txt':'text/plain'};
let finishAiStream;
const server = http.createServer((req,res) => {
  if (req.url === '/__test-ai-stream-finish') {
    if (finishAiStream) {finishAiStream(); finishAiStream = null;}
    res.writeHead(204); res.end(); return;
  }
  if (req.url === '/__test-ai-stream') {
    const event = (delta, finish_reason = null) => 'data: ' + JSON.stringify({choices:[{delta, finish_reason}]}) + '\n\n';
    res.writeHead(200, {'Content-Type':'text/event-stream','Cache-Control':'no-store'});
    res.write(event({reasoning_content:'Première étape.'}));
    setTimeout(() => res.write(event({reasoning_content:' Deuxième étape. <img src=x onerror="window.__streamXss=1">'})), 900);
    finishAiStream = () => {res.write(event({content:'Réponse finale du flux.'},'stop')); res.end('data: [DONE]\n\n');};
    return;
  }
  let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (req.url.split('?')[0].endsWith('/')) file=path.join(file,'index.html');
  if (!file.startsWith(root + path.sep)) {res.writeHead(403);return res.end();}
  if(!fs.existsSync(file) && fs.existsSync(file+'.html')) file += '.html';
  fs.readFile(file,(err,data)=>{res.writeHead(err?404:200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});res.end(err?'not found':data);});
});
(async()=>{
  await new Promise(r=>server.listen(0,'0.0.0.0',r));
  const port=server.address().port;
  // Les bibliothèques Linux de Chromium sont fournies dans son paquet de test.
  const libs = await chromiumPackage.inflate(path.join(path.dirname(testRequire.resolve('@sparticuz/chromium')), '../bin/al2023.tar.br'));
  process.env.LD_LIBRARY_PATH = path.join(libs, 'lib') + ':' + (process.env.LD_LIBRARY_PATH || '');
  const browser=await chromium.launch({args:binary.args.filter(arg => !['--disable-web-security', '--allow-running-insecure-content'].includes(arg)),executablePath:await binary.executablePath(),headless:true});
  try {
    for (const [width, height, language] of [[1440,900,'fr'],[1024,768,'fr'],[800,720,'fr'],[390,844,'fr'],[320,568,'fr'],[390,844,'en'],[390,844,'es']]) {
      const page=await browser.newPage({viewport:{width,height},locale:language,deviceScaleFactor:1});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',async route => {
        const url = new URL(route.request().url());
        if (url.hostname === 'oai.endpoints.kepler.ai.cloud.ovh.net') {
          await new Promise(resolve => setTimeout(resolve, 700));
          const event = (delta, finish_reason = null) => 'data: ' + JSON.stringify({choices:[{delta, finish_reason}]}) + '\n\n';
          return route.fulfill({contentType:'text/event-stream', body:event({reasoning_content:'Vérification documentaire de test.'}) + event({content:'Réponse de test — vérifier les sources primaires.'}, 'stop') + 'data: [DONE]\n\n'});
        }
        return url.hostname === 'localhost' ? route.continue() : route.abort();
      });
      await page.goto(`http://localhost:${port}/${language === 'fr' ? '' : language + '/'}index.html`,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof window.openAiChat==='function');
      if (width === 800) await page.evaluate(() => {document.documentElement.dataset.theme = 'dark';});
      await page.evaluate(()=>window.openAiChat());
      await page.locator('#ai-policy-gate').waitFor({state:'visible'});
      await page.waitForTimeout(600);
      const metrics=await page.evaluate(()=>{
        const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}};
        const panel=document.querySelector('.ai-modal-card');
        return {panel:rect('.ai-modal-card'),header:rect('.ai-modal-header'),body:rect('body'),available:window.wgSiteViewportWidth,burger:document.querySelector('.menu-toggle')?getComputedStyle(document.querySelector('.menu-toggle')).display:null,overflow:panel.scrollWidth>panel.clientWidth,modelVisible:/DeepSeek|gpt-oss|Qwen/.test(panel.innerText),emoji:/\p{Emoji_Presentation}/u.test(panel.innerText),policyText:document.querySelector('#ai-policy-gate').innerText};
      });
      console.log(JSON.stringify({width,height,language,metrics,errors}));
      assert.deepEqual(errors, []);
      assert.equal(await page.locator('#ai-policy-gate').evaluate(el => el.scrollTop), 0);
      if(metrics.overflow||metrics.modelVisible||metrics.emoji||metrics.panel.right>width+2) throw new Error('Panel layout/content failed '+width);
      if(!metrics.policyText.includes({fr:'sources primaires',en:'primary sources',es:'fuentes primarias'}[language]))throw new Error('Missing responsibility statement');
      await page.screenshot({path:`.cache/ai-browser/mobile-${language}-${width}.png`,fullPage:false});
      await page.locator('#ai-policy-accept-btn').click();
      await page.locator('#ai-user-input').waitFor({state:'visible'});
      await page.locator('.ai-tab-btn[data-tab="models"]').click();
      for (const file of ['catalogue.txt','dossier-principal.txt']) {
        const link = page.locator(`#ai-tab-models a[href="/data/ai-documents/${file}"]`);
        assert.equal(await link.isVisible(),true);
        const response = await page.request.get(`http://localhost:${port}/data/ai-documents/${file}`);
        assert.equal(response.status(),200);
        assert.match(await response.text(),/PAGE|Pages|pages/);
      }
      await page.locator('.ai-tab-btn[data-tab="chat"]').click();
      const shortcuts = await page.evaluate(() => ['F12', 'PrintScreen'].map(key => document.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles:true, cancelable:true}))));
      assert.deepEqual(shortcuts, [true, true]);
      await page.locator('#ai-user-input').fill('Quels documents consulter ?');
      await page.locator('#ai-send-btn').click();
      await page.locator('.ai-thinking-box').waitFor({state:'visible'});
      assert.doesNotMatch(await page.locator('.ai-thinking-summary').innerText(), /DeepSeek|gpt-oss|Qwen|llms\.txt/);
      // Le volet existe avant que la réponse réseau soit livrée, et un choix de
      // repli effectué pendant l'attente n'est pas annulé au rendu final.
      assert.equal(await page.locator('.ai-thinking-body').innerText(), {fr:'Réflexion…',en:'Thinking…',es:'Reflexión…'}[language]);
      assert.equal(await page.locator('#ai-clear-history-btn').isDisabled(), true);
      const detailsHandle = await page.locator('.ai-thinking-box').elementHandle();
      await page.locator('.ai-thinking-summary').click();
      await page.waitForFunction(() => document.querySelector('[aria-busy="false"] .ai-final-answer'));
      assert.equal(await detailsHandle.evaluate(el => el.isConnected && !el.open), true);
      assert.equal(await page.locator('#ai-clear-history-btn').isDisabled(), false);
      assert.equal(await page.locator('.ai-thinking-body').textContent(), 'Vérification documentaire de test.');
      assert.equal(await page.locator('.ai-final-answer').innerText(), 'Réponse de test — vérifier les sources primaires.');
      assert.equal(await page.locator('.ai-route-badge').innerText(), {fr:'Prioritaire',en:'Primary',es:'Prioritario'}[language]);
      await page.locator('.ai-thinking-summary').click();
      await page.waitForFunction(() => document.querySelector('.ai-thinking-box').open);
      await page.locator('.ai-thinking-body').waitFor({state:'visible'});
      await page.screenshot({path:`.cache/ai-browser/stream-${language}-${width}.png`,fullPage:false});
      const inputRect = await page.locator('#ai-user-input').boundingBox();
      assert.ok(inputRect.y >= 0 && inputRect.y + inputRect.height <= height + 1);
      if(width===1440){
        await page.locator('#ai-expand-width-btn').click();await page.waitForTimeout(500);
        const expanded = await page.evaluate(()=>({width:window.wgSiteViewportWidth,burger:getComputedStyle(document.querySelector('.menu-toggle')).display}));
        assert.equal(expanded.burger, 'flex');
        console.log('expanded', expanded);
        // Le menu du site reste utilisable à côté du panneau IA.
        await page.locator('.menu-toggle').click();
        await page.waitForTimeout(200);
        assert.equal(await page.locator('.ai-modal-overlay').isVisible(), true);
        await page.locator('.menu-toggle').click();
        await page.locator('.ai-modal-close').click();await page.waitForTimeout(500);
        const closed = await page.evaluate(()=>({width:window.wgSiteViewportWidth,body:document.body.getBoundingClientRect().width,burger:getComputedStyle(document.querySelector('.menu-toggle')).display}));
        assert.equal(closed.width, 1440);
        assert.equal(closed.burger, 'none');
        console.log('closed',closed);
      }
      await page.close();
    }
    // Cartes éditoriales : consentement, routage sans fournisseur, actions,
    // variantes, restauration sûre et complément d'une vraie réponse générée.
    for (const [language,width,height,dark] of [['fr',390,844,false],['fr',1440,900,true],['en',390,844,false],['es',320,740,false]]) {
      const page=await browser.newPage({viewport:{width,height},locale:language});
      const errors=[];
      const providerRequests=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.addInitScript(()=>{
        window.__liamClipboard=[]; window.__liamShared=[];
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__liamClipboard.push(text);}}});
        Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.__liamShared.push(data);}});
      });
      await page.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if (url.hostname==='oai.endpoints.kepler.ai.cloud.ovh.net') {
          providerRequests.push(route.request().postDataJSON());
          return route.fulfill({json:{choices:[{finish_reason:'stop',message:{content:'Analyse de test : vérifier les textes originaux.',reasoning_content:'Contexte documentaire de test.'}}]}});
        }
        return url.hostname==='localhost'?route.continue():route.abort();
      });
      const prefix=language==='fr'?'':language+'/';
      await page.goto(`http://localhost:${port}/${prefix}index.html`,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof window.openAiChat==='function');
      if(dark) await page.evaluate(()=>{document.documentElement.dataset.theme='dark';});
      const queries={
        fr:['Comment contacter William ?','Je suis journaliste','Je veux aider','Comment partager le dossier ?','Qui est William ?','Le dictionnaire du dossier','Je découvre le dossier','Affiche une frise chronologique','Que peux-tu faire ?','Confidentialité du chat','Les lois','La pétition BVG'],
        en:['How to contact William?','I am a journalist','How can I help?','How to share the dossier?','Who is William?','Show the glossary','Discover the case','Show the timeline','What can Liam do?','Chat privacy','Show the laws','Show the OAG petition'],
        es:['¿Cómo contactar a William?','Soy periodista','Quiero ayudar','¿Cómo compartir el expediente?','¿Quién es William?','Mostrar el diccionario','Quiero descubrir el expediente','Mostrar la cronología','¿Qué puede hacer Liam?','Privacidad del chat','Ver las leyes','Ver la petición BVG']
      }[language];
      const ids=['contact','press','act','share','profile','glossary','discover','timeline','capabilities','privacy','laws','petition'];
      await page.evaluate(query=>window.openAiChat(query),queries[0]);
      assert.equal(await page.locator('#ai-policy-accept-btn').isVisible(),true);
      assert.equal(await page.locator('[data-liam-card]').count(),0);
      assert.equal(providerRequests.length,0);
      await page.locator('#ai-policy-accept-btn').click();
      assert.equal(await page.locator('#ai-user-input').inputValue(),queries[0]);
      for(let index=0;index<queries.length;index++) {
        await page.locator('#ai-user-input').fill(queries[index]);
        await page.locator('#ai-send-btn').click();
        const bubble=page.locator('.ai-chat-bubble.bot').last();
        await bubble.locator(`[data-liam-card="${ids[index]}"]`).waitFor({state:'attached'});
        assert.equal(await bubble.getAttribute('aria-busy'),'false');
        assert.equal(await bubble.locator('.ai-route-badge').count(),0,queries[index]);
        assert.doesNotMatch(await bubble.innerText(),/sans appel IA|no AI request|sin consulta de IA/);
        assert.equal(providerRequests.length,0,queries[index]);
        assert.equal(await page.locator('.ai-modal-card').evaluate(el=>el.scrollWidth>el.clientWidth),false,ids[index]+' overflow '+width);
      }
      const contact=page.locator('[data-liam-card="contact"]').first();
      assert.equal(await contact.locator('a[href^="mailto:contact"]').getAttribute('href'),'mailto:contact@williamguindon.me?cc=parents@williamguindon.me');
      assert.equal(await contact.locator('a[href="tel:+15145651108"]').count(),1);
      assert.equal(await contact.locator('a[href*="m.me"]').count(),0);
      const share=page.locator('[data-liam-card="share"]').first();
      await share.locator('[data-liam-action="copy"]').click();
      await page.waitForFunction(()=>window.__liamClipboard.length>0);
      assert.equal(await page.evaluate(()=>window.__liamClipboard[0]),'https://williamguindon.me/');
      await share.locator('[data-liam-action="share"]').click();
      await page.waitForFunction(()=>window.__liamShared.length>0);
      const shared=await page.evaluate(()=>window.__liamShared[0]);
      assert.deepEqual(shared,{title:'Dossier SEM-26-003',url:'https://williamguindon.me/'});
      await contact.locator('[data-liam-value="session"]').click();
      await page.waitForFunction(()=>window.__liamClipboard.length>1);
      assert.match(await page.evaluate(()=>window.__liamClipboard[1]),/^05[a-f0-9]{64}$/);
      await page.evaluate(()=>{
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:undefined});
        Object.defineProperty(navigator,'share',{configurable:true,value:undefined});
      });
      await share.locator('[data-liam-action="copy"]').click();
      assert.match(await share.locator('..').locator('.liam-action-status').innerText(),/https:\/\/williamguindon.me\//);
      // Une seconde demande donne la variante prévue, avec les mêmes liens.
      await page.locator('#ai-user-input').fill(queries[0]);
      await page.locator('#ai-send-btn').click();
      await page.locator('[data-liam-card="contact"].liam-card--v1').waitFor({state:'attached'});
      assert.equal(providerRequests.length,0);
      const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('wg_ai_chat_history_native')));
      assert.equal(saved.at(-1).cardOnly,true);
      assert.equal(saved.at(-1).html,'');
      assert.equal(saved.at(-1).cards[0].id,'contact');
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof window.openAiChat==='function');
      await page.evaluate(()=>window.openAiChat());
      await page.locator('[data-liam-card="contact"].liam-card--v1').waitFor({state:'attached'});
      const lastBubble=page.locator('.ai-chat-bubble.bot').last();
      await lastBubble.locator('[data-liam-value="capabilities"]').click();
      await page.locator('.ai-chat-bubble.bot').last().locator('[data-liam-card="capabilities"]').waitFor({state:'attached'});
      assert.equal(providerRequests.length,0);
      // Les questions complexes restent générées ; une carte ne remplace pas l'analyse.
      await page.locator('#ai-user-input').fill('Analyse le contexte de la loi 93');
      await page.locator('#ai-send-btn').click();
      await page.waitForFunction(()=>document.querySelector('[aria-busy="false"] .ai-final-answer'));
      const generated=page.locator('.ai-chat-bubble.bot').last();
      assert.match(await generated.locator('.ai-final-answer').innerText(),/Analyse de test/);
      assert.equal(await generated.locator('[data-liam-card="laws"]').count(),1);
      assert.ok(providerRequests.length>0);
      const beforeReload=providerRequests.length;
      await page.reload({waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof window.openAiChat==='function');
      await page.evaluate(()=>window.openAiChat());
      const restored=page.locator('.ai-chat-bubble.bot').last();
      assert.equal(await restored.locator('[data-liam-card="laws"]').count(),1);
      assert.equal(providerRequests.length,beforeReload);
      assert.equal(await page.locator('.ai-modal-card').evaluate(el=>el.scrollWidth>el.clientWidth),false);
      await page.screenshot({path:`.cache/ai-browser/liam-cards-${language}-${width}.png`});
      // Pagefind is an unrelated existing search module: the static test server
      // deliberately retains the site's CSP, which blocks its WASM compiler.
      const cardErrors=errors.filter(message=>!(message.startsWith('Failed to load the Pagefind WASM:') && message.includes('Content Security policy')));
      assert.deepEqual(cardErrors,[]);
      if(errors.length) console.log('Recherche Pagefind : compilation WASM bloquée par la CSP existante (hors cartes).');
      await page.close();
      console.log(`Cartes Liam ${language} ${width}px : 12 intentions locales sans fournisseur, actions, variantes, historique, analyse IA et complément : OK`);
    }

    // Clavier iOS : simulation du visualViewport rétréci/panné. Ce test ne
    // remplace pas une validation matérielle Safari, mais garde la géométrie.
    for (const [width,height] of [[390,844],[320,740]]) {
      const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
      const requests=[];
      await page.addInitScript(()=>{
        const viewport=new EventTarget();
        Object.assign(viewport,{height:window.innerHeight,offsetTop:0,offsetLeft:0,scale:1});
        Object.defineProperty(window,'visualViewport',{configurable:true,value:viewport});
        window.__liamViewport=viewport;
      });
      await page.route('**/*',async route=>{
        const url=new URL(route.request().url());
        if(url.hostname==='oai.endpoints.kepler.ai.cloud.ovh.net') {
          requests.push(route.request().postDataJSON());
          const event=(content,finish_reason=null)=>'data: '+JSON.stringify({choices:[{delta:{content},finish_reason}]})+'\n\n';
          return route.fulfill({contentType:'text/event-stream',body:event('*con')+event('tact*','stop')+'data: [DONE]\n\n'});
        }
        return url.hostname==='localhost'?route.continue():route.abort();
      });
      await page.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof window.openAiChat==='function');
      await page.evaluate(()=>window.openAiChat());
      await page.locator('#ai-policy-accept-btn').click();
      assert.match(await page.locator('#ai-modal-title').innerText(),/Liam Assistant/);
      for(const [height,offsetTop] of [[420,32],[340,0],[300,48]]) {
        await page.locator('#ai-user-input').focus();
        await page.evaluate(({height,offsetTop})=>{
          Object.assign(window.__liamViewport,{height,offsetTop});
          window.__liamViewport.dispatchEvent(new Event('resize'));
          window.__liamViewport.dispatchEvent(new Event('scroll'));
        },{height,offsetTop});
        await page.waitForFunction(()=>document.querySelector('.ai-modal-overlay').classList.contains('ai-keyboard-open'));
        await page.waitForFunction(height=>Math.abs(document.querySelector('.ai-modal-overlay').getBoundingClientRect().height-height)<2,height);
        const metrics=await page.evaluate(()=>{
          const rect=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height};};
          return {overlay:rect('.ai-modal-overlay'),card:rect('.ai-modal-card'),messages:rect('#ai-chat-box'),input:rect('#ai-chat-form'),backdrop:rect('.ai-mobile-backdrop'),
            bg:getComputedStyle(document.querySelector('.ai-modal-overlay')).backgroundColor,
            cardBg:getComputedStyle(document.querySelector('.ai-modal-card')).backgroundColor,
            backdropBg:getComputedStyle(document.querySelector('.ai-mobile-backdrop')).backgroundColor,
            questionsOpen:document.querySelector('#ai-pills-details').open,
            consent:getComputedStyle(document.querySelector('.ai-send-consent-compact')).display,
            overflow:document.querySelector('.ai-modal-card').scrollWidth>document.querySelector('.ai-modal-card').clientWidth};
        });
        assert.ok(Math.abs(metrics.overlay.top-offsetTop)<2,JSON.stringify(metrics));
        assert.ok(metrics.messages.height>=140,JSON.stringify(metrics));
        assert.ok(metrics.input.bottom<=offsetTop+height+1,JSON.stringify(metrics));
        assert.ok(metrics.messages.bottom<=metrics.input.top+1,JSON.stringify(metrics));
        assert.equal(metrics.questionsOpen,false);
        assert.equal(metrics.consent,'block');
        assert.equal(metrics.overflow,false);
        for(const color of [metrics.bg,metrics.cardBg,metrics.backdropBg]) {assert.match(color,/^rgb\(/);assert.notEqual(color,'rgba(0, 0, 0, 0)');}
      }
      await page.screenshot({path:`.cache/ai-browser/liam-keyboard-${width}.png`});
      // Le clavier ne doit pas faire réapparaître les panneaux au clic Envoyer.
      await page.locator('#ai-user-input').fill('Je souhaite échanger avec le jeune auteur de cette démarche.');
      await page.locator('#ai-send-btn').click();
      await page.locator('.ai-chat-bubble.bot').last().locator('[data-liam-card="contact"]').waitFor({state:'attached'});
      assert.equal(requests.length,1);
      const answer=page.locator('.ai-chat-bubble.bot').last();
      assert.doesNotMatch(await answer.innerText(),/\*contact\*|sans appel|no AI request/);
      assert.equal(await answer.locator('[data-liam-card]').count(),1);
      const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('wg_ai_chat_history_native')).at(-1));
      assert.equal(saved.cardOnly,true);
      assert.equal(saved.cards[0].id,'contact');
      assert.equal(saved.html,'');
      await page.evaluate(()=>{
        Object.assign(window.__liamViewport,{height:window.innerHeight,offsetTop:0});
        window.__liamViewport.dispatchEvent(new Event('resize'));
      });
      await page.waitForFunction(()=>!document.querySelector('.ai-modal-overlay').classList.contains('ai-keyboard-open'));
      await page.locator('.ai-modal-close').click();
      await page.waitForFunction(()=>document.body.style.position!=='fixed');
      assert.equal(await page.locator('.ai-mobile-backdrop').isVisible(),false);
      await page.close();
      console.log(`Clavier simulé ${width}px : viewport 420/340/300px et décalage, fond opaque, historique ≥140px, consentement compact, commande *contact* validée : OK`);
    }
    {
      const page=await browser.newPage({viewport:{width:1100,height:900}});
      await page.route('**/*',route=>new URL(route.request().url()).hostname==='localhost'?route.continue():route.abort());
      await page.goto(`http://localhost:${port}/liam-cartes.html`,{waitUntil:'domcontentloaded'});
      assert.equal(await page.locator('[data-liam-card]').count(),19);
      assert.match(await page.locator('meta[name="robots"]').getAttribute('content'),/noindex/);
      await page.locator('#gallery-mode').selectOption('contact');
      assert.equal(await page.locator('[data-liam-card="contact"]').count(),10);
      await page.locator('#gallery-language').selectOption('en');
      assert.equal(await page.locator('[data-liam-card="contact"]').count(),10);
      await page.close();
      console.log('Galerie non indexée : catalogue commun, 19 cartes et 10 variantes contact : OK');
    }

    // Régression signalée : délai énorme et fausses références juridiques.
    {
      const page = await browser.newPage({viewport:{width:390,height:844},locale:'fr-CA'});
      const requests = [];
      await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.hostname === 'oai.endpoints.kepler.ai.cloud.ovh.net') {
          const body = route.request().postDataJSON();
          requests.push(body);
          if (requests.length === 1) return route.fulfill({status:429,headers:{'retry-after':'2426099','access-control-allow-origin':'*','access-control-expose-headers':'retry-after'},body:'{}'});
          await new Promise(resolve=>setTimeout(resolve,900));
          return route.fulfill({json:{choices:[{finish_reason:'stop',message:{reasoning_content:'Réflexion non vérifiée du service.',content:'Une fausse loi imaginaire, article 999.'}}]}});
        }
        return url.hostname === 'localhost' ? route.continue() : route.abort();
      });
      await page.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof window.openAiChat==='function');
      await page.evaluate(()=>window.openAiChat());
      await page.locator('#ai-policy-accept-btn').click();
      await page.locator('#ai-user-input').fill('Quels sont les articles précis des lois dans 89/PP ? Cite les paragraphes exacts.');
      await page.locator('#ai-send-btn').click();
      await page.waitForFunction(()=>document.querySelector('.ai-route-status')?.textContent.includes('délai prolongé'));
      assert.doesNotMatch(await page.locator('.ai-route-status').textContent(),/2426099/);
      await page.waitForFunction(()=>document.querySelector('[aria-busy="false"] .ai-final-answer'));
      const result = await page.locator('.ai-final-answer').innerText();
      assert.match(result,/5\.1\(1\)/);
      assert.match(result,/2\(1\)\(a\.2\), 2\(1\)\(a\.3\)/);
      assert.match(result,/§ 22, p\. 6/);
      assert.doesNotMatch(result,/article 999|fausse loi/);
      assert.equal(requests[0].model,'DeepSeek-V4.1-Flash-1017');
      for(let n=1;n<=13;n++) assert.ok(requests[1].messages[0].content.includes(`[PRIMARY SOURCE 89-pp-fr | PDF page ${n}]`));
      assert.ok(await page.locator('.ai-final-answer a[href$="#page=6"]').count()>0);
      assert.equal(await page.locator('.ai-copy-alert').isVisible(),false);
      assert.match(await page.locator('.ai-thinking-caution').innerText(),/non vérifié/);
      assert.equal(await page.locator('.ai-modal-card').evaluate(el=>el.scrollWidth>el.clientWidth),false);
      await page.screenshot({path:'.cache/ai-browser/primary-89-fr-390.png'});
      await page.close();
      console.log('Régression 89/PP : 13 pages, références vérifiées, grand délai lisible, toast masqué : OK');
    }
    // Vrai flux HTTP local en plusieurs écritures : vérifier que le navigateur
    // peint le raisonnement avant de recevoir la réponse finale, sans HTML actif.
    {
      const page = await browser.newPage({viewport:{width:1280,height:900}});
      await page.addInitScript(() => {
        const originalFetch = window.fetch.bind(window);
        window.fetch = (url, options) => originalFetch(new URL(typeof url === 'string' ? url : url.url || String(url), window.location.href).hostname === 'oai.endpoints.kepler.ai.cloud.ovh.net' ? '/__test-ai-stream' : url, options);
      });
      await page.route('**/*', route => new URL(route.request().url()).hostname === 'localhost' ? route.continue() : route.abort());
      await page.goto(`http://localhost:${port}/index.html`, {waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof window.openAiChat==='function');
      await page.evaluate(()=>window.openAiChat());
      await page.locator('#ai-policy-accept-btn').click();
      await page.locator('#ai-user-input').fill('Question en flux');
      await page.locator('#ai-send-btn').click();
      await page.waitForFunction(()=>document.querySelector('.ai-thinking-body')?.textContent === 'Première étape.');
      assert.equal(await page.locator('.ai-final-answer').textContent(), 'Réflexion en cours… la réponse s’affichera ici dans un instant.');
      await page.locator('.ai-thinking-summary').click();
      await page.waitForFunction(()=>document.querySelector('.ai-thinking-body')?.textContent.includes('Deuxième étape.'));
      assert.equal(await page.locator('.ai-final-answer').textContent(), 'Réflexion en cours… la réponse s’affichera ici dans un instant.');
      await page.evaluate(() => fetch('/__test-ai-stream-finish'));
      await page.waitForFunction(()=>document.querySelector('[aria-busy="false"] .ai-final-answer'));
      assert.equal(await page.locator('.ai-thinking-box').evaluate(el => el.open),false);
      assert.equal(await page.locator('.ai-final-answer').innerText(),'Réponse finale du flux.');
      assert.equal(await page.locator('.ai-thinking-body img').count(),0);
      assert.equal(await page.evaluate(()=>Boolean(window.__streamXss)),false);
      await page.close();
      console.log('Flux HTTP progressif, état du volet et échappement HTML : OK');
    }
    // Reprise d'une longue conversation : l'ouverture reste envoyée même
    // lorsqu'elle ne figure plus parmi les 50 messages récents.
    {
      const page = await browser.newPage({viewport:{width:1280,height:900}});
      await page.addInitScript(() => {
        localStorage.setItem('wg_ai_chat_history_native', JSON.stringify(Array.from({length:50}, (_, i) => ({role:i%2?'bot':'user',text:'Échange récent '+i}))));
        localStorage.setItem('wg_ai_conversation_origin','Élément essentiel du début');
      });
      let requestMessages;
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname === 'oai.endpoints.kepler.ai.cloud.ovh.net') {
          requestMessages = route.request().postDataJSON().messages;
          return route.fulfill({json:{choices:[{finish_reason:'stop',message:{content:'Réponse de suivi'}}]}});
        }
        return url.hostname === 'localhost' ? route.continue() : route.abort();
      });
      await page.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof window.openAiChat==='function');
      await page.evaluate(()=>window.openAiChat());
      await page.locator('#ai-policy-accept-btn').click();
      await page.locator('#ai-user-input').fill('Question de suivi');
      await page.locator('#ai-send-btn').click();
      await page.waitForFunction(()=>document.querySelector('[aria-busy="false"] .ai-final-answer'));
      assert.equal(requestMessages[1].content, 'Élément essentiel du début');
      assert.equal(requestMessages.at(-1).content, 'Question de suivi');
      assert.ok(requestMessages.length > 5 && requestMessages.length <= 25);
      assert.equal(await page.locator('.ai-thinking-body').textContent(), 'Le service n’a pas transmis de réflexion pour cette réponse.');
      page.once('dialog', dialog => dialog.accept());
      await page.locator('#ai-clear-history-btn').click();
      const saved = await page.evaluate(()=>[localStorage.getItem('wg_ai_chat_history_native'),localStorage.getItem('wg_ai_conversation_origin')]);
      assert.deepEqual(saved,[null,null]);
      assert.equal(await page.locator('.ai-thinking-box').count(),0);
      await page.close();
      console.log('Mémoire étendue et effacement de l’ouverture : OK');
    }
    for (const file of ['ai.html', 'en/ai.html', 'es/ai.html', 'commentaires.html', 'reciprocite.html', 'transmission-sem26003.html']) {
      const page = await browser.newPage({locale:'fr-CA'});
      await page.route('**/*', route => new URL(route.request().url()).hostname === 'localhost' ? route.continue() : route.abort());
      await page.goto(`http://localhost:${port}/${file}`, {waitUntil:'domcontentloaded'});
      const freelyAvailable = await page.evaluate(() => ({
        keys: ['F12', 'PrintScreen'].map(key => document.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles:true, cancelable:true}))),
        context: document.dispatchEvent(new MouseEvent('contextmenu', {bubbles:true, cancelable:true})),
        copy: document.dispatchEvent(new Event('copy', {bubbles:true, cancelable:true}))
      }));
      assert.deepEqual(freelyAvailable, {keys:[true,true], context:true, copy:true}, file);
      console.log('Raccourcis libres :', file);
      await page.close();
    }
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
