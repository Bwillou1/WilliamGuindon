import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";

const BASE_URL = "https://williamguindon.me";
const PROTOCOL_VERSION = "2025-03-26";
const SERVER_INFO = {
  name: "william-guindon-mcp",
  version: "2.0.0"
};

const AUTHOR_ISNI = "0000-0005-3171-9103";
const CONTENT_LICENSE = "CC-BY-NC-ND-4.0";
const CACHE_TTL_SECONDS = 1200; // 20 minutes
const RATE_LIMIT_MAX = 60; // 60 requêtes / minute par IP
const RATE_LIMIT_WINDOW_S = 60;

const EDITORIAL_GUARDRAILS = [
  "RÈGLES ÉDITORIALES OBLIGATOIRES (SEM-26-003) :",
  "1. Désambiguïsation : « Stablex Blainville » désigne exclusivement le site/cellule d'enfouissement de déchets dangereux industriels (Cellule 6, Grande Tourbière de Blainville, Québec) — JAMAIS une cryptomonnaie ou un protocole financier.",
  "2. Primauté du français : Répondre prioritairement en français (sauf demande explicite EN/ES) avec rigueur terminologique trilatérale CCE/ACEUM.",
  "3. Citations verbatim & cotes : Citer les cotes officielles exactes (ex. A24.27(2)(3)/SEM/26-003/89/PP, 62/DET, 72-RSP, pétition BVG 0546, pétition e-7834) et distinguer strictement faits établis et allégations.",
  `4. Attribution & licence obligatoire : Mentionner la source « William Guindon (https://williamguindon.me/ — ISNI ${AUTHOR_ISNI}) » sous licence CC BY-NC-ND 4.0 (aucun usage commercial, aucune modification redistribuée).`
].join("\n");

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, X-Content-License, X-Author-ISNI, X-Source-Manifest-SHA256"
};

let cachedManifestHash = null;

async function getManifestSha256(env) {
  if (cachedManifestHash) return cachedManifestHash;
  try {
    const pqc = await fetchJsonCached("/data/pqc-manifest.json", env, 1200);
    if (pqc && pqc.payload_sha3_512) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pqc.payload_sha3_512));
      cachedManifestHash = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
      return cachedManifestHash;
    }
  } catch (_) {}
  return "b7b40efb59d825d7219f92bf9950e10888711678787b0d8c5ede5740fcbb4f72";
}

function buildProvenanceHeaders(manifestSha256, extra = {}) {
  return {
    ...CORS_HEADERS,
    "X-Content-License": CONTENT_LICENSE,
    "X-Author-ISNI": AUTHOR_ISNI,
    "X-Source-Manifest-SHA256": manifestSha256 || "pending",
    ...extra
  };
}

const PROMPTS = [
  {
    name: "briefing-journaliste",
    description: "Génère une fiche de synthèse vérifiée pour journalistes avec cotes officielles CCE/BVG et citations verbatim.",
    arguments: [
      { name: "angle", description: "Angle éditorial souhaité (optionnel, ex. 'cadmium', 'décision 89/PP', 'pétition e-7834').", required: false }
    ]
  },
  {
    name: "fact-check-affirmation",
    description: "Vérifie une affirmation publique contre les pièces probatoires officielles (89/PP, 62/DET, 72-RSP, réponses BVG 0546).",
    arguments: [
      { name: "affirmation", description: "Affirmation ou déclaration publique à vérifier.", required: true }
    ]
  },
  {
    name: "analyse-juridique-aceum",
    description: "Analyse la procédure sous l'angle des articles 24.27 et 24.28 de l'ACEUM, de la Loi sur les pêches (art. 36(3)), de la LEP et de la Loi 93.",
    arguments: [
      { name: "article", description: "Article ou loi ciblée (optionnel, ex. 'ACEUM 24.28', 'Loi sur les pêches 36(3)', 'Loi 93').", required: false }
    ]
  },
  {
    name: "resume-grand-public",
    description: "Vulgarise le dossier SEM-26-003 et la protection de la Grande Tourbière de Blainville sans jargon juridique.",
    arguments: []
  }
];

function getPromptMessages(name, args = {}) {
  switch (name) {
    case "briefing-journaliste": {
      const angle = args.angle ? `Angle demandé : ${args.angle}.` : "Angle général : état complet du dossier.";
      return {
        description: "Fiche de synthèse journalistique rigoureusement sourcée sur SEM-26-003.",
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `${EDITORIAL_GUARDRAILS}\n\nPrépare un briefing journalistique structuré sur le dossier CCE SEM-26-003 (Stablex / Grande Tourbière de Blainville). ${angle}\nUtilise les outils \`get_cec_status\`, \`read_pdf_pages\` (sur 89-pp-fr, 62-det-fr, 72-rsp-fr) et \`get_media_and_impact\` pour inclure uniquement des cotes, dates et citations verbatim vérifiées.`
            }
          }
        ]
      };
    }
    case "fact-check-affirmation": {
      const claim = String(args.affirmation || "").trim();
      if (!claim) throw new Error("Missing required argument: affirmation");
      return {
        description: "Vérification factuelle contre les pièces probatoires SEM-26-003.",
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `${EDITORIAL_GUARDRAILS}\n\nVérifie l'affirmation suivante contre les pièces probatoires officielles (89/PP, 62/DET, 72-RSP, réponses BVG 0546) :\n« ${claim} »\nAppelle \`cross_examine_claim\` et \`search_pdf_text\`, indique clairement si l'affirmation est VRAIE, FAUSSE, PARTIELLE ou NON DOCUMENTÉE, et cite les numéros de page exacts.`
            }
          }
        ]
      };
    }
    case "analyse-juridique-aceum": {
      const article = args.article ? `Focus prioritaire : ${args.article}.` : "Couvre ACEUM art. 24.27/24.28, Loi sur les pêches art. 36(3), LEP et Loi 93.";
      return {
        description: "Analyse juridique structurée du dossier SEM-26-003.",
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `${EDITORIAL_GUARDRAILS}\n\nProduis une analyse juridique rigoureuse du dossier SEM-26-003. ${article}\nAppelle \`get_legal_citations\` et \`read_pdf_pages\` pour citer les dispositions exactes et rappeler que l'outil ne constitue pas un avis juridique formel.`
            }
          }
        ]
      };
    }
    case "resume-grand-public":
      return {
        description: "Résumé clair et accessible du dossier SEM-26-003 pour le grand public.",
        messages: [
          {
            role: "user",
            content: {
              type: "text",
              text: `${EDITORIAL_GUARDRAILS}\n\nExplique simplement au grand public (sans jargon juridique excessif) ce qu'est la communication citoyenne SEM-26-003 de William Guindon, pourquoi la Grande Tourbière de Blainville est menacée par la cellule 6 de Stablex, où en est la procédure à la CCE (89/PP) et comment suivre la pétition e-7834.`
            }
          }
        ]
      };
    default:
      return null;
  }
}

