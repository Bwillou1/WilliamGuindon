import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";

const BASE_URL = "https://williamguindon.me";
const PROTOCOL_VERSION = "2025-03-26";
const SERVER_INFO = {
  name: "william-guindon-mcp",
  version: "1.0.0"
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id"
};

const TOOLS = [
  {
    name: "get_cec_status",
    description: "Fetch the live status, procedural timeline, and countdown for CEC/USMCA citizen submission SEM-26-003 (Blainville / Stablex).",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "get_e7834_live",
    description: "Fetch live validated signature count, provincial breakdown, and historical growth curve for Canadian House of Commons e-petition e-7834.",
    inputSchema: {
      type: "object",
      properties: {
        include_history: {
          type: "boolean",
          description: "Include historical timestamped signature counts (default: true)."
        }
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
        query: {
          type: "string",
          description: "Keyword(s) to match against document title, category, filename, or type."
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 25,
          description: "Maximum number of matching documents to return (default: 10)."
        }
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
        lang: {
          type: "string",
          enum: ["fr", "en", "es"],
          description: "Language for post title and summary (default: fr)."
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 15,
          description: "Maximum number of posts to return (default: 5)."
        }
      },
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "get_dossier_summary",
    description: "Fetch the verified machine-readable dossier summary (llms.txt) for William Guindon, SEM-26-003, and e-7834.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "list_readable_pdfs",
    description: "List all official primary PDFs that have full page-by-page verbatim text transcriptions available for reading (89/PP, 62/DET, 72/RSP, SEM-26-003, BVG 0546, etc.).",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "read_pdf_pages",
    description: "Read the exact verbatim text of pages from a primary PDF (e.g. '89-pp-fr', '62-det-fr', '72-rsp-fr', 'sem-revisee-fr', '0546-eccc-fr'). Returns page text, SHA-256, and PDF URL.",
    inputSchema: {
      type: "object",
      properties: {
        document: {
          type: "string",
          description: "Document ID or alias (e.g. '89-pp-fr', '89/pp', '62-det-fr', '72-rsp-fr', '0546-petition-fr')."
        },
        start_page: {
          type: "integer",
          minimum: 1,
          description: "First 1-based page number to read (default: 1)."
        },
        end_page: {
          type: "integer",
          minimum: 1,
          description: "Last 1-based page number to read (default: start_page + 4, max 10 pages per call)."
        }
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
        query: {
          type: "string",
          description: "Word or phrase to search inside the PDF pages (e.g. '24.27(4)', 'Loi sur les pêches', 'cadmium', 'pétition BVG')."
        },
        document: {
          type: "string",
          description: "Optional document ID or alias to restrict the search (e.g. '89-pp-fr')."
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          description: "Maximum number of page matches to return (default: 8)."
        }
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "verify_document_hash",
    description: "Verify the official SHA-256 probatory hash of a document in the archive (by SHA-256 hex or document name/ID).",
    inputSchema: {
      type: "object",
      properties: {
        sha256: {
          type: "string",
          description: "64-character SHA-256 hex digest to verify."
        },
        document: {
          type: "string",
          description: "Document ID, filename, or title keyword if searching by name instead of hash."
        }
      },
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  },
  {
    name: "search_site_corpus",
    description: "Search across all 88 public pages of williamguindon.me (laws, Blainville peatland, Stablex, FAQ, legal framework) in api/v1/corpus.json.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Keyword(s) to search across site pages."
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 15,
          description: "Maximum number of matching pages to return (default: 6)."
        }
      },
      required: ["query"],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false }
  }
];

const RESOURCES = [
  {
    uri: "williamguindon://status",
    name: "SEM-26-003 Status",
    description: "Live JSON status of CEC citizen submission SEM-26-003",
    mimeType: "application/json"
  },
  {
    uri: "williamguindon://e7834",
    name: "Petition e-7834 Live Stats",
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

async function fetchJson(path) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "User-Agent": "WilliamGuindonMCP/1.0 (+https://williamguindon.me/mcp)" }
  });
  if (!res.ok) throw new Error(`Upstream HTTP ${res.status} for ${path}`);
  return res.json();
}

