const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const icons = require('../assets/js/site-icons.js');

test('bibliothèque : jeux fournis et 17 compléments SVG sémantiques', () => {
  assert.equal(icons.names.length, 332);
  assert.equal(new Set(icons.names).size, 332);
  for (const name of icons.names) {
    const svg = icons.render(name);
    assert.match(svg, /viewBox="0 0 24 24"/);
    assert.match(svg, /aria-hidden="true" focusable="false"/);
    assert.doesNotMatch(svg, /<(script|foreignObject|image|use)\b|\bon\w+=|(?:href|src)=/i);
  }
});

test('le format réel, les doubles extensions et les majuscules priment', () => {
  const cases = {
    'preuve.PDF': 'format-pdf', 'photo.PNG': 'format-image',
    'schema.svg': 'format-svg', 'animation.gif': 'format-gif',
    'video.MOV': 'format-mp4', 'audio.FLAC': 'format-audio',
    'mesures.csv': 'format-csv', 'mesures.xlsx': 'format-xlsx',
    'carte.geojson': 'format-sig', 'carte.kmz': 'format-sig',
    'config.json': 'format-json', 'coffre.wg': 'format-json',
    'notes.txt': 'format-txt', 'archive.tar.gz': 'format-archive',
    'lettre.eml': 'format-eml', 'page.mhtml': 'format-eml',
    'page.html': 'file-code', 'rapport.docx': 'file-text',
    'preuve.pdf.ots': 'format-cert', 'preuve.pdf.sig': 'format-cert',
    'preuve.pdf.asc': 'format-cert', 'capture.wacz': 'format-wacz',
    'capture.warc.gz': 'format-wacz', 'renvoi.url': 'link-chain',
    'agenda.ics': 'calendar', 'contact.vcf': 'contact-card',
    'inconnu.xyz': 'file-text'
  };
  for (const [source, expected] of Object.entries(cases)) {
    assert.equal(icons.resolve(source), expected, source);
  }
  assert.equal(icons.resolve('preuve.pdf.ots', 'application/pdf'), 'format-cert');
});

test('URL encodées, fragments, paramètres des lecteurs et types MIME', () => {
  assert.equal(icons.resolve('/docs/Rapport%20sign%C3%A9%2EPDF?download=1#page=3'), 'format-pdf');
  assert.equal(icons.resolve('/viewer.html?file=%2Fdocs%2Fpreuve.pdf.ots'), 'format-cert');
  assert.equal(icons.resolve('/lecteur.html?file=rapport.docx'), 'file-text');
  assert.equal(icons.resolve('/viewer.html?url=%2Fviewer.html%3Ffile%3Dphoto.svg'), 'format-svg');
  assert.equal(icons.resolve('blob:document', 'application/pdf; charset=utf-8'), 'format-pdf');
  assert.equal(icons.resolve('/download/123', 'image/avif'), 'format-image');
  assert.equal(icons.resolve('', 'application/geo+json'), 'format-sig');
  assert.equal(icons.resolve(null), 'file-text');
  assert.doesNotThrow(() => icons.resolve('/%invalid.pdf'));
});

test('le rendu ne peut pas injecter de balisage via le nom ou la taille', () => {
  assert.match(icons.render('" onload="alert(1)', '" onload="alert(1)'), /data-wg-icon="file-text" width="16"/);
  assert.match(icons.file('photo.svg', 14), /fmt-light-svg/);
  assert.match(icons.render('download', 24), /data-wg-icon="download" width="24"/);
  assert.match(icons.render('download', 1000), /width="96"/);
});

test('dossier FR/EN/ES : bibliothèque chargée avant le rendu dynamique', () => {
  for (const prefix of ['', 'en/', 'es/']) {
    const html = fs.readFileSync(path.join(__dirname, '..', prefix, 'dossier-journalistes.html'), 'utf8');
    assert.equal((html.match(/src="\/assets\/js\/site-icons.js/g) || []).length, 1);
    assert.ok(html.indexOf('/assets/js/site-icons.js') < html.indexOf('window.WGIcons.file(fileObj.fullPath, 14)'));
    assert.doesNotMatch(html, /let svgIcon =/);
  }
});
