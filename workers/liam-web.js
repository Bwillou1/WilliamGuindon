/**
 * Cloudflare Worker — liam-web (William Guindon / williamguindon.me)
 * Recherche (/search via Tavily en dernier recours ou Exa en secours)
 * et lecture (/read via Jina Reader) strictement limitées aux 10 sources officielles.
 * Plan gratuit : Workers + Durable Objects SQLite (QuotaLedger).
 */

const ALLOWED_ORIGINS = new Set([
  'https://williamguindon.me',
  'https://www.williamguindon.me',
]);

const ALLOWED_SEARCH_DOMAINS = [
  'cqde.org',
  'www.cec.org',
  'www.bape.gouv.qc.ca',
  'www.international.gc.ca',
  'laws-lois.justice.gc.ca',
  'www.legisquebec.gouv.qc.ca',
  'www.assnat.qc.ca',
  'www.oag-bvg.gc.ca',
  'www.dfo-mpo.gc.ca',
  'www.environnement.gouv.qc.ca',
];

const ALLOWED_URL_PREFIXES = [
  // 1. CQDE — Obiterre (et sous-pages)
  'https://cqde.org/obiterre',
  'https://www.cqde.org/obiterre',
  // 2. CCE — Dossier Blainville & procédure
  'https://www.cec.org/fr/communications/registre-des-communications/enfouissement-de-matieres-dangereuses-a-blainville',
  'https://www.cec.org/fr/communications/outil-de-suivi-de-conformite-des-communications',
  'https://www.cec.org/fr/communications/',
  // 3. BAPE — Dossier Stablex (incluant /documentation/)
  'https://www.bape.gouv.qc.ca/fr/dossiers/reamenagement-cellule6-stablex',
  // 4. ACEUM — Chapitre 24 (Environnement)
  'https://www.international.gc.ca/trade-commerce/trade-agreements-accords-commerciaux/agr-acc/cusma-aceum/text-texte/24.aspx',
  // 5. Justice Canada — Lois fédérales ciblées
  'https://laws-lois.justice.gc.ca/fra/lois/f-14/textecomplet.html',
  'https://laws-lois.justice.gc.ca/fra/lois/f-14/',
  'https://laws-lois.justice.gc.ca/fra/lois/s-15.3/textecomplet.html',
  'https://laws-lois.justice.gc.ca/fra/lois/s-15.3/',
  'https://laws-lois.justice.gc.ca/fra/lois/m-7.01/textecomplet.html',
  'https://laws-lois.justice.gc.ca/fra/lois/m-7.01/',
  'https://laws-lois.justice.gc.ca/fra/lois/c-15.31/',
  'https://laws-lois.justice.gc.ca/fra/lois/a-17/textecomplet.html',
  'https://laws-lois.justice.gc.ca/fra/lois/a-17/',
  // 6. LégisQuébec — Lois québécoises ciblées
  'https://www.legisquebec.gouv.qc.ca/fr/document/lc/q-2',
  'https://www.legisquebec.gouv.qc.ca/fr/document/lc/e-12.01',
  // 7. Assemblée nationale — Projet de loi 93
  'https://www.assnat.qc.ca/fr/travaux-parlementaires/projets-loi/projet-loi-93-43-1.html',
  // 8. BVG — Pétitions environnementales
  'https://www.oag-bvg.gc.ca/internet/francais/pet_fs_f_43425.html',
  'https://www.oag-bvg.gc.ca/internet/francais/pet_fs_f_929.html',
  // 9. MPO — Poisson et habitat
  'https://www.dfo-mpo.gc.ca/pnw-ppe/ffhpp-ppph-fra.html',
  'https://www.dfo-mpo.gc.ca/pnw-ppe/measures-mesures-fra.html',
  // 10. Québec — Eau et milieux humides
  'https://www.environnement.gouv.qc.ca/eau/sys-image/criteres.htm',
  'https://www.environnement.gouv.qc.ca/eau/criteres_eau/descriptifs.htm',
  'https://www.environnement.gouv.qc.ca/eau/rives/milieuxhumides.htm',
  'https://www.environnement.gouv.qc.ca/eau/milieux-humides/analyse-environnementale.htm',
];

const DAILY_READ_LIMIT = 150;
const DAILY_SEARCH_LIMIT = 25;
const MAX_MARKDOWN_CHARS = 12000;

function isAuthorizedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'https:') return false;
    const normalized = (u.origin + u.pathname).toLowerCase();
    return ALLOWED_URL_PREFIXES.some((prefix) => {
      if (prefix.endsWith('/')) {
        return normalized.startsWith(prefix);
      }
      return normalized === prefix || normalized.startsWith(prefix + '/');
    });
  } catch (_) {
    return false;
  }
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://williamguindon.me';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function jsonResponse(data, status, request) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeaders(request),
    },
  });
}

function isOriginAllowed(request) {
  const origin = request.headers.get('Origin') || '';
  if (!origin) return true;
  return ALLOWED_ORIGINS.has(origin);
}

/**
 * Durable Object SQLite : compteur de quota journalier (plan gratuit).
 */
export class QuotaLedger {
  constructor(state) {
    this.state = state;
    this.sql = state.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS daily_quota (
        day TEXT PRIMARY KEY,
        read_count INTEGER NOT NULL DEFAULT 0,
        search_count INTEGER NOT NULL DEFAULT 0,
        exa_count INTEGER NOT NULL DEFAULT 0
      )
    `);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const today = new Date().toISOString().slice(0, 10);

    if (request.method === 'GET' && url.pathname === '/status') {
      const row = this.getRow(today);
      return Response.json({
        day: today,
        readCount: row.read_count,
        readLimit: DAILY_READ_LIMIT,
        searchCount: row.search_count,
        searchLimit: DAILY_SEARCH_LIMIT,
        exaCount: row.exa_count,
      });
    }

    if (request.method === 'POST' && url.pathname === '/consume') {
      const body = await request.json().catch(() => ({}));
      const kind = body.kind === 'search' ? 'search' : (body.kind === 'exa' ? 'exa' : 'read');
      const row = this.getRow(today);

      if (kind === 'read' && row.read_count >= DAILY_READ_LIMIT) {
        return Response.json({ allowed: false, reason: 'Quota journalier de lecture atteint.', ...row }, { status: 429 });
      }
      if ((kind === 'search' || kind === 'exa') && row.search_count >= DAILY_SEARCH_LIMIT) {
        return Response.json({ allowed: false, reason: 'Quota journalier de recherche atteint.', ...row }, { status: 429 });
      }

      if (kind === 'read') {
        this.sql.exec('UPDATE daily_quota SET read_count = read_count + 1 WHERE day = ?', today);
      } else if (kind === 'exa') {
        this.sql.exec('UPDATE daily_quota SET search_count = search_count + 1, exa_count = exa_count + 1 WHERE day = ?', today);
      } else {
        this.sql.exec('UPDATE daily_quota SET search_count = search_count + 1 WHERE day = ?', today);
      }

      const updated = this.getRow(today);
      return Response.json({
        allowed: true,
        remainingReads: Math.max(0, DAILY_READ_LIMIT - updated.read_count),
        remainingSearches: Math.max(0, DAILY_SEARCH_LIMIT - updated.search_count),
      });
    }

    return new Response('Not found', { status: 404 });
  }

  getRow(day) {
    const rows = [...this.sql.exec('SELECT day, read_count, search_count, exa_count FROM daily_quota WHERE day = ?', day)];
    if (rows.length > 0) return rows[0];
    this.sql.exec('INSERT OR IGNORE INTO daily_quota (day, read_count, search_count, exa_count) VALUES (?, 0, 0, 0)', day);
    return { day, read_count: 0, search_count: 0, exa_count: 0 };
  }
}

async function checkAndConsumeQuota(env, kind) {
  if (!env.QUOTA_DO) return { allowed: true };
  const id = env.QUOTA_DO.idFromName('global-daily-quota');
  const stub = env.QUOTA_DO.get(id);
  const res = await stub.fetch('https://quota-do/consume', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind }),
  });
  const data = await res.json();
  return { allowed: res.ok && data.allowed, status: res.status, ...data };
}

async function handleRead(request, env, ctx) {
  const body = await request.json().catch(() => null);
  const targetUrl = body && typeof body.url === 'string' ? body.url.trim() : '';
  if (!isAuthorizedUrl(targetUrl)) {
    return jsonResponse({ ok: false, error: 'URL non autorisée. Seules les 10 sources officielles ciblées sont permises.' }, 403, request);
  }

  // Cache Cloudflare (6h) pour éviter de consommer du quota sur des lectures répétées
  const cache = caches.default;
  const cacheKey = new Request('https://liam-web-cache.internal/read?u=' + encodeURIComponent(targetUrl));
  const cached = await cache.match(cacheKey);
  if (cached) {
    const cachedData = await cached.json();
    return jsonResponse({ ...cachedData, cached: true }, 200, request);
  }

  const quota = await checkAndConsumeQuota(env, 'read');
  if (!quota.allowed) {
    return jsonResponse({ ok: false, error: quota.reason || 'Quota journalier atteint.' }, 429, request);
  }

  const headers = {
    'Accept': 'text/markdown, text/plain;q=0.9',
    'User-Agent': 'LiamAssistant/1.0 (https://williamguindon.me)',
  };
  if (env.JINA_API_KEY) {
    headers['Authorization'] = `Bearer ${env.JINA_API_KEY}`;
  }

  const jinaUrl = `https://r.jina.ai/${targetUrl}`;
  let sourceUsed = 'jina';
  let rawMarkdown = '';
  const resp = await fetch(jinaUrl, { headers });
  if (resp.ok) {
    rawMarkdown = await resp.text();
  } else {
    // Fallback direct si Jina Reader limite les requêtes (ex. HTTP 429 sans clé JINA_API_KEY)
    const directResp = await fetch(targetUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LiamAssistant/1.0; +https://williamguindon.me)' },
    });
    if (!directResp.ok) {
      console.log(JSON.stringify({ event: 'read_error', jinaStatus: resp.status, directStatus: directResp.status, url: targetUrl }));
      return jsonResponse({ ok: false, error: `Erreur de lecture (${resp.status}/${directResp.status}).` }, 502, request);
    }
    function stripTagBlock(input, tag) {
      let out = input;
      const openNeedle = `<${tag}`;
      const closeNeedle = `</${tag}`;
      let searchFrom = 0;
      while (searchFrom < out.length) {
        const lower = out.toLowerCase();
        const start = lower.indexOf(openNeedle, searchFrom);
        if (start === -1) break;
        const afterOpen = lower[start + openNeedle.length];
        if (afterOpen && !/[\s>/]/.test(afterOpen)) {
          searchFrom = start + openNeedle.length;
          continue;
        }
        let closeStart = lower.indexOf(closeNeedle, start + openNeedle.length);
        while (closeStart !== -1) {
          const afterClose = lower[closeStart + closeNeedle.length];
          if (!afterClose || /[\s>/]/.test(afterClose)) break;
          closeStart = lower.indexOf(closeNeedle, closeStart + closeNeedle.length);
        }
        if (closeStart === -1) {
          out = out.slice(0, start) + ' ';
          break;
        }
        const closeGt = out.indexOf('>', closeStart + closeNeedle.length);
        out = closeGt === -1
          ? out.slice(0, start) + ' '
          : out.slice(0, start) + ' ' + out.slice(closeGt + 1);
      }
      return out;
    }
    let text = await directResp.text();
    let prevText;
    do {
      prevText = text;
      text = stripTagBlock(stripTagBlock(text, 'script'), 'style');
    } while (text !== prevText);
    do {
      prevText = text;
      text = text.replace(/<[^>]*>/g, ' ');
    } while (text !== prevText);
    const entities = { nbsp: ' ', amp: '&', lt: '<', gt: '>' };
    rawMarkdown = text
      .replace(/&(nbsp|amp|lt|gt);/gi, (m, k) => entities[k.toLowerCase()] || m)
      .replace(/\s+/g, ' ')
      .trim();
    sourceUsed = 'direct';
  }

