import { DurableObject } from "cloudflare:workers";

const PETITION_URL = "https://www.ourcommons.ca/petitions/en/Petition/Details?Petition=e-7834";
const CACHE_TTL_MS = 10 * 60 * 1000;
const HISTORICAL_SEED = [
  ["2026-12-01T18:52:00Z", 0],
  ["2026-12-01T19:56:57.846Z", 6],
  ["2026-12-02T03:37:13.839Z", 7],
  ["2026-12-02T11:11:05.321Z", 8],
  ["2026-12-02T19:13:29.839Z", 19],
  ["2026-12-03T02:38:27.600Z", 25],
  ["2026-12-03T10:05:42.523Z", 26],
  ["2026-12-03T17:32:23.122Z", 27],
  ["2026-12-04T00:01:48.476Z", 29],
  ["2026-12-04T07:22:47.222Z", 179],
  ["2026-12-04T14:50:03.721Z", 497]
];
const ALLOWED_ORIGINS = new Set([
  "https://williamguindon.me",
  "https://www.williamguindon.me",
  "http://localhost:8080",
  "http://127.0.0.1:8080"
]);

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  const allow = ALLOWED_ORIGINS.has(origin) ? origin : "https://williamguindon.me";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

async function fetchPetitionLive() {
  const res = await fetch(PETITION_URL, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; WilliamGuindonMonitor/1.0; +https://williamguindon.me/e7834.html)",
      "Accept-Language": "en-CA,en;q=0.9,fr-CA;q=0.8"
    }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const txt = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const countMatch = txt.match(/(\d[\d,]*)\s+signatures/i);
  if (!countMatch) throw new Error("Signature count not found");
  const count = parseInt(countMatch[1].replace(/,/g, ""), 10);

  const provinces = {};
  const provList = [
    "Alberta", "British Columbia", "Manitoba", "New Brunswick",
    "Newfoundland and Labrador", "Northwest Territories", "Nova Scotia",
    "Nunavut", "Ontario", "Prince Edward Island", "Quebec", "Saskatchewan", "Yukon"
  ];
  const tableIdx = txt.indexOf("Province / Territory");
  const slice = tableIdx >= 0 ? txt.slice(tableIdx, tableIdx + 700) : txt;
  for (const p of provList) {
    const m = slice.match(new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s+(\\d[\\d,]*)", "i"));
    if (m) provinces[p] = parseInt(m[1].replace(/,/g, ""), 10);
  }
  return { count, provinces, fetchedAt: Date.now() };
}

export class E7834Ledger extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS history (
        ts INTEGER PRIMARY KEY,
        count INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS meta (
        k TEXT PRIMARY KEY,
        v TEXT NOT NULL
      );
    `);
    const seeded = this.sql.exec("SELECT v FROM meta WHERE k = 'pt_seed_v1'").toArray();
    if (!seeded.length) {
      for (const [iso, count] of HISTORICAL_SEED) {
        this.sql.exec("INSERT OR IGNORE INTO history (ts, count) VALUES (?, ?)", Date.parse(iso), count);
      }
      this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('pt_seed_v1', '1')");
    }
  }

  async refresh(force = false) {
    const metaRows = this.sql.exec("SELECT v FROM meta WHERE k = 'latest'").toArray();
    let latest = metaRows.length ? JSON.parse(metaRows[0].v) : null;
    const now = Date.now();
    if (!force && latest && (now - (latest.fetchedAt || 0)) < CACHE_TTL_MS) {
      return this.getPayload(latest);
    }
    try {
      const fresh = await fetchPetitionLive();
      latest = fresh;
      this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('latest', ?)", JSON.stringify(fresh));
      const histCount = this.sql.exec("SELECT COUNT(*) AS c FROM history").toArray()[0].c;
      if (histCount === 0) {
        const openTs = Date.parse("2026-12-01T18:52:00Z");
        this.sql.exec("INSERT OR IGNORE INTO history (ts, count) VALUES (?, ?)", openTs, 0);
      }
      const bucketTs = Math.floor(fresh.fetchedAt / CACHE_TTL_MS) * CACHE_TTL_MS;
      const lastHist = this.sql.exec("SELECT ts, count FROM history ORDER BY ts DESC LIMIT 1").toArray();
      if (!lastHist.length || lastHist[0].count !== fresh.count || (bucketTs - lastHist[0].ts) >= 3600000) {
        this.sql.exec("INSERT OR REPLACE INTO history (ts, count) VALUES (?, ?)", bucketTs, fresh.count);
      }
    } catch (err) {
      if (!latest) throw err;
    }
    return this.getPayload(latest);
  }

  getPayload(latest) {
    const raw = this.sql.exec("SELECT ts, count FROM history ORDER BY ts ASC").toArray();
    let history = raw;
    if (raw.length > 140) {
      const sampled = [raw[0]];
      const step = (raw.length - 1) / 138;
      for (let i = 1; i < 138; i++) {
        sampled.push(raw[Math.round(i * step)]);
      }
      sampled.push(raw[raw.length - 1]);
      history = sampled;
    }
    return {
      ok: true,
      petition: "e-7834",
      threshold: 500,
      count: latest.count,
      provinces: latest.provinces || {},
      updatedAt: new Date(latest.fetchedAt).toISOString(),
      history
    };
  }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }
    if (request.method !== "GET") {
      return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json", ...corsHeaders(request) }
      });
    }
    try {
      const id = env.E7834_DO.idFromName("e-7834");
      const stub = env.E7834_DO.get(id);
      const data = await stub.refresh(false);
      return new Response(JSON.stringify(data), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "public, max-age=300",
          ...corsHeaders(request)
        }
      });
    } catch (err) {
      return new Response(JSON.stringify({ ok: false, error: String(err && err.message || err) }), {
        status: 502,
        headers: { "Content-Type": "application/json", ...corsHeaders(request) }
      });
    }
  },

  async scheduled(_event, env) {
    try {
      const id = env.E7834_DO.idFromName("e-7834");
      const stub = env.E7834_DO.get(id);
      await stub.refresh(true);
    } catch (_) {}
  }
};
