const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const archiveWorkerUrl = pathToFileURL(path.resolve(__dirname, '..', 'workers', 'archive-probatoire.js')).href;
const groqWorkerUrl = pathToFileURL(path.resolve(__dirname, '..', 'workers', 'groq-chat.js')).href;

test('archive-probatoire : /repair exige POST et refuse sans REPAIR_SECRET valide (fail-closed)', async () => {
  const mod = await import(archiveWorkerUrl);
  const worker = mod.default;

  // 1. GET /repair refusé (405) pour empêcher le passage de secrets dans l'URL
  const getRes = await worker.fetch(new Request('https://archive.example/repair', { method: 'GET' }), { REPAIR_SECRET: 's3cr3t' });
  assert.equal(getRes.status, 405);

  // 2. POST /repair sans REPAIR_SECRET configuré -> 401 fail-closed
  const noEnvRes = await worker.fetch(new Request('https://archive.example/repair', {
    method: 'POST',
    headers: { 'X-Repair-Token': 's3cr3t' }
  }), {});
  assert.equal(noEnvRes.status, 401);

  // 3. POST /repair avec mauvais jeton -> 401
  const badTokenRes = await worker.fetch(new Request('https://archive.example/repair', {
    method: 'POST',
    headers: { 'X-Repair-Token': 'mauvais-jeton' }
  }), { REPAIR_SECRET: 's3cr3t' });
  assert.equal(badTokenRes.status, 401);
});

test('archive-probatoire : extractBareEmail et email() bloquent l’usurpation d’adresse et de déclencheur', async () => {
  const mod = await import(archiveWorkerUrl);
  const { extractBareEmail, timingSafeEqualStr } = mod;

  assert.equal(extractBareEmail('William <guindonwilliam2@gmail.com>'), 'guindonwilliam2@gmail.com');
  // Une sous-chaîne trompeuse ne correspond plus à guindonwilliam2@gmail.com
  assert.notEqual(extractBareEmail('attacker+guindonwilliam2@gmail.com@evil.example'), 'guindonwilliam2@gmail.com');
  assert.equal(timingSafeEqualStr('jeton-valide', 'jeton-valide'), true);
  assert.equal(timingSafeEqualStr('jeton-valide', 'jeton-invalide'), false);
  assert.equal(timingSafeEqualStr('', ''), false);

  // Vérifie qu'un courriel usurpé tentant REPARER-ARCHIVES sans DKIM/SPF ni secret est rejeté sans transfert ni archivage
  let forwarded = false;
  const fakeMessage = {
    from: 'attacker+guindonwilliam2@gmail.com@evil.example',
    to: 'archive@williamguindon.me',
    raw: 'Subject: REPARER-ARCHIVES\r\n\r\nCorps',
    headers: new Headers({
      subject: 'REPARER-ARCHIVES',
      'authentication-results': 'mx.cloudflare.net; spf=fail; dkim=none'
    }),
    async forward() {
      forwarded = true;
    }
  };
  await mod.default.email(fakeMessage, { REPAIR_SECRET: 'secret-attendu' }, { waitUntil() {} });
  assert.equal(forwarded, false);
});

test('archive-probatoire : generateProbatoryCertificate échappe intégralement les en-têtes HTML', async () => {
  const { generateProbatoryCertificate } = await import(archiveWorkerUrl);
  const html = generateProbatoryCertificate(
    {
      subject: '<script>alert("xss")</script>',
      from: '"Attacker" <img src=x onerror=alert(1)>@evil.example',
      to: '<svg onload=alert(2)>',
      dateHeader: '"><script>evil()</script>',
      receivedAt: '2026-12-03T00:00:00Z',
      messageId: '<id"><img src=x onerror=alert(3)>>',
      sha256: 'abc<script>',
      sha512: 'def',
      rawSizeBytes: '123'
    },
    'archives/2026/12/test',
    [{ filename: 'piece"><script>alert(4)</script>.pdf' }]
  );

  assert.equal(html.includes('<script>'), false);
  assert.equal(html.includes('<img src=x'), false);
  assert.equal(html.includes('<svg onload'), false);
  assert.ok(html.includes('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'));
});

test('route IA historique : HTTP 410 pour toute requête, sans aucun appel réseau', async () => {
  const worker = (await import(groqWorkerUrl)).default;
  const originalFetch = global.fetch;
  let calls = 0;
  global.fetch = async () => { calls++; throw new Error('Aucun réseau ne doit être utilisé'); };
  try {
    for (const method of ['GET', 'POST', 'OPTIONS']) {
      const response = await worker.fetch(new Request('https://williamguindon.me/api/groq-chat', { method }));
      assert.equal(response.status, 410);
      assert.equal(response.headers.get('Cache-Control'), 'no-store');
    }
    assert.equal(calls, 0);
  } finally { global.fetch = originalFetch; }
});
