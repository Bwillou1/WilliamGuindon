const test = require('node:test');
const path = require('node:path');
const { parseHTML } = require('linkedom');
const root = path.resolve(__dirname, '..');
const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const code = fs.readFileSync(path.join(root, 'assets/js/site-icons.js'), 'utf8');
function mount(html) {
  const { window } = parseHTML(html);
  const context = vm.createContext({ window, document: window.document, MutationObserver: window.MutationObserver,
    URLSearchParams, queueMicrotask, console });
  vm.runInContext(code, context);
  window.document.dispatchEvent(new window.Event('DOMContentLoaded'));
  return window;
}
const tick = () => new Promise(resolve => setImmediate(resolve));
test('DOM : icônes statiques et dynamiques, actions préservées, dossier trilingue', async () => {
  const window = mount('<html><head></head><body><a id="pdf" href="/preuve.pdf">Preuve</a><a id="nav" href="index.html">Accueil</a><div class="drive-item" data-fullpath="carte.geojson"><span></span><a>Carte</a></div><div class="folder-chevron">▶</div></body></html>');
  const d = window.document;
  assert.equal(d.querySelector('#pdf svg').getAttribute('data-wg-icon'), 'format-pdf');
  assert.equal(d.querySelector('#nav svg'), null);
  const row = d.querySelector('.drive-item');
  assert.equal(row.querySelector('svg').getAttribute('data-wg-icon'), 'format-sig');
  assert.equal(d.querySelector('.folder-chevron svg').getAttribute('data-wg-icon'), 'chevron-right');
  row.setAttribute('data-fullpath', 'preuve.pdf.ots');
  await tick();
  assert.equal(row.querySelector('svg').getAttribute('data-wg-icon'), 'format-cert');
  row.innerHTML = '<span>' + window.WGIcons.render('file-pdf') + '</span><a>Autre catégorie</a>';
  await tick();
  assert.equal(row.querySelector('svg').getAttribute('data-wg-icon'), 'format-cert');
  row.querySelector('span').innerHTML = window.WGIcons.render('file-pdf');
  await tick();
  assert.equal(row.querySelector('svg').getAttribute('data-wg-icon'), 'format-cert');
  const external = d.createElement('div');
  external.className = 'drive-item';
  external.setAttribute('data-external-url', 'https://example.org/rapport');
  external.innerHTML = window.WGIcons.render('file-pdf');
  d.body.appendChild(external);
  await tick();
  assert.equal(external.querySelector('svg').getAttribute('data-wg-icon'), 'external-link');
  const action = d.createElement('a');
  action.href = '/preuve.pdf';
  action.innerHTML = window.WGIcons.render('download') + 'Télécharger';
  d.body.appendChild(action);
  await tick();
  assert.equal(action.querySelector('svg').getAttribute('data-wg-icon'), 'download');
  assert.equal(action.querySelectorAll('svg').length, 1);
  const legacy = d.createElement('button');
  legacy.textContent = '📥 Exporter';
  d.body.appendChild(legacy);
  await tick();
  assert.equal(legacy.querySelector('svg').getAttribute('data-wg-icon'), 'download');
  assert.equal(legacy.textContent.trim(), 'Exporter');
  legacy.textContent = '📄 Voir source brute';
  await tick();
  assert.equal(legacy.querySelector('svg').getAttribute('data-wg-icon'), 'file-text');
  assert.equal(legacy.querySelectorAll('svg').length, 1);
  const article = d.createElement('p');
  article.textContent = '📄 Citation documentaire à conserver';
  d.body.appendChild(article);
  await tick();
  assert.equal(article.textContent, '📄 Citation documentaire à conserver');
  assert.equal(article.querySelector('svg'), null);
  d.querySelector('#pdf').setAttribute('href', '/image.svg');
  await tick();
  assert.equal(d.querySelector('#pdf svg').getAttribute('data-wg-icon'), 'format-svg');
  for (const prefix of ['', 'en/', 'es/']) {
    const source = fs.readFileSync(path.join(root, prefix, 'dossier-journalistes.html'), 'utf8');
    const originalDOM = parseHTML(source).document;
    for (const item of originalDOM.querySelectorAll('.drive-item[data-fullpath]')) {
      assert.equal(item.querySelector('svg').getAttribute('data-wg-icon'), window.WGIcons.resolve(item.getAttribute('data-fullpath')), 'SVG correct même sans JavaScript');
    }
    const w = mount(source);
    const rows = w.document.querySelectorAll('.drive-item[data-fullpath]');
    assert.equal(rows.length, 165);
    for (const item of rows) {
      assert.equal(item.querySelector('svg').getAttribute('data-wg-icon'), w.WGIcons.resolve(item.getAttribute('data-fullpath')));
    }

  }
});