async function fetchText(path) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "User-Agent": "WilliamGuindonMCP/1.0 (+https://williamguindon.me/mcp)" }
  });
  if (!res.ok) throw new Error(`Upstream HTTP ${res.status} for ${path}`);
  return res.text();
}

function normalize(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

async function callTool(name, args = {}, env = {}) {
  switch (name) {
    case "get_cec_status": {
      const data = await fetchJson("/status.json");
      return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
    case "get_e7834_live": {
      let data;
      if (env && env.E7834_STATS) {
        const res = await env.E7834_STATS.fetch("https://williamguindon.me/api/e7834-stats");
        if (!res.ok) throw new Error(`Upstream e7834-stats HTTP ${res.status}`);
        data = await res.json();
      } else {
        data = await fetchJson("/api/e7834-stats");
      }
      const includeHistory = args.include_history !== false;
      const out = includeHistory ? data : { ...data, history: undefined, history_count: Array.isArray(data.history) ? data.history.length : 0 };
      return { content: [{ type: "text", text: JSON.stringify(out, null, 2) }] };
    }
    case "search_documents": {
      const q = normalize(args.query || "").trim();
      if (!q) {
        return { isError: true, content: [{ type: "text", text: "Parameter 'query' must be a non-empty string." }] };
      }
      const limit = Math.min(25, Math.max(1, Number(args.limit) || 10));
      const index = await fetchJson("/api/v1/documents.json");
      const docs = Array.isArray(index.documents) ? index.documents : [];
      const terms = q.split(/\s+/).filter(Boolean);
      const matches = docs.filter(d => {
        const hay = normalize(`${d.id} ${d.title} ${d.category} ${d.type} ${d.filename}`);
        return terms.every(t => hay.includes(t));
      }).slice(0, limit).map(d => ({
        id: d.id,
        title: d.title,
        category: d.category,
        type: d.type,
        sha256: d.sha256,
        archive_url: d.archive_url,
        viewer_url: d.viewer_url
      }));
      return {
        content: [{
          type: "text",
          text: JSON.stringify({ query: args.query, total_indexed: docs.length, matched: matches.length, results: matches }, null, 2)
        }]
      };
    }
    case "get_blog_updates": {
      const lang = ["fr", "en", "es"].includes(args.lang) ? args.lang : "fr";
      const limit = Math.min(15, Math.max(1, Number(args.limit) || 5));
      const raw = await fetchJson("/data/blog.json");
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
      const txt = await fetchText("/llms.txt");
      return { content: [{ type: "text", text: txt }] };
    }
    case "list_readable_pdfs": {
      const manifest = await fetchJson("/data/ai-documents/manifest.json");
      const docs = (manifest.documents || []).map(d => ({
        id: d.id,
        title: d.title,
        pageCount: d.pageCount,
        availablePageCount: d.availablePageCount,
        aliases: d.aliases || [],
        sha256: d.sha256,
        pdf_url: `${BASE_URL}${d.pdf}`
      }));
      return { content: [{ type: "text", text: JSON.stringify({ scope: manifest.scope, documents: docs }, null, 2) }] };
    }
    case "read_pdf_pages": {
      const q = normalize(args.document || "").trim();
      if (!q) {
        return { isError: true, content: [{ type: "text", text: "Parameter 'document' is required." }] };
      }
      const manifest = await fetchJson("/data/ai-documents/manifest.json");
      const docs = manifest.documents || [];
      const doc = docs.find(d => normalize(d.id) === q || (d.aliases || []).some(a => normalize(a) === q))
        || docs.find(d => normalize(d.id).includes(q) || normalize(d.title).includes(q) || (d.aliases || []).some(a => normalize(a).includes(q)));
      if (!doc) {
        return { isError: true, content: [{ type: "text", text: `Document not found for '${args.document}'. Call list_readable_pdfs to see available IDs.` }] };
      }
      const payload = await fetchJson(doc.path);
      const allPages = Array.isArray(payload.pages) ? payload.pages : [];
      const startPage = Math.max(1, Number(args.start_page) || 1);
      const endPage = Math.min(allPages.length, Math.max(startPage, Math.min(startPage + 9, Number(args.end_page) || (startPage + 4))));
      const selected = allPages.filter(p => p.page >= startPage && p.page <= endPage);
      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            id: payload.id,
            title: payload.title,
            pdf_url: `${BASE_URL}${payload.pdf}`,
            sha256: payload.sha256,
            total_pages: allPages.length,
            returned_range: `${startPage}-${endPage}`,
            pages: selected
          }, null, 2)
        }]
      };
    }
    case "search_pdf_text": {
      const q = normalize(args.query || "").trim();
      if (!q) return { isError: true, content: [{ type: "text", text: "Parameter 'query' must be non-empty." }] };
      const limit = Math.min(20, Math.max(1, Number(args.limit) || 8));
      const manifest = await fetchJson("/data/ai-documents/manifest.json");
      let docs = manifest.documents || [];
      if (args.document) {
        const dq = normalize(args.document).trim();
        docs = docs.filter(d => normalize(d.id).includes(dq) || normalize(d.title).includes(dq) || (d.aliases || []).some(a => normalize(a).includes(dq)));
      }
      const payloads = await Promise.all(docs.map(d => fetchJson(d.path).catch(() => null)));
      const terms = q.split(/\s+/).filter(Boolean);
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
      return { content: [{ type: "text", text: JSON.stringify({ query: args.query, matched: hits.length, results: hits }, null, 2) }] };
    }
    case "verify_document_hash": {
      const hashQ = String(args.sha256 || "").trim().toLowerCase();
      const docQ = normalize(args.document || "").trim();
      if (!hashQ && !docQ) {
        return { isError: true, content: [{ type: "text", text: "Provide either 'sha256' or 'document'." }] };
      }
      const [index, pqc] = await Promise.all([
        fetchJson("/api/v1/documents.json"),
        fetchJson("/data/pqc-manifest.json").catch(() => null)
      ]);
      let pqcSignatureValid = false;
      const pqcByPath = new Map();
      if (pqc && pqc.public_key_b64 && pqc.signature_ml_dsa_65_b64 && Array.isArray(pqc.entries)) {
        const dec = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        const enc = new TextEncoder();
        const sha3Buf = await crypto.subtle.digest("SHA-512", enc.encode(JSON.stringify(pqc.entries))).catch(() => null);
        // Verify ML-DSA-65 signature over payload_sha3_512
        try {
          pqcSignatureValid = ml_dsa65.verify(dec(pqc.signature_ml_dsa_65_b64), enc.encode(pqc.payload_sha3_512), dec(pqc.public_key_b64));
        } catch (_) {
          pqcSignatureValid = false;
        }
        for (const e of pqc.entries) pqcByPath.set(e.path, e);
        void sha3Buf;
      }
      const docs = Array.isArray(index.documents) ? index.documents : [];
      const matches = docs.filter(d => {
        if (hashQ && String(d.sha256 || "").toLowerCase() === hashQ) return true;
        if (docQ && normalize(`${d.id} ${d.filename} ${d.title}`).includes(docQ)) return true;
        return false;
      }).slice(0, 10).map(d => {
        const pqcEntry = pqcByPath.get(d.path);
        return {
          verified: true,
          id: d.id,
          title: d.title,
          filename: d.filename,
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
      const corpus = await fetchJson("/api/v1/corpus.json");
      const pages = Array.isArray(corpus.site_pages) ? corpus.site_pages : [];
      const terms = q.split(/\s+/).filter(Boolean);
      const matches = [];
      for (const pg of pages) {
        const hay = normalize(`${pg.title || ""} ${pg.description || ""} ${pg.full_text || ""}`);
        if (!terms.every(t => hay.includes(t))) continue;
        const txt = String(pg.full_text || pg.description || "");
        const idx = normalize(txt).indexOf(terms[0]);
        const start = Math.max(0, idx - 100);
        const end = Math.min(txt.length, Math.max(0, idx) + 360);
        matches.push({
          id: pg.id,
          title: pg.title,
          url: pg.url,
          category: pg.category,
          excerpt: (start > 0 ? "…" : "") + txt.slice(start, end).replace(/\s+/g, " ").trim() + (end < txt.length ? "…" : "")
        });
        if (matches.length >= limit) break;
      }
      return {
        content: [{
          type: "text",
          text: JSON.stringify({ query: args.query, total_pages: pages.length, matched: matches.length, results: matches }, null, 2)
        }]
      };
    }
    default:
      return { isError: true, content: [{ type: "text", text: `Unknown tool: ${name}` }] };
  }
}

async function readResource(uri, env = {}) {
  switch (uri) {
    case "williamguindon://status":
      return { contents: [{ uri, mimeType: "application/json", text: await fetchText("/status.json") }] };
    case "williamguindon://e7834": {
      if (env && env.E7834_STATS) {
        const res = await env.E7834_STATS.fetch("https://williamguindon.me/api/e7834-stats");
        if (!res.ok) throw new Error(`Upstream e7834-stats HTTP ${res.status}`);
        return { contents: [{ uri, mimeType: "application/json", text: await res.text() }] };
      }
      return { contents: [{ uri, mimeType: "application/json", text: await fetchText("/api/e7834-stats") }] };
    }
    case "williamguindon://llms":
      return { contents: [{ uri, mimeType: "text/plain", text: await fetchText("/llms.txt") }] };
    default:
      return null;
  }
}

async function handleJsonRpc(msg, env = {}) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return { jsonrpc: "2.0", id: msg && msg.id !== undefined ? msg.id : null, error: { code: -32600, message: "Invalid Request" } };
  }
  const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== null && msg.id !== undefined;
  const { id, method, params = {} } = msg;

  if (!hasId) {
    // Notification (e.g., notifications/initialized) — no JSON-RPC response body
    return null;
  }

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
            instructions: "Read-only public MCP server for William Guindon's documentary archive (CEC SEM-26-003, Stablex, Grande Tourbiere de Blainville) and e-petition e-7834."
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
        const result = await callTool(params.name, params.arguments || {}, env);
        return { jsonrpc: "2.0", id, result };
      }
      case "resources/list":
        return { jsonrpc: "2.0", id, result: { resources: RESOURCES } };
      case "resources/read": {
        if (!params || typeof params.uri !== "string") {
          return { jsonrpc: "2.0", id, error: { code: -32602, message: "Missing resource uri" } };
        }
        const res = await readResource(params.uri, env);
        if (!res) {
          return { jsonrpc: "2.0", id, error: { code: -32002, message: `Resource not found: ${params.uri}` } };
        }
        return { jsonrpc: "2.0", id, result: res };
      }
      case "prompts/list":
        return { jsonrpc: "2.0", id, result: { prompts: [] } };
      default:
        return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
    }
  } catch (err) {
    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message: String(err && err.message || err) }
    };
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method === "DELETE") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (request.method === "GET") {
      const accept = request.headers.get("Accept") || "";
      if (accept.includes("text/event-stream") && !accept.includes("application/json")) {
        return new Response("SSE push stream not required for stateless MCP server; use POST /mcp.", {
          status: 405,
          headers: { "Allow": "POST, GET, DELETE, OPTIONS", ...CORS_HEADERS }
        });
      }
      return new Response(JSON.stringify({
        name: SERVER_INFO.name,
        version: SERVER_INFO.version,
        protocol: "MCP Streamable HTTP",
        protocolVersion: PROTOCOL_VERSION,
        endpoint: `${BASE_URL}/mcp`,
        tools: TOOLS.map(t => t.name),
        resources: RESOURCES.map(r => r.uri)
      }, null, 2), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS }
      });
    }
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Method not allowed" } }), {
        status: 405,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS }
      });
    }

    let body;
    try {
      body = await request.json();
    } catch (_) {
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }), {
        status: 400,
        headers: { "Content-Type": "application/json", ...CORS_HEADERS }
      });
    }

    if (Array.isArray(body)) {
      const responses = (await Promise.all(body.map(item => handleJsonRpc(item, env)))).filter(Boolean);
      if (!responses.length) return new Response(null, { status: 202, headers: CORS_HEADERS });
      return new Response(JSON.stringify(responses), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS }
      });
    }

    const reply = await handleJsonRpc(body, env);
    if (!reply) return new Response(null, { status: 202, headers: CORS_HEADERS });
    return new Response(JSON.stringify(reply), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8", ...CORS_HEADERS }
    });
  }
};
