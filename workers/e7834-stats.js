import { DurableObject } from "cloudflare:workers";

const PETITION_URL = "https://www.ourcommons.ca/petitions/en/Petition/Details?Petition=e-7834";
const MIN_INTERVAL_MS = 5 * 60 * 1000;      // 5 min (gros pic >= +30)
const SPIKE_INTERVAL_MS = 10 * 60 * 1000;   // 10 min (pic >= +15)
const ACTIVE_INTERVAL_MS = 30 * 60 * 1000;  // 30 min (activité modérée +1..+14)
const DEFAULT_INTERVAL_MS = 60 * 60 * 1000; // 1 h par défaut
const MAX_INTERVAL_MS = 5 * 60 * 60 * 1000; // 5 h max (calme prolongé)
const MANUAL_GLOBAL_FLOOR_MS = 5 * 60 * 1000; // 5 min minimum global entre 2 rafraîchissements manuels
const MANUAL_IP_COOLDOWN_MS = 10 * 60 * 1000; // 10 min par empreinte IP hachée
const MANUAL_MAX_PENALTY_MS = 60 * 60 * 1000; // 60 min max en cas de spam répété
const MANUAL_DAILY_CAP = 120;                 // Plafond quotidien global de rafraîchissements manuels
const BUCKET_MS = 5 * 60 * 1000;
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

  async refresh(opts = {}) {
    const isManual = Boolean(opts && opts.manual);
    const clientHash = opts && opts.clientHash ? String(opts.clientHash) : "";
    const metaRows = this.sql.exec("SELECT v FROM meta WHERE k = 'latest'").toArray();
    const stateRows = this.sql.exec("SELECT v FROM meta WHERE k = 'poll_state'").toArray();
    let latest = metaRows.length ? JSON.parse(metaRows[0].v) : null;
    let pollState = stateRows.length
      ? JSON.parse(stateRows[0].v)
      : { intervalMs: DEFAULT_INTERVAL_MS, nextCheckAt: 0, idleStreak: 0, lastDelta: 0 };
    const now = Date.now();

    if (isManual && latest) {
      const globalRemaining = MANUAL_GLOBAL_FLOOR_MS - (now - (latest.fetchedAt || 0));
      let ipRemaining = 0;
      let strikes = 0;
      if (clientHash) {
        const rlRow = this.sql.exec("SELECT v FROM meta WHERE k = ?", `rl:${clientHash}`).toArray();
        if (rlRow.length) {
          try {
            const parsed = JSON.parse(rlRow[0].v);
            ipRemaining = Number(parsed.until || 0) - now;
            strikes = Number(parsed.strikes || 0);
          } catch (_) {
            ipRemaining = Number(rlRow[0].v) - now;
          }
        }
      }
      const dayKey = `manual_day:${new Date(now).toISOString().slice(0, 10)}`;
      const dayRow = this.sql.exec("SELECT v FROM meta WHERE k = ?", dayKey).toArray();
      const dayCount = dayRow.length ? Number(dayRow[0].v) : 0;

      if (globalRemaining > 0 || ipRemaining > 0 || dayCount >= MANUAL_DAILY_CAP) {
        const waitMs = dayCount >= MANUAL_DAILY_CAP
          ? 3600000
          : Math.max(globalRemaining, ipRemaining);
        const waitSec = Math.max(1, Math.ceil(waitMs / 1000));
        if (clientHash && ipRemaining > 0) {
          const nextStrikes = Math.min(4, strikes + 1);
          const penaltyMs = Math.min(MANUAL_MAX_PENALTY_MS, MANUAL_IP_COOLDOWN_MS * Math.pow(2, nextStrikes));
          this.sql.exec(
            "INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)",
            `rl:${clientHash}`,
            JSON.stringify({ until: now + penaltyMs, strikes: nextStrikes })
          );
          return this.getPayload(latest, pollState, { refreshed: false, cooldown_seconds: Math.ceil(penaltyMs / 1000), rate_limited: true });
        }
        return this.getPayload(latest, pollState, { refreshed: false, cooldown_seconds: waitSec });
      }
      if (clientHash) {
        try {
          this.sql.exec("DELETE FROM meta WHERE k LIKE 'rl:%' AND COALESCE(CAST(json_extract(v, '$.until') AS INTEGER), CAST(v AS INTEGER)) < ?", now);
        } catch (_) {}
        this.sql.exec(
          "INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)",
          `rl:${clientHash}`,
          JSON.stringify({ until: now + MANUAL_IP_COOLDOWN_MS, strikes: 0 })
        );
      }
      this.sql.exec("DELETE FROM meta WHERE k LIKE 'manual_day:%' AND k != ?", dayKey);
      this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)", dayKey, String(dayCount + 1));
    } else if (!isManual && latest && pollState.nextCheckAt && now < (pollState.nextCheckAt - 30000)) {
      return this.getPayload(latest, pollState, { refreshed: false });
    }
    try {
      const fresh = await fetchPetitionLive();
      const prevCount = latest && typeof latest.count === "number" ? latest.count : fresh.count;
      const delta = Math.max(0, fresh.count - prevCount);

      let nextInterval = DEFAULT_INTERVAL_MS;
      let idleStreak = 0;
      if (delta >= 30) {
        nextInterval = MIN_INTERVAL_MS;
      } else if (delta >= 15) {
        nextInterval = SPIKE_INTERVAL_MS;
      } else if (delta >= 1) {
        nextInterval = ACTIVE_INTERVAL_MS;
      } else {
        idleStreak = (pollState.idleStreak || 0) + 1;
        const prevInt = pollState.intervalMs || DEFAULT_INTERVAL_MS;
        if (prevInt < ACTIVE_INTERVAL_MS) nextInterval = ACTIVE_INTERVAL_MS;
        else if (prevInt < DEFAULT_INTERVAL_MS) nextInterval = DEFAULT_INTERVAL_MS;
        else if (idleStreak >= 3) nextInterval = Math.min(MAX_INTERVAL_MS, prevInt * 2);
        else nextInterval = DEFAULT_INTERVAL_MS;
      }

      pollState = {
        intervalMs: nextInterval,
        nextCheckAt: now + nextInterval,
        idleStreak,
        lastDelta: delta
      };
      latest = fresh;
      this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('latest', ?)", JSON.stringify(fresh));
      this.sql.exec("INSERT OR REPLACE INTO meta (k, v) VALUES ('poll_state', ?)", JSON.stringify(pollState));

      const histCount = this.sql.exec("SELECT COUNT(*) AS c FROM history").toArray()[0].c;
      if (histCount === 0) {
        const openTs = Date.parse("2026-12-01T18:52:00Z");
        this.sql.exec("INSERT OR IGNORE INTO history (ts, count) VALUES (?, ?)", openTs, 0);
      }
      const bucketTs = Math.floor(fresh.fetchedAt / BUCKET_MS) * BUCKET_MS;
      const lastHist = this.sql.exec("SELECT ts, count FROM history ORDER BY ts DESC LIMIT 1").toArray();
      if (!lastHist.length || lastHist[0].count !== fresh.count || (bucketTs - lastHist[0].ts) >= DEFAULT_INTERVAL_MS) {
        this.sql.exec("INSERT OR REPLACE INTO history (ts, count) VALUES (?, ?)", bucketTs, fresh.count);
      }
    } catch (err) {
      if (!latest) throw err;
    }
    return this.getPayload(latest, pollState, { refreshed: true });
  }

  getPayload(latest, pollState = null, metaInfo = null) {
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
      refreshed: metaInfo ? Boolean(metaInfo.refreshed) : false,
      cooldown_seconds: metaInfo && metaInfo.cooldown_seconds ? metaInfo.cooldown_seconds : 0,
      rate_limited: metaInfo ? Boolean(metaInfo.rate_limited) : false,
      polling: pollState ? {
        interval_minutes: Math.round((pollState.intervalMs || DEFAULT_INTERVAL_MS) / 60000),
        next_check_at: pollState.nextCheckAt ? new Date(pollState.nextCheckAt).toISOString() : null,
        last_delta: pollState.lastDelta || 0
      } : undefined,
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
      const url = new URL(request.url);
      const isManual = url.searchParams.get("refresh") === "1";

      // Pour les requêtes manuelles (?refresh=1), exiger une origine/référent du site (bloque les bots directs / cross-site)
      if (isManual) {
        const origin = request.headers.get("Origin") || "";
        const referer = request.headers.get("Referer") || "";
        const secFetch = request.headers.get("Sec-Fetch-Site") || "";
        const trustedOrigin = ALLOWED_ORIGINS.has(origin)
          || Array.from(ALLOWED_ORIGINS).some(o => referer.startsWith(o + "/"));
        if (!trustedOrigin || secFetch === "cross-site") {
          return new Response(JSON.stringify({ ok: false, error: "Forbidden", cooldown_seconds: 300 }), {
            status: 403,
            headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...corsHeaders(request) }
          });
        }
      } else {
        // Cache Edge Cloudflare 5 min pour les lectures normales (évite de réveiller le Durable Object)
        const cache = caches.default;
        const cacheKey = new Request(url.origin + url.pathname, { method: "GET" });
        const cached = await cache.match(cacheKey);
        if (cached) {
          const cloned = new Response(cached.body, cached);
          for (const [k, v] of Object.entries(corsHeaders(request))) cloned.headers.set(k, v);
          return cloned;
        }
      }

      let clientHash = "";
      if (isManual) {
        const ip = request.headers.get("CF-Connecting-IP") || "anon";
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip + ":e7834-rl"));
        clientHash = Array.from(new Uint8Array(buf)).slice(0, 6).map(b => b.toString(16).padStart(2, "0")).join("");
      }
      const id = env.E7834_DO.idFromName("e-7834");
      const stub = env.E7834_DO.get(id);
      const data = await stub.refresh(isManual ? { manual: true, clientHash } : {});
      const status = data && data.rate_limited ? 429 : 200;
      const respHeaders = {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": isManual ? "no-store" : "public, max-age=300",
        ...corsHeaders(request)
      };
      if (status === 429 && data.cooldown_seconds) {
        respHeaders["Retry-After"] = String(data.cooldown_seconds);
      }
      const response = new Response(JSON.stringify(data), { status, headers: respHeaders });
      if (!isManual && status === 200) {
        const cacheKey = new Request(url.origin + url.pathname, { method: "GET" });
        const toCache = response.clone();
        try { await caches.default.put(cacheKey, toCache); } catch (_) {}
      }
      return response;
    } catch (err) {
      console.error("e7834-stats error:", err);
      return new Response(JSON.stringify({ ok: false, error: "Service temporairement indisponible." }), {
        status: 502,
        headers: { "Content-Type": "application/json", ...corsHeaders(request) }
      });
    }
  },

  async scheduled(_event, env) {
    try {
      const id = env.E7834_DO.idFromName("e-7834");
      const stub = env.E7834_DO.get(id);
      await stub.refresh();
    } catch (_) {}
  }
};
