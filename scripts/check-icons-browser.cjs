/*
 * Chromium local, sans réseau :
 * npm install --prefix .cache/browser --no-package-lock --no-audit --no-fund playwright-core @sparticuz/chromium
 * node scripts/check-icons-browser.cjs
 * Aucune modification des listes de domaines ou des protections du site.
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '..');
const testRequire = createRequire(path.join(root, '.cache/browser/probe.cjs'));
const { chromium } = testRequire('playwright-core');
const output = path.join(root, '.cache/icon-browser');
const types = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };

(async () => {
  const pkg = await import(testRequire.resolve('@sparticuz/chromium'));
  const binary = pkg.default;
  const libs = await pkg.inflate(path.join(path.dirname(testRequire.resolve('@sparticuz/chromium')), '../bin/al2023.tar.br'));
  process.env.LD_LIBRARY_PATH = path.join(libs, 'lib') + ':' + (process.env.LD_LIBRARY_PATH || '');
  const browser = await chromium.launch({ executablePath: await binary.executablePath(), headless: true,
    args: binary.args.filter(arg => !['--disable-web-security', '--allow-running-insecure-content'].includes(arg)) });
  const results = [];
  fs.mkdirSync(output, { recursive: true });
  try {
    for (const [file, width] of [['index.html', 1440], ['dossier-journalistes.html', 1440],
      ['en/dossier-journalistes.html', 390], ['es/dossier-journalistes.html', 320], ['agir.html', 390]]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.hostname !== 'williamguindon.me') return route.abort();
        let local = path.join(root, decodeURIComponent(url.pathname));
        if (url.pathname.endsWith('/')) local = path.join(local, 'index.html');
        if (!local.startsWith(root + path.sep) || !fs.existsSync(local) || !fs.statSync(local).isFile()) {
          return route.fulfill({ status: 404, body: 'not found' });
        }
        return route.fulfill({ contentType: types[path.extname(local)] || 'application/octet-stream', body: fs.readFileSync(local) });
      });
      await page.goto('https://williamguindon.me/' + file, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => !!window.WGIcons);
      await page.waitForTimeout(500);
      if (file.includes('dossier')) {
        if (width < 600) await page.locator('#btn-mobile-back-tree').evaluate(button => button.click());
        // Le vrai gestionnaire de dépliage reste fonctionnel après la migration.
        const header = page.locator('.tree-folder-header').first();
        const before = await header.evaluate(el => el.parentElement.classList.contains('open'));
        await header.evaluate(el => el.click());
        assert.notEqual(await header.evaluate(el => el.parentElement.classList.contains('open')), before);
      }
      const metrics = await page.evaluate(() => {
        const visible = n => !!n.getClientRects().length && getComputedStyle(n).visibility !== 'hidden';
        const all = [...document.querySelectorAll('svg[data-wg-icon]')];
        return {
          icons: all.length, visible: all.filter(visible).length,
          huge: all.filter(n => visible(n) && n.getBoundingClientRect().width > 80).map(n => n.dataset.wgIcon),
          filled: all.filter(n => getComputedStyle(n).fill !== 'none').map(n => n.dataset.wgIcon),
          rows: document.querySelectorAll('.drive-item[data-fullpath]').length,
          rowErrors: [...document.querySelectorAll('.drive-item[data-fullpath]')].filter(n =>
            n.querySelector('svg')?.dataset.wgIcon !== window.WGIcons.resolve(n.dataset.fullpath)).length
        };
      });
      assert.deepEqual(metrics.huge, []);
      assert.deepEqual(metrics.filled, []);
      assert.equal(metrics.rowErrors, 0);
      if (file.includes('dossier')) assert.ok(metrics.rows >= 160);
      await page.evaluate(() => {
        const button = document.createElement('button');
        button.id = 'wg-browser-test';
        button.style.cssText = 'position:fixed;top:100px;left:20px;z-index:2147483647;background:white;color:black';
        button.onclick = () => { window.__wgIconClick = true; };
        document.body.append(button);
        window.WGIcons.setLabel(button, '✓ Copié ↗');
      });
      assert.equal(await page.locator('#wg-browser-test svg').count(), 2);
      await page.locator('#wg-browser-test').click();
      assert.equal(await page.evaluate(() => window.__wgIconClick), true);
      await page.evaluate(() => document.querySelector('#wg-browser-test').remove());
      await page.screenshot({ path: path.join(output, file.replaceAll('/', '-') + '-' + width + '.png') });
      assert.deepEqual(errors, [], file);
      results.push({ file, width, ...metrics, errors });
      await page.close();
    }
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
