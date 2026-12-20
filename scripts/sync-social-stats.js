'use strict';

/**
 * Synchronise les statistiques sociales (abonnés et vues) depuis data/social-stats.json
 * vers les pages Accueil, Contact et Liens en FR, EN et ES.
 *
 * Usage : node scripts/sync-social-stats.js
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const STATS_PATH = path.join(ROOT, 'data', 'social-stats.json');

function formatCompact(num, lang) {
  const n = Number(num) || 0;
  const isEn = lang === 'en';
  if (n >= 1000000) {
    const val = (Math.floor((n / 1000000) * 100) / 100).toFixed(2).replace(/\.?0+$/, '');
    return isEn ? `${val}M` : `${val.replace('.', ',')} M`;
  }
  if (n >= 1000) {
    const val = (Math.floor((n / 1000) * 10) / 10).toFixed(1).replace(/\.0$/, '');
    return isEn ? `${val}k` : `${val.replace('.', ',')} k`;
  }
  return String(n);
}

function buildLabels(stats, lang) {
  const fbFollowers = formatCompact(stats.facebook.followers, lang);
  const fbViews = formatCompact(stats.facebook.views, lang);
  const ytSubs = formatCompact(stats.youtube.subscribers, lang);
  const ytViews = formatCompact(stats.youtube.views, lang);

  if (lang === 'en') {
    return {
      fbVisible: `Facebook (${fbFollowers} · ${fbViews} views)`,
      fbAria: `Official Facebook of William Guindon (${fbFollowers} followers · ${fbViews} views)`,
      ytAria: `Official YouTube channel of William Guindon (${ytSubs} subscribers · ${ytViews} views)`
    };
  }
  if (lang === 'es') {
    return {
      fbVisible: `Facebook (${fbFollowers} · ${fbViews} vistas)`,
      fbAria: `Facebook oficial de William Guindon (${fbFollowers} seguidores · ${fbViews} vistas)`,
      ytAria: `Canal oficial de YouTube de William Guindon (${ytSubs} suscriptores · ${ytViews} vistas)`
    };
  }
  return {
    fbVisible: `Facebook (${fbFollowers} · ${fbViews} vues)`,
    fbAria: `Facebook officiel de William Guindon (${fbFollowers} abonnés · ${fbViews} vues)`,
    ytAria: `Chaîne YouTube officielle de William Guindon (${ytSubs} abonnés · ${ytViews} vues)`
  };
}

const TARGETS = [
  { file: 'index.html', lang: 'fr', kind: 'footer' },
  { file: 'contact.html', lang: 'fr', kind: 'footer' },
  { file: 'liens.html', lang: 'fr', kind: 'liens' },
  { file: 'en/index.html', lang: 'en', kind: 'footer' },
  { file: 'en/contact.html', lang: 'en', kind: 'footer' },
  { file: 'en/liens.html', lang: 'en', kind: 'liens' },
  { file: 'es/index.html', lang: 'es', kind: 'footer' },
  { file: 'es/contact.html', lang: 'es', kind: 'footer' },
  { file: 'es/liens.html', lang: 'es', kind: 'liens' }
];

function main() {
  const stats = JSON.parse(fs.readFileSync(STATS_PATH, 'utf8'));
  let updatedCount = 0;

  for (const target of TARGETS) {
    const fullPath = path.join(ROOT, target.file);
    const original = fs.readFileSync(fullPath, 'utf8');
    const labels = buildLabels(stats, target.lang);
    let next = original;

    if (target.kind === 'footer') {
      next = next.replace(
        /(class="footer-social-link">)Facebook \([^<)]*\)( <svg)/,
        `$1${labels.fbVisible}$2`
      );
    } else if (target.kind === 'liens') {
      next = next.replace(
        /(class="social-link facebook"[^>]*aria-label=")[^"]*(")/,
        `$1${labels.fbAria}$2`
      );
      next = next.replace(
        /(class="social-link facebook"[\s\S]*?<span>)Facebook \([^<)]*\)(<\/span>)/,
        `$1${labels.fbVisible}$2`
      );
      next = next.replace(
        /(class="social-link youtube"[^>]*aria-label=")[^"]*(")/,
        `$1${labels.ytAria}$2`
      );
    }

    if (next !== original) {
      fs.writeFileSync(fullPath, next, 'utf8');
      updatedCount += 1;
      console.log(`✔ Mis à jour : ${target.file}`);
    } else {
      console.log(`• Déjà à jour : ${target.file}`);
    }
  }

  console.log(`\nTerminé (${updatedCount} fichier(s) modifié(s)).`);
}

main();
