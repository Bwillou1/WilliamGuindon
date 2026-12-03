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
      assert.equal(await page.locator('.ai-final-answer').textContent(), '');
      await page.locator('.ai-thinking-summary').click();
      await page.waitForFunction(()=>document.querySelector('.ai-thinking-body')?.textContent.includes('Deuxième étape.'));
      assert.equal(await page.locator('.ai-final-answer').textContent(), '');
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
