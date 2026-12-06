/* Capture de démo : une image par carte Liam (galerie publique). */
process.env.LD_LIBRARY_PATH = '/tmp/al2023/lib' + (process.env.LD_LIBRARY_PATH ? ':' + process.env.LD_LIBRARY_PATH : '');
const path = require('path');
const fs = require('fs');
const chromium = require('@sparticuz/chromium').default;
const { chromium: pw } = require('playwright-core');

const OUT = __dirname;
const BASE = process.env.DEMO_BASE || 'http://127.0.0.1:8123';

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await pw.launch({ executablePath: await chromium.executablePath(), args: chromium.args, headless: true });
  const page = await browser.newPage({ viewport: { width: 1000, height: 1400 }, deviceScaleFactor: 2 });
  await page.goto(BASE + '/liam-cartes.html', { waitUntil: 'load', timeout: 30000 });
  await page.waitForSelector('[data-liam-card]', { timeout: 15000 });
  // Laisser les polices, le layout et l'arrivée échelonnée des lignes se stabiliser
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(1000);
  // La galerie ne charge pas chat-ai.js : on applique les MÊMES replis hors ligne
  // que hydrateE7834Widgets / hydrateWeatherWidgets (API injoignable depuis le sandbox).
  await page.evaluate(() => {
    document.querySelectorAll('[data-e7834-widget]').forEach(w => {
      const cEl = w.querySelector('[data-e7834-count]');
      if (cEl) cEl.textContent = '528 signatures validées';
      const svg = w.querySelector('[data-e7834-svg]');
      if (svg) {
        const pts = [{ ts: Date.parse('2026-12-01T18:52:00Z'), count: 0 }, { ts: Date.now(), count: 528 }];
        const W = 320, H = 74, PL = 6, PR = 6, PT = 8, PB = 8;
        const minT = pts[0].ts, maxT = Math.max(pts[pts.length - 1].ts, minT + 600000);
        const maxY = Math.max(550, ...pts.map(p => p.count)) * 1.1;
        const x = t => PL + ((t - minT) / (maxT - minT)) * (W - PL - PR);
        const y = v => H - PB - (v / maxY) * (H - PT - PB);
        const coords = pts.map(p => ({ x: x(p.ts), y: y(p.count) }));
        let d = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
        for (let i = 1; i < coords.length; i++) {
          const p0 = coords[i - 1], p1 = coords[i], cx = ((p0.x + p1.x) / 2).toFixed(1);
          d += ` C ${cx},${p0.y.toFixed(1)} ${cx},${p1.y.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
        }
        const area = `${d} L ${coords[coords.length - 1].x.toFixed(1)},${H - PB} L ${coords[0].x.toFixed(1)},${H - PB} Z`;
        const y500 = y(500), last = coords[coords.length - 1];
        svg.innerHTML = `<line x1="${PL}" y1="${y500.toFixed(1)}" x2="${W - PR}" y2="${y500.toFixed(1)}" stroke="#f59e0b" stroke-width="1" stroke-dasharray="4 3"/><path d="${area}" fill="rgba(16,185,129,0.22)"/><path d="${d}" fill="none" stroke="#166534" stroke-width="2" stroke-linecap="round"/><circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="3.5" fill="#166534" stroke="#ffffff" stroke-width="1.5"/>`;
      }
    });
    document.querySelectorAll('[data-weather-widget]').forEach(w => {
      const cur = w.querySelector('[data-weather-current]');
      if (cur) cur.textContent = 'Données météo temporairement indisponibles.';
    });
  });

  // Aperçu global (haut de galerie)
  await page.screenshot({ path: path.join(OUT, '00-apercu-galerie.png'), clip: { x: 0, y: 0, width: 1000, height: 1400 } });

  const ids = await page.$$eval('[data-liam-card]', els => els.map(e => e.getAttribute('data-liam-card')));
  console.log('cartes trouvées:', ids.join(', '));

  let i = 1;
  for (const id of ids) {
    const el = page.locator(`[data-liam-card="${id}"]`).first();
    await el.scrollIntoViewIfNeeded();
    await page.waitForTimeout(750);
    const file = path.join(OUT, `${String(i).padStart(2, '0')}-${id}.png`);
    await el.screenshot({ path: file });
    const kb = Math.round(fs.statSync(file).size / 1024);
    console.log(`  ${path.basename(file)}  ${kb} Ko`);
    i++;
  }

  // Interaction 1 : une ligne de page dépliée sur place (destination + ouverture + copie)
  {
    const laws = page.locator('[data-liam-card="laws"]').first();
    await laws.scrollIntoViewIfNeeded();
    await laws.locator('button[data-liam-expand]').first().click();
    await page.waitForTimeout(450);
    await laws.screenshot({ path: path.join(OUT, 'xx-interaction-deplie.png') });
    console.log('  xx-interaction-deplie.png');
  }
  // Interaction 2 : inclinaison + reflet au pointeur (carte survolée)
  {
    const profile = page.locator('[data-liam-card="profile"]').first();
    await profile.scrollIntoViewIfNeeded();
    await profile.hover({ position: { x: 240, y: 70 } });
    await page.waitForTimeout(450);
    await profile.screenshot({ path: path.join(OUT, 'xx-interaction-inclinaison.png') });
    console.log('  xx-interaction-inclinaison.png');
    await page.mouse.move(5, 5);
  }

  // Variante EN et ES de la carte « lois » (échantillon trilingue)
  for (const lang of ['en', 'es']) {
    await page.selectOption('#gallery-language', lang);
    await page.waitForTimeout(900);
    const el = page.locator('[data-liam-card="laws"]').first();
    await el.scrollIntoViewIfNeeded();
    await el.screenshot({ path: path.join(OUT, `xx-laws-${lang}.png`) });
    console.log(`  xx-laws-${lang}.png`);
  }
  await page.selectOption('#gallery-language', 'fr');

  await browser.close();
  console.log('DONE', ids.length + 5, 'images dans', OUT);
})().catch(e => { console.error('FAIL:', e); process.exit(1); });
