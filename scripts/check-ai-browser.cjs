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
const server = http.createServer((req,res) => {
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
      await page.route('**/*',route => {
        const url = new URL(route.request().url());
        if (url.hostname === 'oai.endpoints.kepler.ai.cloud.ovh.net') {
          return route.fulfill({json:{choices:[{finish_reason:'stop',message:{content:'Réponse de test — vérifier les sources primaires.',reasoning_content:'Vérification documentaire de test.'}}]}});
        }
        return url.hostname === 'localhost' ? route.continue() : route.abort();
      });
      await page.goto(`http://localhost:${port}/${language === 'fr' ? '' : language + '/'}index.html`,{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>typeof window.openAiChat==='function');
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
      const shortcuts = await page.evaluate(() => ['F12', 'PrintScreen'].map(key => document.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles:true, cancelable:true}))));
      assert.deepEqual(shortcuts, [true, true]);
      await page.locator('#ai-user-input').fill('Quels documents consulter ?');
      await page.locator('#ai-send-btn').click();
      await page.locator('.ai-thinking-box').waitFor({state:'visible'});
      assert.doesNotMatch(await page.locator('.ai-thinking-summary').innerText(), /DeepSeek|gpt-oss|Qwen/);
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
