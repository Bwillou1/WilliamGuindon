(function () {
  function showPetitionModal() {
    try {
      if (window.location.hostname === 'archive.williamguindon.me') return;
      if (navigator.webdriver || /bot|crawler|spider|gptbot|chatgpt|claudebot|anthropic|perplexity|googlebot|bingbot|slurp|duckduckbot|yandex|baidu|headless|playwright|puppeteer|lighthouse|curl|wget/i.test(navigator.userAgent || '')) return;
      const p = window.location.pathname || '';
      if (p.includes('viewer.html') || p.includes('lecteur.html') || p.includes('offline.html') || p.includes('dossier-journalistes.html') || p.includes('console-admin.html') || p.includes('admin.html')) return;
      if (localStorage.getItem('wg_petition_e7834_dismissed') === '1') return;
      if (document.getElementById('wg-petition-e7834-modal')) return;

      const isEn = p.startsWith('/en/');
      const isEs = p.startsWith('/es/');
      const url = isEn
        ? 'https://www.noscommunes.ca/petitions/en/Petition/Sign/e-7834'
        : 'https://www.noscommunes.ca/petitions/fr/Petition/Sign/e-7834';
      const badge = isEn ? 'Official Parliamentary Petition · e-7834' : (isEs ? 'Petición Parlamentaria Oficial · e-7834' : 'Pétition parlementaire officielle · e-7834');
      const title = isEn ? 'Take 1 minute to sign a petition that gives a voice' : (isEs ? 'Tómese 1 minuto para firmar una petición que da voz' : 'Prenez 1 minute pour signer une pétition qui donne une voix');
      const desc = isEn
        ? 'Official House of Commons petition <strong>e-7834</strong> is now open. Your signature gives a direct citizen voice and requires an official federal response in Parliament.'
        : (isEs
          ? 'La petición oficial <strong>e-7834</strong> ante la Cámara de los Comunes de Canadá ya está abierta. Su firma da voz ciudadana directa y exige una respuesta oficial del gobierno federal.'
          : 'La pétition officielle <strong>e-7834</strong> est ouverte à la Chambre des communes du Canada. Votre signature donne une voix citoyenne directe et oblige le gouvernement fédéral à déposer une réponse officielle au Parlement.');
      const cta = isEn ? 'Sign Petition e-7834 ↗' : (isEs ? 'Firmar la petición e-7834 ↗' : 'Signer la pétition e-7834 ↗');
      const closeLabel = isEn ? 'Close' : (isEs ? 'Cerrar' : 'Fermer');
      const note = isEn ? 'Will not appear again once closed.' : (isEs ? 'No volverá a mostrarse al cerrarla.' : "Ne s'affichera plus une fois fermé.");
      const linkLbl = isEn ? 'Official link:' : (isEs ? 'Enlace oficial:' : 'Lien officiel :');

      const modal = document.createElement('div');
      modal.id = 'wg-petition-e7834-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'wg-pet-title');
      modal.style.cssText = 'display:flex;position:fixed;inset:0;width:100%;height:100dvh;box-sizing:border-box;z-index:2147483000;background:rgba(15,23,42,0.78);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);align-items:center;justify-content:center;padding:max(12px,env(safe-area-inset-top)) 12px max(24px,env(safe-area-inset-bottom));';
      modal.innerHTML = `<div style="width:min(94vw,720px);max-height:calc(100dvh - 44px - env(safe-area-inset-top) - env(safe-area-inset-bottom));overflow-y:auto;-webkit-overflow-scrolling:touch;background:#ffffff;color:#0f172a;border:2px solid #059669;border-radius:18px;box-shadow:0 24px 60px rgba(0,0,0,0.4);padding:clamp(14px,3vw,28px);display:flex;flex-direction:column;gap:12px;box-sizing:border-box;font-family:system-ui,-apple-system,sans-serif;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <span style="display:inline-flex;align-items:center;gap:6px;background:#065f46;color:#ffffff;padding:4px 10px;border-radius:999px;font-size:0.7rem;font-weight:800;letter-spacing:0.03em;text-transform:uppercase;">${badge}</span>
          <button type="button" id="wg-pet-close-btn" disabled style="padding:6px 12px;border-radius:9px;border:1.5px solid #64748b;background:#f1f5f9;color:#0f172a;font-size:0.82rem;font-weight:700;cursor:not-allowed;opacity:0.78;-webkit-appearance:none;appearance:none;">${closeLabel} (5s)</button>
        </div>
        <div style="display:flex;gap:12px;align-items:flex-start;">
          <img src="/assets/media/william-guindon.webp" alt="William Guindon" width="60" height="60" style="width:clamp(52px,13vw,80px);height:clamp(52px,13vw,80px);border-radius:14px;object-fit:cover;border:2px solid #059669;flex-shrink:0;">
          <div style="flex:1;min-width:0;">
            <h2 id="wg-pet-title" style="margin:0 0 6px;font-size:clamp(1.05rem,2.3vw,1.55rem);line-height:1.22;color:#065f46;">${title}</h2>
            <p style="margin:0 0 6px;font-size:clamp(0.84rem,1.8vw,0.95rem);line-height:1.45;color:#1e293b;">${desc}</p>
            <p style="margin:0;font-size:0.78rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#475569;">${linkLbl} <a href="${url}" target="_blank" rel="noopener noreferrer" style="color:#059669;font-weight:700;text-decoration:underline;">${url}</a></p>
          </div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;border-top:1px solid #e2e8f0;padding-top:10px;flex-shrink:0;">
          <a id="wg-pet-sign-link" href="${url}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 18px;border-radius:11px;background:#059669;color:#ffffff;font-weight:800;font-size:0.95rem;text-decoration:none;box-shadow:0 6px 18px rgba(5,150,105,0.3);flex:1 1 auto;text-align:center;">${cta}</a>
          <span style="font-size:0.75rem;color:#64748b;">${note}</span>
        </div>
      </div>`;
      document.body.appendChild(modal);

      const closeBtn = document.getElementById('wg-pet-close-btn');
      const signLink = document.getElementById('wg-pet-sign-link');
      let sec = 5;
      const timer = setInterval(() => {
        sec--;
        if (sec > 0) {
          closeBtn.textContent = `${closeLabel} (${sec}s)`;
        } else {
          clearInterval(timer);
          closeBtn.disabled = false;
          closeBtn.style.cursor = 'pointer';
          closeBtn.style.opacity = '1';
          closeBtn.textContent = `✕ ${closeLabel}`;
        }
      }, 1000);
      function dismiss() {
        try { localStorage.setItem('wg_petition_e7834_dismissed', '1'); } catch (_) {}
        modal.remove();
      }
      closeBtn.addEventListener('click', () => { if (!closeBtn.disabled) dismiss(); });
      if (signLink) signLink.addEventListener('click', dismiss);
    } catch (_) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', showPetitionModal);
  } else {
    showPetitionModal();
  }
})();