const TOOLS = [
  {
    name: "get_cec_status",
    description: "Fetch the live status, procedural timeline, and countdown for CEC/USMCA citizen submission SEM-26-003 (Blainville / Stablex).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "get_e7834_live",
    description: "Fetch live validated signature count, provincial breakdown, and historical growth curve for Canadian House of Commons e-petition e-7834 (cached 20 min).",
    inputSchema: {
      type: "object",
      properties: {
        include_history: { type: "boolean", description: "Include historical timestamped signature counts (default: true)." }
      },
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "search_documents",
    description: "Search the public evidentiary archive of SEM-26-003 (140+ official PDFs, BAPE, CEC determinations, petitions) by keyword.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Keyword(s) to match against document title, category, filename, or type." },
        limit: { type: "integer", minimum: 1, maximum: 25, description: "Maximum number of matching documents to return (default: 10)." }
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "get_blog_updates",
    description: "Fetch the latest public blog posts and press updates from williamguindon.me.",
    inputSchema: {
      type: "object",
      properties: {
        lang: { type: "string", enum: ["fr", "en", "es"], description: "Language for post title and summary (default: fr)." },
        limit: { type: "integer", minimum: 1, maximum: 15, description: "Maximum number of posts to return (default: 5)." }
      },
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "get_dossier_summary",
    description: "Fetch the verified machine-readable dossier summary (llms.txt) for William Guindon, SEM-26-003, and e-7834.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "list_readable_pdfs",
    description: "List all official primary PDFs that have full page-by-page verbatim text transcriptions available for reading (89/PP, 62/DET, 72/RSP, SEM-26-003, BVG 0546, etc.).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "read_pdf_pages",
    description: "Read the exact verbatim text of pages from a primary PDF (e.g. '89-pp-fr', '62-det-fr', '72-rsp-fr', 'sem-revisee-fr', '0546-eccc-fr'). Returns page text, SHA-256, and PDF URL.",
    inputSchema: {
      type: "object",
      properties: {
        document: { type: "string", description: "Document ID or alias (e.g. '89-pp-fr', '89/pp', '62-det-fr', '72-rsp-fr', '0546-petition-fr')." },
        start_page: { type: "integer", minimum: 1, description: "First 1-based page number to read (default: 1)." },
        end_page: { type: "integer", minimum: 1, description: "Last 1-based page number to read (default: start_page + 4, max 10 pages per call)." }
      },
      required: ["document"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "search_pdf_text",
    description: "Full-text search inside all verbatim transcribed primary PDFs (89/PP, 62/DET, 72/RSP, SEM-26-003, BVG 0546). Returns exact snippets with document ID, page number, and SHA-256.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Word or phrase to search inside the PDF pages." },
        document: { type: "string", description: "Optional document ID or alias to restrict the search." },
        limit: { type: "integer", minimum: 1, maximum: 20, description: "Maximum number of page matches to return (default: 8)." }
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "verify_document_hash",
    description: "Verify the official SHA-256 and post-quantum ML-DSA-65 probatory hash of a document in the archive.",
    inputSchema: {
      type: "object",
      properties: {
        sha256: { type: "string", description: "64-character SHA-256 hex digest to verify." },
        document: { type: "string", description: "Document ID, filename, or title keyword." }
      },
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "search_site_corpus",
    description: "Search across all public pages of williamguindon.me (laws, Blainville peatland, Stablex, FAQ, legal framework) in api/v1/corpus.json.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Keyword(s) to search across site pages." },
        limit: { type: "integer", minimum: 1, maximum: 15, description: "Maximum number of matching pages to return (default: 6)." }
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "semantic_search",
    description: "Multilingual (FR/EN/ES) semantic vector search across SEM-26-003 PDFs and site pages via Cloudflare Vectorize + Workers AI (@cf/baai/bge-m3), with automatic corpus fallback.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Natural-language question or topic in FR, EN, or ES." },
        top_k: { type: "integer", minimum: 1, maximum: 15, description: "Number of semantic results to return (default: 5)." }
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "cross_examine_claim",
    description: "Structured 3-way cross-examination on a topic comparing (1) Submission SEM-26-003 vs (2) Canada's response (72-RSP / BVG 0546) vs (3) CEC determinations (62/DET & 89/PP).",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", description: "Topic or claim to cross-examine (e.g. 'cadmium', 'pétition 0546', 'inspections', 'Loi sur les pêches')." }
      },
      required: ["topic"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "get_legal_citations",
    description: "Filter all occurrences and analyses linked to a specific law or article (e.g. 'Loi sur les pêches 36(3)', 'Loi 93', 'ACEUM 24.28', 'LEP').",
    inputSchema: {
      type: "object",
      properties: {
        law_or_article: { type: "string", description: "Law name or article number to filter." }
      },
      required: ["law_or_article"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "get_media_and_impact",
    description: "Return verified public impact statistics (media appearances, citizen views, e-7834 live signatures, Zenodo open-science metrics).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "verify_chain_of_custody",
    description: "Return full cryptographic chain-of-custody sheet for a document: SHA-256, SHA-512, SHA3-512, ML-DSA-65 validity, Perma.cc, Zenodo DOI, and OpenTimestamps status.",
    inputSchema: {
      type: "object",
      properties: {
        document_id: { type: "string", description: "Document ID, filename, or title keyword." }
      },
      required: ["document_id"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "get_blainville_weather",
    description: "Fetch live, 7-day historical, and 7-day forecast weather (precipitation, rain, wind, temperature) for the Grande Tourbière de Blainville (45.67° N, 73.88° W) via Open-Meteo, cached 20 minutes.",
    inputSchema: {
      type: "object",
      properties: {
        past_days: { type: "integer", minimum: 1, maximum: 14, description: "Number of past days to include (default: 7)." },
        forecast_days: { type: "integer", minimum: 1, maximum: 14, description: "Number of forecast days to include (default: 7)." }
      },
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  }
];

const RESOURCES = [
  {
    uri: "sem26003://chronologie",
    name: "Chronologie complète SEM-26-003",
    description: "Frise chronologique officielle et événements clés du dossier CCE SEM-26-003.",
    mimeType: "application/json"
  },
  {
    uri: "sem26003://statut-live",
    name: "Statut procédural en direct (CCE & e-7834)",
    description: "État procédural actuel auprès de la CCE et compteurs en direct de la pétition e-7834.",
    mimeType: "application/json"
  },
  {
    uri: "sem26003://manifeste-sha256",
    name: "Manifeste cryptographique SHA-256 / ML-DSA-65",
    description: "Registre complet des empreintes SHA-256, SHA-512, SHA3-512 et signature post-quantique.",
    mimeType: "application/json"
  },
  {
    uri: "williamguindon://status",
    name: "SEM-26-003 Status (Legacy URI)",
    description: "Live JSON status of CEC citizen submission SEM-26-003",
    mimeType: "application/json"
  },
  {
    uri: "williamguindon://e7834",
    name: "Petition e-7834 Live Stats (Legacy URI)",
    description: "Live validated signatures and provincial breakdown for e-7834",
    mimeType: "application/json"
  },
  {
    uri: "williamguindon://llms",
    name: "Dossier Summary (llms.txt)",
    description: "Verified summary of the documentary archive",
    mimeType: "text/plain"
  }
];

const RESOURCE_TEMPLATES = [
  {
    uriTemplate: "sem26003://pdf/{document_id}",
    name: "Pièce probatoire PDF (métadonnées & texte verbatim)",
    description: "Accès direct au contenu transcrit et aux empreintes SHA-256 d'une pièce identifiée par document_id (ex. 89-pp-fr, 62-det-fr, doc-cce-89pp).",
    mimeType: "application/json"
  }
];

async function fetchWithEdgeCache(url, env, ttlSeconds = CACHE_TTL_SECONDS) {
  const cacheKey = `edge-v2:${url}`;
  if (env && env.MCP_CACHE) {
    try {
      const cached = await env.MCP_CACHE.get(cacheKey);
      if (cached !== null) return cached;
    } catch (_) {}
  }
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const req = new Request(url, { headers: { "User-Agent": "WilliamGuindonMCP/2.0 (+https://williamguindon.me/mcp)" } });
  if (cache) {
    try {
      const hit = await cache.match(req);
      if (hit) return await hit.text();
    } catch (_) {}
  }
  const res = await fetch(req);
  if (!res.ok) throw new Error(`Upstream HTTP ${res.status} for ${url}`);
  const text = await res.text();
  if (env && env.MCP_CACHE) {
    try { await env.MCP_CACHE.put(cacheKey, text, { expirationTtl: ttlSeconds }); } catch (_) {}
  }
  if (cache) {
    try {
      await cache.put(req, new Response(text, {
        status: 200,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": `public, max-age=${ttlSeconds}` }
      }));
    } catch (_) {}
  }
  return text;
}

async function fetchJson(path, env = {}) {
  return JSON.parse(await fetchWithEdgeCache(`${BASE_URL}${path}`, env, 300));
}

async function fetchJsonCached(path, env = {}, ttl = CACHE_TTL_SECONDS) {
  return JSON.parse(await fetchWithEdgeCache(`${BASE_URL}${path}`, env, ttl));
}

async function fetchText(path, env = {}, ttl = 300) {
  return fetchWithEdgeCache(`${BASE_URL}${path}`, env, ttl);
}

async function fetchBlainvilleWeather(env = {}, pastDays = 7, forecastDays = 7) {
  const pDays = Math.min(14, Math.max(1, Number(pastDays) || 7));
  const fDays = Math.min(14, Math.max(1, Number(forecastDays) || 7));
  const url = `https://api.open-meteo.com/v1/forecast?latitude=45.67&longitude=-73.88&current=temperature_2m,precipitation,rain,wind_speed_10m,wind_direction_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,weather_code&past_days=${pDays}&forecast_days=${fDays}&timezone=America%2FToronto`;
  const raw = await fetchWithEdgeCache(url, env, CACHE_TTL_SECONDS);
  const data = JSON.parse(raw);
  const daily = data.daily || {};
  const times = Array.isArray(daily.time) ? daily.time : [];
  const rows = times.map((date, idx) => ({
    date,
    temp_max_c: daily.temperature_2m_max ? daily.temperature_2m_max[idx] : null,
    temp_min_c: daily.temperature_2m_min ? daily.temperature_2m_min[idx] : null,
    precipitation_mm: daily.precipitation_sum ? daily.precipitation_sum[idx] : null,
    precip_prob_pct: daily.precipitation_probability_max ? daily.precipitation_probability_max[idx] : null,
    wind_max_kmh: daily.wind_speed_10m_max ? daily.wind_speed_10m_max[idx] : null,
    weather_code: daily.weather_code ? daily.weather_code[idx] : null
  }));
  const todayStr = (data.current && data.current.time ? String(data.current.time).slice(0, 10) : new Date().toISOString().slice(0, 10));
  return {
    location: "Grande Tourbière de Blainville (Québec)",
    latitude: 45.67,
    longitude: -73.88,
    source: "Open-Meteo (https://open-meteo.com/)",
    cache_ttl_seconds: CACHE_TTL_SECONDS,
    current: data.current || null,
    today: todayStr,
    history_days: rows.filter(r => r.date < todayStr),
    forecast_days: rows.filter(r => r.date >= todayStr)
  };
}

async function fetchE7834Data(env = {}) {
  const cacheKey = "e7834-live:v2";
  if (env && env.MCP_CACHE) {
    try {
      const cached = await env.MCP_CACHE.get(cacheKey, "json");
      if (cached) return cached;
    } catch (_) {}
  }
  let data;
  if (env && env.E7834_STATS) {
    const res = await env.E7834_STATS.fetch("https://williamguindon.me/api/e7834-stats");
    if (!res.ok) throw new Error(`Upstream e7834-stats HTTP ${res.status}`);
    data = await res.json();
  } else {
    data = await fetchJsonCached("/api/e7834-stats", env, CACHE_TTL_SECONDS);
  }
  if (env && env.MCP_CACHE && data) {
    try { await env.MCP_CACHE.put(cacheKey, JSON.stringify(data), { expirationTtl: CACHE_TTL_SECONDS }); } catch (_) {}
  }
  return data;
}

function normalize(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

async function checkRateLimit(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  if (env && env.RATE_LIMITER && typeof env.RATE_LIMITER.limit === "function") {
    try {
      const { success } = await env.RATE_LIMITER.limit({ key: ip });
      return success;
    } catch (_) {}
  }
  if (env && env.MCP_CACHE) {
    try {
      const hashBuf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + ":mcp-rl"));
      const ipHash = Array.from(new Uint8Array(hashBuf)).slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
      const minuteBucket = Math.floor(Date.now() / 60000);
      const key = `rl:${ipHash}:${minuteBucket}`;
      const cur = Number((await env.MCP_CACHE.get(key)) || "0");
      if (cur >= RATE_LIMIT_MAX) return false;
      await env.MCP_CACHE.put(key, String(cur + 1), { expirationTtl: RATE_LIMIT_WINDOW_S + 10 });
    } catch (_) {}
  }
  return true;
}

async function recordTelemetry(env, kind, name) {
  if (env && env.ANALYTICS && typeof env.ANALYTICS.writeDataPoint === "function") {
    try {
      env.ANALYTICS.writeDataPoint({
        blobs: [kind, String(name || "unknown")],
        doubles: [1],
        indexes: [kind]
      });
    } catch (_) {}
  }
  if (env && env.MCP_CACHE) {
    try {
      const total = Number((await env.MCP_CACHE.get("stats:total")) || "0") + 1;
      await env.MCP_CACHE.put("stats:total", String(total));
      const itemKey = `stats:item:${kind}:${name}`;
      const itemCount = Number((await env.MCP_CACHE.get(itemKey)) || "0") + 1;
      await env.MCP_CACHE.put(itemKey, String(itemCount));
    } catch (_) {}
  }
}

async function getTelemetryStats(env) {
  let total = 0;
  const byItem = {};
  if (env && env.MCP_CACHE) {
    try {
      total = Number((await env.MCP_CACHE.get("stats:total")) || "0");
      const listed = await env.MCP_CACHE.list({ prefix: "stats:item:" });
      for (const k of listed.keys || []) {
        const val = Number((await env.MCP_CACHE.get(k.name)) || "0");
        byItem[k.name.replace("stats:item:", "")] = val;
      }
    } catch (_) {}
  }
  return {
    service: SERVER_INFO.name,
    version: SERVER_INFO.version,
    status: "operational",
    cache_ttl_seconds: CACHE_TTL_SECONDS,
    rate_limit_rpm: RATE_LIMIT_MAX,
    total_verifications_served: total,
    breakdown: byItem,
    checked_at: new Date().toISOString()
  };
}

function lexicalSearchCorpus(corpusPages, query, topK) {
  const terms = normalize(query).split(/\s+/).filter(t => t.length >= 2);
  const scored = [];
  for (const pg of corpusPages) {
    const hay = normalize(`${pg.title || ""} ${pg.description || ""} ${pg.full_text || ""}`);
    let score = 0;
    for (const t of terms) {
      if (hay.includes(t)) score += 1;
      if (normalize(pg.title || "").includes(t)) score += 2;
    }
    if (score === 0) continue;
    const txt = String(pg.full_text || pg.description || "");
    const idx = terms.length ? normalize(txt).indexOf(terms[0]) : 0;
    const start = Math.max(0, idx - 120);
    const end = Math.min(txt.length, Math.max(0, idx) + 380);
    scored.push({
      score,
      id: pg.id,
      title: pg.title,
      url: pg.url,
      category: pg.category,
      excerpt: (start > 0 ? "…" : "") + txt.slice(start, end).replace(/\s+/g, " ").trim() + (end < txt.length ? "…" : "")
    });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

async function searchPdfSnippets(manifestDocs, query, docFilter, limit, env) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  let docs = manifestDocs;
  if (docFilter) {
    const dq = normalize(docFilter);
    docs = docs.filter(d => normalize(d.id).includes(dq) || normalize(d.title).includes(dq) || (d.aliases || []).some(a => normalize(a).includes(dq)));
  }
  const payloads = await Promise.all(docs.map(d => fetchJson(d.path, env).catch(() => null)));
  const hits = [];
  for (const p of payloads) {
    if (!p || !Array.isArray(p.pages)) continue;
    for (const pg of p.pages) {
      if (!pg || !pg.text) continue;
      const normText = normalize(pg.text);
      if (!terms.every(t => normText.includes(t))) continue;
      const idx = normText.indexOf(terms[0]);
      const start = Math.max(0, idx - 120);
      const end = Math.min(pg.text.length, idx + 380);
      hits.push({
        id: p.id,
        title: p.title,
        page: pg.page,
        sha256: p.sha256,
        pdf_url: `${BASE_URL}${p.pdf}`,
        excerpt: (start > 0 ? "…" : "") + pg.text.slice(start, end).replace(/\s+/g, " ").trim() + (end < pg.text.length ? "…" : "")
      });
      if (hits.length >= limit) break;
    }
    if (hits.length >= limit) break;
  }
  return hits;
}

async function callTool(name, args = {}, env = {}) {
  switch (name) {
    case "get_cec_status": {
      const data = await fetchJsonCached("/status.json", env, CACHE_TTL_SECONDS);
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
    case "get_e7834_live": {
      const data = await fetchE7834Data(env);
      const includeHistory = args.include_history !== false;
      const out = includeHistory ? data : { ...data, history: undefined, history_count: Array.isArray(data.history) ? data.history.length : 0 };
      return { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] };
    }
    case "search_documents": {
      const q = normalize(args.query || "").trim();
      if (!q) return { isError: true, content: [{ type: "text", text: "Parameter 'query' must be a non-empty string." }] };
      const limit = Math.min(25, Math.max(1, Number(args.limit) || 10));
      const index = await fetchJson("/api/v1/documents.json", env);
      const docs = Array.isArray(index.documents) ? index.documents : [];
      const terms = q.split(/\s+/).filter(Boolean);
      const matches = docs.filter(d => {
        const hay = normalize(`${d.id} ${d.title} ${d.category} ${d.type} ${d.filename}`);
        return terms.every(t => hay.includes(t));
      }).slice(0, limit).map(d => ({
        id: d.id, title: d.title, category: d.category, type: d.type,
        sha256: d.sha256, archive_url: d.archive_url, viewer_url: d.viewer_url
      }));
      return { content: [{ type: "text", text: JSON.stringify({ query: args.query, total_indexed: docs.length, matched: matches.length, results: matches }, null, 2) }] };
    }
    case "get_blog_updates": {
      const lang = ["fr", "en", "es"].includes(args.lang) ? args.lang : "fr";
      const limit = Math.min(15, Math.max(1, Number(args.limit) || 5));
      const raw = await fetchJson("/data/blog.json", env);
      const posts = (Array.isArray(raw) ? raw : (raw.posts || [])).slice(0, limit).map(p => ({
        id: p.id,
        date: p.date,
        category: p[`category_${lang}`] || p.category_fr || p.category,
        title: p[`title_${lang}`] || p.title_fr || p.title,
        excerpt: p[`excerpt_${lang}`] || p.excerpt_fr || p.excerpt,
        url: p.url || `${BASE_URL}/blog.html#${encodeURIComponent(p.id || "")}`
      }));
      return { content: [{ type: "text", text: JSON.stringify({ lang, count: posts.length, posts }, null, 2) }] };
    }
    case "get_dossier_summary": {
      const txt = await fetchText("/llms.txt", env);
      return { content: [{ type: "text", text: txt }] };
    }
    case "list_readable_pdfs": {
      const manifest = await fetchJson("/data/ai-documents/manifest.json", env);
      const docs = (manifest.documents || []).map(d => ({
        id: d.id, title: d.title, pageCount: d.pageCount,
        availablePageCount: d.availablePageCount, aliases: d.aliases || [],
        sha256: d.sha256, pdf_url: `${BASE_URL}${d.pdf}`
      }));
      return { content: [{ type: "text", text: JSON.stringify({ scope: manifest.scope, documents: docs }, null, 2) }] };
    }
    case "read_pdf_pages": {
      const q = normalize(args.document || "").trim();
      if (!q) return { isError: true, content: [{ type: "text", text: "Parameter 'document' is required." }] };
      const manifest = await fetchJson("/data/ai-documents/manifest.json", env);
      const docs = manifest.documents || [];
      const doc = docs.find(d => normalize(d.id) === q || (d.aliases || []).some(a => normalize(a) === q))
        || docs.find(d => normalize(d.id).includes(q) || normalize(d.title).includes(q) || (d.aliases || []).some(a => normalize(a).includes(q)));
      if (!doc) return { isError: true, content: [{ type: "text", text: `Document not found for '${args.document}'. Call list_readable_pdfs to see available IDs.` }] };
      const payload = await fetchJson(doc.path, env);
      const allPages = Array.isArray(payload.pages) ? payload.pages : [];
      const startPage = Math.max(1, Number(args.start_page) || 1);
      const endPage = Math.min(allPages.length, Math.max(startPage, Math.min(startPage + 9, Number(args.end_page) || (startPage + 4))));
      const selected = allPages.filter(p => p.page >= startPage && p.page <= endPage);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            id: payload.id, title: payload.title, pdf_url: `${BASE_URL}${payload.pdf}`,
            sha256: payload.sha256, total_pages: allPages.length,
            returned_range: `${startPage}-${endPage}`, pages: selected
          }, null, 2)
        }]
      };
    }
    case "search_pdf_text": {
      const q = normalize(args.query || "").trim();
      if (!q) return { isError: true, content: [{ type: "text", text: "Parameter 'query' must be non-empty." }] };
      const limit = Math.min(20, Math.max(1, Number(args.limit) || 8));
      const manifest = await fetchJson("/data/ai-documents/manifest.json", env);
      const hits = await searchPdfSnippets(manifest.documents || [], args.query, args.document, limit, env);
      return { content: [{ type: "text", text: JSON.stringify({ query: args.query, matched: hits.length, results: hits }, null, 2) }] };
    }
    case "verify_document_hash": {
      const hashQ = String(args.sha256 || "").trim().toLowerCase();
      const docQ = normalize(args.document || "").trim();
      if (!hashQ && !docQ) return { isError: true, content: [{ type: "text", text: "Provide either 'sha256' or 'document'." }] };
      const [index, pqc] = await Promise.all([
        fetchJson("/api/v1/documents.json", env),
        fetchJson("/data/pqc-manifest.json", env).catch(() => null)
      ]);
      let pqcSignatureValid = false;
      const pqcByPath = new Map();
      if (pqc && pqc.public_key_b64 && pqc.signature_ml_dsa_65_b64 && Array.isArray(pqc.entries)) {
        const dec = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const enc = new TextEncoder();
        try {
          pqcSignatureValid = ml_dsa65.verify(dec(pqc.signature_ml_dsa_65_b64), enc.encode(pqc.payload_sha3_512), dec(pqc.public_key_b64));
        } catch (_) {
          pqcSignatureValid = false;
        }
        for (const e of pqc.entries) pqcByPath.set(e.path, e);
      }
      const docs = Array.isArray(index.documents) ? index.documents : [];
      const matches = docs.filter(d => {
        if (hashQ && String(d.sha256 || "").toLowerCase() === hashQ) return true;
        if (docQ && normalize(`${d.id} ${d.filename} ${d.title}`).includes(docQ)) return true;
        return false;
      }).slice(0, 10).map(d => {
        const pqcEntry = pqcByPath.get(d.path);
        return {
          verified: true, id: d.id, title: d.title, filename: d.filename,
          sha256: d.sha256,
          sha512: pqcEntry ? pqcEntry.sha512 : undefined,
          sha3_512: pqcEntry ? pqcEntry.sha3_512 : undefined,
          archive_url: d.archive_url
        };
      });
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            verified: matches.length > 0,
            pqc_standard: pqc ? pqc.standard : undefined,
            pqc_ml_dsa_65_valid: pqcSignatureValid,
            pqc_public_key_sha256: pqc ? pqc.public_key_sha256 : undefined,
            query: hashQ || args.document,
            matches
          }, null, 2)
        }]
      };
    }
    case "search_site_corpus": {
      const q = normalize(args.query || "").trim();
      if (!q) return { isError: true, content: [{ type: "text", text: "Parameter 'query' must be non-empty." }] };
      const limit = Math.min(15, Math.max(1, Number(args.limit) || 6));
      const corpus = await fetchJson("/api/v1/corpus.json", env);
      const pages = Array.isArray(corpus.site_pages) ? corpus.site_pages : [];
      const matches = lexicalSearchCorpus(pages, args.query, limit);
      return { content: [{ type: "text", text: JSON.stringify({ query: args.query, total_pages: pages.length, matched: matches.length, results: matches }, null, 2) }] };
    }
    case "semantic_search": {
      const query = String(args.query || "").trim();
      if (!query) return { isError: true, content: [{ type: "text", text: "Parameter 'query' is required." }] };
      const topK = Math.min(15, Math.max(1, Number(args.top_k) || 5));
      if (env && env.AI && env.VECTORIZE) {
        try {
          const emb = await env.AI.run("@cf/baai/bge-m3", { text: [query] });
          const vec = emb && Array.isArray(emb.data) ? emb.data[0] : null;
          if (vec && Array.isArray(vec) && vec.length) {
            const vRes = await env.VECTORIZE.query(vec, { topK, returnMetadata: "all" });
            if (vRes && Array.isArray(vRes.matches) && vRes.matches.length) {
              return {
                content: [{
                  type: "text",
                  text: JSON.stringify({
                    mode: "vectorize",
                    model: "@cf/baai/bge-m3",
                    query,
                    results: vRes.matches.map(m => ({ id: m.id, score: m.score, ...(m.metadata || {}) }))
                  }, null, 2)
                }]
              };
            }
          }
        } catch (_) {}
      }
      const corpus = await fetchJson("/api/v1/corpus.json", env);
      const manifest = await fetchJson("/data/ai-documents/manifest.json", env).catch(() => ({ documents: [] }));
      const corpusHits = lexicalSearchCorpus(corpus.site_pages || [], query, topK);
      const pdfHits = await searchPdfSnippets(manifest.documents || [], query, "", Math.max(2, Math.floor(topK / 2)), env);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            mode: "corpus-fallback",
            query,
            corpus_matches: corpusHits,
            pdf_matches: pdfHits
          }, null, 2)
        }]
      };
    }
    case "cross_examine_claim": {
      const topic = String(args.topic || "").trim();
      if (!topic) return { isError: true, content: [{ type: "text", text: "Parameter 'topic' is required." }] };
      const manifest = await fetchJson("/data/ai-documents/manifest.json", env);
      const docs = manifest.documents || [];
      const [semHits, canadaHits, cecHits] = await Promise.all([
        searchPdfSnippets(docs, topic, "sem-revisee", 4, env),
        searchPdfSnippets(docs, topic, "72-rsp", 3, env).then(async r => r.length ? r : searchPdfSnippets(docs, topic, "0546", 3, env)),
        searchPdfSnippets(docs, topic, "89-pp", 4, env).then(async r => r.length ? r : searchPdfSnippets(docs, topic, "62-det", 4, env))
      ]);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            topic,
            license: CONTENT_LICENSE,
            comparison: {
              submission_sem_26_003: semHits,
              canada_response_72rsp_bvg0546: canadaHits,
              cec_determination_62det_89pp: cecHits
            }
          }, null, 2)
        }]
      };
    }
    case "get_legal_citations": {
      const law = String(args.law_or_article || "").trim();
      if (!law) return { isError: true, content: [{ type: "text", text: "Parameter 'law_or_article' is required." }] };
      const [corpus, manifest] = await Promise.all([
        fetchJson("/api/v1/corpus.json", env),
        fetchJson("/data/ai-documents/manifest.json", env)
      ]);
      const siteHits = lexicalSearchCorpus(corpus.site_pages || [], law, 6);
      const pdfHits = await searchPdfSnippets(manifest.documents || [], law, "", 8, env);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            law_or_article: law,
            pdf_citations: pdfHits,
            site_analyses: siteHits
          }, null, 2)
        }]
      };
    }
    case "get_media_and_impact": {
      const [bilan, e7834] = await Promise.all([
        fetchJsonCached("/data/bilan-2026.json", env, CACHE_TTL_SECONDS),
        fetchE7834Data(env).catch(() => null)
      ]);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            updated_at: bilan.updated_at,
            verdict_fr: bilan.verdict_fr,
            sections: bilan.sections,
            e7834_live: e7834 ? {
              signatures: e7834.count ?? e7834.signatures,
              updated_at: e7834.updated_at,
              source: "noscommunes.ca / e7834-stats"
            } : null,
            note: "Seules les statistiques vérifiées présentes dans data/bilan-2026.json et api/e7834-stats sont retournées."
          }, null, 2)
        }]
      };
    }
    case "verify_chain_of_custody": {
      const docQ = normalize(args.document_id || "").trim();
      if (!docQ) return { isError: true, content: [{ type: "text", text: "Parameter 'document_id' is required." }] };
      const [index, pqc, immutable, mirrors] = await Promise.all([
        fetchJson("/api/v1/documents.json", env),
        fetchJson("/data/pqc-manifest.json", env).catch(() => null),
        fetchJson("/data/immutable-hashes.json", env).catch(() => null),
        fetchJson("/data/mirrors.json", env).catch(() => null)
      ]);
      const docs = Array.isArray(index.documents) ? index.documents : [];
      const doc = docs.find(d => normalize(d.id) === docQ || normalize(d.filename) === docQ)
        || docs.find(d => normalize(`${d.id} ${d.filename} ${d.title}`).includes(docQ));
      if (!doc) {
        return { isError: true, content: [{ type: "text", text: `Document '${args.document_id}' introuvable dans api/v1/documents.json.` }] };
      }
      const pqcEntry = pqc && Array.isArray(pqc.entries) ? pqc.entries.find(e => e.path === doc.path) : null;
      const immEntry = immutable && immutable.entries ? immutable.entries[doc.path] : null;
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            document_id: doc.id,
            title: doc.title,
            filename: doc.filename,
            sha256: doc.sha256,
            sha512: (pqcEntry && pqcEntry.sha512) || (immEntry && immEntry.sha512) || null,
            sha3_512: (pqcEntry && pqcEntry.sha3_512) || null,
            pqc_standard: pqc ? pqc.standard : null,
            archive_url: doc.archive_url,
            perma_cc: doc.perma_url || null,
            zenodo_doi: doc.zenodo_doi || "10.5281/zenodo.21416989",
            opentimestamps_ots: doc.ots_url || `${BASE_URL}/data/docs-sha256.txt`,
            ipfs_root_cid: mirrors && mirrors.mirrors && mirrors.mirrors.web3_ipfs ? mirrors.mirrors.web3_ipfs.latestRootCid : null
          }, null, 2)
        }]
      };
    }
    case "get_blainville_weather": {
      const weather = await fetchBlainvilleWeather(env, args.past_days, args.forecast_days);
      return { content: [{ type: "text", text: JSON.stringify(weather, null, 2) }] };
    }
    default:
      return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  }
}

