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
    legal: '<svg class="fmt-light-pdf wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-pdf" focusable="false"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7"></path><polyline points="14 2 14 8 20 8"></polyline><path d="M20 8v4"></path><line x1="8" y1="12" x2="13" y2="12"></line><line x1="8" y1="15.5" x2="12" y2="15.5"></line><line x1="8" y1="19" x2="11" y2="19"></line><circle cx="17.5" cy="17.5" r="2.75"></circle><path d="m16.2 19.9-.7 2.6 2-1.1 2 1.1-.7-2.6"></path></svg>',
    shield: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="shield-check" focusable="false"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>',
    toxic: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="alert-circle" focusable="false"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>',
    csv: '<svg class="fmt-light-csv wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-csv" focusable="false"><rect width="18" height="18" x="3" y="3" rx="2"></rect><line x1="9" y1="3" x2="9" y2="21"></line><line x1="15" y1="3" x2="15" y2="21"></line><line x1="3" y1="9" x2="21" y2="9"></line><line x1="3" y1="15" x2="21" y2="15"></line></svg>',
    pdf: '<svg class="fmt-light-pdf wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-pdf" focusable="false"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h7"></path><polyline points="14 2 14 8 20 8"></polyline><path d="M20 8v4"></path><line x1="8" y1="12" x2="13" y2="12"></line><line x1="8" y1="15.5" x2="12" y2="15.5"></line><line x1="8" y1="19" x2="11" y2="19"></line><circle cx="17.5" cy="17.5" r="2.75"></circle><path d="m16.2 19.9-.7 2.6 2-1.1 2 1.1-.7-2.6"></path></svg>',
    image: '<svg class="fmt-light-img wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-image" focusable="false"><rect width="18" height="16" x="3" y="4" rx="2"></rect><circle cx="8.5" cy="9" r="1.5"></circle><path d="m3 17 5-5 4 4 3-3 6 4"></path></svg>',
    svg: '<svg class="fmt-light-svg wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-svg" focusable="false"><path d="M4 18 C4 10, 12 10, 12 6 C12 10, 20 10, 20 18"></path><line x1="7.5" y1="6" x2="16.5" y2="6"></line><circle cx="7" cy="6" r="1"></circle><circle cx="17" cy="6" r="1"></circle><rect x="10.5" y="4.5" width="3" height="3" rx="0.5"></rect><rect x="2.5" y="16.5" width="3" height="3" rx="0.5"></rect><rect x="18.5" y="16.5" width="3" height="3" rx="0.5"></rect></svg>',
    gif: '<svg class="fmt-light-gif wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-gif" focusable="false"><rect width="18" height="16" x="3" y="4" rx="3.5"></rect><path d="M15.5 10.5A4 4 0 0 0 8.5 9.5"></path><polyline points="16 8 16 11 13 11"></polyline><path d="M8.5 13.5a4 4 0 0 0 7 1"></path><polyline points="8 16 8 13 11 13"></polyline></svg>',
    mp4: '<svg class="fmt-light-mp4 wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-mp4" focusable="false"><rect width="18" height="16" x="3" y="4" rx="2"></rect><line x1="7" y1="4" x2="7" y2="20"></line><line x1="17" y1="4" x2="17" y2="20"></line><line x1="3" y1="9" x2="7" y2="9"></line><line x1="3" y1="15" x2="7" y2="15"></line><line x1="17" y1="9" x2="21" y2="9"></line><line x1="17" y1="15" x2="21" y2="15"></line><polygon points="10.5 9.5 15 12 10.5 14.5 10.5 9.5"></polygon></svg>',
    sig: '<svg class="fmt-light-gis wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-sig" focusable="false"><path d="M12 2a2.75 2.75 0 0 0-2.75 2.75C9.25 6.8 12 9.5 12 9.5s2.75-2.7 2.75-4.75A2.75 2.75 0 0 0 12 2Z"></path><circle cx="12" cy="4.75" r="0.75" fill="currentColor"></circle><polygon points="12 10 4 13 12 16 20 13 12 10"></polygon><polyline points="4 16 12 19 20 16"></polyline><polyline points="4 19 12 22 20 19"></polyline></svg>',
    txt: '<svg class="fmt-light-txt wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-txt" focusable="false"><rect width="16" height="20" x="4" y="2" rx="2"></rect><line x1="8" y1="7" x2="16" y2="7"></line><line x1="8" y1="10.5" x2="16" y2="10.5"></line><line x1="8" y1="14" x2="16" y2="14"></line><line x1="8" y1="17.5" x2="13" y2="17.5"></line></svg>',
    audio: '<svg class="fmt-light-audio wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-audio" focusable="false"><line x1="4" y1="10" x2="4" y2="14"></line><line x1="8" y1="6" x2="8" y2="18"></line><line x1="12" y1="3" x2="12" y2="21"></line><line x1="16" y1="7" x2="16" y2="17"></line><line x1="20" y1="10" x2="20" y2="14"></line></svg>',
    archive: '<svg class="fmt-light-zip wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-archive" focusable="false"><rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M12 3v12"></path><path d="M10 6h2"></path><path d="M12 8.5h2"></path><path d="M10 11h2"></path><path d="M12 13.5h2"></path><rect width="4" height="3.5" x="10" y="15.5" rx="0.75"></rect></svg>',
    xlsx: '<svg class="fmt-light-xlsx wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-xlsx" focusable="false"><rect width="18" height="14" x="3" y="3" rx="2"></rect><line x1="9" y1="3" x2="9" y2="17"></line><line x1="15" y1="3" x2="15" y2="17"></line><line x1="3" y1="8" x2="21" y2="8"></line><line x1="3" y1="12.5" x2="21" y2="12.5"></line><path d="M5 17v2.5a1.5 1.5 0 0 0 1.5 1.5h4a1.5 1.5 0 0 0 1.5-1.5V17"></path><path d="M12 17v2.5a1.5 1.5 0 0 0 1.5 1.5h4a1.5 1.5 0 0 0 1.5-1.5V17"></path></svg>',
    json: '<svg class="fmt-light-json wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-json" focusable="false"><path d="M8 4H6a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h2"></path><path d="M16 4h2a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-2"></path><circle cx="9.5" cy="12" r="1" fill="currentColor"></circle><circle cx="14.5" cy="12" r="1" fill="currentColor"></circle></svg>',
    eml: '<svg class="fmt-light-eml wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-eml" focusable="false"><path d="M21 12V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h7"></path><path d="m3 7 9 6 9-6"></path><circle cx="18" cy="17.5" r="3"></circle><path d="m16.7 17.5.9.9 1.7-1.7"></path></svg>',
    cert: '<svg class="fmt-light-cert wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="verified-badge" focusable="false"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/></svg>',
    wacz: '<svg class="fmt-light-wacz wg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-wg-icon="format-wacz" focusable="false"><path d="M21.5 11.5A9.5 9.5 0 1 0 12 21"></path><path d="M12 2.5a13.5 13.5 0 0 0 0 18.5"></path><path d="M12 2.5a13.5 13.5 0 0 1 3.5 9"></path><path d="M2.5 12h10"></path><rect width="7" height="5.5" x="14.5" y="15.5" rx="1.25"></rect><path d="M16 15.5V14a2 2 0 1 1 4 0v1.5"></path></svg>',
    folder: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#064e3b" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wg-icon" data-wg-icon="folder" focusable="false"><path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/></svg>'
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
          (window.WGIcons ? window.WGIcons.setLabel(labelSpan, '🛡️ ' + srcNotice + ' ') : labelSpan.appendChild(document.createTextNode('🛡️ ' + srcNotice + ' ')));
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

          // Le format réel prime sur la catégorie éditoriale (legal, toxic, etc.).
          if (window.WGIcons || (doc.icon && ICONS[doc.icon])) {
            const iconSpan = itemDiv.querySelector('span');
            if (iconSpan) {
              iconSpan.innerHTML = window.WGIcons
                ? window.WGIcons.file(docFile, 15)
                : ICONS[doc.icon];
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
