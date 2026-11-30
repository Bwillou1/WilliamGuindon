/**
 * opendocket-engine.js — Moteur universel pour salle de presse et dossier d'investigation
 * Pilote l'interface à partir de opendocket.config.json sans nécessiter de modification de code.
 * Fonctionne 100 % côté client, compatible hors-ligne, zéro dépendance externe.
 */
(function () {
  'use strict';

  const UI_LANG = (() => {
    const htmlLang = ((document.documentElement && document.documentElement.lang) || '').toLowerCase();
    const p = (window.location && window.location.pathname) || '';
    if (htmlLang.startsWith('en') || p === '/en' || p.startsWith('/en/')) return 'en';
    if (htmlLang.startsWith('es') || p === '/es' || p.startsWith('/es/')) return 'es';
    return 'fr';
  })();

  let activeConfig = null;

  async function loadDocketConfig() {
    try {
      const resp = await fetch('/opendocket.config.json', { cache: 'no-cache' });
      if (resp.ok) {
        activeConfig = await resp.json();
        applyConfig(activeConfig);
      }
    } catch (_) {
      // Mode hors-ligne ou fallback silencieux
    }
  }

  function applyConfig(cfg) {
    if (!cfg) return;

    // 1. Anti-IA Scraping Meta
    if (cfg.governance_and_security && cfg.governance_and_security.antiAiScraping && cfg.governance_and_security.antiAiScraping.enabled) {
      if (!document.querySelector('meta[name="robots"][content*="noai"]')) {
        const metaNoAi = document.createElement('meta');
        metaNoAi.name = 'robots';
        metaNoAi.content = 'noai, noimageai';
        document.head.appendChild(metaNoAi);
      }
    }

    // 2. Bannière de sécurité si exécuté dans une iframe externe (Embed protection)
    if (window.self !== window.top) {
      const embedCfg = cfg.governance_and_security && cfg.governance_and_security.embed;
      if (embedCfg && embedCfg.showOriginBanner) {
        let isAllowedOrigin = false;
        try {
          isAllowedOrigin = embedCfg.allowedOrigins && embedCfg.allowedOrigins.includes(window.parent.location.origin);
        } catch (_) {
          isAllowedOrigin = false; // Cross-origin parent
        }
        if (!isAllowedOrigin && !document.getElementById('opendocket-embed-banner')) {
          const banner = document.createElement('div');
          banner.id = 'opendocket-embed-banner';
          banner.style.cssText = 'position:sticky;top:0;z-index:99999;background:#064e3b;color:#f0fdf4;padding:8px 16px;font-size:12px;font-weight:700;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #10b981;box-shadow:0 2px 8px rgba(0,0,0,0.3);';
          const srcNotice = UI_LANG === 'en'
            ? 'Official Evidentiary Docket · Verified source:'
            : (UI_LANG === 'es' ? 'Expediente Oficial Probatorio · Fuente verificada:' : 'Dossier Probatoire Officiel · Source vérifiée :');
          const ctaNotice = UI_LANG === 'en' ? 'Open in dedicated window ↗' : (UI_LANG === 'es' ? 'Abrir en ventana dedicada ↗' : 'Ouvrir en plein écran ↗');
          banner.innerHTML = `
            <span>🛡️ ${srcNotice} <strong>${cfg.meta && cfg.meta.name ? cfg.meta.name : 'OpenDocket'}</strong></span>
            <a href="${window.location.href}" target="_blank" rel="noopener noreferrer" style="color:#ffffff;text-decoration:underline;margin-left:12px;">${ctaNotice}</a>
          `;
          document.body.prepend(banner);
        }
      }
    }

    // 3. Personnalisation du lien de retour si configuré
    if (cfg.meta && cfg.meta.backUrl) {
      const backLinks = document.querySelectorAll('a.nav-back-link, a.header-back-link');
      backLinks.forEach((link) => {
        link.setAttribute('href', cfg.meta.backUrl);
        if (cfg.meta.backLabel && cfg.meta.backLabel[UI_LANG]) {
          const spanText = link.querySelector('span');
          if (spanText) spanText.textContent = cfg.meta.backLabel[UI_LANG];
        }
      });
    }

    // 4. Script personnalisé injecté si présent dans la config
    if (cfg.governance_and_security && cfg.governance_and_security.customScriptInject) {
      const code = String(cfg.governance_and_security.customScriptInject).trim();
      if (code && !document.getElementById('opendocket-custom-script')) {
        try {
          const scriptEl = document.createElement('script');
          scriptEl.id = 'opendocket-custom-script';
          scriptEl.textContent = code;
          document.head.appendChild(scriptEl);
        } catch (_) {}
      }
    }

    // 5. Exposition globale pour les outils probatoires
    window.OpenDocket = {
      config: cfg,
      lang: UI_LANG,
      getConfig: () => activeConfig,
      getTree: () => (activeConfig && activeConfig.tree_structure) || [],
      getMeta: () => (activeConfig && activeConfig.meta) || {}
    };
  }

  // Initialisation dès que le DOM est prêt
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadDocketConfig);
  } else {
    loadDocketConfig();
  }
})();
