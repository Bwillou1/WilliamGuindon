'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { parseHTML } = require('linkedom');
const { migrate, migrateSvg, run, sources } = require('./migrate-site-icons');
const icons = require('../assets/js/site-icons');
const root = path.resolve(__dirname, '..');

const oldDownload = '<svg id="download-symbol" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#059669"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';

test('migration : éditions locales, noms et actions conservés, source idempotente', () => {
  const source = '<!-- Conserver cet espacement -->\n<button id="export" title="Télécharger la preuve" onclick="downloadProof()">' + oldDownload + ' Exporter</button>\n';
  const result = migrate(source, 'fixture.html');
  assert.deepEqual(result.unknown, []);
  assert.deepEqual(result.parseErrors, []);
  assert.ok(result.source.startsWith('<!-- Conserver cet espacement -->\n'));
  const doc = parseHTML(result.source).document;
  const svg = doc.querySelector('svg');
  assert.equal(svg.dataset.wgIcon, 'download');
  assert.equal(svg.id, 'download-symbol');
  assert.equal(svg.getAttribute('stroke'), '#059669');
  assert.equal(svg.getAttribute('width'), '18');
  assert.equal(doc.querySelector('button').getAttribute('onclick'), 'downloadProof()');
  assert.equal(doc.querySelector('button').textContent, ' Exporter');
  assert.equal(migrate(result.source, 'fixture.html').source, result.source);
});

test('migration : citations, mathématiques, zones éditables et code intacts', () => {
  const protectedMarkup = '<blockquote>📄 Citation ↗</blockquote><pre>✓ code</pre><code>→ x</code>' +
    '<textarea>⚠ Texte saisi</textarea><div contenteditable="true">📎 Note</div>' +
    '<div class="msg-bubble">🏛️ Citation</div><p>320× le critère ; a → b ; +1</p>';
  const result = migrate(protectedMarkup + '<button>×</button><a href="/preuve.pdf">📄 Preuve ↗</a>', 'fixture.html');
  assert.ok(result.source.startsWith(protectedMarkup));
  const d = parseHTML(result.source).document;
  assert.equal(d.querySelector('button svg').dataset.wgIcon, 'close');
  assert.deepEqual(Array.from(d.querySelectorAll('a svg'), n => n.dataset.wgIcon), ['format-pdf', 'external-link']);
  assert.equal(d.querySelector('a').getAttribute('href'), '/preuve.pdf');
});

test('migration : SVG inconnu refusé, fichier réel prioritaire, CSS audité', () => {
  assert.equal(migrateSvg('<svg viewBox="0 0 24 24"><path d="M1 2 L3 4"/></svg>').kind, 'unknown');
  const raw = '<a href="/preuve.pdf.ots">' + icons.render('file-pdf') + 'Attestation</a>';
  const d = parseHTML(migrate(raw, 'fixture.html').source).document;
  assert.equal(d.querySelector('svg').dataset.wgIcon, 'format-cert');
  assert.ok(d.querySelector('svg').classList.contains('fmt-light-cert'));
  assert.equal(migrate('a::after{content:"↗"}', 'fixture.css').unknown.length, 1);
  assert.equal(migrate('<style>a::after{content:"↗"}</style>', 'fixture.html').unknown.length, 1);
  for (const name of ['external-link', 'arrow-right', 'check', 'close', 'chevron-down', 'chevron-up', 'star']) {
    const svg = fs.readFileSync(path.join(root, 'assets/icons', name + '.svg'), 'utf8').trim();
    assert.equal(migrateSvg(svg).kind, 'canonical');
  }
});