  const markdown = rawMarkdown.slice(0, MAX_MARKDOWN_CHARS);
  const payload = {
    ok: true,
    source: sourceUsed,
    url: targetUrl,
    markdown,
    truncated: rawMarkdown.length > MAX_MARKDOWN_CHARS,
    remainingReads: quota.remainingReads,
  };

  ctx.waitUntil(cache.put(cacheKey, new Response(JSON.stringify(payload), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=21600' },
  })));

  console.log(JSON.stringify({ event: 'read_ok', url: targetUrl, chars: markdown.length }));
  return jsonResponse(payload, 200, request);
}

async function searchWithTavily(query, maxResults, env) {
  if (!env.LIAM_WEB) throw new Error('Secret LIAM_WEB non configuré');
  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: env.LIAM_WEB,
      query,
      search_depth: 'basic',
      max_results: Math.min(10, Math.max(1, maxResults)),
      include_domains: ALLOWED_SEARCH_DOMAINS,
      include_answer: false,
    }),
  });
  if (!res.ok) throw new Error(`Tavily HTTP ${res.status}`);
  const data = await res.json();
  const filtered = (data.results || [])
    .filter((r) => isAuthorizedUrl(r.url))
    .map((r) => ({
      title: String(r.title || '').slice(0, 200),
      url: r.url,
      snippet: String(r.content || '').slice(0, 1200),
    }));
  return { engine: 'tavily', results: filtered };
}

