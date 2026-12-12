(function () {
  'use strict';
  try {
    var previewDomain = '';
    try {
      previewDomain = new URLSearchParams(location.search).get('preview_referrer_notice') || '';
    } catch (_) {}

    if (!previewDomain) {
      if (!document.referrer) return;
      if (sessionStorage.getItem('wg_ref_ack') === '1') return;
    }

    var refHost = previewDomain
      ? previewDomain.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '')
      : new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, '');
    if (!refHost || (!previewDomain && (refHost === 'williamguindon.me' || refHost === 'localhost' || refHost === '127.0.0.1'))) return;

    function showNotice() {
      var lang = (document.documentElement.lang || '').toLowerCase();
      var isEn = lang.startsWith('en') || location.pathname.startsWith('/en/');
      var isEs = lang.startsWith('es') || location.pathname.startsWith('/es/');

      var title = isEn
        ? 'External Link Notice'
        : (isEs ? 'Aviso sobre el enlace de origen' : 'Avis concernant le lien d’origine');
      var msg = isEn
        ? 'The external website (' + refHost + ') is not authorized to link to or relay content from williamguindon.me without prior consent. The owner of that site is requested to remove this link.'
        : (isEs
          ? 'El sitio externo (' + refHost + ') no está autorizado a publicar ni enlazar contenido de williamguindon.me sin consentimiento previo. Se solicita al propietario de dicho sitio que retire este enlace.'
          : 'Le site externe (' + refHost + ') n’est pas autorisé à publier un lien vers williamguindon.me sans consentement préalable. Le propriétaire de ce site est prié de bien vouloir retirer ce lien.');
      var btnLabel = isEn
        ? 'Continue to williamguindon.me'
        : (isEs ? 'Continuar a williamguindon.me' : 'Accéder à williamguindon.me');

      var overlay = document.createElement('div');
      overlay.id = 'wg-referrer-notice-overlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(9,13,11,0.94);color:#f0f4f1;display:flex;align-items:center;justify-content:center;padding:24px;font-family:system-ui,-apple-system,sans-serif;';

      var card = document.createElement('div');
      card.style.cssText = 'max-width:540px;width:100%;background:#121814;border:1px solid #ef4444;border-radius:14px;padding:26px;box-shadow:0 20px 50px rgba(0,0,0,0.6);';

      var h = document.createElement('h2');
      h.textContent = title;
      h.style.cssText = 'margin:0 0 12px;font-size:1.25rem;color:#fecaca;';

      var p = document.createElement('p');
      p.textContent = msg;
      p.style.cssText = 'margin:0 0 18px;line-height:1.6;color:#d6e0d9;font-size:0.96rem;';

      var actions = document.createElement('div');
      actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:10px;align-items:center;';

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = btnLabel;
      btn.style.cssText = 'background:#059669;color:#fff;border:none;border-radius:8px;padding:10px 18px;font-weight:700;cursor:pointer;font-size:0.92rem;';
      btn.addEventListener('click', function () {
        if (!previewDomain) {
          try { sessionStorage.setItem('wg_ref_ack', '1'); } catch (_) {}
        }
        overlay.remove();
      });

      var mail = document.createElement('a');
      mail.href = 'mailto:contact@williamguindon.me';
      mail.textContent = 'contact@williamguindon.me';
      mail.style.cssText = 'color:#4ade80;font-size:0.9rem;text-decoration:underline;margin-left:auto;';

      actions.appendChild(btn);
      actions.appendChild(mail);
      card.appendChild(h);
      card.appendChild(p);
      card.appendChild(actions);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
    }

    if (previewDomain) {
      showNotice();
      return;
    }

    fetch('/data/blocked-referrers.json', { cache: 'no-cache' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (cfg) {
        var list = cfg && Array.isArray(cfg.blockedDomains) ? cfg.blockedDomains : [];
        var matched = list.some(function (d) {
          var clean = String(d || '').trim().toLowerCase().replace(/^www\./, '');
          return clean && (refHost === clean || refHost.endsWith('.' + clean));
        });
        if (matched) showNotice();
      })
      .catch(function () {});
  } catch (_) {}
})();