test('migration : libellés JS et gestionnaires HTML utilisent le vrai setLabel, sans injection', () => {
  const script = 'button.textContent = ready ? "✓ Copié ↗" : "📥 Télécharger";';
  const updated = migrate(script, 'fixture.js');
  assert.deepEqual(updated.parseErrors, []);
  assert.match(updated.source, /WGIcons\.setLabel/);
  const { window } = parseHTML('<html><body><button></button></body></html>');
  const context = vm.createContext({ window, document: window.document, MutationObserver: window.MutationObserver, URLSearchParams, queueMicrotask, console });
  vm.runInContext(fs.readFileSync(path.join(root, 'assets/js/site-icons.js'), 'utf8'), context);
  context.button = window.document.querySelector('button');
  context.ready = true;
  vm.runInContext(updated.source, context);
  assert.equal(context.button.querySelectorAll('svg').length, 2);
  assert.equal(context.button.textContent.trim(), 'Copié');
  const quote = window.document.createElement('blockquote');
  quote.innerHTML = '<a href="/preuve.pdf">📄 Citation ↗</a>';
  window.document.body.appendChild(quote);
  window.WGIcons.setLabel(quote.querySelector('a'), '📄 Citation ↗');
  assert.equal(quote.querySelector('svg'), null);
  assert.equal(quote.textContent, '📄 Citation ↗');
  const untrusted = '<img src=x onerror=alert(1)> ✓';
  assert.equal(window.WGIcons.setLabel(context.button, untrusted), untrusted);
  assert.equal(context.button.querySelector('img'), null);
  assert.ok(context.button.textContent.includes('<img src=x onerror=alert(1)>'));
  const fallback = { window: {}, button: {}, ready: false };
  vm.runInNewContext(updated.source, fallback);
  assert.equal(fallback.button.textContent, '📥 Télécharger');
  const html = '<button onclick=\'this.textContent = "✓ Copié"\'>Copier</button>';
  const migrated = migrate(html, 'fixture.html').source;
  const handler = parseHTML(migrated).document.querySelector('button').getAttribute('onclick');
  assert.match(handler, /WGIcons\.setLabel/);
  context.button.textContent = 'Copier';
  vm.runInContext('(function(){' + handler + '}).call(button)', context);
  assert.equal(context.button.querySelector('svg').dataset.wgIcon, 'check');
  assert.equal(migrate(migrated, 'fixture.html').source, migrated);
  const encodedSVG = icons.render('check').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/"/g, '&quot;');
  assert.equal(migrateSvg(encodedSVG).kind, 'canonical');
  const innerHTML = migrate('button.innerHTML = ready ? "✓ Copié" : "📥 Exporter";', 'fixture.js').source;
  context.ready = false;
  vm.runInContext(innerHTML, context);
  assert.equal(context.button.querySelector('svg').dataset.wgIcon, 'download');
});

test('audit intégral first-party : plus de SVG/glyphe UI à migrer dans le périmètre', () => {
  assert.ok(sources().includes('assets/js/security-guard.js'));
  assert.ok(sources().includes('style.css'));
  const report = run();
  assert.equal(report.changes, 0);
  assert.deepEqual(report.unknown, []);
  assert.deepEqual(report.parseErrors, []);
  // Deux erreurs de syntaxe antérieures sont conservées et reconnues par empreinte exacte.
  assert.deepEqual(report.knownScriptErrors.map(e => e.file), ['en/live.html', 'es/live.html']);
  assert.deepEqual(report.knownHandlerErrors.map(e => e.file), ['wmail.html']);
});


test('expérience cosmique : les sept pictogrammes React emploient les géométries communes', () => {
  const source = fs.readFileSync(path.join(root, 'cosmic-space-background/src/components/UiIcon.tsx'), 'utf8');
  const shapes = Array.from(source.matchAll(/"([a-z-]+)": <>(.*?)<\/>/g));
  assert.equal(shapes.length, 7);
  for (const [, name, shape] of shapes) {
    const svg = icons.render(name);
    assert.equal(shape, svg.slice(svg.indexOf('>') + 1, svg.lastIndexOf('</svg>')));
  }
  const dock = fs.readFileSync(path.join(root, 'cosmic-space-background/src/components/ControlsDock.tsx'), 'utf8');
  assert.ok(!dock.includes('lucide-react'));
  assert.equal((dock.match(/<UiIcon /g) || []).length, 7);
});
