const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const SCRIPT = path.join(__dirname, 'push-to-main.sh');

function git(cwd, ...args) {
  return execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.org',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.org',
    },
  });
}

test('push-to-main.sh : réessaie après un push concurrent et conserve les deux commits', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'push-to-main-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const remote = path.join(tmp, 'remote.git');
  const other = path.join(tmp, 'other');
  const worker = path.join(tmp, 'worker');

  git(tmp, 'init', '--bare', remote);
  git(tmp, 'clone', remote, other);
  git(other, 'checkout', '-b', 'main');
  fs.writeFileSync(path.join(other, 'a.txt'), 'a\n');
  git(other, 'add', 'a.txt');
  git(other, 'commit', '-m', 'initial');
  git(other, 'push', '-u', 'origin', 'main');

  // Clone superficiel, comme actions/checkout@v4 par défaut.
  git(tmp, 'clone', '--depth', '1', '--branch', 'main', `file://${remote}`, worker);
  git(worker, 'config', 'user.name', 'Test');
  git(worker, 'config', 'user.email', 'test@example.org');

  // Le workflow concurrent pousse un commit avant notre push.
  fs.writeFileSync(path.join(other, 'b.txt'), 'b\n');
  git(other, 'add', 'b.txt');
  git(other, 'commit', '-m', 'concurrent');
  git(other, 'push', 'origin', 'main');

  // Notre commit local, basé sur l'ancien sommet.
  fs.writeFileSync(path.join(worker, 'c.txt'), 'c\n');
  git(worker, 'add', 'c.txt');
  git(worker, 'commit', '-m', 'local');

  const out = execFileSync('bash', [SCRIPT, 'main', '3'], { cwd: worker, encoding: 'utf8' });
  assert.match(out, /Push réussi/);

  const log = git(remote, 'log', '--oneline', '--format=%s', 'main').trim().split('\n');
  assert.ok(log.includes('local'));
  assert.ok(log.includes('concurrent'));
  assert.equal(log[0], 'local');
});

test('push-to-main.sh : échoue quand le push reste rejeté', (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'push-to-main-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const remote = path.join(tmp, 'remote.git');
  const other = path.join(tmp, 'other');
  const worker = path.join(tmp, 'worker');

  git(tmp, 'init', '--bare', remote);
  git(tmp, 'clone', remote, other);
  git(other, 'checkout', '-b', 'main');
  fs.writeFileSync(path.join(other, 'a.txt'), 'a\n');
  git(other, 'add', 'a.txt');
  git(other, 'commit', '-m', 'initial');
  git(other, 'push', '-u', 'origin', 'main');

  git(tmp, 'clone', '--depth', '1', '--branch', 'main', `file://${remote}`, worker);
  git(worker, 'config', 'user.name', 'Test');
  git(worker, 'config', 'user.email', 'test@example.org');
  fs.writeFileSync(path.join(worker, 'c.txt'), 'c\n');
  git(worker, 'add', 'c.txt');
  git(worker, 'commit', '-m', 'local');

  // Une branche distante détournée rend le push non-fast-forward impossible à rebaser.
  git(other, 'checkout', '--orphan', 'force');
  fs.writeFileSync(path.join(other, 'd.txt'), 'd\n');
  git(other, 'add', 'd.txt');
  git(other, 'commit', '-m', 'divergent');
  git(other, 'push', '--force', 'origin', 'force:main');

  assert.throws(
    () => execFileSync('bash', [SCRIPT, 'main', '1'], { cwd: worker, encoding: 'utf8', stdio: 'pipe' }),
    (err) => err.status !== 0,
  );
});
