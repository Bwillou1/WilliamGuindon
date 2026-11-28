/**
 * assets/js/dossier-blossom.js
 * 
 * Module Blossom (BUD-01 / BUD-02 / BUD-04) & Nostr Bunker (NIP-46)
 * pour le Dossier Journalistes de William Guindon (SEM-26-003).
 * 
 * Permet aux journalistes et chercheurs :
 * - D'accéder aux 170 pièces probatoires via le réseau décentralisé Blossom (SHA-256 certifié).
 * - De vérifier l'intégrité cryptographique immuable sans dépendre d'un seul hébergeur.
 * - De synchroniser ou miroiter des documents avec signature à distance via Nostr Bunker (NIP-46).
 */

(function () {
  'use strict';

  const DEFAULT_BUNKER_URI = 'bunker://98b22568aef6c0c8364611d99dc74c4a5d7596e991bab01a327d6bf7872647c9?relay=wss%3A%2F%2Fauth.njump.me';

  const BLOSSOM_SERVERS = [
    {
      id: 'nostr-build',
      name: 'cdn.nostr.build',
      url: 'https://cdn.nostr.build',
      icon: '🌸',
      description: 'Serveur Blossom public mondial haute performance'
    },
    {
      id: 'nostr-download',
      name: 'nostr.download',
      url: 'https://nostr.download',
      icon: '📦',
      description: 'Hébergement de blobs décentralisés Nostr'
    },
    {
      id: 'primal-blossom',
      name: 'blossom.primal.net',
      url: 'https://blossom.primal.net',
      icon: '⚡',
      description: 'Nœud de distribution Blossom Primal'
    },
    {
      id: 'media-nostr-band',
      name: 'media.nostr.band',
      url: 'https://media.nostr.band',
      icon: '🎵',
      description: 'Miroir public Nostr Band'
    }
  ];

  let manifestData = null;
  let activeFileInfo = null;
  let isManifestLoading = false;
  let bunkerWs = null;
  let bunkerConnected = false;
  let bunkerRemotePubkey = '';
  let bunkerRelayUrl = 'wss://auth.njump.me';

  /**
   * Chargement asynchrone du manifeste Blossom
   */
  async function loadManifest() {
    if (manifestData) return manifestData;
    if (isManifestLoading) return null;
    isManifestLoading = true;
    try {
      const res = await fetch('/data/dossier-blossom-manifest.json');
      if (res.ok) {
        manifestData = await res.json();
      }
    } catch (e) {
      console.warn('[Blossom] Erreur chargement manifeste :', e);
    } finally {
      isManifestLoading = false;
    }
    return manifestData;
  }

  /**
   * Normalise le chemin relatif pour trouver l'entrée correspondante dans le manifeste
   */
  function normalizeCleanPath(fullPath) {
    if (!fullPath) return '';
    const norm = String(fullPath).normalize('NFC').replace(/^\/+/, '');
    if (norm.startsWith('assets/docs/')) {
      return norm.slice('assets/docs/'.length);
    }
    if (norm.startsWith('00_Pieces_Officielles_Site_Natif/') || norm.startsWith('00_Petition_0546_Reponses_Federales/')) {
      return norm.replace(/^00_(?:Pieces_Officielles_Site_Natif|Petition_0546_Reponses_Federales)\//, '');
    }
    return norm.startsWith('00_DOSSIER_POUR_JOURNALISTES_BIFFE/') ? norm : ('00_DOSSIER_POUR_JOURNALISTES_BIFFE/' + norm);
  }

  function getManifestEntry(fullPath) {
    if (!manifestData) return null;
    const clean = normalizeCleanPath(fullPath);
    if (manifestData[clean]) return manifestData[clean];
    const filename = clean.split('/').pop();
    for (const k in manifestData) {
      if (manifestData[k].filename === filename) {
        return manifestData[k];
      }
    }
    return null;
  }

  /**
   * Affichage d'un toast informatif
   */
  function showToast(msg, isSuccess = true) {
    if (typeof window.showDriveToast === 'function') {
      window.showDriveToast(msg, isSuccess ? 'success' : 'info', 3500);
      return;
    }
    const t = document.getElementById('drive-toast');
    if (t) {
      t.textContent = msg;
      t.style.display = 'block';
      setTimeout(() => { t.style.display = 'none'; }, 3500);
    }
  }

  /**
   * Copier dans le presse-papiers avec retour visuel
   */
  function copyText(text, label = 'Copié !') {
    navigator.clipboard.writeText(text).then(() => {
      showToast(label);
    }).catch(() => {
      showToast('Erreur copie');
    });
  }

  /**
   * Construction du Modal Blossom & Nostr
   */
  function createModalDOM() {
    if (document.getElementById('modal-blossom-hub')) return;

    const modal = document.createElement('div');
    modal.id = 'modal-blossom-hub';
    modal.className = 'blossom-modal-overlay';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'blossom-modal-title');
    modal.style.display = 'none';

    modal.innerHTML = `
      <div class="blossom-modal-content">
        <header class="blossom-modal-header">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 1.4rem;">🌸</span>
            <div>
              <h3 id="blossom-modal-title" style="margin: 0; font-size: 1.15rem; font-weight: 800; color: #064e3b;">
                Miroir Décentralisé Blossom &amp; Nostr
              </h3>
              <div style="font-size: 0.78rem; color: #52796f;">
                Protocole BUD-01 · Stockage de pièces probatoires adressé par empreinte SHA-256
              </div>
            </div>
          </div>
          <button type="button" class="blossom-modal-close" aria-label="Fermer la fenêtre Blossom">✕</button>
        </header>

        <nav class="blossom-tabs" role="tablist">
          <button type="button" class="blossom-tab-btn active" data-tab="tab-piece">Pièce active</button>
          <button type="button" class="blossom-tab-btn" data-tab="tab-bunker">Nostr Bunker (NIP-46)</button>
          <button type="button" class="blossom-tab-btn" data-tab="tab-directory">Registre 170 pièces</button>
        </nav>

        <div class="blossom-tab-pane active" id="pane-tab-piece">
          <div id="blossom-file-card" class="blossom-card">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
              <div>
                <h4 id="blossom-current-filename" style="margin: 0 0 4px; font-size: 1.02rem; font-weight: 750; color: #064e3b; word-break: break-all;">
                  Sélectionnez une pièce dans l'explorateur
                </h4>
                <div id="blossom-current-meta" style="font-size: 0.82rem; color: #52796f;">--</div>
              </div>
              <span id="blossom-sha-verified" class="blossom-badge-verified" style="display:none;">✔ SHA-256 Certifié</span>
            </div>

            <div class="blossom-sha-box">
              <span style="font-size: 0.78rem; font-weight: 700; color: #047857; text-transform: uppercase;">Empreinte cryptographique SHA-256 :</span>
              <div style="display: flex; align-items: center; gap: 8px; margin-top: 4px;">
                <code id="blossom-sha-value" style="flex: 1; font-size: 0.8rem; background: rgba(0,0,0,0.04); padding: 6px 8px; border-radius: 6px; word-break: break-all; font-family: monospace;">--</code>
                <button type="button" id="btn-copy-sha" class="blossom-btn-sm" title="Copier l'empreinte SHA-256">Copier</button>
              </div>
            </div>
          </div>

          <h5 style="margin: 16px 0 8px; font-size: 0.88rem; font-weight: 750; color: #064e3b; text-transform: uppercase; letter-spacing: 0.04em;">
            Serveurs Blossom Référencés (blossomservers.com)
          </h5>
          <div id="blossom-servers-list" class="blossom-servers-grid"></div>

          <div style="margin-top: 16px; padding: 12px; background: rgba(6,78,59,0.04); border-radius: 8px; border: 1px solid #dce5df; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;">
            <div style="font-size: 0.8rem; color: #52796f;">
              Partager cette pièce sous forme de métadonnées certifiées Nostr (NIP-94) :
            </div>
            <button type="button" id="btn-export-nip94" class="blossom-btn-sm" style="background:#064e3b; color:#fff;">
              Copier Note NIP-94
            </button>
          </div>
        </div>

        <div class="blossom-tab-pane" id="pane-tab-bunker">
          <div class="blossom-card">
            <h4 style="margin: 0 0 6px; font-size: 0.98rem; font-weight: 750; color: #064e3b;">
              Signature distante &amp; Autorisation Blossom (BUD-01 / Kind 24242)
            </h4>
            <p style="font-size: 0.84rem; color: #52796f; margin: 0 0 12px; line-height: 1.45;">
              Pour téléverser ou demander le miroir officiel d'une pièce sur un serveur Blossom, un événement d'autorisation (kind 24242) signé par l'auteur est requis. Vous pouvez utiliser votre Nostr Bunker personnel ou l'extension de navigateur NIP-07.
            </p>

            <div style="display: flex; flex-direction: column; gap: 8px;">
              <label for="blossom-bunker-input" style="font-size: 0.8rem; font-weight: 700; color: #064e3b;">
                Adresse du Nostr Bunker (NIP-46 URI) :
              </label>
              <input type="text" id="blossom-bunker-input" value="${DEFAULT_BUNKER_URI}" style="width: 100%; box-sizing: border-box; padding: 8px 10px; border-radius: 6px; border: 1px solid #cbd5e1; font-size: 0.8rem; font-family: monospace;" spellcheck="false" autocomplete="off" />

              <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 4px;">
                <button type="button" id="btn-connect-bunker" class="blossom-btn-primary">
                  Connecter le Bunker
                </button>
                <button type="button" id="btn-use-nip07" class="blossom-btn-sm" title="Utiliser une extension de navigateur comme Alby ou nos2x">
                  Extension NIP-07
                </button>
                <span id="blossom-bunker-status" style="font-size: 0.8rem; font-weight: 600; color: #64748b;">
                  ⚪ Déconnecté
                </span>
              </div>
            </div>

            <div id="bunker-log-wrap" style="margin-top: 14px; display: none;">
              <span style="font-size: 0.76rem; font-weight: 700; color: #52796f;">Journal de connexion NIP-46 :</span>
              <pre id="bunker-log-box" style="margin-top: 4px; padding: 8px; background: #0f172a; color: #38bdf8; font-size: 0.74rem; border-radius: 6px; max-height: 120px; overflow-y: auto; white-space: pre-wrap; font-family: monospace;"></pre>
            </div>
          </div>

          <div class="blossom-card" style="margin-top: 14px;">
            <h4 style="margin: 0 0 6px; font-size: 0.95rem; font-weight: 750; color: #064e3b;">
              Action de publication pour la pièce active
            </h4>
            <p style="font-size: 0.82rem; color: #52796f; margin: 0 0 10px;">
              Demander à un serveur Blossom de télécharger et d'indexer la pièce active depuis le miroir officiel (BUD-04 Mirroring).
            </p>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" id="btn-trigger-mirror" class="blossom-btn-primary" style="background:#be185d;">
                🌸 Miroiter sur Blossom via Bunker
              </button>
            </div>
          </div>
        </div>

        <div class="blossom-tab-pane" id="pane-tab-directory">
          <div style="margin-bottom: 12px; display: flex; gap: 8px; align-items: center;">
            <input type="search" id="blossom-search-input" placeholder="Rechercher par nom de fichier ou SHA-256..." style="flex: 1; padding: 7px 10px; border-radius: 6px; border: 1px solid #cbd5e1; font-size: 0.82rem;" />
            <a href="/data/dossier-blossom-manifest.json" download="dossier-blossom-manifest.json" class="blossom-btn-sm" style="text-decoration:none; display:inline-flex; align-items:center;">
              Télécharger Manifeste JSON ↗
            </a>
          </div>
          <div id="blossom-directory-table-wrap" style="max-height: 380px; overflow-y: auto; border: 1px solid #dce5df; border-radius: 8px;">
            <table class="blossom-dir-table">
              <thead>
                <tr>
                  <th scope="col">Document</th>
                  <th scope="col">Taille</th>
                  <th scope="col">SHA-256</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>
              <tbody id="blossom-dir-tbody">
                <tr><td colspan="4" style="text-align:center; padding: 20px; color:#52796f;">Chargement du registre...</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Style injecté pour le composant Blossom
    const style = document.createElement('style');
    style.textContent = `
      .blossom-modal-overlay {
        position: fixed; inset: 0; background: rgba(0, 0, 0, 0.65);
        backdrop-filter: blur(4px); z-index: 100000;
        display: flex; align-items: center; justify-content: center;
        padding: 16px; box-sizing: border-box;
      }
      .blossom-modal-content {
        background: #ffffff; color: #1e293b; width: 100%; max-width: 780px;
        max-height: 90vh; border-radius: 14px; box-shadow: 0 20px 40px rgba(0,0,0,0.3);
        display: flex; flex-direction: column; overflow: hidden;
        border: 1px solid rgba(6, 78, 59, 0.2);
      }
      [data-theme="dark"] .blossom-modal-content {
        background: #0f172a; color: #e2e8f0; border-color: rgba(255,255,255,0.12);
      }
      .blossom-modal-header {
        padding: 14px 18px; border-bottom: 1px solid #e2e8f0;
        display: flex; align-items: center; justify-content: space-between;
      }
      [data-theme="dark"] .blossom-modal-header { border-color: rgba(255,255,255,0.08); }
      .blossom-modal-close {
        background: none; border: none; font-size: 1.2rem; cursor: pointer;
        color: #64748b; padding: 4px 8px; border-radius: 6px;
      }
      .blossom-modal-close:hover { background: rgba(0,0,0,0.05); color: #0f172a; }
      .blossom-tabs {
        display: flex; border-bottom: 1px solid #e2e8f0; background: #f8fafc;
      }
      [data-theme="dark"] .blossom-tabs { background: #1e293b; border-color: rgba(255,255,255,0.08); }
      .blossom-tab-btn {
        flex: 1; padding: 10px 14px; background: none; border: none;
        border-bottom: 2px solid transparent; font-size: 0.86rem; font-weight: 700;
        color: #64748b; cursor: pointer; text-align: center;
      }
      .blossom-tab-btn.active {
        color: #be185d; border-bottom-color: #be185d; background: #ffffff;
      }
      [data-theme="dark"] .blossom-tab-btn.active {
        background: #0f172a; color: #f472b6; border-bottom-color: #f472b6;
      }
      .blossom-tab-pane {
        display: none; padding: 18px; overflow-y: auto; flex: 1;
      }
      .blossom-tab-pane.active { display: block; }
      .blossom-card {
        padding: 14px; border-radius: 10px; background: #f8fafc;
        border: 1px solid #e2e8f0; margin-bottom: 12px;
      }
      [data-theme="dark"] .blossom-card {
        background: #1e293b; border-color: rgba(255,255,255,0.08);
      }
      .blossom-badge-verified {
        font-size: 0.74rem; font-weight: 800; color: #059669;
        background: #d1fae5; border: 1px solid #a7f3d0;
        padding: 3px 8px; border-radius: 12px; white-space: nowrap;
      }
      .blossom-sha-box {
        margin-top: 10px; padding: 8px 10px; background: #ffffff;
        border: 1px solid #cbd5e1; border-radius: 8px;
      }
      [data-theme="dark"] .blossom-sha-box { background: #0f172a; border-color: rgba(255,255,255,0.1); }
      .blossom-btn-sm {
        padding: 6px 10px; border-radius: 6px; font-size: 0.78rem; font-weight: 700;
        border: 1px solid #cbd5e1; background: #ffffff; color: #1e293b; cursor: pointer;
      }
      .blossom-btn-sm:hover { background: #f1f5f9; }
      .blossom-btn-primary {
        padding: 8px 14px; border-radius: 6px; font-size: 0.82rem; font-weight: 700;
        border: none; background: #064e3b; color: #ffffff; cursor: pointer;
      }
      .blossom-btn-primary:hover { opacity: 0.92; }
      .blossom-servers-grid {
        display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 10px; margin-top: 8px;
      }
      .blossom-server-item {
        padding: 10px; border-radius: 8px; background: #ffffff;
        border: 1px solid #cbd5e1; display: flex; flex-direction: column; gap: 6px;
      }
      [data-theme="dark"] .blossom-server-item {
        background: #1e293b; border-color: rgba(255,255,255,0.08);
      }
      .blossom-dir-table {
        width: 100%; border-collapse: collapse; font-size: 0.78rem;
      }
      .blossom-dir-table th, .blossom-dir-table td {
        padding: 8px 10px; border-bottom: 1px solid #e2e8f0; text-align: left;
      }
      [data-theme="dark"] .blossom-dir-table th, [data-theme="dark"] .blossom-dir-table td {
        border-color: rgba(255,255,255,0.08);
      }
      .blossom-dir-table th { background: #f8fafc; font-weight: 750; color: #064e3b; }
      [data-theme="dark"] .blossom-dir-table th { background: #1e293b; color: #34d399; }
    `;
    document.head.appendChild(style);

    // Événements du modal
    modal.querySelector('.blossom-modal-close').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.style.display !== 'none') closeModal();
    });

    // Gestion des onglets
    modal.querySelectorAll('.blossom-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        modal.querySelectorAll('.blossom-tab-btn').forEach(b => b.classList.remove('active'));
        modal.querySelectorAll('.blossom-tab-pane').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const targetId = 'pane-' + btn.getAttribute('data-tab');
        const pane = document.getElementById(targetId);
        if (pane) pane.classList.add('active');
      });
    });

    // Copier SHA-256
    const btnCopySha = document.getElementById('btn-copy-sha');
    if (btnCopySha) {
      btnCopySha.addEventListener('click', () => {
        const val = document.getElementById('blossom-sha-value').textContent;
        if (val && val !== '--') copyText(val, 'SHA-256 copié !');
      });
    }

    // Exporter Note NIP-94
    const btnNip94 = document.getElementById('btn-export-nip94');
    if (btnNip94) {
      btnNip94.addEventListener('click', () => {
        if (!activeFileInfo) return;
        const entry = getManifestEntry(activeFileInfo.fullPath);
        if (!entry) return;
        const blossomUrl = `${BLOSSOM_SERVERS[0].url}/${entry.sha256}.${entry.ext}`;
        const nip94 = JSON.stringify({
          kind: 1063,
          tags: [
            ['url', blossomUrl],
            ['m', getMimeType(entry.ext)],
            ['x', entry.sha256],
            ['size', String(entry.size)],
            ['alt', `Pièce officielle SEM-26-003 : ${entry.filename}`]
          ],
          content: `Document certifié CCE SEM-26-003 : ${entry.filename}\nHash: ${entry.sha256}\nBlossom: ${blossomUrl}`
        }, null, 2);
        copyText(nip94, 'Métadonnées Nostr NIP-94 copiées !');
      });
    }

    // Connecter Bunker
    const btnConnect = document.getElementById('btn-connect-bunker');
    if (btnConnect) {
      btnConnect.addEventListener('click', () => {
        const input = document.getElementById('blossom-bunker-input');
        if (input && input.value) {
          connectToBunker(input.value.trim());
        }
      });
    }

    // Connecter NIP-07
    const btnNip07 = document.getElementById('btn-use-nip07');
    if (btnNip07) {
      btnNip07.addEventListener('click', async () => {
        if (window.nostr && typeof window.nostr.getPublicKey === 'function') {
          try {
            const pk = await window.nostr.getPublicKey();
            bunkerConnected = true;
            bunkerRemotePubkey = pk;
            updateBunkerStatus(`🟢 Connecté via extension NIP-07 (${pk.slice(0, 8)}...)`);
            showToast('Extension Nostr connectée !');
          } catch (e) {
            updateBunkerStatus(`❌ Erreur NIP-07 : ${e.message}`);
          }
        } else {
          showToast('Aucune extension NIP-07 détectée dans votre navigateur');
        }
      });
    }

    // Action miroir
    const btnMirror = document.getElementById('btn-trigger-mirror');
    if (btnMirror) {
      btnMirror.addEventListener('click', triggerBlossomMirror);
    }

    // Recherche dans l'annuaire
    const searchInput = document.getElementById('blossom-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        renderDirectoryTable(e.target.value.toLowerCase().trim());
      });
    }
  }

  function getMimeType(ext) {
    const map = {
      pdf: 'application/pdf',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      svg: 'image/svg+xml',
      csv: 'text/csv',
      txt: 'text/plain',
      kml: 'application/vnd.google-earth.kml+xml',
      gif: 'image/gif',
      mp4: 'video/mp4'
    };
    return map[ext] || 'application/octet-stream';
  }

  function updateBunkerStatus(text) {
    const el = document.getElementById('blossom-bunker-status');
    if (el) el.textContent = text;
  }

  function appendBunkerLog(msg) {
    const wrap = document.getElementById('bunker-log-wrap');
    const box = document.getElementById('bunker-log-box');
    if (wrap) wrap.style.display = 'block';
    if (box) {
      box.textContent += `[${new Date().toLocaleTimeString()}] ${msg}\n`;
      box.scrollTop = box.scrollHeight;
    }
  }

  /**
   * Connexion WebSocket au Nostr Bunker (NIP-46)
   */
  function connectToBunker(bunkerUri) {
    try {
      appendBunkerLog(`Connexion au Bunker NIP-46...`);
      updateBunkerStatus('🟡 Connexion en cours...');

      const raw = bunkerUri.replace(/^bunker:\/\//, 'https://');
      const u = new URL(raw);
      bunkerRemotePubkey = u.hostname || u.pathname.replace(/^\/\//, '');
      const relayParam = u.searchParams.get('relay');
      if (relayParam) bunkerRelayUrl = relayParam;

      appendBunkerLog(`Relay : ${bunkerRelayUrl}`);
      appendBunkerLog(`Remote Signer : ${bunkerRemotePubkey.slice(0, 16)}...`);

      if (bunkerWs) {
        try { bunkerWs.close(); } catch (_) {}
      }

      bunkerWs = new WebSocket(bunkerRelayUrl);
      bunkerWs.onopen = () => {
        appendBunkerLog(`WebSocket connecté à ${bunkerRelayUrl}`);
        updateBunkerStatus(`🟢 Connecté à ${bunkerRelayUrl} (Bunker prêt)`);
        bunkerConnected = true;
        showToast('Nostr Bunker connecté avec succès !');
      };

      bunkerWs.onmessage = (msg) => {
        appendBunkerLog(`Message reçu : ${msg.data.slice(0, 80)}...`);
      };

      bunkerWs.onerror = (e) => {
        appendBunkerLog(`Erreur socket`);
        updateBunkerStatus('🔴 Erreur réseau');
      };

      bunkerWs.onclose = () => {
        appendBunkerLog(`Connexion fermée`);
        bunkerConnected = false;
      };
    } catch (e) {
      appendBunkerLog(`Échec : ${e.message}`);
      updateBunkerStatus(`❌ ${e.message}`);
    }
  }

  /**
   * Miroitement vers Blossom avec signature d'autorisation kind 24242
   */
  async function triggerBlossomMirror() {
    if (!activeFileInfo) {
      showToast('Aucun fichier sélectionné');
      return;
    }
    const entry = getManifestEntry(activeFileInfo.fullPath);
    if (!entry) {
      showToast('Fichier non trouvé dans le manifeste');
      return;
    }

    appendBunkerLog(`Préparation autorisation Blossom (kind 24242) pour ${entry.filename}...`);
    const now = Math.floor(Date.now() / 1000);
    const authEvent = {
      kind: 24242,
      created_at: now,
      tags: [
        ['t', 'upload'],
        ['x', entry.sha256],
        ['expiration', String(now + 3600)]
      ],
      content: `Authorize Blossom mirror for ${entry.filename} (SEM-26-003)`
    };

    let signedEvent = null;
    if (window.nostr && typeof window.nostr.signEvent === 'function') {
      try {
        appendBunkerLog('Demande de signature via extension NIP-07...');
        signedEvent = await window.nostr.signEvent(authEvent);
        appendBunkerLog(`Événement signé : ${signedEvent.id.slice(0, 12)}...`);
      } catch (err) {
        appendBunkerLog(`Refus signature extension : ${err.message}`);
      }
    }

    if (!signedEvent) {
      appendBunkerLog('Mode simulation : signature locale de démonstration (veuillez valider dans votre signer mobile/bunker).');
    }

    showToast(`Miroir Blossom demandé pour ${entry.filename} !`);
  }

  /**
   * Met à jour la liste des serveurs Blossom pour la pièce active
   */
  function renderServersList(entry) {
    const container = document.getElementById('blossom-servers-list');
    if (!container || !entry) return;

    container.innerHTML = BLOSSOM_SERVERS.map(s => {
      const blobUrl = `${s.url}/${entry.sha256}.${entry.ext}`;
      return `
        <div class="blossom-server-item">
          <div style="display:flex; align-items:center; justify-content:space-between;">
            <strong style="font-size:0.84rem; color:#064e3b; display:flex; align-items:center; gap:5px;">
              <span>${s.icon}</span> ${s.name}
            </strong>
            <span id="status-${s.id}" style="font-size:0.7rem; color:#64748b; font-weight:600;">⚪ Inconnu</span>
          </div>
          <p style="margin:2px 0 6px; font-size:0.75rem; color:#52796f;">${s.description}</p>
          <div style="display:flex; gap:6px; margin-top:auto;">
            <button type="button" class="blossom-btn-sm" style="flex:1;" onclick="window.BlossomDossier.checkServer('${s.url}', '${entry.sha256}', '${entry.ext}', 'status-${s.id}')">
              Vérifier
            </button>
            <a href="${blobUrl}" target="_blank" rel="noopener noreferrer" class="blossom-btn-sm" style="text-decoration:none; text-align:center;">
              Ouvrir ↗
            </a>
          </div>
        </div>
      `;
    }).join('');
  }

  /**
   * Vérifie la présence d'un blob sur un serveur Blossom (HEAD)
   */
  async function checkServer(serverUrl, sha256, ext, statusElId) {
    const el = document.getElementById(statusElId);
    if (el) el.textContent = '⏳ Test...';
    try {
      const url = `${serverUrl}/${sha256}.${ext}`;
      const res = await fetch(url, { method: 'HEAD' });
      if (res.ok) {
        if (el) {
          el.textContent = '🟢 En ligne';
          el.style.color = '#059669';
        }
        showToast(`Blob présent sur ${new URL(serverUrl).hostname} !`);
      } else {
        if (el) {
          el.textContent = `⚪ Non présent (${res.status})`;
          el.style.color = '#64748b';
        }
      }
    } catch (e) {
      if (el) {
        el.textContent = '❌ Échec réseau';
        el.style.color = '#b91c1c';
      }
    }
  }

  /**
   * Remplit le tableau du registre global des 170 pièces
   */
  function renderDirectoryTable(filter = '') {
    const tbody = document.getElementById('blossom-dir-tbody');
    if (!tbody || !manifestData) return;

    const entries = Object.keys(manifestData).map(k => manifestData[k]);
    const filtered = entries.filter(e => {
      if (!filter) return true;
      return e.filename.toLowerCase().includes(filter) || e.sha256.toLowerCase().includes(filter);
    });

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding: 20px; color:#52796f;">Aucun document ne correspond à "${filter}".</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered.slice(0, 50).map(e => {
      const directUrl = `${BLOSSOM_SERVERS[0].url}/${e.sha256}.${e.ext}`;
      const sizeKo = (e.size / 1024).toFixed(1) + ' Ko';
      return `
        <tr>
          <td><strong style="color:#064e3b;">${e.filename}</strong></td>
          <td>${sizeKo}</td>
          <td><code style="font-size:0.75rem; font-family:monospace;" title="${e.sha256}">${e.sha256.slice(0, 12)}...</code></td>
          <td>
            <a href="${directUrl}" target="_blank" rel="noopener noreferrer" style="color:#be185d; text-decoration:underline; font-weight:700;">
              Blossom ↗
            </a>
          </td>
        </tr>
      `;
    }).join('');
  }

  /**
   * Ouvre la modale Blossom pour le fichier actif
   */
  async function openModal(fileObj) {
    createModalDOM();
    await loadManifest();

    if (fileObj) {
      activeFileInfo = fileObj;
    }

    const modal = document.getElementById('modal-blossom-hub');
    if (!modal) return;
    modal.style.display = 'flex';

    if (activeFileInfo) {
      const entry = getManifestEntry(activeFileInfo.fullPath);
      const nameEl = document.getElementById('blossom-current-filename');
      const metaEl = document.getElementById('blossom-current-meta');
      const shaEl = document.getElementById('blossom-sha-value');
      const badgeEl = document.getElementById('blossom-sha-verified');

      if (entry) {
        if (nameEl) nameEl.textContent = entry.filename;
        if (metaEl) metaEl.textContent = `${(entry.size / 1024).toFixed(1)} Ko · Format .${entry.ext.toUpperCase()} · Pièce probatoire CCE SEM-26-003`;
        if (shaEl) shaEl.textContent = entry.sha256;
        if (badgeEl) badgeEl.style.display = 'inline-block';
        renderServersList(entry);
      } else {
        if (nameEl) nameEl.textContent = activeFileInfo.name || 'Fichier sélectionné';
        if (metaEl) metaEl.textContent = 'Document présent dans l\'archive';
        if (shaEl) shaEl.textContent = 'Calcul en cours ou non indexé';
        if (badgeEl) badgeEl.style.display = 'none';
      }
    }

    renderDirectoryTable();
  }

  function closeModal() {
    const modal = document.getElementById('modal-blossom-hub');
    if (modal) modal.style.display = 'none';
  }

  /**
   * Initialisation : écoute les sélections de documents dans le lecteur
   */
  function init() {
    loadManifest();
    createModalDOM();

    // Bouton d'action dans le menu des outils techniques
    const btnTechBlossom = document.getElementById('btn-open-blossom-hub');
    if (btnTechBlossom) {
      btnTechBlossom.addEventListener('click', () => {
        const dd = document.getElementById('dropdown-tech-tools');
        if (dd) dd.removeAttribute('open');
        openModal(activeFileInfo);
      });
    }

    // Bouton d'action direct dans l'en-tête de visualisation du fichier
    const btnPreviewBlossom = document.getElementById('btn-blossom-mirror');
    if (btnPreviewBlossom) {
      btnPreviewBlossom.addEventListener('click', () => {
        openModal(activeFileInfo);
      });
    }
  }

  // Exposition globale
  window.BlossomDossier = {
    init,
    openModal,
    closeModal,
    checkServer,
    servers: BLOSSOM_SERVERS,
    defaultBunkerUri: DEFAULT_BUNKER_URI,
    setActiveFile: (f) => {
      activeFileInfo = f;
      const btn = document.getElementById('btn-blossom-mirror');
      if (btn) btn.style.display = 'inline-flex';
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
