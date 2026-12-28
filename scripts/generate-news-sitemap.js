#!/usr/bin/env node
/**
 * scripts/generate-news-sitemap.js
 * Génère news-sitemap.xml conformément à Google News Sitemap (48 h glissantes).
 * Lit data/blog.json et n'inclut que les articles publiés dans les 48 dernières heures.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const BLOG_PATH = path.join(ROOT, 'data', 'blog.json');
const OUT_PATH = path.join(ROOT, 'news-sitemap.xml');

function xmlEsc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const posts = JSON.parse(fs.readFileSync(BLOG_PATH, 'utf8'));
const cutoff = Date.now() - 48 * 60 * 60 * 1000;

const recent = (Array.isArray(posts) ? posts : []).filter((p) => {
  const ts = Date.parse(p.date);
  return Number.isFinite(ts) && ts >= cutoff;
});

const items = recent.map((p) => {
  const slug = p.slug || p.id;
  const loc = `https://williamguindon.me/blog.html#${slug}`;
  const pubDate = p.date;
  const title = p.title || '';
  return [
    '  <url>',
    `    <loc>${xmlEsc(loc)}</loc>`,
    '    <news:news>',
    '      <news:publication>',
    '        <news:name>William Guindon</news:name>',
    '        <news:language>fr</news:language>',
    '      </news:publication>',
    `      <news:publication_date>${xmlEsc(pubDate)}</news:publication_date>`,
    `      <news:title>${xmlEsc(title)}</news:title>`,
    '    </news:news>',
    '  </url>',
  ].join('\n');
});

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
  '        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">',
  items.join('\n'),
  '</urlset>',
  '',
].join('\n');

fs.writeFileSync(OUT_PATH, xml, 'utf8');
console.log(`news-sitemap.xml généré (${recent.length} article(s) < 48 h).`);
