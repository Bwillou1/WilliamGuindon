#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ml_dsa65 } from '../workers/node_modules/@noble/post-quantum/ml-dsa.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DOCS_DIR = path.join(ROOT, 'assets', 'docs');
const SHA256_LIST = path.join(ROOT, 'data', 'docs-sha256.txt');
const MANIFEST_OUT = path.join(ROOT, 'data', 'pqc-manifest.json');
const PUBKEY_OUT = path.join(ROOT, '.well-known', 'pqc-public-key.json');
const KEY_DIR = path.join(os.homedir(), '.config', 'williamguindon');
const SECRET_KEY_FILE = path.join(KEY_DIR, 'pqc-ml-dsa-65.secret.json');

function hashFile(filePath) {
  const buf = fs.readFileSync(filePath);
  return {
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    sha512: crypto.createHash('sha512').update(buf).digest('hex'),
    sha3_512: crypto.createHash('sha3-512').update(buf).digest('hex')
  };
}

function loadOrCreateKeypair(allowInit) {
  if (fs.existsSync(SECRET_KEY_FILE)) {
    const raw = JSON.parse(fs.readFileSync(SECRET_KEY_FILE, 'utf8'));
    const secretKey = Buffer.from(raw.secret_key_b64, 'base64');
    const publicKey = Buffer.from(raw.public_key_b64, 'base64');
    return { secretKey, publicKey };
  }
  if (!allowInit) {
    throw new Error(`Clé secrète introuvable (${SECRET_KEY_FILE}). Relancez avec --init-key pour la générer hors dépôt.`);
  }
  const seed = crypto.randomBytes(32);
  const { secretKey, publicKey } = ml_dsa65.keygen(seed);
  fs.mkdirSync(KEY_DIR, { recursive: true, mode: 0o700 });
  fs.writeFileSync(
    SECRET_KEY_FILE,
    JSON.stringify({
      algorithm: 'ML-DSA-65',
      standard: 'NIST FIPS 204',
      created_at: new Date().toISOString(),
      public_key_b64: Buffer.from(publicKey).toString('base64'),
      secret_key_b64: Buffer.from(secretKey).toString('base64')
    }, null, 2) + '\n',
    { mode: 0o600 }
  );
  fs.chmodSync(SECRET_KEY_FILE, 0o600);
  console.log(`Clé privée ML-DSA-65 générée hors dépôt : ${SECRET_KEY_FILE} (chmod 600)`);
  return { secretKey, publicKey };
}

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else if (entry.isFile()) {
      out.push(full);
    }
  }
  return out;
}

function collectEntries() {
  const files = walkFiles(DOCS_DIR);
  const entries = files.map(fullPath => {
    const relPath = path.relative(ROOT, fullPath).split(path.sep).join('/');
    const digests = hashFile(fullPath);
    return {
      path: relPath,
      bytes: digests.bytes,
      sha256: digests.sha256,
      sha512: digests.sha512,
      sha3_512: digests.sha3_512
    };
  });
  entries.sort((a, b) => a.path.localeCompare(b.path, 'en'));
  return entries;
}

function signManifest(allowInit) {
  const { secretKey, publicKey } = loadOrCreateKeypair(allowInit);
  const entries = collectEntries();
  const canonicalEntries = JSON.stringify(entries);
  const payloadSha3_512 = crypto.createHash('sha3-512').update(canonicalEntries, 'utf8').digest('hex');
  const messageBytes = Buffer.from(payloadSha3_512, 'utf8');
  const sig = ml_dsa65.sign(messageBytes, secretKey);
  const publicKeyB64 = Buffer.from(publicKey).toString('base64');
  const publicKeySha256 = crypto.createHash('sha256').update(publicKey).digest('hex');
  const generatedAt = new Date().toISOString();

  const manifest = {
    version: '1.0.0',
    standard: 'NIST FIPS 204 (ML-DSA-65) + SHA-256 + SHA-512 + SHA3-512',
    algorithm: 'ML-DSA-65',
    hash_algorithms: ['sha256', 'sha512', 'sha3_512'],
    generated_at: generatedAt,
    total_files: entries.length,
    public_key_b64: publicKeyB64,
    public_key_sha256: publicKeySha256,
    payload_sha3_512: payloadSha3_512,
    signature_ml_dsa_65_b64: Buffer.from(sig).toString('base64'),
    entries
  };

  fs.writeFileSync(MANIFEST_OUT, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  fs.writeFileSync(PUBKEY_OUT, JSON.stringify({
    owner: 'William Guindon',
    domain: 'williamguindon.me',
    standard: 'NIST FIPS 204',
    algorithm: 'ML-DSA-65',
    public_key_b64: publicKeyB64,
    public_key_sha256: publicKeySha256,
    manifest_url: 'https://williamguindon.me/data/pqc-manifest.json',
    updated_at: generatedAt
  }, null, 2) + '\n', 'utf8');

  console.log(`✔ Scellement post-quantique terminé : ${entries.length} fichiers signés (ML-DSA-65 + SHA-256 + SHA-512 + SHA3-512).`);
}

function verifyManifest() {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_OUT, 'utf8'));
  const pubKey = Buffer.from(manifest.public_key_b64, 'base64');
  const sig = Buffer.from(manifest.signature_ml_dsa_65_b64, 'base64');
  const computedPayloadSha3 = crypto.createHash('sha3-512').update(JSON.stringify(manifest.entries), 'utf8').digest('hex');
  if (computedPayloadSha3 !== manifest.payload_sha3_512) {
    throw new Error('Échec intégrité : payload_sha3_512 ne correspond pas aux entrées.');
  }
  const okSig = ml_dsa65.verify(sig, Buffer.from(computedPayloadSha3, 'utf8'), pubKey);
  if (!okSig) {
    throw new Error('Échec cryptographique : signature ML-DSA-65 invalide.');
  }
  for (const entry of manifest.entries) {
    const fullPath = path.join(ROOT, entry.path);
    const digests = hashFile(fullPath);
    if (digests.sha256 !== entry.sha256 || digests.sha512 !== entry.sha512 || digests.sha3_512 !== entry.sha3_512) {
      throw new Error(`Altération détectée sur ${entry.path}`);
    }
  }
  console.log(`✔ Vérification PQC réussie : signature ML-DSA-65 valide + ${manifest.entries.length} fichiers intacts (SHA-256 / SHA-512 / SHA3-512).`);
}

const args = new Set(process.argv.slice(2));
if (args.has('--verify')) {
  verifyManifest();
} else {
  signManifest(args.has('--init-key'));
}
