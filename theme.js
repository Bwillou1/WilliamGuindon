/**
 * theme.js — William Guindon (williamguindon.me)
 * Fichier de compatibilité : chargeur modulaire vers assets/js/theme-core.js,
 * assets/js/page-home.js et assets/js/mcp-panel.js (panneau documentaire MCP, ex-chat-ai.js sans IA).
 */
(function () {
  'use strict';

  function loadScript(src) {
    const cleanSrc = src.startsWith('/') ? src : '/' + src;
    if (document.querySelector(`script[src*="${cleanSrc}"]`)) return;
    const s = document.createElement('script');
    s.src = cleanSrc;
    s.defer = true;
    document.head.appendChild(s);
  }

  loadScript('/assets/js/theme-core.js?v=20261203-v152');
  loadScript('/assets/js/mcp-panel.js?v=20261228-mcp-panel');
  loadScript('/assets/js/anticapture.js?v=20260925-v5');
  loadScript('/assets/js/wg-blackbox.js?v=20261117-v5');

  const path = window.location.pathname;
  const isHome = path === '/' || path === '' || path === '/en/' || path === '/en' || path === '/es/' || path === '/es' || path.endsWith('/index.html') || path.endsWith('index.html');
  if (isHome) {
    loadScript('/assets/js/page-home.js');
  }
})();
