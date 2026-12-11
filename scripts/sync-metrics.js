#!/usr/bin/env node
/**
 * sync-metrics.js — Propage les variables de site-metrics.txt partout dans le dépôt.
 * Usage : node scripts/sync-metrics.js (ou `npm run sync:metrics`)
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const METRICS_FILE = path.join(ROOT, 'site-metrics.txt');

function loadMetrics(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const vars = {};
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (key) vars[key] = val;
  }
  return vars;
}

function updateFile(relPath, transform) {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) return 0;
  const orig = fs.readFileSync(fullPath, 'utf8');
  const next = transform(orig);
  if (next !== orig) {
    fs.writeFileSync(fullPath, next, 'utf8');
    return 1;
  }
  return 0;
}

function main() {
  const v = loadMetrics(METRICS_FILE);
  const sig = v.E7834_SIGNATURES || '955';
  const fbFr = v.FB_FOLLOWERS_FR || '2,4 k';
  const fbEn = v.FB_FOLLOWERS_EN || '2.4k';
  const fbEs = v.FB_FOLLOWERS_ES || '2,4 k';
  const viewsFr = v.FB_VIEWS_FR || '855 k';
  const viewsEn = v.FB_VIEWS_EN || '855k';
  const viewsEs = v.FB_VIEWS_ES || '855 k';
  const kgmid = v.KGMID || '/g/11zxkn1n79';
  const updatedIso = `${v.UPDATED_DATE || '2026-12-06'}T20:07:00Z`;

  let changed = 0;

  // 1. index.html / en/index.html / es/index.html
  changed += updateFile('index.html', (t) =>
    t
      .replace(/(<span id="home-e7834-count">)\d+(<\/span>)/g, `$1${sig}$2`)
      .replace(/Facebook \([0-9.,\s]+k\)/g, `Facebook (${fbFr})`)
      .replace(/(<span class="contact-metric-num"[^>]*>)[^<]+(<\/span>\s*<span class="contact-metric-lbl">Abonnés<\/span>)/g, `$1${fbFr}$2`)
  );
  changed += updateFile('en/index.html', (t) =>
    t
      .replace(/(<span id="home-e7834-count">)\d+(<\/span>)/g, `$1${sig}$2`)
      .replace(/Facebook \([0-9.,\s]+k\)/g, `Facebook (${fbEn})`)
      .replace(/(<span class="contact-metric-num"[^>]*>)[^<]+(<\/span>\s*<span class="contact-metric-lbl">Followers<\/span>)/g, `$1${fbEn}$2`)
  );
  changed += updateFile('es/index.html', (t) =>
    t
      .replace(/(<span id="home-e7834-count">)\d+(<\/span>)/g, `$1${sig}$2`)
      .replace(/Facebook \([0-9.,\s]+k\)/g, `Facebook (${fbEs})`)
      .replace(/(<span class="contact-metric-num"[^>]*>)[^<]+(<\/span>\s*<span class="contact-metric-lbl">Seguidores<\/span>)/g, `$1${fbEs}$2`)
  );

  // 2. e7834.html / en/e7834.html / es/e7834.html
  for (const rel of ['e7834.html', 'en/e7834.html', 'es/e7834.html']) {
    changed += updateFile(rel, (t) =>
      t
        .replace(/(<span id="e7834-live-count">)\d+(<\/span>)/g, `$1${sig}$2`)
        .replace(/(const fallbackData = \{[\s\S]*?\bcount:\s*)\d+/g, `$1${sig}`)
        .replace(/(const fallbackData = \{[\s\S]*?updatedAt:\s*')[^']+(')/g, `$1${updatedIso}$2`)
        .replace(/(const fallbackData = \{[\s\S]*?history:\s*\[[\s\S]*?,\s*\{\s*ts:\s*Date\.parse\(')[^']+('\),\s*count:\s*)\d+/g, `$1${updatedIso}$2${sig}`)
        .replace(/(const fallbackData = \{[\s\S]*?\bcount:\s*\d+[\s\S]*?\bcount:\s*)\d+(\s*\}\s*\]\s*\};)/g, `$1${sig}$2`)
    );
  }

  // 3. live.html
  changed += updateFile('live.html', (t) =>
    t
      .replace(/(<span id="live-e7834-count">)\d+(<\/span>)/g, `$1${sig}$2`)
      .replace(/draw\(\{count:\d+,history:\[\{ts:Date\.parse\('2026-12-01T18:52:00Z'\),count:0\},\{ts:Date\.now\(\),count:\d+\}\]\}\);/g,
        `draw({count:${sig},history:[{ts:Date.parse('2026-12-01T18:52:00Z'),count:0},{ts:Date.now(),count:${sig}}]});`)
  );

  // 4. contact.html / en/contact.html / es/contact.html (+ diplomatie / apropos footers)
  changed += updateFile('contact.html', (t) =>
    t
      .replace(/Facebook Officiel \([^)]+\) ↗/g, `Facebook Officiel (${fbFr} abonnés · ${viewsFr} vues) ↗`)
      .replace(/Facebook \([0-9.,\s]+k\)/g, `Facebook (${fbFr})`)
      .replace(/(<span class="contact-metric-num"[^>]*>)[^<]+(<\/span>\s*<span class="contact-metric-lbl">Abonnés<\/span>)/g, `$1${fbFr}$2`)
  );
  changed += updateFile('en/contact.html', (t) =>
    t
      .replace(/Official Facebook \([^)]+\) ↗/g, `Official Facebook (${fbEn} followers · ${viewsEn} views) ↗`)
      .replace(/Facebook \([0-9.,\s]+k\)/g, `Facebook (${fbEn})`)
      .replace(/(<span class="contact-metric-num"[^>]*>)[^<]+(<\/span>\s*<span class="contact-metric-lbl">Followers<\/span>)/g, `$1${fbEn}$2`)
  );
  changed += updateFile('es/contact.html', (t) =>
    t
      .replace(/Facebook Oficial \([^)]+\) ↗/g, `Facebook Oficial (${fbEs} seguidores · ${viewsEs} vistas) ↗`)
      .replace(/Facebook \([0-9.,\s]+k\)/g, `Facebook (${fbEs})`)
      .replace(/(<span class="contact-metric-num"[^>]*>)[^<]+(<\/span>\s*<span class="contact-metric-lbl">Seguidores<\/span>)/g, `$1${fbEs}$2`)
  );
  for (const rel of ['diplomatie.html', 'apropos.html']) {
    changed += updateFile(rel, (t) => t.replace(/Facebook \([0-9.,\s]+k\)/g, `Facebook (${fbFr})`));
  }
  changed += updateFile('en/diplomatie.html', (t) => t.replace(/Facebook \([0-9.,\s]+k\)/g, `Facebook (${fbEn})`));
  changed += updateFile('es/diplomatie.html', (t) => t.replace(/Facebook \([0-9.,\s]+k\)/g, `Facebook (${fbEs})`));

  // 5. liens.html / en/liens.html / es/liens.html
  changed += updateFile('liens.html', (t) =>
    t
      .replace(/aria-label="Facebook officiel de William Guindon \([^"]*\)"/g,
        `aria-label="Facebook officiel de William Guindon (${fbFr} abonnés · ${viewsFr} vues)"`)
      .replace(/<span>Facebook \([0-9.,\s]+k\)<\/span>/g, `<span>Facebook (${fbFr})</span>`)
  );
  changed += updateFile('en/liens.html', (t) =>
    t
      .replace(/aria-label="Official Facebook of William Guindon \([^"]*\)"/g,
        `aria-label="Official Facebook of William Guindon (${fbEn} followers · ${viewsEn} views)"`)
      .replace(/<span>Facebook \([0-9.,\s]+k\)<\/span>/g, `<span>Facebook (${fbEn})</span>`)
  );
  changed += updateFile('es/liens.html', (t) =>
    t
      .replace(/aria-label="Facebook oficial de William Guindon \([^"]*\)"/g,
        `aria-label="Facebook oficial de William Guindon (${fbEs} seguidores · ${viewsEs} vistas)"`)
      .replace(/<span>Facebook \([0-9.,\s]+k\)<\/span>/g, `<span>Facebook (${fbEs})</span>`)
  );

  // 6. assets/js/liam-cards.js
  changed += updateFile('assets/js/liam-cards.js', (t) =>
    t
      .replace(/(<span data-e7834-count>)\d+\+ /g, `$1${sig}+ `)
      .replace(/const fallback = \{ count: \d+, history: \[\{ ts: Date\.parse\('2026-12-01T18:52:00Z'\), count: 0 \}, \{ ts: Date\.now\(\), count: \d+ \}\] \};/g,
        `const fallback = { count: ${sig}, history: [{ ts: Date.parse('2026-12-01T18:52:00Z'), count: 0 }, { ts: Date.now(), count: ${sig} }] };`)
  );

  // 7. api/corpus.json & api/v1/corpus.json
  for (const rel of ['api/corpus.json', 'api/v1/corpus.json']) {
    changed += updateFile(rel, (t) =>
      t.replace(/Facebook Officiel \([^)]+\) ↗/g, `Facebook Officiel (${fbFr} abonnés · ${viewsFr} vues) ↗`)
    );
  }

  // 8. KGMID sync across index, contact, llms, corpus, sync-wikidata
  for (const rel of ['llms.txt', 'llms-full.txt', 'index.html', 'en/index.html', 'es/index.html', 'contact.html', 'en/contact.html', 'es/contact.html', 'api/corpus.json', 'api/v1/corpus.json', 'scripts/sync-wikidata.js']) {
    changed += updateFile(rel, (t) => t.replace(/\/g\/11[a-z0-9_]+(?=["'\s)<])/g, (match) => {
      // Ne remplacer que les références au MID personnel (jamais les entités tierces Stablex/Blainville/CCE)
      return match === '/g/11g9n7h3jb' || match === '/g/11ntmx84ly' || match === '/g/11fd3psxgd' || match === '/g/11f0_2fm1h'
        ? match
        : kgmid;
    }));
  }

  console.log(`✔ sync-metrics.js terminé : ${changed} fichier(s) mis à jour depuis site-metrics.txt.`);
}

main();
