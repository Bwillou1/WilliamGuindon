const test = require('node:test');
const assert = require('node:assert/strict');

const { parseArgs, calculateDates, updateFileContent } = require('./update-dynamic-dates');

test('parseArgs : dry-run activé par défaut, désactivé uniquement avec --write/--apply', () => {
  assert.equal(parseArgs([]).dryRun, true);
  assert.equal(parseArgs(['--date', '2026-12-25']).dryRun, true);
  assert.equal(parseArgs(['--write']).dryRun, false);
  assert.equal(parseArgs(['--apply']).dryRun, false);
  // --dry-run explicite prime toujours par sécurité
  assert.equal(parseArgs(['--write', '--dry-run']).dryRun, true);
});

test('calculateDates : âge et anniversaire (né le 3 août 2011)', () => {
  // Le 4 août 2026 -> 15 ans.
  const r = calculateDates(new Date('2026-08-04T12:00:00Z'));
  assert.equal(r.age, 15);
  assert.equal(r.isMinor, true);
});

test('calculateDates : année CCE bascule à Noël (1994)', () => {
  const before = calculateDates(new Date('2026-12-24T12:00:00Z'));
  assert.equal(before.cceYears, 2026 - 1994); // 32

  const after = calculateDates(new Date('2026-12-25T12:00:00Z'));
  assert.equal(after.cceYears, 2027 - 1994); // 33 (bascule le 25 déc.)
  assert.equal(after.stablexYears, 2027 - 1983); // 44
});

test('calculateDates : majeur à 18 ans', () => {
  const r = calculateDates(new Date('2030-01-01T12:00:00Z'));
  assert.equal(r.age, 18);
  assert.equal(r.isMinor, false);
});

test('updateFileContent : remplace l’âge courant sans toucher aux faits historiques', () => {
  const html = 'William Guindon (15 ans) a déposé à 14 ans la soumission.';
  const { updated, changesCount } = updateFileContent(html, { age: 16, cceYears: 33, isMinor: true });
  assert.equal(updated, 'William Guindon (16 ans) a déposé à 14 ans la soumission.');
  assert.ok(changesCount >= 1);
});

test('updateFileContent : préserve 1994 et met à jour « premier mineur en N ans »', () => {
  const html = 'Accord CCE depuis 1994. Premier mineur en 32 ans.';
  const { updated } = updateFileContent(html, { age: 16, cceYears: 33, isMinor: true });
  assert.ok(updated.includes('1994'), 'la mention historique 1994 doit être préservée');
  assert.ok(updated.includes('premier mineur en 33 ans'), 'l’année CCE doit être mise à jour');
});