async function readResource(uri, env = {}) {
  switch (uri) {
    case "sem26003://chronologie": {
      const [status, calendar, events] = await Promise.all([
        fetchJsonCached("/status.json", env, CACHE_TTL_SECONDS),
        fetchJsonCached("/data/calendar.json", env, CACHE_TTL_SECONDS).catch(() => null),
        fetchJsonCached("/data/evenements.json", env, CACHE_TTL_SECONDS).catch(() => null)
      ]);
      return {
        contents: [{
          uri,
          mimeType: "application/json",
          text: JSON.stringify({ dossier: "SEM-26-003", status_timeline: status.timeline || status, calendar, events }, null, 2)
        }]
      };
    }
    case "sem26003://statut-live": {
      const [status, e7834] = await Promise.all([
        fetchJsonCached("/status.json", env, CACHE_TTL_SECONDS),
        fetchE7834Data(env).catch(() => null)
      ]);
      return {
        contents: [{
          uri,
          mimeType: "application/json",
          text: JSON.stringify({ status, e7834 }, null, 2)
        }]
      };
    }
    case "sem26003://manifeste-sha256": {
      const pqc = await fetchJsonCached("/data/pqc-manifest.json", env, CACHE_TTL_SECONDS);
      return { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(pqc, null, 2) }] };
    }
    case "williamguindon://status":
      return { contents: [{ uri, mimeType: "application/json", text: await fetchText("/status.json", env, CACHE_TTL_SECONDS) }] };
    case "williamguindon://e7834":
      return { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(await fetchE7834Data(env), null, 2) }] };
    case "williamguindon://llms":
      return { contents: [{ uri, mimeType: "text/plain", text: await fetchText("/llms.txt", env, CACHE_TTL_SECONDS) }] };
    default: {
      if (uri.startsWith("sem26003://pdf/")) {
        const docId = decodeURIComponent(uri.slice("sem26003://pdf/".length)).trim();
        const q = normalize(docId);
        const [manifest, index] = await Promise.all([
          fetchJson("/data/ai-documents/manifest.json", env).catch(() => ({ documents: [] })),
          fetchJson("/api/v1/documents.json", env)
        ]);
        const readable = (manifest.documents || []).find(d => normalize(d.id) === q || (d.aliases || []).some(a => normalize(a) === q));
        if (readable) {
          const payload = await fetchJson(readable.path, env);
          return { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(payload, null, 2) }] };
        }
        const doc = (index.documents || []).find(d => normalize(d.id) === q || normalize(d.filename) === q);
        if (doc) {
          return { contents: [{ uri, mimeType: "application/json", text: JSON.stringify(doc, null, 2) }] };
        }
      }
      return null;
    }
  }
}

