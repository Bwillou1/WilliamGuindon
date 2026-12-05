#!/usr/bin/env node
/**
 * scripts/index-vectorize.mjs
 * Génère un fichier NDJSON d'embeddings (@cf/baai/bge-m3 via Workers AI) ou
 * indexe directement les pages de api/v1/corpus.json et les PDFs transcrits
 * de data/ai-documents/manifest.json dans Cloudflare Vectorize (`sem26003-index`).
 *
 * Usage :
 *   CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=... node scripts/index-vectorize.mjs
 *   (ou `node scripts/index-vectorize.mjs --dry-run` pour vérifier le découpage)
 */

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const INDEX_NAME = "sem26003-index";
const EMBED_MODEL = "@cf/baai/bge-m3";
const DRY_RUN = process.argv.includes("--dry-run");

function chunkText(text, maxChars = 1400, overlap = 180) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const chunks = [];
  let start = 0;
  while (start < clean.length) {
    const end = Math.min(clean.length, start + maxChars);
    chunks.push(clean.slice(start, end));
    if (end >= clean.length) break;
    start = Math.max(0, end - overlap);
  }
  return chunks;
}

function collectDocuments() {
  const records = [];

  const corpusPath = path.join(ROOT, "api/v1/corpus.json");
  if (fs.existsSync(corpusPath)) {
    const corpus = JSON.parse(fs.readFileSync(corpusPath, "utf8"));
    for (const pg of corpus.site_pages || []) {
      const chunks = chunkText(pg.full_text || pg.description || "");
      chunks.forEach((txt, idx) => {
        records.push({
          id: `site:${pg.id}:${idx}`,
          text: `${pg.title || ""} — ${txt}`,
          metadata: {
            source: "site",
            title: String(pg.title || "").slice(0, 180),
            url: String(pg.url || ""),
            category: String(pg.category || ""),
            snippet: txt.slice(0, 320)
          }
        });
      });
    }
  }

  const manifestPath = path.join(ROOT, "data/ai-documents/manifest.json");
  if (fs.existsSync(manifestPath)) {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    for (const doc of manifest.documents || []) {
      const docJsonPath = path.join(ROOT, doc.path.replace(/^\//, ""));
      if (!fs.existsSync(docJsonPath)) continue;
      const payload = JSON.parse(fs.readFileSync(docJsonPath, "utf8"));
      for (const pg of payload.pages || []) {
        const chunks = chunkText(pg.text || "");
        chunks.forEach((txt, idx) => {
          records.push({
            id: `pdf:${payload.id}:p${pg.page}:${idx}`,
            text: `${payload.title || payload.id} (p.${pg.page}) — ${txt}`,
            metadata: {
              source: "pdf",
              document_id: String(payload.id),
              title: String(payload.title || "").slice(0, 180),
              page: Number(pg.page),
              sha256: String(payload.sha256 || ""),
              url: `https://williamguindon.me${payload.pdf}#page=${pg.page}`,
              snippet: txt.slice(0, 320)
            }
          });
        });
      }
    }
  }

  return records;
}

async function embedBatch(accountId, apiToken, texts) {
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${EMBED_MODEL}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text: texts })
    }
  );
  if (!res.ok) throw new Error(`Workers AI HTTP ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.result && Array.isArray(data.result.data) ? data.result.data : [];
}

async function upsertVectorize(accountId, apiToken, vectors) {
  const ndjson = vectors.map(v => JSON.stringify(v)).join("\n");
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/vectorize/v2/indexes/${INDEX_NAME}/upsert`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/x-ndjson"
      },
      body: ndjson
    }
  );
  if (!res.ok) throw new Error(`Vectorize HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

async function main() {
  const records = collectDocuments();
  console.log(`Collected ${records.length} chunks from corpus.json + ai-documents.`);
  if (DRY_RUN) {
    console.log("Dry-run complete. Sample record:", JSON.stringify(records[0], null, 2));
    return;
  }
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !apiToken) {
    console.error("Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN to run live indexing (or pass --dry-run).");
    process.exit(1);
  }
  const batchSize = 10;
  const startArg = process.argv.find(a => a.startsWith("--start="));
  const startIdx = startArg ? Math.max(0, Number(startArg.split("=")[1]) || 0) : 0;
  for (let i = startIdx; i < records.length; i += batchSize) {
    const batch = records.slice(i, i + batchSize);
    let lastErr;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const embeddings = await embedBatch(accountId, apiToken, batch.map(b => b.text));
        const vectors = batch.map((b, idx) => ({
          id: b.id,
          values: embeddings[idx],
          metadata: b.metadata
        }));
        await upsertVectorize(accountId, apiToken, vectors);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        console.warn(`Retry ${attempt}/3 at offset ${i}: ${err.message}`);
        await new Promise(r => setTimeout(r, 2000 * attempt));
      }
    }
    if (lastErr) throw lastErr;
    console.log(`Upserted ${Math.min(i + batchSize, records.length)}/${records.length}`);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
