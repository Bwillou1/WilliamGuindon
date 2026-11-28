#!/usr/bin/env node
/**
 * scripts/blossom-sync.js
 * 
 * Gestionnaire et synchroniseur Blossom (BUD-01 / BUD-02 / BUD-04) & Nostr Bunker (NIP-46)
 * pour le Dossier Journalistes de William Guindon (SEM-26-003).
 * 
 * Fonctions :
 * 1. Calcul et mise à jour des empreintes SHA-256 de toutes les pièces probatoires (data/dossier-blossom-manifest.json).
 * 2. Vérification de réplication sur les serveurs Blossom publics (cdn.nostr.build, nostr.download, blossom.primal.net).
 * 3. Support de signature à distance via Nostr Bunker (NIP-46) pour autoriser le téléversement (kind 24242).
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DOCS_DIR = path.join(__dirname, '..', 'assets', 'docs');
const MANIFEST_PATH = path.join(__dirname, '..', 'data', 'dossier-blossom-manifest.json');

const DEFAULT_BLOSSOM_SERVERS = [
  'https://cdn.nostr.build',
  'https://nostr.download',
  'https://blossom.primal.net',
  'https://media.nostr.band'
];

const DEFAULT_BUNKER_URI = 'bunker://98b22568aef6c0c8364611d99dc74c4a5d7596e991bab01a327d6bf7872647c9?relay=wss%3A%2F%2Fauth.njump.me';

function scanDocs(dir, baseDir = dir) {
  let entries = {};
  const items = fs.readdirSync(dir);
  for (const item of items) {
    if (item.startsWith('.') || item.endsWith('.torrent') || item.endsWith('.xml')) continue;
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      Object.assign(entries, scanDocs(fullPath, baseDir));
    } else if (stat.isFile()) {
      const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      const fileBuffer = fs.readFileSync(fullPath);
      const sha256 = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      const ext = path.extname(item).toLowerCase().replace(/^\./, '');
      entries[relPath] = {
        filename: item,
        size: stat.size,
        sha256: sha256,
        ext: ext
      };
    }
  }
  return entries;
}

function updateManifest() {
  console.log('🔍 Analyse des documents dans assets/docs/...');
  const manifest = scanDocs(DOCS_DIR);
  const count = Object.keys(manifest).length;
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`✅ Manifeste Blossom actualisé avec succès : ${count} pièces indexées dans data/dossier-blossom-manifest.json`);
  return manifest;
}

async function verifyServers(manifest, serverUrl = DEFAULT_BLOSSOM_SERVERS[0]) {
  console.log(`🌐 Vérification de l'état des blobs sur ${serverUrl}...`);
  const keys = Object.keys(manifest);
  let available = 0;
  for (const k of keys.slice(0, 10)) {
    const entry = manifest[k];
    const checkUrl = `${serverUrl}/${entry.sha256}.${entry.ext}`;
    try {
      const res = await fetch(checkUrl, { method: 'HEAD' });
      if (res.ok) {
        console.log(`✔ [Présent] ${entry.filename} (${res.status})`);
        available++;
      } else {
        console.log(`⚪ [Non répliqué] ${entry.filename} (HTTP ${res.status})`);
      }
    } catch (e) {
      console.log(`❌ [Erreur] ${entry.filename} : ${e.message}`);
    }
  }
  console.log(`📊 Échantillon : ${available}/10 blobs trouvés sur ${serverUrl}`);
}

async function main() {
  const args = process.argv.slice(2);
  const manifest = updateManifest();

  if (args.includes('--verify')) {
    const server = args[args.indexOf('--verify') + 1] || DEFAULT_BLOSSOM_SERVERS[0];
    await verifyServers(manifest, server);
  }
}

if (require.main === module) {
  main().catch(err => {
    console.error('Erreur fatale :', err);
    process.exit(1);
  });
}

module.exports = {
  updateManifest,
  DEFAULT_BLOSSOM_SERVERS,
  DEFAULT_BUNKER_URI
};
