const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('wmail : échappe les données avant insertion dans le HTML généré', () => {
  // Exécuter la fonction livrée sans lancer la régénération des correspondances.
  const source = fs.readFileSync(path.join(__dirname, 'generate-authentic-wmail.js'), 'utf8');
  const start = source.indexOf('function escapeHtmlText(');
  const end = source.indexOf('// Fonction d\'assainissement', start);
  const context = {};
  vm.runInNewContext(source.slice(start, end), context);
  assert.equal(context.escapeHtmlText('"ECCC" <Cabinet> & MPO'), '&quot;ECCC&quot; &lt;Cabinet&gt; &amp; MPO');
  assert.equal(context.escapeHtmlText("<img src=x onerror='alert(1)'>"), '&lt;img src=x onerror=&#39;alert(1)&#39;&gt;');
});
