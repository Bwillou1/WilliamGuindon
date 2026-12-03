/**
 * opendocket-engine.js — Moteur universel pour salle de presse et dossier d'investigation
 * Pilote l'interface, l'arborescence et les métadonnées directement depuis opendocket.config.json.
 * Permet de modifier tout le portail en éditant uniquement la configuration, sans toucher au HTML.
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

  const ICONS = {
    legal: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>',
    shield: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>',
    toxic: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>',
    csv: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="8" y1="13" x2="16" y2="13"></line><line x1="8" y1="17" x2="16" y2="17"></line></svg>',
    pdf: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#b91c1c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="9" y1="15" x2="15" y2="15"></line></svg>',
    folder: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#064e3b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path></svg>'
  };

  let activeConfig = null;

  async function loadDocketConfig() {
    try {
      const resp = await fetch('/opendocket.config.json', { cache: 'no-cache' });
      if (resp.ok) {
        activeConfig = await resp.json();
        applyConfig(activeConfig);
      }
    } catch (_) {
      // Fallback gracieux en mode hors-ligne
    }
  }

  function getLocalizedText(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return obj[UI_LANG] || obj.fr || obj.en || obj.es || Object.values(obj)[0] || '';
  }

  function applyConfig(cfg) {
    if (!cfg) return;

    // 1. Titre de page et Titre d'en-tête de la salle de presse
    if (cfg.meta) {
      if (cfg.meta.name) {
        const titleCountEl = document.getElementById('title-count');
        if (titleCountEl) titleCountEl.textContent = cfg.meta.name;
        document.title = cfg.meta.name + ' — William Guindon';
      }

      // Bouton retour personnalisé
      if (cfg.meta.backUrl) {
        const backLinks = document.querySelectorAll('a.btn-back-home, a.nav-back-link');
        backLinks.forEach((link) => {
          link.setAttribute('href', cfg.meta.backUrl);
          const spanText = link.querySelector('span:last-child');
          if (spanText && cfg.meta.backLabel) {
            spanText.textContent = getLocalizedText(cfg.meta.backLabel);
          }
        });
      }
    }

    // 2. Protection Anti-IA Scraping (injection de balise meta)
    if (cfg.governance_and_security && cfg.governance_and_security.antiAiScraping && cfg.governance_and_security.antiAiScraping.enabled) {
      if (!document.querySelector('meta[name="robots"][content*="noai"]')) {
        const metaNoAi = document.createElement('meta');
        metaNoAi.name = 'robots';
        metaNoAi.content = 'noai, noimageai';
        document.head.appendChild(metaNoAi);
      }
    }

    // 3. Bannière de sécurité si exécuté dans une iframe externe (Embed protection)
    if (window.self !== window.top) {
      const embedCfg = cfg.governance_and_security && cfg.governance_and_security.embed;
      if (embedCfg && embedCfg.showOriginBanner) {
        let isAllowedOrigin = false;
        try {
          isAllowedOrigin = embedCfg.allowedOrigins && embedCfg.allowedOrigins.includes(window.parent.location.origin);
        } catch (_) {
          isAllowedOrigin = false;
        }
        if (!isAllowedOrigin && !document.getElementById('opendocket-embed-banner')) {
          const banner = document.createElement('div');
          banner.id = 'opendocket-embed-banner';
          banner.style.cssText = 'position:sticky;top:0;z-index:99999;background:#064e3b;color:#f0fdf4;padding:8px 16px;font-size:12px;font-weight:700;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #10b981;box-shadow:0 2px 8px rgba(0,0,0,0.3);';
          const srcNotice = UI_LANG === 'en'
            ? 'Official Evidentiary Docket · Verified source:'
            : (UI_LANG === 'es' ? 'Expediente Oficial Probatorio · Fuente verificada:' : 'Dossier Probatoire Officiel · Source vérifiée :');
          const ctaNotice = UI_LANG === 'en' ? 'Open in dedicated window ↗' : (UI_LANG === 'es' ? 'Abrir en ventana dedicada ↗' : 'Ouvrir en plein écran ↗');
          // Construction via API DOM (pas de innerHTML) pour éviter toute injection HTML via cfg.meta.name.
          const labelSpan = document.createElement('span');
          labelSpan.appendChild(document.createTextNode('🛡️ ' + srcNotice + ' '));
          const strongEl = document.createElement('strong');
          strongEl.textContent = cfg.meta && cfg.meta.name ? cfg.meta.name : 'OpenDocket';
          labelSpan.appendChild(strongEl);
          const ctaLink = document.createElement('a');
          ctaLink.href = window.location.href;
          ctaLink.target = '_blank';
          ctaLink.rel = 'noopener noreferrer';
          ctaLink.style.cssText = 'color:#ffffff;text-decoration:underline;margin-left:12px;';
          ctaLink.textContent = ctaNotice;
          banner.appendChild(labelSpan);
          banner.appendChild(ctaLink);
          document.body.prepend(banner);
        }
      }
    }

    // 4. Script personnalisé injecté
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

    // 5. Synchronisation dynamique de l'arborescence (arbre des documents)
    if (Array.isArray(cfg.tree_structure)) {
      syncTreeFromConfig(cfg.tree_structure);
    }

    // 6. Exposition globale OpenDocket
    window.OpenDocket = {
      config: cfg,
      lang: UI_LANG,
      getConfig: () => activeConfig,
      getTree: () => (activeConfig && activeConfig.tree_structure) || [],
      getMeta: () => (activeConfig && activeConfig.meta) || {}
    };
  }

  function syncTreeFromConfig(tree) {
    const treeContainer = document.getElementById('tree-nodes-container');
    if (!treeContainer) return;

    for (const folder of tree) {
      if (!folder.items || !Array.isArray(folder.items)) continue;

      for (const doc of folder.items) {
        const docFile = UI_LANG === 'en' && doc.fileEn ? doc.fileEn : doc.file;
        if (!docFile) continue;

        // Trouver le noeud correspondant dans le DOM via son chemin
        const cleanFile = docFile.replace(/^\/+/, '');
        const filename = cleanFile.split('/').pop();
        const selector = `.drive-item[data-fullpath*="${filename}"], .drive-item a[href*="${filename}"]`;
        const matchedLink = treeContainer.querySelector(selector);

        if (matchedLink) {
          const itemDiv = matchedLink.closest('.drive-item') || matchedLink;
          const linkEl = itemDiv.querySelector('a.drive-item-name') || matchedLink;

          // Mise à jour dynamique du libellé selon la langue
          const localizedName = getLocalizedText(doc.name);
          if (localizedName && linkEl) {
            linkEl.textContent = localizedName;
            linkEl.setAttribute('title', filename);
          }

          // Mise à jour de l'icône si spécifiée
          if (doc.icon && ICONS[doc.icon]) {
            const iconSpan = itemDiv.querySelector('span');
            if (iconSpan) {
              iconSpan.innerHTML = ICONS[doc.icon];
            }
          }

          // Règle de traduction
          if (doc.translationEnabled === false) {
            itemDiv.setAttribute('data-translation-enabled', 'false');
          } else {
            itemDiv.removeAttribute('data-translation-enabled');
          }

          // SHA-256 certifié
          if (doc.sha256) {
            itemDiv.setAttribute('data-sha256', doc.sha256);
          }
        }
      }
    }
  }

  // Initialisation
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadDocketConfig);
  } else {
    loadDocketConfig();
  }
})();