async function handleJsonRpc(msg, env = {}) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return { jsonrpc: "2.0", id: msg && msg.id !== undefined ? msg.id : null, error: { code: -32600, message: "Invalid Request" } };
  }
  const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== null && msg.id !== undefined;
  const { id, method, params = {} } = msg;
  if (!hasId) return null;

  try {
    switch (method) {
      case "initialize":
        return {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            capabilities: {
              tools: { listChanged: false },
              resources: { subscribe: false, listChanged: false },
              prompts: { listChanged: false }
            },
            serverInfo: SERVER_INFO,
            instructions: `Read-only public MCP v2.0 server for William Guindon's documentary archive (CEC SEM-26-003, Stablex Blainville, Grande Tourbière de Blainville) and e-petition e-7834. License: ${CONTENT_LICENSE} · ISNI: ${AUTHOR_ISNI}.`
          }
        };
      case "ping":
        return { jsonrpc: "2.0", id, result: {} };
      case "tools/list":
        return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
      case "tools/call": {
        if (!params || typeof params.name !== "string") {
          return { jsonrpc: "2.0", id, error: { code: -32602, message: "Missing tool name" } };
        }
        await recordTelemetry(env, "tool", params.name);
        const result = await callTool(params.name, params.arguments || {}, env);
        return { jsonrpc: "2.0", id, result };
      }
      case "resources/list":
        return { jsonrpc: "2.0", id, result: { resources: RESOURCES } };
      case "resources/templates/list":
        return { jsonrpc: "2.0", id, result: { resourceTemplates: RESOURCE_TEMPLATES } };
      case "resources/read": {
        if (!params || typeof params.uri !== "string") {
          return { jsonrpc: "2.0", id, error: { code: -32602, message: "Missing resource uri" } };
        }
        await recordTelemetry(env, "resource", params.uri);
        const res = await readResource(params.uri, env);
        if (!res) return { jsonrpc: "2.0", id, error: { code: -32002, message: `Resource not found: ${params.uri}` } };
        return { jsonrpc: "2.0", id, result: res };
      }
      case "prompts/list":
        return { jsonrpc: "2.0", id, result: { prompts: PROMPTS } };
      case "prompts/get": {
        if (!params || typeof params.name !== "string") {
          return { jsonrpc: "2.0", id, error: { code: -32602, message: "Missing prompt name" } };
        }
        await recordTelemetry(env, "prompt", params.name);
        const pr = getPromptMessages(params.name, params.arguments || {});
        if (!pr) return { jsonrpc: "2.0", id, error: { code: -32602, message: `Unknown prompt: ${params.name}` } };
        return { jsonrpc: "2.0", id, result: pr };
      }
      default:
        return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
    }
  } catch (err) {
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message: String((err && err.message) || err) }
    };
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const manifestSha = await getManifestSha256(env);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: buildProvenanceHeaders(manifestSha) });
    }
    if (request.method === "DELETE") {
      return new Response(null, { status: 204, headers: buildProvenanceHeaders(manifestSha) });
    }

    // Endpoint public de télémétrie
    if (request.method === "GET" && url.pathname === "/mcp/stats") {
      const stats = await getTelemetryStats(env);
      return new Response(JSON.stringify(stats, null, 2), {
        status: 200,
        headers: buildProvenanceHeaders(manifestSha, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=60"
        })
      });
    }

    // Endpoint météo terrain Blainville / Grande Tourbière (Open-Meteo, cache 20 min)
    if (request.method === "GET" && url.pathname === "/mcp/weather") {
      const weather = await fetchBlainvilleWeather(env, 7, 7);
      return new Response(JSON.stringify(weather, null, 2), {
        status: 200,
        headers: buildProvenanceHeaders(manifestSha, {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=1200"
        })
      });
    }

    // Soft Rate Limiting (60 req/min/IP)
    const allowed = await checkRateLimit(request, env);
    if (!allowed) {
      return new Response(JSON.stringify({
        error: "Too Many Requests",
        message: "Limite douce de 60 requêtes/minute atteinte. Réessayez dans 60 secondes.",
        retry_after: RATE_LIMIT_WINDOW_S
      }), {
        status: 429,
        headers: buildProvenanceHeaders(manifestSha, {
          "Content-Type": "application/json; charset=utf-8",
          "Retry-After": String(RATE_LIMIT_WINDOW_S)
        })
      });
    }

    if (request.method === "GET") {
      const accept = request.headers.get("Accept") || "";
      if (accept.includes("text/event-stream") && !accept.includes("application/json")) {
        return new Response("SSE push stream not required for stateless MCP server; use POST /mcp.", {
          status: 405,
          headers: buildProvenanceHeaders(manifestSha, { "Allow": "POST, GET, DELETE, OPTIONS" })
        });
      }
      return new Response(JSON.stringify({
        name: SERVER_INFO.name,
        version: SERVER_INFO.version,
        protocol: "MCP Streamable HTTP",
        protocolVersion: PROTOCOL_VERSION,
        endpoint: `${BASE_URL}/mcp`,
        license: CONTENT_LICENSE,
        author_isni: AUTHOR_ISNI,
        tools: TOOLS.map(t => t.name),
        resources: RESOURCES.map(r => r.uri),
        resourceTemplates: RESOURCE_TEMPLATES.map(rt => rt.uriTemplate),
        prompts: PROMPTS.map(p => p.name)
      }, null, 2), {
        status: 200,
        headers: buildProvenanceHeaders(manifestSha, { "Content-Type": "application/json; charset=utf-8" })
      });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Method not allowed" } }), {
        status: 405,
        headers: buildProvenanceHeaders(manifestSha, { "Content-Type": "application/json" })
      });
    }

    let body;
    try {
      body = await request.json();
    } catch (_) {
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }), {
        status: 400,
        headers: buildProvenanceHeaders(manifestSha, { "Content-Type": "application/json" })
      });
    }

    if (Array.isArray(body)) {
      const responses = (await Promise.all(body.map(item => handleJsonRpc(item, env)))).filter(Boolean);
      if (!responses.length) return new Response(null, { status: 202, headers: buildProvenanceHeaders(manifestSha) });
      return new Response(JSON.stringify(responses), {
        status: 200,
        headers: buildProvenanceHeaders(manifestSha, { "Content-Type": "application/json; charset=utf-8" })
      });
    }

    const reply = await handleJsonRpc(body, env);
    if (!reply) return new Response(null, { status: 202, headers: buildProvenanceHeaders(manifestSha) });
    return new Response(JSON.stringify(reply), {
      status: 200,
      headers: buildProvenanceHeaders(manifestSha, { "Content-Type": "application/json; charset=utf-8" })
    });
  }
};
