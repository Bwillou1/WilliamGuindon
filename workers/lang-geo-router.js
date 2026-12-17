/**
 * Cloudflare Worker — Routeur géo-linguistique résidentiel & /fr/
 *
 * - /fr et /fr/* : redirige vers la version française (/) en posant le cookie wg_lang=fr
 *   pour éviter toute redirection automatique ultérieure.
 * - / et /index.html :
 *   - Laisse passer les robots d'indexation et les visiteurs ayant déjà choisi leur langue (cookie wg_lang=).
 *   - Détecte les connexions non résidentielles (VPN, proxy, hébergeur, cloud, datacenter)
 *     via request.cf.asn, request.cf.asOrganization et corporateProxy :
 *     ces connexions restent / sont dirigées vers la version anglaise (/en/).
 *   - Pour les connexions résidentielles/mobiles uniquement :
 *     MX -> /es/ ; US/GB/AU/NZ/IE -> /en/ ; CA/FR/autres -> / (français).
 */

const BOT_UA_RE = /(bot|crawler|spider|slurp|googlebot|bingbot|applebot|yandex|duckduckbot|baiduspider|facebookexternalhit|twitterbot|linkedinbot|slackbot|whatsapp|discordbot|telegrambot|pinterest|lighthouse|pagespeed|ahrefs|semrush|mj12bot|curl|wget|python-requests|go-http-client|headless)/i;

const NON_RESIDENTIAL_ASNS = new Set([
  9009,   // M247 (NordVPN / Surfshark / Proton / PIA, etc.)
  14061,  // DigitalOcean
  16509,  // Amazon AWS
  14618,  // Amazon AWS
  15169,  // Google Cloud
  396982, // Google Cloud
  8075,   // Microsoft Azure
  16276,  // OVHcloud
  24940,  // Hetzner
  63949,  // Akamai / Linode
  20473,  // The Constant Company / Vultr / Choopa
  31898,  // Oracle Cloud
  212238, // Datacamp Limited (CDN77 / VPN)
  60068,  // Datacamp Limited
  136787, // PacketHub S.A. (NordVPN)
  396356, // Latitude.sh / Maxihost
  51167,  // Contabo
  12876,  // Scaleway
  49981,  // WorldStream
  36352,  // ColoCrossing
  39351,  // 31173 Services AB (Mullvad)
  198093, // Mullvad / 31173
  209103, // Proton AG
  46562,  // Performive
  53667,  // FranTech / BuyVM
  55286,  // B2 Net Solutions
  29802,  // HVC-AS
  30633,  // Leaseweb USA
  60781,  // Leaseweb Netherlands
  28753,  // Leaseweb Deutschland
  13335,  // Cloudflare (WARP / Workers)
  54113,  // Fastly
  45102,  // Alibaba Cloud
  132203, // Tencent Cloud
  136907, // Huawei Cloud
]);

const NON_RESIDENTIAL_ORG_RE = /\b(vpn|proxy|proxies|hosting|host|cloud|datacenter|data\s*center|vps|colocation|colo|server|servers|dedicated|m247|digitalocean|amazon|aws|google\s*cloud|microsoft|azure|oracle|ovh|hetzner|linode|akamai|vultr|choopa|leaseweb|contabo|scaleway|upcloud|kamatera|frantech|buyvm|rackspace|softlayer|alibaba|tencent|huawei|nordvpn|nord\s*security|mullvad|proton|expressvpn|surfshark|cyberghost|private\s*internet|windscribe|tunnelbear|ipvanish|vyprvpn|hidemyass|purevpn|datacamp|cdn77|zenlayer|gcore|packethub|tzulo|quadranet|psychz|sharktech|reliablesite|hostinger|godaddy|namecheap|ionos|infomaniak|dedibox|aeza|stark\s*industries|31173\s*services|tor\s*exit|exit\s*node)\b/i;

const EN_COUNTRIES = new Set(['US', 'GB', 'AU', 'NZ', 'IE']);
const ES_COUNTRIES = new Set(['MX']);

function getCookie(cookieHeader, name) {
  if (!cookieHeader) return '';
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return part.slice(idx + 1).trim();
  }
  return '';
}

function isNonResidential(cf) {
  if (!cf) return false;
  if (cf.botManagement && cf.botManagement.corporateProxy === true) return true;
  if (typeof cf.asn === 'number' && NON_RESIDENTIAL_ASNS.has(cf.asn)) return true;
  const org = String(cf.asOrganization || '');
  if (org && NON_RESIDENTIAL_ORG_RE.test(org)) return true;
  return false;
}

function redirectResponse(targetUrl, extraHeaders = {}) {
  const headers = new Headers({
    Location: targetUrl,
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    Vary: 'CF-IPCountry, Cookie',
    ...extraHeaders,
  });
  return new Response(null, { status: 302, headers });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    const search = url.search || '';

    // 1. /fr ou /fr/ -> redirection vers la version française avec cookie wg_lang=fr
    if (path === '/fr' || path === '/fr/' || path.startsWith('/fr/')) {
      const subPath = path === '/fr' || path === '/fr/' ? '/' : path.slice(3) || '/';
      const target = `https://williamguindon.me${subPath}${search}`;
      return redirectResponse(target, {
        'Set-Cookie': 'wg_lang=fr; Path=/; Max-Age=31536000; SameSite=Lax; Secure',
        'X-WG-Geo-Mode': 'explicit-fr',
      });
    }

    // 2. Uniquement sur la racine (/ ou /index.html)
    if (path !== '/' && path !== '/index.html') {
      return fetch(request);
    }

    // 3. Laisser passer les bots/crawlers, choix explicite (cookie wg_lang=) ou paramètres spéciaux
    const ua = request.headers.get('user-agent') || '';
    const cf = request.cf || {};
    if (
      (cf.botManagement && cf.botManagement.verifiedBot === true) ||
      BOT_UA_RE.test(ua)
    ) {
      return fetch(request);
    }

    const langCookie = getCookie(request.headers.get('cookie') || '', 'wg_lang');
    if (
      langCookie ||
      url.searchParams.has('lang') ||
      url.searchParams.has('cle') ||
      url.searchParams.has('unlock') ||
      url.searchParams.has('no_geo')
    ) {
      return fetch(request);
    }

    // 4. VPN / Proxy / Datacenter / Cloud -> version anglaise (/en/)
    if (isNonResidential(cf)) {
      return redirectResponse(`https://williamguindon.me/en/${search}`, {
        'X-WG-Geo-Mode': 'vpn-or-datacenter-en',
      });
    }

    // 5. Connexion résidentielle du pays -> redirection automatique selon le pays
    const country = String(cf.country || '').toUpperCase();
    if (ES_COUNTRIES.has(country)) {
      return redirectResponse(`https://williamguindon.me/es/${search}`, {
        'X-WG-Geo-Mode': 'residential-es',
      });
    }
    if (EN_COUNTRIES.has(country)) {
      return redirectResponse(`https://williamguindon.me/en/${search}`, {
        'X-WG-Geo-Mode': 'residential-en',
      });
    }

    // CA, FR, BE, CH, etc. en connexion résidentielle -> reste en français
    const originResp = await fetch(request);
    const resp = new Response(originResp.body, originResp);
    resp.headers.set('Vary', 'CF-IPCountry, Cookie');
    resp.headers.set('X-WG-Geo-Mode', 'residential-fr');
    return resp;
  },
};
