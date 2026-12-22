'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('wgDesktop', {
  getStats: () => ipcRenderer.invoke('wg:get-stats'),
  syncNow: () => ipcRenderer.invoke('wg:sync-now'),
  auditAll: () => ipcRenderer.invoke('wg:audit-all'),
  openVault: () => ipcRenderer.invoke('wg:open-vault'),
  copyCitation: (payload) => ipcRenderer.invoke('wg:copy-citation', payload)
});

function createHud() {
  if (!document.body || document.getElementById('wg-desktop-hud')) return;

  const hud = document.createElement('div');
  hud.id = 'wg-desktop-hud';
  hud.setAttribute('role', 'region');
  hud.setAttribute('aria-label', 'Contrôles natifs hors-ligne');
  hud.style.cssText = [
    'position: fixed',
    'right: 14px',
    'bottom: 14px',
    'z-index: 99999',
    'display: flex',
    'flex-wrap: wrap',
    'align-items: center',
    'gap: 8px',
    'max-width: calc(100vw - 28px)',
    'padding: 8px 12px',
    'border-radius: 12px',
    'background: rgba(15, 23, 42, 0.92)',
    'color: #f8fafc',
    'border: 1px solid rgba(16, 185, 129, 0.45)',
    'box-shadow: 0 10px 28px rgba(0, 0, 0, 0.28)',
    'font: 600 12px/1.3 system-ui, -apple-system, sans-serif',
    'backdrop-filter: blur(8px)'
  ].join(';');

  const statusEl = document.createElement('span');
  statusEl.textContent = 'Hors-ligne…';
  statusEl.style.cssText = 'color: #34d399; white-space: nowrap;';

  function makeBtn(label, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.style.cssText = [
      'padding: 5px 10px',
      'border-radius: 8px',
      'border: 1px solid rgba(255, 255, 255, 0.22)',
      'background: rgba(255, 255, 255, 0.08)',
      'color: #ffffff',
      'font: 600 11.5px/1 system-ui, sans-serif',
      'cursor: pointer'
    ].join(';');
    btn.addEventListener('click', onClick);
    return btn;
  }

  async function refreshStatus() {
    try {
      const s = await ipcRenderer.invoke('wg:get-stats');
      statusEl.textContent = `● Hors-ligne (${s.localDocs}/${s.totalDocs} PDF · ${s.cpuCores} cœurs)`;
    } catch (_) {}
  }

  const syncBtn = makeBtn('Synchroniser', async () => {
    syncBtn.disabled = true;
    syncBtn.textContent = 'Sync…';
    try {
      const res = await ipcRenderer.invoke('wg:sync-now');
      await refreshStatus();
      statusEl.textContent = res.offline
        ? '● Mode hors-ligne (serveur injoignable)'
        : `● À jour (${res.newDocs} nouveau(x))`;
    } finally {
      syncBtn.disabled = false;
      syncBtn.textContent = 'Synchroniser';
    }
  });

  const auditBtn = makeBtn('Audit SHA-256', async () => {
    auditBtn.disabled = true;
    auditBtn.textContent = 'Audit…';
    try {
      const res = await ipcRenderer.invoke('wg:audit-all');
      statusEl.textContent = `✔ ${res.valid}/${res.checked} conformes (${res.ms} ms)`;
    } finally {
      auditBtn.disabled = false;
      auditBtn.textContent = 'Audit SHA-256';
    }
  });

  const vaultBtn = makeBtn('Dossier PDF', () => {
    ipcRenderer.invoke('wg:open-vault');
  });

  hud.appendChild(statusEl);
  hud.appendChild(syncBtn);
  hud.appendChild(auditBtn);
  hud.appendChild(vaultBtn);

  const fileParam = new URLSearchParams(window.location.search).get('file');
  if (fileParam) {
    const citeBtn = makeBtn('Citer cette preuve', async () => {
      const res = await ipcRenderer.invoke('wg:copy-citation', {
        file: fileParam,
        title: document.title
      });
      if (res && res.ok) {
        citeBtn.textContent = 'Copié ✔';
        setTimeout(() => { citeBtn.textContent = 'Citer cette preuve'; }, 1800);
      }
    });
    hud.appendChild(citeBtn);
  }

  document.body.appendChild(hud);
  refreshStatus();
}

window.addEventListener('DOMContentLoaded', createHud);
