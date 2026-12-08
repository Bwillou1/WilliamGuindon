/**
 * CALQUE DE SUSPENSION TECHNIQUE — williamguindon.me
 * ---------------------------------------------------
 * Masque tout le contenu du site (mise en page, textes, médias, assistant
 * Liam, carte, clavardage…) derrière un avis de suspension technique
 * honnête, tout en CONSERVANT intégralement le code de chaque page.
 *
 * Architecture non destructive et réversible :
 *   - Aucun fichier HTML n'est vidé : le script se contente de poser un
 *     calque plein écran par-dessus le document existant.
 *   - Le drapeau vit dans /data/site-state.json (suspensionActive).
 *     Mettez-le à false (ou un délai épuisé) et le site réapparaît
 *     instantanément, sans redéploiement de code.
 *
 * Paramètres d'urgence, pour vous uniquement :
 *   ?suspension=0   → n'affiche pas le calque pour cette visite
 *   ?atelier=1      → même effet, pensée pour l'admin / l'éditeur
 *   ?suspension=1   → force le calque même en local
 *   (les consoles admin.html, console-admin.html, editeur.html,
 *    state.html, studio.html ne sont jamais masquées)
 */
(function () {
  'use strict';

  var STATE_URL = '/data/site-state.json';
  var BANNER_ID = 'wg-suspension-banner';

  // ---- 1. Pages de travail jamais masquées --------------------------------
  var path = (window.location.pathname || '').toLowerCase();
  var ALWAYS_VISIBLE = [
    'admin.html', 'console-admin.html', 'editeur.html',
    'state.html', 'studio.html', 'navbar.html', '404.html'
  ];
  for (var i = 0; i < ALWAYS_VISIBLE.length; i++) {
    if (path.indexOf(ALWAYS_VISIBLE[i]) !== -1) return;
  }

  // ---- 2. Paramètres d'urgence -------------------------------------------
  var params = new URLSearchParams(window.location.search);
  var override = params.get('suspension');
  var atelier = params.has('atelier') || params.has('admin') || params.has('edition');
  if (override === '0' || override === 'off' || override === 'false') return;
  if (atelier && override !== '1') {
    // Mode atelier : le contenu reste visible, un simple rappel discret.
    document.addEventListener('DOMContentLoaded', function () {
      addWorkshopNote();
    });
    return;
  }

  var forced = override === '1' || override === 'on' || override === 'true';
  var isLocal = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(window.location.hostname) ||
                window.location.protocol === 'file:';
  if (isLocal && !forced) return;

  // Anti-doublon : si security-guard.js a déjà posé un calque plein écran
  // (maintenance, blackout, mode radical…), on n'en ajoute pas un second.
  function overlayAlreadyVisible() {
    var ids = ['maint-wrapper', 'panic-text-only-wrapper', 'radical4-wrapper',
               'radical5-wrapper', 'legal-notice-wrapper', 'cce-vault-wrapper'];
    for (var k = 0; k < ids.length; k++) {
      var el = document.getElementById(ids[k]);
      if (el && el.offsetParent !== null) return true;
    }
    return false;
  }

  // ---- 3. Lecture du drapeau ---------------------------------------------
  function readFlag() {
    // 1) Lecture immédiate d'un état mémorisé par security-guard.js ou par
    //    une visite précédente : garantit un affichage sans clignotement.
    try {
      var stored = localStorage.getItem('wg_radical_site_state') ||
                   sessionStorage.getItem('wg_radical_site_state');
      if (stored) {
        var cachedFlag = evaluate(JSON.parse(stored));
        if (cachedFlag) return cachedFlag;
      }
    } catch (_) {}
    // 2) Sinon, interrogation du drapeau public (fichier statique, très léger).
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', STATE_URL + '?_t=' + Date.now(), false); // synchrone : avant le premier rendu utile
      xhr.send(null);
      if (xhr.status >= 200 && xhr.status < 300 && xhr.responseText) {
        var data = JSON.parse(xhr.responseText);
        return evaluate(data);
      }
    } catch (_) {}
    return null;
  }

  function evaluate(state) {
    if (!state || typeof state !== 'object') return null;
    if (!state.suspensionActive) return null;
    var until = Number(state.suspensionUntil) || 0;
    if (until > 0 && Date.now() > until) return null; // échéance atteinte : retour automatique du site
    return {
      message: state.suspensionMessage || '',
      showBackLink: state.suspensionShowBackLink !== false,
      since: state.suspensionSince || ''
    };
  }

  var flag = forced ? { message: '', showBackLink: true, since: '' } : readFlag();
  if (!flag) return;
  // Armement immédiat : le contenu du body reste invisible jusqu'au rendu du
  // calque, ce qui évite tout clignotement de la page originale.
  try {
    document.documentElement.classList.add('wg-susp-pending');
    injectStyles();
  } catch (_) {}

  // ---- 4. Langue ---------------------------------------------------------
  function pickLang() {
    try {
      var stored = localStorage.getItem('wg_lang') || localStorage.getItem('site_lang');
      if (stored && /^(fr|en|es)$/.test(stored)) return stored;
    } catch (_) {}
    var seg = path.split('/')[1];
    if (seg === 'en' || seg === 'es') return seg;
    var nav = (navigator.language || 'fr').slice(0, 2).toLowerCase();
    if (nav === 'en' || nav === 'es') return nav;
    return 'fr';
  }

  var LANG = pickLang();
  var T = (window.WG_SUSPENSION_TEXT && window.WG_SUSPENSION_TEXT[LANG]) ||
          (window.WG_SUSPENSION_TEXT && window.WG_SUSPENSION_TEXT.fr) || {};
  var P = window.WG_SUSPENSION_PATHS || {
    prompt: '/assets/data/prompt-systeme-sem-26-003.txt',
    github: 'https://github.com/Bwillou1/WilliamGuindon',
    cec: 'https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/',
    email: 'contact@williamguindon.me',
    mcp: 'https://williamguindon.me/mcp'
  };

  var MCP_JSON = '{"mcpServers":{"sem-26-003-greffe":{"url":"' + P.mcp + '"}}}';

  // ---- 5. Styles (aucun style inline : compatible CSP « unsafe-inline » off)
  function injectStyles() {
    if (document.getElementById('wg-suspension-styles')) return;
    var css = [
      'html.wg-susp-pending body{visibility:hidden;}',
      '#wg-suspension{visibility:visible;position:fixed;inset:0;z-index:2147483600;overflow-y:auto;-webkit-overflow-scrolling:touch;',
      'background:#070b0a;color:#e8f2ec;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;',
      'line-height:1.62;font-size:16px;text-align:left;padding:clamp(20px,5vw,64px) 20px 56px;}',
      '#wg-suspension *{box-sizing:border-box;}',
      '#wg-suspension .wgs-wrap{max-width:820px;margin:0 auto;}',
      '#wg-suspension .wgs-badge{display:inline-flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.08em;',
      'text-transform:uppercase;font-weight:700;color:#f5c26b;background:rgba(245,194,107,.09);',
      'border:1px solid rgba(245,194,107,.35);border-radius:999px;padding:6px 14px;margin-bottom:22px;}',
      '#wg-suspension .wgs-dot{width:7px;height:7px;border-radius:50%;background:#f5c26b;}',
      '#wg-suspension h1{font-size:clamp(26px,5.2vw,40px);line-height:1.16;margin:0 0 18px;font-weight:800;letter-spacing:-.02em;color:#ffffff;}',
      '#wg-suspension .wgs-lead{font-size:clamp(16px,2.4vw,18.5px);color:#c6d6cd;margin:0 0 16px;}',
      '#wg-suspension .wgs-apology{font-size:clamp(15px,2.2vw,17px);color:#e8f2ec;background:#101a16;',
      'border-left:3px solid #4ade80;border-radius:0 12px 12px 0;padding:16px 20px;margin:22px 0 34px;}',
      '#wg-suspension h2{font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#7f9c8b;',
      'font-weight:700;margin:34px 0 14px;}',
      '#wg-suspension .wgs-card{background:#0d1411;border:1px solid #1d2a24;border-radius:14px;padding:20px 22px;margin-bottom:14px;}',
      '#wg-suspension .wgs-card h3{font-size:17px;margin:0 0 8px;font-weight:700;color:#ffffff;}',
      '#wg-suspension .wgs-card p{font-size:14.5px;color:#a9bfb3;margin:0 0 14px;}',
      '#wg-suspension .wgs-card p:last-child{margin-bottom:0;}',
      '#wg-suspension .wgs-actions{display:flex;flex-wrap:wrap;gap:10px;}',
      '#wg-suspension a.wgs-btn,#wg-suspension button.wgs-btn{display:inline-flex;align-items:center;gap:7px;',
      'font-size:13.5px;font-weight:700;border-radius:9px;padding:10px 16px;text-decoration:none;cursor:pointer;',
      'border:1px solid #2c3d35;background:#16211c;color:#dcefe4;font-family:inherit;transition:background .15s,border-color .15s;}',
      '#wg-suspension a.wgs-btn:hover,#wg-suspension button.wgs-btn:hover{background:#1d2c25;border-color:#3d5449;}',
      '#wg-suspension a.wgs-btn-primary,#wg-suspension button.wgs-btn-primary{background:#22c55e;border-color:#22c55e;color:#04210f;}',
      '#wg-suspension a.wgs-btn-primary:hover,#wg-suspension button.wgs-btn-primary:hover{background:#3ad877;border-color:#3ad877;}',
      '#wg-suspension pre.wgs-code{margin:10px 0 0;background:#060a08;border:1px solid #1d2a24;border-radius:10px;',
      'padding:14px 16px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;',
      'color:#8fe0ad;overflow-x:auto;white-space:pre;}',
      '#wg-suspension .wgs-foot{margin-top:38px;padding-top:20px;border-top:1px solid #1d2a24;',
      'font-size:12.5px;color:#6f8779;display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;}',
      '#wg-suspension .wgs-foot a{color:#8fa89a;text-decoration:underline;}',
      '#wg-suspension .wgs-status{font-size:13px;color:#f5c26b;margin:10px 0 0;min-height:1em;}',
      'body.wg-suspended{overflow:hidden !important;}',
      '#' + BANNER_ID + '{position:fixed;bottom:14px;left:14px;z-index:2147483600;background:#1a1408;color:#f5c26b;',
      'border:1px solid #6b5320;border-radius:10px;padding:8px 14px;font:600 12px/1.4 system-ui,sans-serif;}'
    ].join('');
    var style = document.createElement('style');
    style.id = 'wg-suspension-styles';
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  // ---- 6. Utilitaires ----------------------------------------------------
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function copyText(text, button, okLabel) {
    var original = button.getAttribute('data-label') || button.textContent;
    button.setAttribute('data-label', original);
    function done() {
      button.textContent = okLabel;
      setTimeout(function () { button.textContent = original; }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { fallback(); });
    } else {
      fallback();
    }
    function fallback() {
      try {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', 'readonly');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        area.remove();
        done();
      } catch (_) {}
    }
  }

  // ---- 7. Contenu du calque ---------------------------------------------
  function html(extraMessage) {
    var blocks = [];

    blocks.push(
      '<div class="wgs-badge"><span class="wgs-dot"></span>' + esc(T.label) + '</div>',
      '<h1>' + esc(T.title) + '</h1>'
    );

    if (extraMessage) {
      blocks.push('<p class="wgs-lead">' + esc(extraMessage) + '</p>');
    }

    blocks.push(
      '<p class="wgs-lead">' + esc(T.lead) + '</p>',
      '<p class="wgs-apology">' + esc(T.apology) + '</p>',
      '<h2>' + esc(T.keepTitle) + '</h2>',

      '<div class="wgs-card">',
      '<h3>' + esc(T.promptTitle) + '</h3>',
      '<p>' + esc(T.promptDesc) + '</p>',
      '<div class="wgs-actions">',
      '<a class="wgs-btn wgs-btn-primary" href="' + esc(P.prompt) + '" download>' + esc(T.promptDownload) + '</a>',
      '<button type="button" class="wgs-btn" data-wgs-copy="prompt">' + esc(T.promptCopy) + '</button>',
      '</div>',
      '<p class="wgs-status" data-wgs-status></p>',
      '</div>',

      '<div class="wgs-card">',
      '<h3>' + esc(T.mcpTitle) + '</h3>',
      '<p>' + esc(T.mcpDesc) + '</p>',
      '<pre class="wgs-code">' + esc(MCP_JSON) + '</pre>',
      '<div class="wgs-actions">',
      '<button type="button" class="wgs-btn" data-wgs-copy="mcp">' + esc(T.mcpCopy) + '</button>',
      '</div>',
      '<p class="wgs-status" data-wgs-status></p>',
      '</div>',

      '<div class="wgs-card">',
      '<h3>' + esc(T.assetsTitle) + '</h3>',
      '<p>' + esc(T.assetsDesc) + '</p>',
      '<div class="wgs-actions">',
      '<a class="wgs-btn" href="' + esc(P.github) + '" target="_blank" rel="noopener noreferrer">' + esc(T.githubLink) + '</a>',
      '<a class="wgs-btn" href="' + esc(P.cec) + '" target="_blank" rel="noopener noreferrer">' + esc(T.cecLink) + '</a>',
      '</div>',
      '</div>',

      '<div class="wgs-card">',
      '<h3>' + esc(T.contactTitle) + '</h3>',
      '<p>' + esc(T.contactDesc) + '</p>',
      '<div class="wgs-actions">',
      '<a class="wgs-btn" href="mailto:' + esc(P.email) + '">' + esc(P.email) + '</a>',
      '</div>',
      '</div>'
    );

    if (flag.showBackLink) {
      blocks.push(
        '<div class="wgs-card">',
        '<h3>' + esc(T.backLabel) + '</h3>',
        '<p>' + esc(T.backHint) + '</p>',
        '<div class="wgs-actions">',
        '<a class="wgs-btn" href="' + esc(window.location.pathname) + '?suspension=0">' + esc(T.backLabel) + '</a>',
        '</div>',
        '</div>'
      );
    }

    blocks.push('<div class="wgs-foot">' + esc(T.footNote) + '</div>');

    return '<div class="wgs-wrap">' + blocks.join('') + '</div>';
  }

  // ---- 8. Rendu ---------------------------------------------------------
  function releasePending() {
    try { document.documentElement.classList.remove('wg-susp-pending'); } catch (_) {}
  }

  function render() {
    if (document.getElementById('wg-suspension')) { releasePending(); return; }
    if (overlayAlreadyVisible()) { releasePending(); return; }
    injectStyles();

    var overlay = document.createElement('div');
    overlay.id = 'wg-suspension';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', T.title || 'Suspension');
    overlay.setAttribute('data-wg-suspension', '1');
    overlay.innerHTML = html(flag.message);

    // Le document d'origine reste intact dans le DOM (aucune suppression) :
    // on le rend simplement inerte et invisible au clavier / lecteur d'écran.
    var root = document.body || document.documentElement;
    root.classList.add('wg-suspended');
    var children = root.children;
    for (var j = 0; j < children.length; j++) {
      var node = children[j];
      if (node === overlay || node.tagName === 'SCRIPT' || node.tagName === 'STYLE') continue;
      node.setAttribute('aria-hidden', 'true');
      node.setAttribute('data-wg-behind-suspension', '1');
      node.style.visibility = 'hidden';
    }
    root.appendChild(overlay);
    releasePending();

    // Copie du prompt officiel (chargé à la demande depuis le .txt public).
    var promptCache = null;
    function getPrompt(cb) {
      if (promptCache) { cb(promptCache); return; }
      fetch(P.prompt, { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (txt) {
          promptCache = txt || '';
          cb(promptCache);
        })
        .catch(function () { cb(''); });
    }

    overlay.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('[data-wgs-copy]') : null;
      if (!btn) return;
      var kind = btn.getAttribute('data-wgs-copy');
      var status = btn.parentNode.parentNode.querySelector('[data-wgs-status]');
      if (status) status.textContent = '';

      if (kind === 'mcp') {
        copyText(MCP_JSON, btn, T.promptCopied);
        return;
      }
      getPrompt(function (txt) {
        if (!txt) {
          if (status) {
            status.textContent = (LANG === 'en')
              ? 'Copy failed: open the .txt file directly.'
              : (LANG === 'es')
                ? 'Error al copiar: abra el archivo .txt directamente.'
                : 'Copie impossible : ouvrez directement le fichier .txt.';
          }
          return;
        }
        // On ne copie que le bloc entre les deux séparateurs.
        var start = txt.indexOf('DÉBUT DU PROMPT SYSTÈME');
        var end = txt.indexOf('FIN DU PROMPT SYSTÈME');
        var payload = txt;
        if (start !== -1 && end !== -1) {
          payload = txt.slice(txt.indexOf('---', start) + 3, end);
          payload = payload.replace(/^-{3,}\s*$/gm, '').trim();
        }
        copyText(payload, btn, T.promptCopied);
      });
    });

    // Échap : rien à fermer, mais on garde le focus dans le calque.
    overlay.setAttribute('tabindex', '-1');
    try { overlay.focus({ preventScroll: true }); } catch (_) {}
  }

  function addWorkshopNote() {
    injectStyles();
    if (document.getElementById(BANNER_ID)) return;
    var banner = document.createElement('div');
    banner.id = BANNER_ID;
    banner.textContent = 'Mode atelier — calque de suspension désactivé pour cette visite';
    (document.body || document.documentElement).appendChild(banner);
  }

  // ---- 9. Démarrage -----------------------------------------------------
  if (document.body) {
    render();
  } else if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render, { once: true });
    // Filet de sécurité si DOMContentLoaded a déjà été consommé.
    setTimeout(function () { if (document.body) render(); }, 600);
  } else {
    render();
  }
})();