async function searchWithExa(query, maxResults, env) {
  if (!env.EXA_API_KEY) throw new Error('Secret EXA_API_KEY non configuré');
  const res = await fetch('https://api.exa.ai/search', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': env.EXA_API_KEY,
    },
    body: JSON.stringify({
      query,
      numResults: Math.min(10, Math.max(1, maxResults)),
      includeDomains: ALLOWED_SEARCH_DOMAINS,
      contents: { text: { maxCharacters: 1200 } },
    }),
  });
  if (!res.ok) throw new Error(`Exa HTTP ${res.status}`);
  const data = await res.json();
  const filtered = (data.results || [])
    .filter((r) => isAuthorizedUrl(r.url))
    .map((r) => ({
      title: String(r.title || '').slice(0, 200),
      url: r.url,
      snippet: String(r.text || '').slice(0, 1200),
    }));
  return { engine: 'exa', results: filtered };
}

async function handleSearch(request, env) {
  const body = await request.json().catch(() => null);
  const query = body && typeof body.query === 'string' ? body.query.trim() : '';
  if (query.length < 2 || query.length > 300) {
    return jsonResponse({ ok: false, error: 'Requête invalide (2 à 300 caractères).' }, 400, request);
  }
  const maxResults = Number(body.maxResults) || 5;

  const quota = await checkAndConsumeQuota(env, 'search');
  if (!quota.allowed) {
    return jsonResponse({ ok: false, error: quota.reason || 'Quota journalier atteint.' }, 429, request);
  }

  try {
    const out = await searchWithTavily(query, maxResults, env);
    console.log(JSON.stringify({ event: 'search_ok', engine: out.engine, count: out.results.length }));
    return jsonResponse({ ok: true, ...out, remainingSearches: quota.remainingSearches }, 200, request);
  } catch (tavilyErr) {
    if (env.EXA_API_KEY) {
      try {
        const out = await searchWithExa(query, maxResults, env);
        console.log(JSON.stringify({ event: 'search_fallback_ok', engine: out.engine, count: out.results.length }));
        return jsonResponse({ ok: true, ...out, remainingSearches: quota.remainingSearches }, 200, request);
      } catch (exaErr) {
        console.log(JSON.stringify({ event: 'search_failed', tavily: tavilyErr.message, exa: exaErr.message }));
      }
    }
    console.log(JSON.stringify({ event: 'search_failed', tavily: tavilyErr.message }));
    return jsonResponse({ ok: false, error: 'Recherche temporairement indisponible.' }, 502, request);
  }
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (!isOriginAllowed(request)) {
      return jsonResponse({ ok: false, error: 'Origine non autorisée.' }, 403, request);
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api\/liam-web/, '') || '/';

    if (request.method === 'GET' && (path === '/' || path === '/health')) {
      let quota = null;
      if (env.QUOTA_DO) {
        const id = env.QUOTA_DO.idFromName('global-daily-quota');
        const stub = env.QUOTA_DO.get(id);
        const res = await stub.fetch('https://quota-do/status');
        quota = await res.json().catch(() => null);
      }
      return jsonResponse({ ok: true, service: 'liam-web', sourcesCount: 10, quota }, 200, request);
    }

    if (request.method === 'POST' && path === '/read') {
      return handleRead(request, env, ctx);
    }

    if (request.method === 'POST' && path === '/search') {
      return handleSearch(request, env);
    }

    return jsonResponse({ ok: false, error: 'Route non trouvée.' }, 404, request);
  },
};
