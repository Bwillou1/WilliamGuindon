'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const ROOT_DIR = path.resolve(__dirname, '..');

function sha256(content) {
  return crypto.createHash('sha256').update(content).digest('hex');
}

test('scan conserve les chemins complets attendus par le vérificateur SHA-256', (t) => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'docket-cli-'));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));

  fs.mkdirSync(path.join(fixture, 'scripts'), { recursive: true });
  fs.mkdirSync(path.join(fixture, 'data'), { recursive: true });
  const cliPath = path.join(fixture, 'scripts', 'docket-cli.js');
  const checkerPath = path.join(fixture, 'scripts', 'verify-docs-sha256.sh');
  fs.copyFileSync(path.join(ROOT_DIR, 'scripts', 'docket-cli.js'), cliPath);
  fs.copyFileSync(path.join(ROOT_DIR, 'scripts', 'verify-docs-sha256.sh'), checkerPath);

  const documents = [
    {
      configPath: 'assets/docs/dossier%20A/preuve%20%281%29.pdf',
      relativePath: 'assets/docs/dossier A/preuve (1).pdf',
      content: 'première pièce'
    },
    {
      configPath: 'assets/docs/dossier B/preuve (1).pdf',
      relativePath: 'assets/docs/dossier B/preuve (1).pdf',
      content: 'deuxième pièce'
    }
  ];

  for (const document of documents) {
    const absolutePath = path.join(fixture, document.relativePath);
    fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
    fs.writeFileSync(absolutePath, document.content);
  }

  const config = {
    tree_structure: [{
      id: 'dossier-test',
      items: documents.map((document, index) => ({
        id: `piece-${index}`,
        file: document.configPath
      }))
    }]
  };
  fs.writeFileSync(path.join(fixture, 'opendocket.config.json'), JSON.stringify(config));

  const expectedManifest = documents
    .slice()
    .sort((a, b) => a.relativePath.localeCompare(b.relativePath))
    .map((document) => `${sha256(document.content)}  ${document.relativePath}`)
    .join('\n') + '\n';

  execFileSync(process.execPath, [cliPath, 'scan'], { cwd: fixture, stdio: 'pipe' });
  const manifestPath = path.join(fixture, 'data', 'docs-sha256.txt');
  assert.equal(fs.readFileSync(manifestPath, 'utf8'), expectedManifest);

  const check = spawnSync('bash', [checkerPath, '--check'], { cwd: fixture, encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr);
  assert.match(check.stdout, /SHA-256 OK : 2\/2 pièces PDF vérifiées/);

  execFileSync(process.execPath, [cliPath, 'scan'], { cwd: fixture, stdio: 'pipe' });
  assert.equal(fs.readFileSync(manifestPath, 'utf8'), expectedManifest);
});
