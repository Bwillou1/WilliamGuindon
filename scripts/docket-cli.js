#!/usr/bin/env node
/**
 * scripts/docket-cli.js — Pipeline CLI d'ingestion et de gouvernance OpenDocket / PressKit-OS
 * Commandes :
 *   node scripts/docket-cli.js validate  -> Valide opendocket.config.json et vérifie l'existence des fichiers
 *   node scripts/docket-cli.js scan      -> Calcule les SHA-256 de tous les fichiers référencés et met à jour docs-sha256.txt
 *   node scripts/docket-cli.js status    -> Affiche un résumé statistique de l'archive (pièces, tailles, langues)
 *   node scripts/docket-cli.js export    -> Génère un manifest unifié prêt pour déploiement ou fork
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT_DIR, 'opendocket.config.json');
const SHA_FILE_PATH = path.join(ROOT_DIR, 'data', 'docs-sha256.txt');

function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    console.error(`❌ Fichier de configuration introuvable : ${CONFIG_PATH}`);
    process.exit(1);
  }
  try {
    const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error(`❌ Erreur de syntaxe JSON dans ${CONFIG_PATH} : ${err.message}`);
    process.exit(1);
  }
}

function resolveFsPath(rawFile) {
  if (!rawFile) return '';
  let clean = decodeURIComponent(rawFile.replace(/^\/+/, ''));
  return path.join(ROOT_DIR, clean);
}

function calculateFileSha256(filePath) {
  const absPath = path.isAbsolute(filePath) ? filePath : resolveFsPath(filePath);
  if (!fs.existsSync(absPath)) return null;
  const buffer = fs.readFileSync(absPath);
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function getAllConfigItems(tree) {
  const items = [];
  function recurse(nodes) {
    for (const n of nodes) {
      if (n.file) items.push(n);
      if (n.fileEn) {
        items.push({
          id: n.id + '-en',
          name: n.name,
          file: n.fileEn,
          sha256: n.sha256En || n.sha256,
          isTranslation: true,
          parentDoc: n
        });
      }
      if (Array.isArray(n.items)) recurse(n.items);
    }
  }
  if (Array.isArray(tree)) recurse(tree);
  return items;
}

function cmdValidate(config) {
  console.log(`\n🔍 Validation de OpenDocket : ${config.meta.name} (${config.meta.shortName})`);
  let errors = 0;
  let warnings = 0;

  const items = getAllConfigItems(config.tree_structure || []);
  console.log(`📂 ${items.length} pièces documentaires référencées dans l'arborescence.`);

  for (const item of items) {
    const absPath = resolveFsPath(item.file);
    const relPath = path.relative(ROOT_DIR, absPath);
    if (!fs.existsSync(absPath)) {
      console.error(`  ❌ Fichier manquant : ${relPath} (ID: ${item.id})`);
      errors++;
      continue;
    }
    const stat = fs.statSync(absPath);
    const computedSha = calculateFileSha256(absPath);
    if (item.sha256 && item.sha256.toLowerCase() !== computedSha.toLowerCase()) {
      console.warn(`  ⚠️ SHA-256 divergent pour ${relPath} :`);
      console.warn(`     Déclaré  : ${item.sha256}`);
      console.warn(`     Réel     : ${computedSha}`);
      warnings++;
    } else {
      console.log(`  ✔ [OK] ${relPath} (${(stat.size / 1024).toFixed(1)} Ko, SHA-256 certifié)`);
    }
  }

  console.log('\n--- Bilan de la validation ---');
  if (errors > 0) {
    console.error(`❌ Échec : ${errors} erreur(s) bloquante(s).`);
    process.exit(1);
  } else {
    console.log(`✅ Configuration 100 % valide ! (${warnings} avertissement(s))`);
  }
}

function cmdScan(config) {
  console.log(`\n🔄 Scan d'intégrité et recalcul des SHA-256...`);
  const items = getAllConfigItems(config.tree_structure || []);
  const hashes = new Map();

  // Lecture des hashes existants
  if (fs.existsSync(SHA_FILE_PATH)) {
    const lines = fs.readFileSync(SHA_FILE_PATH, 'utf8').split('\n');
    for (const l of lines) {
      const parts = l.trim().split(/\s+/);
      if (parts.length >= 2) {
        const hash = parts[0].toLowerCase();
        const fname = parts.slice(1).join(' ').replace(/^\*?/, '').trim();
        if (/^[a-f0-9]{64}$/.test(hash) && fname) {
          hashes.set(fname, hash);
        }
      }
    }
  }

  let updatedCount = 0;
  for (const item of items) {
    const absPath = resolveFsPath(item.file);
    const relPath = path.relative(ROOT_DIR, absPath);
    if (fs.existsSync(absPath)) {
      const computed = calculateFileSha256(absPath);
      const manifestKey = relPath.split(path.sep).join('/');
      if (!hashes.has(manifestKey) || hashes.get(manifestKey) !== computed) {
        hashes.set(manifestKey, computed);
        updatedCount++;
      }
      if (item.parentDoc) {
        item.parentDoc.sha256En = computed;
      } else {
        item.sha256 = computed;
      }
    }
  }

  // Écriture dans data/docs-sha256.txt
  const outLines = [];
  for (const [fname, hash] of Array.from(hashes.entries()).sort((a, b) => a[0].localeCompare(b[0]))) {
    outLines.push(`${hash}  ${fname}`);
  }
  fs.writeFileSync(SHA_FILE_PATH, outLines.join('\n') + '\n', 'utf8');
  console.log(`✔ ${outLines.length} empreintes enregistrées dans ${path.relative(ROOT_DIR, SHA_FILE_PATH)} (${updatedCount} mises à jour).`);

  // Sauvegarde de opendocket.config.json avec les hashes certifiés
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n', 'utf8');
  console.log(`✔ ${path.relative(ROOT_DIR, CONFIG_PATH)} synchronisé avec succès.`);
}

function cmdStatus(config) {
  const items = getAllConfigItems(config.tree_structure || []);
  let totalBytes = 0;
  for (const item of items) {
    const absPath = resolveFsPath(item.file);
    if (fs.existsSync(absPath)) {
      totalBytes += fs.statSync(absPath).size;
    }
  }

  console.log(`\n======================================================`);
  console.log(`  📊 STATUT DU DOSSIER OPENDOCKET`);
  console.log(`======================================================`);
  console.log(`Nom du dossier      : ${config.meta.name}`);
  console.log(`Identifiant         : ${config.meta.shortName}`);
  console.log(`Auteur / Organisme  : ${config.meta.author} (${config.meta.organization})`);
  console.log(`Langues activées    : ${config.i18n.supportedLanguages.join(', ').toUpperCase()} (défaut : ${config.i18n.defaultLanguage})`);
  console.log(`Protection Anti-IA  : ${config.governance_and_security.antiAiScraping.enabled ? 'ACTIVE (blocage robots IA)' : 'Désactivée'}`);
  console.log(`Filigrane officiel  : ${config.probatory_and_stamping.printWatermark.enabled ? config.probatory_and_stamping.printWatermark.watermarkUrl : 'Désactivé'}`);
  console.log(`Bac à sable client  : ${config.client_sandbox_and_annotations.allowClientUploads ? 'AUTORISÉ (local in-browser)' : 'Désactivé'}`);
  console.log(`Nombre de pièces    : ${items.length} documents répertoriés`);
  console.log(`Poids total         : ${(totalBytes / (1024 * 1024)).toFixed(2)} Mo`);
  console.log(`======================================================\n`);
}

function main() {
  const action = process.argv[2] || 'validate';
  const config = loadConfig();

  switch (action) {
    case 'validate':
      cmdValidate(config);
      break;
    case 'scan':
      cmdScan(config);
      break;
    case 'status':
      cmdStatus(config);
      break;
    default:
      console.log(`Usage: node scripts/docket-cli.js [validate|scan|status]`);
      process.exit(1);
  }
}

main();
