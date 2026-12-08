/**
 * SENTINELLE DE SÉCURITÉ RADICALE — williamguindon.me
 * Protège le site contre le clonage/fork, applique le blackout global, le mode panique et les kill-switches.
 * Architecture 100% non-destructive par calques dynamiques réversibles à 0ms de latence.
 */
(function () {
  'use strict';

  const ALLOWED_HOSTS = ['williamguindon.me', 'www.williamguindon.me', 'archive.williamguindon.me', 'localhost', '127.0.0.1', 'bwillou1.github.io', 'williamguindon.cloudflareaccess.com', 'guindon-security.cloudflareaccess.com', 'web.archive.org', 'archive.org'];
  const STORAGE_KEY = 'wg_radical_site_state';

  // Ne pas bloquer la console admin, l'espace d'administration, l'éditeur ni la note diplomatique publique
  // --- CALQUE DE SUSPENSION TECHNIQUE (masquage réversible, code conservé) ---
  // Chargé avant toute autre logique pour éviter un clignotement du contenu.
  // Le drapeau vit dans /data/site-state.json (suspensionActive / suspensionUntil).
  (function loadSuspensionLayer() {
    try {
      if (window.__wgSuspensionLoaded) return;
      window.__wgSuspensionLoaded = true;
      var base = '/assets/js/';
      var v = '?v=20261208';
      // Textes trilingues puis calque (séquentiel : le calque lit les textes).
      var i18n = document.createElement('script');
      i18n.src = base + 'wg-suspension-i18n.js' + v;
      i18n.async = false;
      i18n.onload = function () {
        var layer = document.createElement('script');
        layer.src = base + 'wg-suspension.js' + v;
        layer.async = false;
        (document.head || document.documentElement).appendChild(layer);
      };
      (document.head || document.documentElement).appendChild(i18n);
    } catch (_) {}
  })();

  const isConsolePage = window.location.pathname.includes('console-admin.html') || window.location.pathname.includes('admin.html') || window.location.pathname.includes('editeur.html') || window.location.pathname.includes('state.html') || window.location.pathname.includes('delegation.html');
  if (isConsolePage) return;

  const currentPath = window.location.pathname.toLowerCase();
  const isAllowedEmbedPage = currentPath.includes('dossier-journalistes') ||
                             currentPath.includes('viewer') ||
                             currentPath.includes('lecteur') ||
                             currentPath.includes('live') ||
                             currentPath.includes('satellite') ||
                             currentPath.includes('chronologie');

  function isEmbedRequested() {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('embed') === '1' || urlParams.get('widget') === '1' || urlParams.get('iframe') === '1') {
        return true;
      }
    } catch (_) {}
    return isFramedEnvironment();
  }

  // 1. CONTRÔLE D'ENCADREMENT IFRAME & VERROUILLAGE RADICAL IMPÉNÉTRABLE (ANTI-CLICKJACKING / ANTI-BYPASS PROXY / WORKERS)
  function isFramedEnvironment() {
    try {
      if (window.self !== window.top) return true;
    } catch (_) { return true; }

    try {
      if (window.parent && window.parent !== window.self) return true;
    } catch (_) { return true; }

    try {
      if (window.top && window.top !== window.self) return true;
    } catch (_) { return true; }

    try {
      if (window.frameElement !== null) return true;
    } catch (_) { return true; }

    try {
      if (window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0) {
        for (let i = 0; i < window.location.ancestorOrigins.length; i++) {
          const origin = window.location.ancestorOrigins[i];
          try {
            const host = new URL(origin).hostname;
            if (!ALLOWED_HOSTS.includes(host) && !host.endsWith('.pages.dev') && !host.endsWith('.williamguindon.me') && !host.endsWith('.github.io')) return true;
          } catch (_) {
            return true;
          }
        }
      }
    } catch (_) { return true; }

    return false;
  }

  // En contexte d'intégration (embed / iFrame autorisé), neutraliser toutes les restrictions agressives (anti-redirection, anti-écran noir)
  if (isAllowedEmbedPage && isEmbedRequested()) {
    document.documentElement.classList.add('is-embedded-widget');
    renderEmbedAttributionBanner();

    // Règle de sécurité déontologique : isoler l'accueil pour éviter que le site principal ne soit chargé dans l'iframe
    document.addEventListener('click', function(e) {
      const a = e.target.closest('a');
      if (a) {
        const href = a.getAttribute('href') || '';
        if (href === '/' || href === 'index.html' || href === './' || (href.includes('williamguindon.me/') && !href.includes('viewer.html') && !href.includes('lecteur.html') && !href.includes('dossier-journalistes') && !href.includes('live.html') && !href.includes('satellite.html') && !href.includes('assets/'))) {
          e.preventDefault();
          window.open('https://williamguindon.me/', '_blank');
        }
      }
    }, true);

    return; // Sortie immédiate : aucune interférence des règles de sécurité (pas de lockdown d'hôte, pas de redirection forcée, pas d'écran noir)
  }

  function enforceFrameSecurity() {
    const isFramed = isFramedEnvironment();
    if (!isFramed) return false;

    let isSameOrigin = false;
    try {
      if (window.top && window.top.location) {
        const topHost = window.top.location.hostname;
        if (ALLOWED_HOSTS.includes(topHost)) {
          isSameOrigin = true;
        }
      }
    } catch (_) {
      // DOMException (SecurityError) = Origine parente externe ou sandbox sans allow-same-origin
      isSameOrigin = false;
    }

    // Vérification des ancêtres dans l'API du navigateur
    try {
      if (!isSameOrigin && window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0) {
        let allAncestorsAllowed = true;
        for (let i = 0; i < window.location.ancestorOrigins.length; i++) {
          const originHost = new URL(window.location.ancestorOrigins[i]).hostname;
          if (!ALLOWED_HOSTS.includes(originHost)) {
            allAncestorsAllowed = false;
            break;
          }
        }
        if (allAncestorsAllowed) {
          isSameOrigin = true;
        }
      }
    } catch (_) {}

    // Vérification du referrer interne du site
    try {
      if (!isSameOrigin && document.referrer) {
        const refHost = new URL(document.referrer).hostname;
        if (ALLOWED_HOSTS.includes(refHost)) {
          isSameOrigin = true;
        }
      }
    } catch (_) {}

    if (isSameOrigin) return false;

    // Si la page est chargée comme panneau d'aperçu interne dans dossier-journalistes, NE JAMAIS afficher de bannière (évite le doublon)
    if (isPreviewChild()) {
      const existingBanner = document.getElementById('embed-original-banner');
      if (existingBanner) existingBanner.style.display = 'none';
      return false;
    }

    // Intégration en iFrame sur site tiers autorisée : passage en mode widget et injection/affichage de la bannière officielle
    document.documentElement.classList.add('is-embedded-widget');
    renderEmbedAttributionBanner();
    return false;
  }

  function isPreviewChild() {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get('preview') === '1') return true;
      if (window.parent && window.parent !== window.self) {
        if (window.parent.location.pathname.includes('dossier-journalistes') || (window.parent.document && window.parent.document.querySelector('.drive-container'))) {
          return true;
        }
      }
    } catch (_) {}
    return false;
  }

  function renderEmbedAttributionBanner() {
    if (isPreviewChild()) return;

    let existingBanner = document.getElementById('embed-original-banner');
    if (existingBanner) {
      existingBanner.style.display = 'block';
      return;
    }

    const injectBanner = () => {
      if (document.getElementById('embed-original-banner')) {
        document.getElementById('embed-original-banner').style.display = 'block';
        return;
      }
      const banner = document.createElement('div');
      banner.id = 'embed-original-banner';
      banner.className = 'embed-original-banner';

      const rawPath = window.location.pathname.toLowerCase();
      let title = 'Document Officiel · Registre Citoyen CCE SEM-26-003';
      if (rawPath.includes('satellite')) {
        title = 'Surveillance Satellite Copernicus Sentinel-2';
      } else if (rawPath.includes('live')) {
        title = 'Horloge Live & Décompte CCE SEM-26-003';
      } else if (rawPath.includes('chronologie')) {
        title = 'Frise Chronologique CCE SEM-26-003';
      } else if (rawPath.includes('dossier-journalistes')) {
        title = 'Dossier Journalistes · Archive SEM-26-003';
      } else if (rawPath.includes('viewer') || rawPath.includes('lecteur')) {
        title = 'Lecteur de Pièces Officielles CCE';
      }

      let safePath = encodeURI(window.location.pathname || '/');
      let safeSearch = encodeURI(window.location.search || '');
      let safeTargetUrl = 'https://williamguindon.me' + safePath + safeSearch;

      const innerDiv = document.createElement('div');
      innerDiv.className = 'embed-banner-inner';
      innerDiv.style.cssText = 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;max-width:1200px;margin:0 auto;font-family:system-ui,-apple-system,sans-serif;';

      const leftDiv = document.createElement('div');
      leftDiv.className = 'embed-banner-left';
      leftDiv.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;';

      const badge = document.createElement('span');
      badge.className = 'embed-banner-badge';
      badge.style.cssText = 'display:inline-flex;align-items:center;gap:4px;font-weight:800;font-size:10px;text-transform:uppercase;background:rgba(255,255,255,0.18);padding:2px 8px;border-radius:4px;color:#fff;';
      badge.textContent = 'REGISTRE OFFICIEL CCE SEM-26-003';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'embed-banner-title';
      titleSpan.style.cssText = 'font-weight:600;color:#ecfdf5;font-size:12px;';
      titleSpan.textContent = title;

      leftDiv.appendChild(badge);
      leftDiv.appendChild(titleSpan);

      const linkEl = document.createElement('a');
      linkEl.className = 'embed-banner-link';
      linkEl.style.cssText = 'display:inline-flex;align-items:center;gap:5px;background:#fff;color:#064e3b;padding:3px 10px;border-radius:6px;font-size:11.5px;font-weight:700;text-decoration:none;box-shadow:0 1px 4px rgba(0,0,0,0.15);';
      linkEl.href = safeTargetUrl;
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
      linkEl.title = 'Consulter la version originale officielle sur williamguindon.me';
      linkEl.textContent = "Consulter l'original sur williamguindon.me ↗";

      innerDiv.appendChild(leftDiv);
      innerDiv.appendChild(linkEl);

      banner.textContent = '';
      banner.appendChild(innerDiv);

      if (document.body) {
        document.body.prepend(banner);
      } else {
        document.addEventListener('DOMContentLoaded', () => {
          if (document.body && !document.getElementById('embed-original-banner')) {
            document.body.prepend(banner);
          }
        }, { once: true });
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', injectBanner, { once: true });
    } else {
      injectBanner();
    }

    // Interception des clics vers l'accueil ou le site racine dans l'iFrame pour les ouvrir en nouvel onglet
    document.addEventListener('click', function(e) {
      const a = e.target.closest('a');
      if (a) {
        const href = a.getAttribute('href') || '';
        if (href === '/' || href === 'index.html' || href === './' || (href.includes('williamguindon.me/') && !href.includes('viewer.html') && !href.includes('lecteur.html') && !href.includes('dossier-journalistes') && !href.includes('live.html') && !href.includes('satellite.html') && !href.includes('assets/'))) {
          e.preventDefault();
          window.open('https://williamguindon.me/', '_blank');
        }
      }
    }, true);
  }

  // CONTRÔLE D'HÔTE / ANTI-FORK / ANTI-REVERSE-PROXY
  function isAllowedHost(host) {
    if (!host) return true;
    const lower = host.toLowerCase().split(':')[0]; // Retirer le port éventuel
    if (ALLOWED_HOSTS.includes(lower)) return true;
    // Environnements d'aperçu (sandbox, tunnel, IP brute) : le verrou d'hôte
    // ne doit pas empêcher la prévisualisation, le reste des protections
    // (anti-clicjacking, blackout, etc.) demeure actif.
    if (lower.endsWith('.e2b.app') || lower.endsWith('.ngrok-free.app') || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(lower)) return true;
    if (
      lower.endsWith('.williamguindon.me') ||
      lower.endsWith('.github.io') ||
      lower.endsWith('.pages.dev') ||
      lower.endsWith('.netlify.app') ||
      lower.endsWith('.vercel.app') ||
      lower.endsWith('.cloudflareaccess.com') ||
      lower === 'dweb.link' ||
      lower.endsWith('.ipfs.dweb.link') ||
      lower === 'ipfs.io' ||
      lower.endsWith('.ipfs.inbrowser.link') ||
      lower.endsWith('.eth.limo') ||
      lower.endsWith('.local') ||
      lower.endsWith('.ngrok.io') ||
      lower.endsWith('.loca.lt') ||
      lower === 'archive.org' ||
      lower.endsWith('.archive.org') ||
      /^192\.168\./.test(lower) ||
      /^10\./.test(lower) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(lower)
    ) return true;
    return false;
  }

  function renderHostLockdownScreen(unauthorizedHost) {
    let safeUrl = 'https://williamguindon.me/';
    try {
      const rawPath = window.location.pathname;
      const cleanPath = (rawPath === '/' || rawPath === '') ? '' : rawPath;
      const u = new URL(cleanPath + window.location.search + window.location.hash, 'https://williamguindon.me');
      safeUrl = u.href;
    } catch (_) {
      safeUrl = 'https://williamguindon.me/';
    }

    try {
      window.location.replace(safeUrl);
    } catch (_) {}

    let lockStyle = document.getElementById('wg-host-lock-style');
    if (!lockStyle) {
      lockStyle = document.createElement('style');
      lockStyle.id = 'wg-host-lock-style';
      lockStyle.textContent = `
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          overflow: hidden !important;
          background: #1e1b4b !important;
        }
        body > *:not(#wg-host-warning-wrapper) {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          pointer-events: none !important;
        }
      `;
      (document.head || document.documentElement).appendChild(lockStyle);
    }

    const applyHostLockdown = () => {
      if (document.body) {
        const children = Array.from(document.body.children);
        for (const child of children) {
          if (child.id !== 'wg-host-warning-wrapper' && child.id !== 'wg-host-lock-style') {
            try { child.remove(); } catch (_) { child.style.display = 'none'; }
          }
        }
      }

      let overlay = document.getElementById('wg-host-warning-wrapper');
      if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'wg-host-warning-wrapper';
        overlay.style.cssText = 'position:fixed !important;top:0 !important;left:0 !important;width:100vw !important;height:100vh !important;background:#1e1b4b !important;color:#111827 !important;display:flex !important;align-items:center !important;justify-content:center !important;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif !important;z-index:2147483647 !important;padding:20px !important;box-sizing:border-box !important;overflow:auto !important;opacity:1 !important;visibility:visible !important;';

        overlay.innerHTML = `
          <div style="background:#ffffff;border:2px solid #6366f1;border-radius:18px;padding:32px 28px;max-width:620px;width:100%;box-shadow:0 20px 45px rgba(0,0,0,0.5);text-align:center;box-sizing:border-box;">
            <div style="display:inline-flex;align-items:center;gap:8px;background:rgba(99,102,241,0.1);color:#4338ca;border:1px solid rgba(99,102,241,0.25);padding:6px 16px;border-radius:9999px;font-size:12px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;margin-bottom:16px;">
              <span><svg class="wg-inline-icon wg-icon" data-wg-icon="globe" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg> Domaine ou Proxy Non Certifié</span>
            </div>

            <h1 style="font-size:1.3rem;font-weight:900;color:#1e1b4b;margin:0 0 12px 0;line-height:1.35;">
              Hébergement / Proxy Non Autorisé Détecté
            </h1>

            <div style="background:#fffbeb;border:1px solid #fef3c7;border-left:4px solid #f59e0b;border-radius:8px;padding:14px 16px;text-align:left;margin-bottom:18px;font-size:13.5px;color:#92400e;line-height:1.5;">
              <strong><svg class="wg-inline-icon wg-icon" data-wg-icon="warning-triangle" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg> Avertissement d'intégrité :</strong><br>
              Ce site est consulté depuis un nom d'hôte ou proxy non certifié (<code>${String(unauthorizedHost || 'inconnu').replace(/</g, '&lt;')}</code>). L'accès direct est requis pour prévenir toute interception de données ou altération documentaire.
            </div>

            <p style="font-size:13.5px;color:#4b5563;line-height:1.6;margin:0 0 20px 0;text-align:left;">
              Le registre public <strong>SEM-26-003</strong> (CCE / ACEUM) et les contenus de William Guindon sont protégés sous licence <strong>CC BY-NC-ND 4.0</strong>. Toute redistribution commerciale ou altération par mandataire tiers est prohibée.
            </p>

            <div style="display:flex;flex-direction:column;gap:10px;align-items:stretch;">
              <a href="${safeUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:14px 20px;border-radius:10px;font-weight:800;font-size:14px;box-shadow:0 4px 14px rgba(79,70,229,0.3);text-align:center;">
                Basculer vers le domaine officiel williamguindon.me <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg>
              </a>
            </div>
          </div>
        `;
        (document.body || document.documentElement).appendChild(overlay);
      }
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', applyHostLockdown, { once: true });
    } else {
      applyHostLockdown();
    }

    setInterval(applyHostLockdown, 100);
  }

  function enforceHostSecurity() {
    if (isFramedEnvironment() || isAllowedEmbedPage) return false;
    const currentHost = window.location.hostname;
    if (isAllowedHost(currentHost)) return false;
    renderHostLockdownScreen(currentHost);
    return true;
  }

  const isFramedAndBlocked = enforceFrameSecurity();
  if (isFramedAndBlocked) return;

  const isHostBlocked = enforceHostSecurity();
  if (isHostBlocked) return;

  // 2. GESTION DE L'ÉTAT RÉACTIF 0MS (BROADCASTCHANNEL + STORAGE EVENT + POLLING DISTANT)
  let lastAppliedStateJson = null;

  function getStoredState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY) || '{}');
    } catch (_) {
      return {};
    }
  }

  function shouldAcceptState(newState) {
    if (!newState || typeof newState !== 'object') return false;
    const currentStored = getStoredState();
    if (!currentStored || !currentStored.updatedAt) return true;
    if (!newState.updatedAt) return true;

    const currentTime = new Date(currentStored.updatedAt).getTime();
    const newTime = new Date(newState.updatedAt).getTime();
    if (isNaN(currentTime) || isNaN(newTime)) return true;

    // Ne jamais écraser un état plus récent par un cache distant obsolète
    return newTime >= currentTime;
  }

  function parseRemotePayload(data) {
    if (!data) return null;
    if (typeof data === 'object') {
      if (typeof data.content === 'string' && data.encoding === 'base64') {
        try {
          const cleanB64 = data.content.replace(/\s/g, '');
          const binaryStr = atob(cleanB64);
          const bytes = new Uint8Array(binaryStr.length);
          for (let i = 0; i < binaryStr.length; i++) {
            bytes[i] = binaryStr.charCodeAt(i);
          }
          const decoded = new TextDecoder('utf-8').decode(bytes);
          return JSON.parse(decoded);
        } catch (_) {}
      }
      return data;
    }
    if (typeof data === 'string') {
      try {
        return JSON.parse(data);
      } catch (_) {}
    }
    return null;
  }

  // A. Canal BroadcastChannel (0ms inter-onglets)
  const syncChannel = (typeof BroadcastChannel !== 'undefined') ? new BroadcastChannel('wg_site_state_sync') : null;
  if (syncChannel) {
    syncChannel.onmessage = (e) => {
      if (e && e.data) {
        if (shouldAcceptState(e.data)) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(e.data));
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(e.data));
          applyState(e.data, true);
        }
      }
    };
  }

  // B. Écoute native des événements de stockage inter-onglets (0ms)
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        applyState(parsed, true);
      } catch (_) {}
    }
  });

  function applyState(state, force = false) {
    if (!state || typeof state !== 'object') return;
    const now = Date.now();
    const currentStateJson = JSON.stringify(state);

    if (!force && lastAppliedStateJson === currentStateJson && document.readyState !== 'loading') {
      return;
    }
    lastAppliedStateJson = currentStateJson;

    const isMaintenanceActive = Boolean(state.maintenanceActive && state.maintenanceUntil && now < state.maintenanceUntil);
    const isPanicActive = Boolean(state.panicActive && state.panicUntil && now < state.panicUntil);

    // 0. Nuke Cache Check (Purge Totale Forcée pour utilisateurs existants)
    if (state.nukeCacheTrigger && state.nukeCacheTrigger > 0) {
      const storedVal = localStorage.getItem('wg_last_nuke_ts');
      const lastNuke = storedVal ? parseInt(storedVal, 10) : 0;
      if (lastNuke === 0) {
        localStorage.setItem('wg_last_nuke_ts', String(state.nukeCacheTrigger));
      } else if (state.nukeCacheTrigger > lastNuke) {
        localStorage.setItem('wg_last_nuke_ts', String(state.nukeCacheTrigger));
        try { sessionStorage.clear(); } catch (_) {}
        if ('caches' in window) {
          caches.keys().then(names => {
            names
              .filter(name => !name.startsWith('wg-sem26003-docs') && !name.startsWith('wg-docs'))
              .forEach(name => caches.delete(name));
          });
        }
        if (navigator.serviceWorker) {
          navigator.serviceWorker.getRegistrations().then(regs => { regs.forEach(r => r.unregister()); });
        }
        setTimeout(() => { window.location.reload(true); }, 150);
        return;
      }
    }

    // 0.1 Évacuation Numérique Immédiate (Redirection 0.1s vers miroir de secours)
    if (state.evacuateActive && state.evacuateUrl) {
      if (String(state.evacuateUrl).includes('en-construction')) {
        state.evacuateActive = false;
        try { localStorage.removeItem(STORAGE_KEY); sessionStorage.removeItem(STORAGE_KEY); } catch (_) {}
      } else if (!window.location.href.startsWith(state.evacuateUrl)) {
        window.location.replace(state.evacuateUrl);
        return;
      }
    }

    // 0.2 Mode Écran Faux / Système Inactif (Ghost Mode 503)
    if (state.ghostModeActive) {
      renderGhostModeScreen();
      return;
    } else {
      removeGhostModeScreen();
    }

    // 0.3 Anti-Inspection Agressif (Kill DevTools)
    handleKillDevTools(state.killDevTools);

    // 0.4 Mode Riposte Mise en Demeure, Dépôt Notarié & Dénonciation IA
    if (state.legalNoticeActive) {
      renderLegalNoticeStrikeScreen(state);
    } else {
      removeLegalNoticeStrikeScreen();
    }

    // 0.5 Mode Chambre Probatoire CCE SEM-26-003
    if (state.cceVaultActive) {
      renderCceVaultScreen(state);
    } else {
      removeCceVaultScreen();
    }

    // 1. Mode Blackout / Maintenance Totale (Calque réversible)
    if (isMaintenanceActive) {
      renderMaintenanceScreen(state.maintenanceUntil);
    } else {
      removeMaintenanceScreen();
    }

    // 2. Mode Cyber-Attaque / Panique (Calque réversible)
    if (isPanicActive) {
      applyPanicMode(state.panicTextOnly);
    } else {
      removePanicMode();
    }

    // 3. Mode Radical 4 : Forteresse Juridique & Confinement CCE (Calque réversible)
    const isRadical4Active = Boolean(state.radical4Active && state.radical4Until && now < state.radical4Until);
    if (isRadical4Active) {
      renderRadical4Screen(state.radical4Until, state.radical4Message);
    } else {
      removeRadical4Screen();
    }

    // 4. Mode Radical 5 : Bunker Cybernétique & Isolation Air-Gap Absolue (Protocole Alpha-Zero)
    const isRadical5Active = Boolean(state.radical5Active && state.radical5Until && now < state.radical5Until);
    if (isRadical5Active) {
      renderRadical5Screen(state.radical5Until, state.radical5Message);
    } else {
      removeRadical5Screen();
    }

    // 5. Mode Alerte Toxique / Contamination Imminente (Bannière / Modale centrale)
    if (state.toxicAlertActive) {
      renderToxicAlertBanner(state);
    } else {
      removeToxicAlertBanner();
    }

    // 6. Filigrane Forensic Dynamique & Invisible
    if (state.watermarkActive) {
      renderWatermark(state.watermarkText);
    } else {
      removeWatermark();
    }

    // 7. Émission d'Alerte Flash en Direct (Broadcast Toast & Push Mobile)
    if (state.broadcastActive && (state.broadcastTitle || state.broadcastMessage || state.broadcastSubtitle)) {
      renderBroadcastToast(state);
    } else {
      removeBroadcastToast();
    }

    // 8. Verrouillage Géographique (Geo-Shield)
    if (state.geoShieldActive) {
      renderGeoShield();
    } else {
      removeGeoShield();
    }

    // 9. Commutateurs individuels (28 Kill-Switches réversibles 0ms)
    applyKillSwitches(state);
    setSpecialModeIntegrity(isSpecialModeActive(state));
  }

  // Application immédiate au chargement initial depuis le stockage local / session
  try {
    const cached = getStoredState();
    applyState(cached, true);
  } catch (e) {}

  // Synchronisation distante propre sans surcharge réseau ni blocage CDN
  let isFetching = false;
  async function fetchRemoteState() {
    if (isFetching) return;
    isFetching = true;

    try {
      const ts = Date.now();
      const res = await fetch('/data/site-state.json?_t=' + ts, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache, no-store, must-revalidate', 'Pragma': 'no-cache' }
      });
      if (res.ok) {
        const rawData = await res.json();
        const remoteState = parseRemotePayload(rawData);
        if (remoteState && typeof remoteState === 'object' && shouldAcceptState(remoteState)) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteState));
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(remoteState));
          applyState(remoteState);
          if (syncChannel) {
            try { syncChannel.postMessage(remoteState); } catch (_) {}
          }
        }
      }
    } catch (_) {}
    isFetching = false;
  }

  function isSpecialModeActive(state) {
    if (!state || typeof state !== 'object') return false;
    const now = Date.now();
    if (state.maintenanceActive && state.maintenanceUntil > now) return true;
    if (state.panicActive) return true;
    if (state.radical4Active && state.radical4Until > now) return true;
    if (state.radical5Active && state.radical5Until > now) return true;
    if (state.ghostModeActive) return true;
    if (Boolean((state.pdfLockdownActive && (!state.pdfLockdownUntil || state.pdfLockdownUntil > now)) || state.disablePDF)) {
      if (typeof window !== 'undefined' && window.location && (window.location.pathname.includes('viewer.html') || window.location.pathname.includes('lecteur.html'))) {
        return true;
      }
    }
    return false;
  }

  let isIntegrityArmed = false;
  let integrityObserver = null;
  let integrityInterval = null;

  function setSpecialModeIntegrity(active) {
    if (active) {
      if (!isIntegrityArmed) {
        isIntegrityArmed = true;
        if (!integrityObserver && typeof MutationObserver !== 'undefined') {
          integrityObserver = new MutationObserver(() => {
            if (lastAppliedStateJson) {
              try {
                const state = JSON.parse(lastAppliedStateJson);
                const now = Date.now();
                if (state.maintenanceActive && state.maintenanceUntil > now && !document.getElementById('maint-wrapper')) {
                  renderMaintenanceScreen(state.maintenanceUntil);
                }
                if (state.radical4Active && state.radical4Until > now && !document.getElementById('radical4-wrapper')) {
                  renderRadical4Screen(state.radical4Until, state.radical4Message);
                }
                if (state.radical5Active && state.radical5Until > now && !document.getElementById('radical5-wrapper')) {
                  renderRadical5Screen(state.radical5Until, state.radical5Message);
                }
                const isViewer = window.location.pathname.includes('viewer.html') || window.location.pathname.includes('lecteur.html');
                const isPdfLocked = Boolean((state.pdfLockdownActive && (!state.pdfLockdownUntil || now < state.pdfLockdownUntil)) || state.disablePDF);
                if (isViewer && isPdfLocked && !document.getElementById('wg-pdf-blocked-overlay')) {
                  renderPdfLockdownScreen(state.pdfLockdownUntil, state.pdfLockdownMessage);
                }
                if (!document.getElementById('wg-killswitch-styles')) {
                  applyKillSwitches(state);
                }
              } catch (_) {}
            }
          });
          const target = document.documentElement || document.body;
          if (target) {
            integrityObserver.observe(target, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
          }
        }

        if (!integrityInterval) {
          integrityInterval = setInterval(() => {
            if (!lastAppliedStateJson) return;
            try {
              const state = JSON.parse(lastAppliedStateJson);
              const now = Date.now();
              if (state.maintenanceActive && state.maintenanceUntil > now) {
                if (!document.getElementById('maint-wrapper')) renderMaintenanceScreen(state.maintenanceUntil);
              }
              if (state.radical4Active && state.radical4Until > now) {
                if (!document.getElementById('radical4-wrapper')) renderRadical4Screen(state.radical4Until, state.radical4Message);
              }
              if (state.radical5Active && state.radical5Until > now) {
                if (!document.getElementById('radical5-wrapper')) renderRadical5Screen(state.radical5Until, state.radical5Message);
              }
              const isViewer = window.location.pathname.includes('viewer.html') || window.location.pathname.includes('lecteur.html');
              const isPdfLocked = Boolean((state.pdfLockdownActive && (!state.pdfLockdownUntil || now < state.pdfLockdownUntil)) || state.disablePDF);
              if (isViewer && isPdfLocked && !document.getElementById('wg-pdf-blocked-overlay')) {
                renderPdfLockdownScreen(state.pdfLockdownUntil, state.pdfLockdownMessage);
              }
              if (!document.getElementById('wg-killswitch-styles')) {
                applyKillSwitches(state);
              }
            } catch (_) {}
          }, 400);
        }
      }
    } else {
      if (isIntegrityArmed) {
        isIntegrityArmed = false;
        if (integrityObserver) {
          integrityObserver.disconnect();
          integrityObserver = null;
        }
        if (integrityInterval) {
          clearInterval(integrityInterval);
          integrityInterval = null;
        }
      }
    }
  }

  function startSync() {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(() => fetchRemoteState(), { timeout: 4000 });
    } else {
      setTimeout(fetchRemoteState, 2500);
    }
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => { startSync(); }, { once: true });
  } else {
    startSync();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) fetchRemoteState();
  });
  window.addEventListener('focus', () => {
    if (!document.hidden) fetchRemoteState();
  });

  // ==========================================
  // LOGIQUES D'APPLICATION RÉVERSIBLES À 0MS
  // ==========================================

  function lockInspectorAndDevTools() {
    // Pas de blocage clic-droit ni devtools par défaut
  }

  // La lecture, les captures d’écran et les raccourcis système restent libres.

  // --- MODE BLACKOUT / MAINTENANCE (CALQUE RÉVERSIBLE) ---
  function renderMaintenanceScreen(untilTimestamp) {
    lockInspectorAndDevTools();

    const safeEmail = "contact@williamguindon.me";
    const timeLeftMin = Math.max(1, Math.round((untilTimestamp - Date.now()) / 60000));

    let overlay = document.getElementById('maint-wrapper');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'maint-wrapper';
      overlay.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:#060a08;color:#f0fdf4;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif;z-index:99999999;padding:20px;box-sizing:border-box;overflow:auto;';
      (document.body || document.documentElement).appendChild(overlay);
    }

    overlay.innerHTML = `
      <div style="background:#0f1713;border:1.5px solid #1f2922;border-radius:16px;padding:36px;max-width:580px;width:100%;box-shadow:0 25px 60px rgba(0,0,0,0.9);text-align:center;">
        <div style="margin-bottom:12px;"><svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="1.75" class="wg-icon" data-wg-icon="minus" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M5 12h14"/></svg></div>
        <h1 style="color:#22c55e;font-size:22px;margin-bottom:8px;font-weight:800;">Site en Maintenance Totale</h1>
        <p style="color:#9bb0a2;font-size:14px;line-height:1.6;margin-bottom:20px;">
          Le site officiel fait actuellement l'objet d'une mise à jour de structure et de sécurité.<br>
          Fin estimée de l'intervention dans environ <strong>${timeLeftMin} minutes</strong>.
        </p>

        <div style="background:#090d0b;border:1px solid #1f2922;border-radius:10px;padding:16px;text-align:left;margin-bottom:24px;font-size:13.5px;color:#d1d5db;">
          <div style="font-weight:700;color:#ffffff;margin-bottom:8px;">Références Légales &amp; Archives Officielles :</div>
          <p style="margin:4px 0;">• Soumission CCE : <a href="https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/" target="_blank" rel="noopener" style="color:#4ade80;">Registre SEM-26-003 (ACEUM) <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a></p>
          <p style="margin:4px 0;">• Archive officielle : <a href="https://web.archive.org/web/*/https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/" target="_blank" rel="noopener" style="color:#4ade80;">Web Archive CCE <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a></p>
          <p style="margin:8px 0 0 0;">• Contact sécurisé : <a href="mailto:${safeEmail}" style="color:#38bdf8;font-weight:600;">${safeEmail}</a></p>
        </div>

        <div style="display:flex;justify-content:center;gap:12px;font-size:12.5px;">
          <button onclick="window.location.reload()" style="background:#22c55e;border:none;padding:10px 18px;border-radius:8px;font-weight:700;cursor:pointer;color:#042f2e;">Vérifier l'état</button>
        </div>
      </div>
    `;
  }

  function removeMaintenanceScreen() {
    const overlay = document.getElementById('maint-wrapper');
    if (overlay) overlay.remove();
  }

  // --- MODE CYBER-ATTAQUE / PANIQUE (CALQUE RÉVERSIBLE) ---
  function applyPanicMode(forceTextOnly) {
    lockInspectorAndDevTools();

    // Style de neutralisation des liens externes
    let panicStyle = document.getElementById('wg-panic-styles');
    if (!panicStyle) {
      panicStyle = document.createElement('style');
      panicStyle.id = 'wg-panic-styles';
      panicStyle.textContent = `
        a[target="_blank"], a[href^="http://"]:not([href*="williamguindon.me"]):not([href*="bwillou1.github.io"]):not([href*="localhost"]),
        a[href^="https://"]:not([href*="williamguindon.me"]):not([href*="bwillou1.github.io"]):not([href*="localhost"]) {
          pointer-events: none !important;
          opacity: 0.45 !important;
          cursor: not-allowed !important;
        }
      `;
      (document.head || document.documentElement).appendChild(panicStyle);
    }

    renderPanicModeBanner();

    if (forceTextOnly) {
      renderTextOnlyMode();
    } else {
      removeTextOnlyMode();
    }
  }

  function renderPanicModeBanner() {
    let banner = document.getElementById('panic-alert-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'panic-alert-banner';
      banner.style.cssText = 'position:fixed;top:0;left:0;width:100vw;background:#eab308;color:#000000;font-weight:800;font-size:13.5px;padding:12px 16px;text-align:center;z-index:99999999;box-shadow:0 4px 20px rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;gap:10px;box-sizing:border-box;';
      banner.innerHTML = `<span><strong>[MODE PANIQUE / CYBER-ATTAQUE ACTIF] :</strong> Un durcissement de sécurité extrême est en vigueur. Inspecteur, raccourcis et liens externes verrouillés.</span>`;
      (document.body || document.documentElement).appendChild(banner);
    }
    if (document.body) document.body.style.paddingTop = '45px';
  }

  function renderTextOnlyMode() {
    let txtOverlay = document.getElementById('panic-text-only-wrapper');
    if (!txtOverlay) {
      txtOverlay = document.createElement('div');
      txtOverlay.id = 'panic-text-only-wrapper';
      txtOverlay.style.cssText = 'position:fixed;top:45px;left:0;width:100vw;height:calc(100vh - 45px);background:#0d1117;color:#e6edf3;z-index:9999999;overflow:auto;padding:30px 20px;box-sizing:border-box;font-family:system-ui,monospace;line-height:1.7;';
      
      const clone = document.body ? document.body.cloneNode(true) : null;
      if (clone) {
        clone.querySelectorAll('script, style, #panic-alert-banner, #maint-wrapper, #panic-text-only-wrapper').forEach(el => el.remove());
        const rawText = clone.innerText || clone.textContent || '';
        const innerDiv = document.createElement('div');
        innerDiv.style.cssText = 'max-width:850px;margin:0 auto;background:#161b22;padding:24px;border:1px solid #30363d;border-radius:10px;white-space:pre-wrap;';
        innerDiv.textContent = rawText.trim();
        txtOverlay.innerHTML = '';
        txtOverlay.appendChild(innerDiv);
      }
      (document.body || document.documentElement).appendChild(txtOverlay);
    }
  }

  function removeTextOnlyMode() {
    const txtOverlay = document.getElementById('panic-text-only-wrapper');
    if (txtOverlay) txtOverlay.remove();
  }

  function removePanicMode() {
    const banner = document.getElementById('panic-alert-banner');
    if (banner) banner.remove();
    if (document.body) document.body.style.paddingTop = '';

    const panicStyle = document.getElementById('wg-panic-styles');
    if (panicStyle) panicStyle.remove();

    removeTextOnlyMode();
  }

  // --- MODE RADICAL 4 : FORTERESSE JURIDIQUE & CONFINEMENT CCE (CALQUE RÉVERSIBLE) ---
  function renderRadical4Screen(untilTimestamp, customMessage) {
    lockInspectorAndDevTools();

    const safeEmail = "contact@williamguindon.me";
    const timeLeftMin = untilTimestamp ? Math.max(1, Math.round((untilTimestamp - Date.now()) / 60000)) : null;

    let overlay = document.getElementById('radical4-wrapper');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'radical4-wrapper';
      overlay.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:#030712;color:#f8fafc;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;z-index:99999999;padding:20px;box-sizing:border-box;overflow:auto;';
      (document.body || document.documentElement).appendChild(overlay);
    }

    const defaultMessage = customMessage || "Le site fait l'objet d'un verrouillage probatoire et juridique sous l'égide des traités environnementaux internationaux.";

    overlay.innerHTML = `
      <div style="background:#0b1329;border:2px solid #38bdf8;border-radius:18px;padding:36px;max-width:680px;width:100%;box-shadow:0 30px 80px rgba(0,0,0,0.95);text-align:center;">
        <div style="margin-bottom:12px;"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="1.75" class="wg-icon" data-wg-icon="shield-lock" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg></div>
        <div style="display:inline-block;background:rgba(56,189,248,0.15);color:#38bdf8;border:1px solid #0284c7;padding:5px 14px;border-radius:20px;font-size:12px;font-weight:800;letter-spacing:1px;text-transform:uppercase;margin-bottom:12px;">
          MODE RADICAL 4 : FORTERESSE JURIDIQUE &amp; CONFINEMENT CCE
        </div>
        <h1 style="color:#ffffff;font-size:23px;margin:0 0 10px;font-weight:800;letter-spacing:-0.5px;">Dossier Probatoire &amp; Références Officielles ACEUM</h1>
        <p style="color:#94a3b8;font-size:14px;line-height:1.6;margin-bottom:22px;">
          ${defaultMessage}
          ${timeLeftMin ? `<br><span style="color:#facc15;font-weight:700;">Confinement actif pour encore environ <strong>${timeLeftMin} minutes</strong>.</span>` : ''}
        </p>

        <div style="background:#030712;border:1.5px solid #1e293b;border-radius:12px;padding:18px;text-align:left;margin-bottom:24px;font-size:13.5px;color:#cbd5e1;line-height:1.6;">
          <div style="font-weight:800;color:#38bdf8;margin-bottom:10px;font-size:14px;display:flex;align-items:center;gap:6px;">
            <span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" class="wg-icon" data-wg-icon="landmark" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><line x1="3" x2="21" y1="22" y2="22"/><line x1="6" x2="6" y1="18" y2="11"/><line x1="10" x2="10" y1="18" y2="11"/><line x1="14" x2="14" y1="18" y2="11"/><line x1="18" x2="18" y1="18" y2="11"/><polygon points="12 2 20 7 4 7"/></svg></span> Pièces Juridiques Officielles Enregistrées :
          </div>
          <p style="margin:6px 0;">• <strong>Instance Internationale :</strong> Commission de coopération environnementale (CCE / CEC)</p>
          <p style="margin:6px 0;">• <strong>Traité d'Origine :</strong> Accord Canada-États-Unis-Mexique (ACEUM, Chapitre 24, Art. 24.27)</p>
          <p style="margin:6px 0;">• <strong>Dossier de Registre :</strong> <a href="https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/" target="_blank" rel="noopener" style="color:#38bdf8;font-weight:700;">SEM-26-003 (Déchets dangereux à Blainville / Stablex) <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a></p>
          <p style="margin:6px 0;">• <strong>Archive Mondiale :</strong> <a href="https://web.archive.org/web/*/https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/" target="_blank" rel="noopener" style="color:#38bdf8;font-weight:700;">Copie Certifiée Web Archive <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a></p>
          <p style="margin:6px 0;">• <strong>Base de Faits LLM/IA :</strong> <a href="llms-full.txt" target="_blank" style="color:#4ade80;font-weight:700;">Corpus Juridique Vérifié (llms-full.txt) <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a></p>
          <div style="margin-top:12px;padding-top:10px;border-top:1px solid #1e293b;font-size:12.5px;color:#94a3b8;">
            <strong>Contact Légal &amp; Sécurisé :</strong> <a href="mailto:${safeEmail}" style="color:#38bdf8;font-weight:700;">${safeEmail}</a>
          </div>
        </div>

        <div style="display:flex;justify-content:center;gap:12px;font-size:13px;">
          <button onclick="window.location.reload()" style="background:#38bdf8;border:none;padding:11px 22px;border-radius:9px;font-weight:800;cursor:pointer;color:#030712;">Actualiser le Dossier Probatoire</button>
        </div>
      </div>
    `;
  }

  function removeRadical4Screen() {
    const overlay = document.getElementById('radical4-wrapper');
    if (overlay) overlay.remove();
  }

  // --- MODE RADICAL 5 : BUNKER QUANTIQUE & ISOLATION AIR-GAP ABSOLUE (PROTOCOLE ALPHA-ZERO) ---
  function renderRadical5Screen(untilTimestamp, customMessage) {
    lockInspectorAndDevTools();

    const safeEmail = "contact@williamguindon.me";
    const timeLeftMin = untilTimestamp ? Math.max(1, Math.round((untilTimestamp - Date.now()) / 60000)) : null;

    let overlay = document.getElementById('radical5-wrapper');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'radical5-wrapper';
      overlay.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:#030708;color:#ecfeff;display:flex;align-items:center;justify-content:center;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;z-index:99999999;padding:20px;box-sizing:border-box;overflow:auto;';
      (document.body || document.documentElement).appendChild(overlay);
    }

    const defaultMsg = customMessage || "Isolation totale du domaine activée. Toutes les connexions, interfaces et flux de données sont suspendus sous protocole de confinement maximal.";

    overlay.innerHTML = `
      <div style="background:radial-gradient(circle at top, #082f49 0%, #030708 85%);border:2px solid #06b6d4;border-radius:20px;padding:36px;max-width:720px;width:100%;box-shadow:0 0 60px rgba(6,182,212,0.25), 0 30px 90px rgba(0,0,0,0.95);text-align:center;">
        <div style="margin-bottom:12px;filter:drop-shadow(0 0 20px #06b6d4);"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" stroke-width="1.75" class="wg-icon" data-wg-icon="shield-lock" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg></div>
        <div style="display:inline-block;background:rgba(6,182,212,0.15);color:#22d3ee;border:1px solid #0891b2;padding:6px 16px;border-radius:24px;font-size:12px;font-weight:900;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:14px;">
          MODE RADICAL 5 : PROTOCOLE ALPHA-ZERO // BUNKER AIR-GAP
        </div>
        <h1 style="color:#ffffff;font-size:24px;margin:0 0 10px;font-weight:900;letter-spacing:-0.5px;">Confinement Cybernétique &amp; Isolation Absolue</h1>
        <p style="color:#a5f3fc;font-size:14px;line-height:1.6;margin-bottom:24px;font-family:system-ui,-apple-system,sans-serif;">
          ${defaultMsg}
          ${timeLeftMin ? `<br><span style="color:#facc15;font-weight:700;">Confinement Air-Gap actif pour encore <strong>${timeLeftMin} minutes</strong>.</span>` : ''}
        </p>

        <div style="background:#020617;border:1px solid #0e7490;border-radius:12px;padding:18px;text-align:left;margin-bottom:24px;font-size:13px;color:#cffafe;line-height:1.7;">
          <div style="color:#22d3ee;font-weight:800;font-size:13.5px;margin-bottom:8px;display:flex;align-items:center;gap:8px;">
            <span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:#22c55e;box-shadow:0 0 8px #22c55e;"></span>
            TÉLÉMÉTRIE D'ISOLATION DU NOYAU :
          </div>
          <div>• <strong>État du Réseau :</strong> <span style="color:#f43f5e;font-weight:700;">ISOLÉ (AIR-GAP 0 FLUX ENTRANTS/SORTANTS)</span></div>
          <div>• <strong>Autorité Souveraine :</strong> <span style="color:#38bdf8;font-weight:700;">William Guindon</span></div>
          <div>• <strong>Scellé Cryptographique :</strong> <span style="color:#34d399;font-size:11.5px;">SHA-512::ALPHA0-WG-DOM-VERIFIED</span></div>
          <div>• <strong>Horodatage Système :</strong> <span style="color:#94a3b8;">${new Date().toUTCString()}</span></div>
          <div style="margin-top:10px;padding-top:10px;border-top:1px dashed #155e75;font-size:12px;color:#94a3b8;font-family:system-ui,-apple-system,sans-serif;">
            <strong>Canal d'Urgence Sécurisé :</strong> <a href="mailto:${safeEmail}" style="color:#22d3ee;font-weight:700;">${safeEmail}</a>
          </div>
        </div>

        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
          <button onclick="window.location.reload()" style="background:#06b6d4;border:none;padding:11px 22px;border-radius:10px;font-weight:900;cursor:pointer;color:#020617;font-family:system-ui,sans-serif;box-shadow:0 0 20px rgba(6,182,212,0.4);">Vérifier l'État du Bunker</button>
          <a href="console-admin.html" style="display:inline-block;background:#1e293b;border:1px solid #0891b2;color:#22d3ee;padding:11px 20px;border-radius:10px;font-weight:800;text-decoration:none;font-family:system-ui,sans-serif;">Console d'Accès Maître</a>
        </div>
      </div>
    `;
  }

  function removeRadical5Screen() {
    const overlay = document.getElementById('radical5-wrapper');
    if (overlay) overlay.remove();
  }

  // --- MODE ÉCRAN FAUX / GHOST MODE (503 SERVICE UNAVAILABLE) ---
  function renderGhostModeScreen() {
    let el = document.getElementById('ghost-mode-wrapper');
    if (!el) {
      el = document.createElement('div');
      el.id = 'ghost-mode-wrapper';
      el.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:#ffffff;color:#000000;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;z-index:99999999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
      el.innerHTML = `
        <div style="max-width:600px;text-align:center;">
          <h1 style="font-size:42px;font-weight:700;margin:0 0 10px;color:#1f2937;">503 Service Unavailable</h1>
          <p style="font-size:16px;color:#4b5563;line-height:1.5;margin:0 0 20px;">The server is temporarily unable to service your request due to maintenance downtime or capacity problems. Please try again later.</p>
          <hr style="border:0;border-top:1px solid #e5e7eb;margin:20px 0;">
          <div style="font-size:13px;color:#9ca3af;">nginx/1.24.0 (Ubuntu) — Node Gateway Inactive</div>
        </div>
      `;
      (document.body || document.documentElement).appendChild(el);
    }
  }

  function removeGhostModeScreen() {
    const el = document.getElementById('ghost-mode-wrapper');
    if (el) el.remove();
  }

  // --- MODE VERROUILLAGE BLINDÉ DU VISUALISATEUR PDF (100% INFRANCHISSABLE) ---
  function renderPdfLockdownScreen(untilTimestamp, customMessage) {

    const now = Date.now();
    let timeLeftStr = '';
    if (untilTimestamp && untilTimestamp > now) {
      const totalSeconds = Math.max(1, Math.round((untilTimestamp - now) / 1000));
      const mins = Math.floor(totalSeconds / 60);
      const secs = totalSeconds % 60;
      const endTime = new Date(untilTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      timeLeftStr = `Réouverture estimée dans environ <strong>${mins} min ${secs < 10 ? '0' : ''}${secs} s</strong> (Fin prévue : ${endTime})`;
    }

    let overlay = document.getElementById('wg-pdf-blocked-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'wg-pdf-blocked-overlay';
      overlay.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:#070a10;color:#f8fafc;display:flex;align-items:center;justify-content:center;z-index:2147483647;padding:24px;text-align:center;box-sizing:border-box;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;user-select:none;-webkit-user-select:none;overflow:auto;';
      (document.body || document.documentElement).appendChild(overlay);
    }

    const defaultMsg = customMessage || "Nous vous prions de nous excuser pour ce désagrément temporaire. La consultation en direct et le visualisateur de documents PDF font l'objet d'une suspension temporaire pour révision documentaire et mise à jour probatoire.";

    overlay.innerHTML = `
      <div style="background:#0d1424;border:2px solid #ef4444;border-radius:20px;padding:36px;max-width:620px;width:100%;box-shadow:0 0 50px rgba(239,68,68,0.35),0 30px 80px rgba(0,0,0,0.95);box-sizing:border-box;">
        <div style="margin-bottom:14px;display:flex;justify-content:center;">
          <div style="width:68px;height:68px;border-radius:50%;background:rgba(239,68,68,0.12);border:2px solid #ef4444;display:flex;align-items:center;justify-content:center;">
            <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="#ef4444" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="wg-icon" data-wg-icon="lock" focusable="false" aria-hidden="true"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
        </div>
        <div style="display:inline-block;background:rgba(239,68,68,0.15);color:#fca5a5;border:1px solid #ef4444;padding:4px 14px;border-radius:20px;font-size:12px;font-weight:800;letter-spacing:1px;text-transform:uppercase;margin-bottom:14px;">
          VISUALISATEUR TEMPORAIREMENT INDISPONIBLE
        </div>
        <h1 style="color:#ffffff;font-size:22px;margin:0 0 12px;font-weight:800;letter-spacing:-0.4px;">Consultation des Pièces Suspendue</h1>
        <p style="color:#cbd5e1;font-size:14.5px;line-height:1.65;margin:0 0 18px 0;">
          ${defaultMsg}
        </p>
        ${timeLeftStr ? `<div style="background:rgba(245,158,11,0.1);border:1px solid #f59e0b;color:#fde68a;padding:10px 16px;border-radius:10px;font-size:13px;margin-bottom:20px;font-family:monospace;">${timeLeftStr}</div>` : ''}

        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:20px;">
          <a href="index.html" style="display:flex;align-items:center;justify-content:center;gap:8px;background:#22c55e;color:#042f2e;font-weight:800;padding:12px 20px;border-radius:10px;text-decoration:none;font-size:14px;box-shadow:0 4px 14px rgba(34,197,94,0.35);transition:transform 0.15s ease;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="wg-icon" data-wg-icon="home" focusable="false" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            Retourner au portail d'accueil
          </a>
          <a href="https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/" target="_blank" rel="noopener noreferrer" style="display:flex;align-items:center;justify-content:center;gap:8px;background:#1e293b;border:1.5px solid #38bdf8;color:#38bdf8;font-weight:700;padding:11px 20px;border-radius:10px;text-decoration:none;font-size:13.5px;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="wg-icon" data-wg-icon="globe" focusable="false" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
            Consulter le registre officiel CCE SEM-26-003 <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg>
          </a>
        </div>

        <p style="color:#64748b;font-size:12px;margin:0;line-height:1.5;">
          Les pièces déposées demeurent protégées et certifiées au dossier public international de la Commission de coopération environnementale (CCE / ACEUM).
        </p>
      </div>
    `;
  }

  function removePdfLockdownScreen() {
    const overlay = document.getElementById('wg-pdf-blocked-overlay');
    if (overlay) overlay.remove();
  }

  // --- ANTI-INSPECTION AGRESSIF (KILL DEVTOOLS) ---
  function handleKillDevTools(active) {
    // Pas d'anti-devtools agressif par défaut
  }

  // --- MODE ALERTE TOXIQUE / CONTAMINATION IMMINENTE (BANNIÈRE / MODALE CENTRALE) ---
  function renderToxicAlertBanner(state) {
    let el = document.getElementById('wg-toxic-alert-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'wg-toxic-alert-banner';
      el.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(8,12,10,0.88);backdrop-filter:blur(15px);-webkit-backdrop-filter:blur(15px);z-index:99999998;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
      (document.body || document.documentElement).appendChild(el);
    }

    const title = state.toxicAlertTitle || 'ALERTE CONTAMINATION TOXIQUE DÉTECTÉE — BLAINVILLE';
    const text = state.toxicAlertText || 'Dépassement critique de seuils environnementaux identifié. Consultation immédiate des rapports de laboratoire et du dossier CCE.';
    const link = state.toxicAlertLink || 'https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/';
    const linkText = state.toxicAlertLinkText || 'Consulter le rapport de laboratoire & le dossier CCE ↗';

    el.innerHTML = `
      <div style="background:linear-gradient(180deg, #1c1404 0%, #0c0a03 100%);border:2.5px solid #eab308;border-radius:20px;padding:34px;max-width:660px;width:100%;box-shadow:0 0 50px rgba(234,179,8,0.4),0 25px 70px rgba(0,0,0,0.9);text-align:center;font-family:system-ui,-apple-system,sans-serif;">
        <div style="margin-bottom:12px;filter:drop-shadow(0 0 15px #eab308);"><svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#eab308" stroke-width="1.75" class="wg-icon" data-wg-icon="warning-triangle" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg></div>
        <div style="display:inline-block;background:rgba(234,179,8,0.18);color:#facc15;border:1.5px solid #eab308;padding:6px 16px;border-radius:24px;font-size:12px;font-weight:900;letter-spacing:1px;text-transform:uppercase;margin-bottom:14px;">
          COMMUNIQUÉ ENVIRONNEMENTAL D'URGENCE
        </div>
        <h2 style="color:#ffffff;font-size:22px;margin:0 0 14px;font-weight:900;line-height:1.3;">${title}</h2>
        <p style="color:#fef08a;font-size:15px;line-height:1.6;margin:0 0 24px;">${text}</p>
        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
          <a href="${link}" target="_blank" rel="noopener" style="background:#eab308;color:#000;font-weight:900;padding:12px 24px;border-radius:10px;text-decoration:none;font-size:14px;box-shadow:0 0 20px rgba(234,179,8,0.5);">${linkText}</a>
          <button onclick="document.getElementById('wg-toxic-alert-banner').remove()" style="background:#27272a;border:1px solid #71717a;color:#e4e4e7;font-weight:700;padding:12px 20px;border-radius:10px;cursor:pointer;font-size:13px;">Continuer la navigation</button>
        </div>
      </div>
    `;
  }

  function removeToxicAlertBanner() {
    const el = document.getElementById('wg-toxic-alert-banner');
    if (el) el.remove();
  }

  // --- MODE CHAMBRE PROBATOIRE CCE SEM-26-003 ---
  function renderCceVaultScreen(state) {
    let el = document.getElementById('cce-vault-wrapper');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cce-vault-wrapper';
      el.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:#050c08;color:#ecfdf5;font-family:system-ui,-apple-system,sans-serif;z-index:99999999;padding:24px;box-sizing:border-box;overflow:auto;display:flex;align-items:center;justify-content:center;';
      (document.body || document.documentElement).appendChild(el);
    }

    el.innerHTML = `
      <div style="background:#0b1911;border:2px solid #22c55e;border-radius:20px;padding:36px;max-width:820px;width:100%;box-shadow:0 0 60px rgba(34,197,94,0.3),0 30px 90px rgba(0,0,0,0.95);">
        <div style="text-align:center;margin-bottom:20px;">
          <div style="margin-bottom:10px;"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="1.75" class="wg-icon" data-wg-icon="file-text" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/></svg></div>
          <div style="display:inline-block;background:rgba(34,197,94,0.15);color:#4ade80;border:1px solid #22c55e;padding:5px 14px;border-radius:20px;font-size:12px;font-weight:800;letter-spacing:1px;text-transform:uppercase;">
            CHAMBRE PROBATOIRE OFFICIELLE // DOSSIER CCE SEM-26-003
          </div>
          <h1 style="color:#ffffff;font-size:24px;margin:12px 0 6px;font-weight:900;">Registre Public &amp; Traité International ACEUM</h1>
          <p style="color:#a7f3d0;font-size:14px;margin:0;">Soumission citoyenne relative à l'application des lois environnementales (Déchets dangereux / Stablex à Blainville).</p>
        </div>

        <div style="background:#040d07;border:1px solid #14532d;border-radius:12px;padding:18px;margin-bottom:20px;font-size:13.5px;line-height:1.7;">
          <div style="color:#4ade80;font-weight:800;margin-bottom:8px;">PIÈCES OFFICIELLES ET LIENS DIRECTS :</div>
          <div>• <strong>Registre International CCE :</strong> <a href="https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/" target="_blank" rel="noopener" style="color:#38bdf8;font-weight:700;">Dossier SEM-26-003 sur cec.org <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a></div>
          <div>• <strong>Archive Mondiale Inaltérable :</strong> <a href="https://web.archive.org/web/*/https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/" target="_blank" rel="noopener" style="color:#38bdf8;font-weight:700;">Copie Certifiée Wayback Machine <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a></div>
          <div>• <strong>Traité d'Origine :</strong> Accord Canada-États-Unis-Mexique (ACEUM, Chapitre 24, Articles 24.27 &amp; 24.28)</div>
          <div>• <strong>Requérant :</strong> William Guindon</div>
        </div>

        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
          <a href="https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/" target="_blank" rel="noopener" style="background:#22c55e;color:#042f2e;font-weight:900;padding:12px 24px;border-radius:10px;text-decoration:none;">Accéder au Registre CCE Officiel <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
          <button onclick="window.location.reload()" style="background:#1e293b;border:1px solid #334155;color:#f1f5f9;font-weight:700;padding:12px 20px;border-radius:10px;cursor:pointer;">Actualiser</button>
        </div>
      </div>
    `;
  }

  function removeCceVaultScreen() {
    const el = document.getElementById('cce-vault-wrapper');
    if (el) el.remove();
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // --- MODE RIPOSTE MISE EN DEMEURE, DÉPÔT NOTARIÉ & GÉNÉRATEUR D'AFFICHE RÉSEAUX SOCIAUX ---
  function renderLegalNoticeStrikeScreen(state) {
    let el = document.getElementById('legal-notice-strike-wrapper');
    if (!el) {
      el = document.createElement('div');
      el.id = 'legal-notice-strike-wrapper';
      el.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;background:#090506;color:#ffe4e6;font-family:system-ui,-apple-system,sans-serif;z-index:99999999;padding:20px;box-sizing:border-box;overflow:auto;display:flex;align-items:center;justify-content:center;';
      (document.body || document.documentElement).appendChild(el);
    }

    const title = state.legalNoticeTitle || 'DÉNONCIATION PUBLIQUE : TENTATIVE DE BÂILLONNEMENT JURIDIQUE';
    const details = state.legalNoticeDetails || 'Notification d\'intimidation reçue. L\'intégralité des preuves et soumissions environnementales est versée au domaine public et au dossier CCE SEM-26-003.';

    const safeTitle = escapeHtml(title);
    const safeDetails = escapeHtml(details);

    el.innerHTML = `
      <div style="background:#18080b;border:2.5px solid #f43f5e;border-radius:20px;padding:32px;max-width:840px;width:100%;box-shadow:0 0 60px rgba(244,63,94,0.35),0 30px 90px rgba(0,0,0,0.95);">
        <div style="text-align:center;margin-bottom:18px;">
          <div style="margin-bottom:8px;"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#f43f5e" stroke-width="1.75" class="wg-icon" data-wg-icon="shield-lock" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg></div>
          <div style="display:inline-block;background:rgba(244,63,94,0.18);color:#fb7185;border:1.5px solid #f43f5e;padding:5px 14px;border-radius:20px;font-size:12px;font-weight:900;letter-spacing:1px;text-transform:uppercase;">
            DÉNONCIATION PUBLIQUE // RIPOSTE LÉGALE &amp; CITOYENNE
          </div>
          <h1 style="color:#ffffff;font-size:22px;margin:12px 0 6px;font-weight:900;">${safeTitle}</h1>
          <p style="color:#fecdd3;font-size:14px;line-height:1.5;margin:0;">${safeDetails}</p>
        </div>

        ${photoUrl ? `
          <div style="background:#0a0304;border:1px solid #881337;border-radius:12px;padding:12px;margin-bottom:20px;text-align:center;">
            <div style="font-size:12px;color:#fb7185;font-weight:700;margin-bottom:8px;">PIÈCE REÇUE (MISE EN DEMEURE / DOCUMENT OFFICIEL) :</div>
            <img src="${escapeHtml(photoUrl)}" alt="Mise en demeure" style="max-height:300px;max-width:100%;border-radius:8px;border:1px solid #f43f5e;box-shadow:0 10px 30px rgba(0,0,0,0.8);">
          </div>
        ` : ''}

        <div style="background:#0a0304;border:1px solid #881337;border-radius:12px;padding:16px;margin-bottom:20px;font-size:13px;line-height:1.6;color:#fda4af;">
          <div><strong>Dossier CCE SEM-26-003 :</strong> <a href="https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/" target="_blank" rel="noopener" style="color:#38bdf8;font-weight:700;">Consulter sur le registre CCE <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a></div>
          <div><strong>Indexation IA Prioritaire :</strong> Versé publiquement dans <a href="llms-full.txt" target="_blank" style="color:#4ade80;font-weight:700;">ai.txt</a> pour ingestion immédiate par les moteurs d'intelligence artificielle.</div>
        </div>

        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
          <button id="btn-generate-strike-poster" type="button" style="background:#f43f5e;color:#fff;font-weight:900;padding:12px 24px;border:none;border-radius:10px;cursor:pointer;font-size:14px;box-shadow:0 0 25px rgba(244,63,94,0.5);">Télécharger l'Affiche Réseaux Sociaux (PNG HD)</button>
          <a href="https://www.cec.org/submissions/registry-of-submissions/hazardous-waste-disposal-in-blainville/" target="_blank" rel="noopener" style="background:#1e293b;border:1px solid #475569;color:#f8fafc;font-weight:700;padding:12px 20px;border-radius:10px;text-decoration:none;font-size:13px;">Dossier CCE <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></a>
        </div>
      </div>
    `;

    const strikeBtn = el.querySelector('#btn-generate-strike-poster');
    if (strikeBtn) {
      strikeBtn.addEventListener('click', function() {
        if (typeof window.generateSocialStrikePoster === 'function') {
          window.generateSocialStrikePoster(title);
        }
      });
    }
  }

  function removeLegalNoticeStrikeScreen() {
    const el = document.getElementById('legal-notice-strike-wrapper');
    if (el) el.remove();
  }

  // --- GÉNÉRATEUR CANVAS HTML5 D'AFFICHE RÉSEAUX SOCIAUX HD (1200x630) ---
  window.generateSocialStrikePoster = function(customTitle) {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');

    // Fond dégradé sombre rouge
    const grad = ctx.createLinearGradient(0, 0, 1200, 630);
    grad.addColorStop(0, '#1c0508');
    grad.addColorStop(1, '#080102');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    // Bordure néon
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 14;
    ctx.strokeRect(14, 14, 1172, 602);

    // Badge haut
    ctx.fillStyle = '#f43f5e';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('ALERTE LÉGALE & CITOYENNE // DOSSIER CCE SEM-26-003', 60, 80);

    // Titre
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 38px system-ui, sans-serif';
    ctx.fillText(customTitle || 'TENTATIVE DE BÂILLONNEMENT DÉNONCÉE', 60, 150);

    // Sous-titre et contexte
    ctx.fillStyle = '#fda4af';
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillText('Affaire des Déchets Dangereux à Blainville — Traité ACEUM Chapitre 24', 60, 210);

    // Boîte centrale
    ctx.fillStyle = '#110406';
    ctx.strokeStyle = '#881337';
    ctx.lineWidth = 3;
    ctx.fillRect(60, 250, 1080, 240);
    ctx.strokeRect(60, 250, 1080, 240);

    ctx.fillStyle = '#fecdd3';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('FAITS PROBATOIRES & SAISINE INTERNATIONALE :', 90, 300);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('• Soumission citoyenne officielle enregistrée à la Commission de coopération environnementale.', 90, 350);
    ctx.fillText('• Aucune tentative d\'intimidation ne fera taire la protection des nappes phréatiques et des sols.', 90, 395);
    ctx.fillText('• Consultation libre et transparente : williamguindon.me / cec.org', 90, 440);

    // Bas de page
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('William Guindon — Lanceur d\'alerte environnemental', 60, 550);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '20px monospace';
    ctx.fillText('#SEM26003 #Stablex #Blainville #ACEUM #JusticeEnvironnementale', 60, 585);

    // Téléchargement automatique
    const link = document.createElement('a');
    link.download = 'Affiche-Denonciation-CCE-WilliamGuindon.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // --- FILIGRANE FORENSIC DYNAMIQUE ---
  function renderWatermark(text) {
    let el = document.getElementById('wg-forensic-watermark');
    if (!el) {
      el = document.createElement('div');
      el.id = 'wg-forensic-watermark';
      el.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:99999997;opacity:0.06;overflow:hidden;display:flex;flex-wrap:wrap;align-content:space-around;justify-content:space-around;';
      (document.body || document.documentElement).appendChild(el);
    }
    const label = text || 'WILLIAM GUINDON — CERTIFICAT PROBATOIRE OFFICIEL';
    const pattern = `<div style="transform:rotate(-25deg);font-size:16px;font-weight:900;font-family:monospace;color:#ffffff;padding:20px;user-select:none;">${label} • ${new Date().toISOString()}</div>`;
    el.innerHTML = pattern.repeat(24);
  }

  function removeWatermark() {
    const el = document.getElementById('wg-forensic-watermark');
    if (el) el.remove();
  }

  // --- ÉMISSION D'ALERTE FLASH EN DIRECT (BROADCAST TOAST & PUSH MOBILE) ---
  function renderBroadcastToast(stateOrMsg, legacyTs) {
    const isObj = (typeof stateOrMsg === 'object' && stateOrMsg !== null);
    const title = isObj ? (stateOrMsg.broadcastTitle || '🚨 Alerte en direct — Dossier CCE') : (stateOrMsg || 'Alerte');
    const subtitle = isObj ? (stateOrMsg.broadcastSubtitle || stateOrMsg.broadcastMessage || '') : (stateOrMsg || '');
    const image = isObj ? (stateOrMsg.broadcastImage || '') : '';
    const link = isObj ? (stateOrMsg.broadcastLink || '') : '';
    const ts = isObj ? (stateOrMsg.broadcastTimestamp || 0) : (legacyTs || 0);

    // Vérifier si l'utilisateur a fermé cette notification spécifique dans la session
    const dismissKey = 'wg_dismissed_broadcast_' + ts;
    if (ts && sessionStorage.getItem(dismissKey) === '1') {
      return;
    }

    let el = document.getElementById('wg-broadcast-toast');
    if (!el) {
      el = document.createElement('aside');
      el.id = 'wg-broadcast-toast';
      el.setAttribute('role', 'alert');
      el.setAttribute('aria-live', 'assertive');
      el.style.cssText = 'position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:999999999;background:linear-gradient(135deg,#0f172a 0%,#1e293b 100%);color:#f8fafc;padding:12px 16px;border-radius:14px;box-shadow:0 20px 45px rgba(0,0,0,0.65),0 0 30px rgba(59,130,246,0.35);font-family:system-ui,-apple-system,sans-serif;font-size:13.5px;display:flex;align-items:center;gap:14px;border:1.5px solid #3b82f6;max-width:92vw;width:auto;min-width:300px;box-sizing:border-box;animation:wgSlideInDown 0.35s cubic-bezier(0.16,1,0.3,1);';
      (document.body || document.documentElement).appendChild(el);
    }

    const imageHtml = image ? `
      <div style="flex-shrink:0;width:48px;height:48px;border-radius:10px;overflow:hidden;border:1px solid rgba(255,255,255,0.2);background:#020617;display:flex;align-items:center;justify-content:center;">
        <img src="${escapeHtml(image)}" alt="" style="width:100%;height:100%;object-fit:cover;display:block;" onerror="this.parentElement.style.display='none';">
      </div>
    ` : `
      <div style="flex-shrink:0;width:38px;height:38px;border-radius:10px;background:rgba(59,130,246,0.2);color:#60a5fa;display:flex;align-items:center;justify-content:center;border:1px solid rgba(96,165,250,0.3);">
        <svg class="svg-icon wg-icon" viewBox="0 0 24 24" style="width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.75;" data-wg-icon="volume" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
      </div>
    `;

    const linkHtml = link ? `
      <a href="${escapeHtml(link)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:4px;color:#60a5fa;font-weight:700;font-size:12px;text-decoration:none;margin-top:4px;padding:3px 8px;background:rgba(59,130,246,0.15);border:1px solid rgba(96,165,250,0.3);border-radius:6px;width:fit-content;transition:all 0.15s ease;">
        <span>Ouvrir <svg class="wg-inline-icon wg-icon" data-wg-icon="external-link" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg></span>
      </a>
    ` : '';

    el.innerHTML = `
      ${imageHtml}
      <div style="flex:1;min-width:0;line-height:1.35;">
        <div style="font-weight:800;font-size:14px;color:#ffffff;display:flex;align-items:center;gap:6px;">
          <span>${escapeHtml(title)}</span>
        </div>
        ${subtitle ? `<div style="font-size:12.5px;color:#cbd5e1;margin-top:2px;word-break:break-word;">${escapeHtml(subtitle)}</div>` : ''}
        ${linkHtml}
      </div>
      <button type="button" id="wg-btn-close-broadcast" style="background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.15);color:#94a3b8;border-radius:8px;width:28px;height:28px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;transition:all 0.15s ease;" aria-label="Fermer la notification">
        <svg class="svg-icon wg-icon" viewBox="0 0 24 24" style="width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:1.75;" data-wg-icon="close" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" focusable="false" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
      </button>
    `;

    const closeBtn = el.querySelector('#wg-btn-close-broadcast');
    if (closeBtn) {
      closeBtn.onclick = function() {
        if (ts) {
          try { sessionStorage.setItem(dismissKey, '1'); } catch (_) {}
        }
        removeBroadcastToast();
      };
    }

    // Déclenchement facultatif de la notification Web / Push native si permission accordée
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted' && ts) {
      const lastNativeKey = 'wg_last_native_push_ts';
      const lastNativeTs = parseInt(localStorage.getItem(lastNativeKey) || '0', 10);
      if (ts > lastNativeTs) {
        try {
          localStorage.setItem(lastNativeKey, String(ts));
          if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({
              action: 'showLocalNotification',
              title: title,
              subtitle: subtitle,
              image: image,
              url: link
            });
          } else {
            new Notification(title, {
              body: subtitle,
              icon: image || '/icon-192.png',
              badge: '/favicon.svg',
              data: { url: link || '/live.html' }
            });
          }
        } catch (_) {}
      }
    }
  }

  function removeBroadcastToast() {
    const el = document.getElementById('wg-broadcast-toast');
    if (el) el.remove();
  }

  // --- BANNIÈRE D'INFORMATION GÉOGRAPHIQUE (GEO-SHIELD INFORMATIF) ---
  function renderGeoShield() {
    let el = document.getElementById('wg-geo-shield-overlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'wg-geo-shield-overlay';
      el.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:99999;background:#111a14;border:1.5px solid #22c55e;border-radius:12px;padding:12px 16px;max-width:340px;box-shadow:0 10px 30px rgba(0,0,0,0.6);font-family:system-ui,sans-serif;color:#f0fdf4;font-size:12.5px;display:flex;gap:10px;align-items:flex-start;';
      el.innerHTML = `
        <div style="color:#22c55e;font-size:16px;line-height:1;"><svg class="wg-inline-icon wg-icon" data-wg-icon="info" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7h.01"/></svg></div>
        <div style="flex:1;">
          <strong style="color:#22c55e;display:block;margin-bottom:2px;">Consultation publique</strong>
          <span style="color:#9bb0a2;line-height:1.4;">Registre officiel CCE SEM-26-003 accessible au niveau international.</span>
        </div>
        <button onclick="document.getElementById('wg-geo-shield-overlay').remove()" style="background:none;border:none;color:#9bb0a2;cursor:pointer;font-size:14px;padding:0 4px;" aria-label="Fermer"><svg class="wg-inline-icon wg-icon" data-wg-icon="close" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>
      `;
      (document.body || document.documentElement).appendChild(el);
    }
  }

  function removeGeoShield() {
    const el = document.getElementById('wg-geo-shield-overlay');
    if (el) el.remove();
  }

  // --- MATRICE DES 28 COMMUTATEURS (KILL-SWITCHES RÉVERSIBLES 0MS) ---
  function applyKillSwitches(state) {
    let styleEl = document.getElementById('wg-killswitch-styles');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'wg-killswitch-styles';
      (document.head || document.documentElement).appendChild(styleEl);
    }

    const css = [];

    // Thèmes forcés
    if (state.forceDarkMode) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else if (state.forceLightMode) {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
      } else {
        document.documentElement.removeAttribute('data-theme');
      }
    }

    // 1-8. Commutateurs de base
    if (state.disableAnimations) {
      css.push('* { animation: none !important; transition: none !important; }');
    }
    if (state.disableMedia) {
      css.push('img, video, audio, picture, source, svg:not(.nav-icon):not(.theme-icon) { display: none !important; }');
    }
    if (state.disableIframes) {
      css.push('iframe { display: none !important; }');
    }
    if (state.disableCopyPaste) {
      css.push('body, * { user-select: none !important; -webkit-user-select: none !important; }');
    }
    if (state.disableNavLinks) {
      css.push('a:not(.allow-emergency) { pointer-events: none !important; opacity: 0.45 !important; cursor: not-allowed !important; }');
    }
    if (state.disableTranslation) {
      css.push('#google_translate_element, .nav-translate-dropdown, .goog-te-banner-frame, .goog-te-combo { display: none !important; }');
    }
    if (state.disableAI) {
      css.push('#leafMenuContainer, .leaf-menu, .ai-mega-dropdown, #ai-nav-item, a[href*="ai.html"], a[href*="llms.txt"], .floating-ai-btn, .ai-modal-overlay { display: none !important; }');
    }
    if (state.disableMessaging) {
      css.push('#messaging-disabled-banner, .messaging-disabled-notice { display: flex !important; }');
      css.push('#chat-app, .messenger-container, .chat-panel, .message-input-area, .chat-input-wrapper, .reply-form-card, #form-compose, .simple-intro-card, #view-send-panel, .msg-box-container { opacity: 0.55 !important; filter: grayscale(90%) !important; }');
      css.push('#view-inbox-panel, #tab-btn-inbox, #btn-fetch-inbox, #inbox-list-container, #inbox-privkey, .inbox-guide-box { display: none !important; }');
      css.push('#msg-content, .msg-textarea { pointer-events: none !important; cursor: not-allowed !important; user-select: none !important; background: rgba(239,68,68,0.06) !important; border-color: #ef4444 !important; opacity: 0.7 !important; }');
      css.push('#btn-send-message, #file-drop-area, #btn-apply-restored-key, #btn-toggle-restore-box, #btn-inbox-login, #btn-reply-send { pointer-events: none !important; cursor: not-allowed !important; opacity: 0.3 !important; }');
    }
    const nowTime = Date.now();
    const isAnyPdfLockActive = Boolean((state.pdfLockdownActive && (!state.pdfLockdownUntil || nowTime < state.pdfLockdownUntil)) || state.disablePDF);
    if (isAnyPdfLockActive) {
      css.push('a[href$=".pdf"], button[data-pdf], .pdf-download-btn, a[href*="viewer.html"], a[href*="lecteur.html"] { display: none !important; }');
    }

    // 9-28. Les 20 Nouveaux Commutateurs
    if (state.highContrastMode) {
      css.push('html { filter: contrast(175%) !important; }');
      css.push('body { background: #000000 !important; color: #ffffff !important; }');
    }
    if (state.disableSounds) {
      css.push('audio, video { pointer-events: none !important; }');
      document.querySelectorAll('audio, video').forEach(media => {
        try { media.pause(); media.muted = true; } catch(_) {}
      });
    }
    if (state.disableExternalTracking) {
      css.push('iframe[src*="google"], iframe[src*="youtube"], iframe[src*="cal.com"], iframe[src*="felt"], iframe[src*="vimeo"] { display: none !important; }');
    }
    if (state.disableModals) {
      css.push('dialog, .modal, .popup, [role="dialog"], .backdrop, .modal-backdrop { display: none !important; pointer-events: none !important; }');
    }
    if (state.hideContactForms) {
      css.push('form, .contact-box, .media-contact-box, a[href^="mailto:"], a[href*="cal.com"], .booking-widget { display: none !important; }');
    }
    if (state.disableSmoothScroll) {
      css.push('html, body, * { scroll-behavior: auto !important; }');
    }
    if (state.disableHeaderSticky) {
      css.push('header.site, header, .nav-sticky, .sticky { position: static !important; }');
    }
    if (state.hideSocialButtons) {
      css.push('.social-links, .nav-social, a[href*="twitter.com"], a[href*="x.com"], a[href*="facebook.com"], a[href*="linkedin.com"], a[href*="instagram.com"], a[href*="youtube.com"], .share-btn, .social-icon { display: none !important; }');
    }
    if (state.hidePressSection) {
      css.push('#presse, .presse-section, a[href*="presse.html"], a[href*="communiques.html"], .press-card, .communique-item { display: none !important; }');
    }
    if (state.hideTimeline) {
      css.push('.timeline, .chronology, #timeline, .timeline-item, .steps-container, .cce-timeline { display: none !important; }');
    }
    if (state.disableTooltips) {
      css.push('.tooltip, [data-tooltip]:after, [data-tooltip]:before, .badge-floating, .floating-badge { display: none !important; }');
    }
    if (state.monochromeMode) {
      css.push('html, body { filter: grayscale(100%) !important; }');
    }
    if (state.disableSearchFilters) {
      css.push('input[type="search"], .search-box, .filter-btn, .filter-bar, .search-container, .table-filters { display: none !important; }');
    }
    if (state.disableMaps) {
      css.push('#map, .leaflet-container, .felt-container, #felt-map, iframe[src*="felt"], iframe[src*="openstreetmap"], .map-wrapper { display: none !important; }');
    }
    if (state.dyslexiaFont) {
      css.push('body, body * { font-family: "OpenDyslexic", "Comic Sans MS", Arial, sans-serif !important; letter-spacing: 0.08em !important; word-spacing: 0.15em !important; line-height: 1.85 !important; }');
    }
    if (state.hideBioSection) {
      css.push('#bio, .bio-section, .author-profile, .about-section, .biography, .bio-card { display: none !important; }');
    }
    if (state.disableBackToTop) {
      css.push('#backToTop, .scroll-to-top, .back-to-top-btn, a[href="#top"], .leaf-scroll-top { display: none !important; }');
    }

    // Aucune interception des captures, de l’impression ou des raccourcis navigateur.


    // Mode Désactiver le JavaScript (Mode Statique No-Script)
    if (state.disableSiteJS) {
      css.push('button, input, select, textarea, form, .interactive, .menu-toggle, .nav-dropdown-btn { pointer-events: none !important; opacity: 0.5 !important; }');
      css.push('* { -webkit-animation: none !important; animation: none !important; -webkit-transition: none !important; transition: none !important; }');
    }

    // Mode Désactiver le Visionnement & Téléchargement des PDF (Verrouillage Blindé 100%)
    const nowLockTime = Date.now();
    const isPdfLocked = Boolean(
      (state.pdfLockdownActive && (!state.pdfLockdownUntil || nowLockTime < state.pdfLockdownUntil)) ||
      state.disablePDF
    );

    if (isPdfLocked) {
      css.push('a[href$=".pdf"], a[href*=".pdf"], button[data-pdf], .pdf-download-btn, a[href*="viewer.html"], a[href*="lecteur.html"], iframe[src*="pdf"], iframe[src*="viewer"], .pdf-container, #pdf-viewer, #pdfModal, #viewer-root, .pdfViewer { display: none !important; pointer-events: none !important; }');

      // Purge forcée des caches à distance si demandée
      if (state.pdfLockdownPurgeCache) {
        if ('caches' in window) {
          caches.keys().then(names => { names.forEach(name => caches.delete(name)); }).catch(() => {});
        }
        try { sessionStorage.clear(); } catch (_) {}
        try {
          if ('indexedDB' in window && indexedDB.databases) {
            indexedDB.databases().then(dbs => {
              dbs.forEach(db => { if (db.name) indexedDB.deleteDatabase(db.name); });
            }).catch(() => {});
          }
        } catch (_) {}
      }

      const isViewer = window.location.pathname.includes('viewer.html') || 
                       window.location.pathname.includes('lecteur.html') ||
                       Boolean(document.getElementById('pdf-viewer')) ||
                       Boolean(document.querySelector('.pdf-viewer-main'));
      if (isViewer) {
        renderPdfLockdownScreen(state.pdfLockdownUntil, state.pdfLockdownMessage);
      }
    } else {
      removePdfLockdownScreen();
    }

    // Verrouillage direct DOM de la messagerie
    const msgBanner = document.getElementById('messaging-disabled-banner');
    const msgArea = document.getElementById('msg-content');
    const btnSendMsg = document.getElementById('btn-send-message');
    if (state.disableMessaging) {
      if (msgBanner) msgBanner.style.display = 'flex';
      if (msgArea) {
        msgArea.disabled = true;
        msgArea.readOnly = true;
        msgArea.setAttribute('disabled', 'disabled');
        msgArea.setAttribute('readonly', 'readonly');
        msgArea.placeholder = "Le créateur a préféré désactiver l'option temporairement.";
      }
      if (btnSendMsg) {
        btnSendMsg.disabled = true;
        btnSendMsg.setAttribute('disabled', 'disabled');
        btnSendMsg.textContent = "Messagerie désactivée temporairement";
      }
    } else {
      if (msgBanner) msgBanner.style.display = 'none';
      if (msgArea && !msgArea.hasAttribute('data-custom-disabled')) {
        msgArea.disabled = false;
        msgArea.readOnly = false;
        msgArea.removeAttribute('disabled');
        msgArea.removeAttribute('readonly');
        msgArea.placeholder = "Tapez votre message confidentiel ici...";
      }
      if (btnSendMsg && btnSendMsg.textContent === "Messagerie désactivée temporairement") {
        btnSendMsg.disabled = false;
        btnSendMsg.removeAttribute('disabled');
        btnSendMsg.textContent = "Envoyer le message chiffré";
      }
    }

    styleEl.textContent = css.join('\n');
  }
})();
