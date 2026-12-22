'use strict';

const { app, BrowserWindow, Menu, Notification, clipboard, dialog, ipcMain, net, shell } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const REMOTE_ORIGIN = 'https://williamguindon.me';
const FALLBACK_ORIGIN = 'https://raw.githubusercontent.com/Bwillou1/WilliamGuindon/main';
const LOCAL_SITE_ROOT = fs.existsSync(path.join(process.resourcesPath || '', 'site', 'dossier-journalistes.html'))
  ? path.join(process.resourcesPath, 'site')
  : path.resolve(__dirname, '..');

const CPU_CORES = Math.max(1, os.cpus().length);
const CONCURRENCY = Math.min(CPU_CORES, 6);

const ALLOWED_HTML_ROUTES = new Set([
  '/dossier-journalistes.html',
  '/en/dossier-journalistes.html',
  '/es/dossier-journalistes.html',
  '/viewer.html',
  '/en/viewer.html',
  '/es/viewer.html',
  '/lecteur.html',
  '/en/lecteur.html',
  '/es/lecteur.html',
  '/offline.html'
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon'
};

let mainWindow = null;
let localServer = null;
let localPort = 0;
let cacheRoot = '';
let isSyncing = false;

function isAllowedInAppRoute(pathname) {
  if (ALLOWED_HTML_ROUTES.has(pathname)) return true;
  if (pathname.startsWith('/assets/docs/')) return true;
  return false;
}

function resolveStaticFile(reqPath) {
  const cleanRel = decodeURIComponent(reqPath.split('?')[0]).replace(/^\/+/, '');
  const normalized = path.posix.normalize('/' + cleanRel).replace(/^\/+/, '');
  if (!normalized || normalized.includes('..')) return null;

  const cachedPath = path.join(cacheRoot, normalized);
  if (cacheRoot && fs.existsSync(cachedPath) && fs.statSync(cachedPath).isFile()) {
    return cachedPath;
  }

  const localPath = path.join(LOCAL_SITE_ROOT, normalized);
  if (fs.existsSync(localPath) && fs.statSync(localPath).isFile()) {
    return localPath;
  }
  return null;
}

function startLocalServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let pathname = reqUrl.pathname;
      if (pathname === '/' || pathname === '') {
        pathname = '/dossier-journalistes.html';
      }

      const filePath = resolveStaticFile(pathname);
      if (!filePath) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Ressource introuvable hors-ligne : ' + pathname);
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const stat = fs.statSync(filePath);

      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Length': stat.size,
        'Cache-Control': 'no-cache'
      });
      fs.createReadStream(filePath).pipe(res);
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      localServer = server;
      localPort = addr.port;
      resolve(localPort);
    });
  });
}

function sha256Stream(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

async function runPool(items, concurrency, workerFn) {
  const results = new Array(items.length);
  let idx = 0;
  async function next() {
    while (idx < items.length) {
      const current = idx++;
      results[current] = await workerFn(items[current], current);
    }
  }
  const workers = Array.from({ length: Math.min(concurrency, Math.max(1, items.length)) }, () => next());
  await Promise.all(workers);
  return results;
}

async function fetchBuffer(url) {
  const tryUrls = [url];
  if (url.startsWith(REMOTE_ORIGIN + '/')) {
    tryUrls.push(FALLBACK_ORIGIN + url.slice(REMOTE_ORIGIN.length));
  }
  let lastErr = null;
  for (const targetUrl of tryUrls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await net.fetch(targetUrl, {
        signal: controller.signal,
        cache: 'no-store',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) DossierJournalistes/1.0 Chrome/134.0.0.0 Safari/537.36'
        }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} pour ${targetUrl}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      lastErr = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr || new Error(`Échec de connexion pour ${url}`);
}

function ensureDir(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function parseSha256Manifest(text) {
  const entries = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.trim().match(/^([a-f0-9]{64})\s+(.+)$/i);
    if (m) {
      entries.push({ hash: m[1].toLowerCase(), name: m[2].trim() });
    }
  }
  return entries;
}

function getManifestEntries() {
  const manifestPath = resolveStaticFile('/data/docs-sha256.txt');
  if (!manifestPath) return [];
  return parseSha256Manifest(fs.readFileSync(manifestPath, 'utf8'));
}

function getVaultStats() {
  const entries = getManifestEntries();
  let localDocs = 0;
  for (const entry of entries) {
    if (resolveStaticFile(`/assets/docs/${entry.name}`)) {
      localDocs += 1;
    }
  }
  return {
    cpuCores: CPU_CORES,
    concurrency: CONCURRENCY,
    arch: process.arch,
    platform: process.platform,
    totalDocs: entries.length,
    localDocs,
    cacheDir: path.join(cacheRoot, 'assets', 'docs')
  };
}

async function auditAllLocalDocs() {
  const t0 = Date.now();
  const entries = getManifestEntries();
  let checked = 0;
  let valid = 0;
  const invalid = [];

  await runPool(entries, CONCURRENCY, async (entry) => {
    const filePath = resolveStaticFile(`/assets/docs/${entry.name}`);
    if (!filePath) return;
    checked += 1;
    const actual = await sha256Stream(filePath);
    if (actual === entry.hash) {
      valid += 1;
    } else {
      invalid.push(entry.name);
    }
  });

  return {
    total: entries.length,
    checked,
    valid,
    invalid,
    ms: Date.now() - t0
  };
}

async function syncNewDocuments({ interactive = false } = {}) {
  if (isSyncing) return { offline: false, newDocs: 0, updatedPages: 0 };
  isSyncing = true;

  const syncedFiles = [];
  const syncedDocs = [];

  try {
    const coreFiles = [
      'data/docs-sha256.txt',
      'dossier-journalistes.html',
      'en/dossier-journalistes.html',
      'es/dossier-journalistes.html',
      'api/v1/documents.json',
      'status.json'
    ];

    await runPool(coreFiles, CONCURRENCY, async (rel) => {
      const buf = await fetchBuffer(`${REMOTE_ORIGIN}/${rel}`);
      const dest = path.join(cacheRoot, rel);
      const prevHash = fs.existsSync(dest) ? await sha256Stream(dest) : null;
      const nextHash = crypto.createHash('sha256').update(buf).digest('hex');
      if (prevHash !== nextHash) {
        ensureDir(dest);
        fs.writeFileSync(dest, buf);
        syncedFiles.push(rel);
      }
    });

    const entries = getManifestEntries();
    const missing = [];
    await runPool(entries, CONCURRENCY, async (entry) => {
      const rel = `assets/docs/${entry.name}`;
      const existing = resolveStaticFile('/' + rel);
      if (existing && (await sha256Stream(existing)) === entry.hash) {
        return;
      }
      missing.push(entry);
    });

    await runPool(missing, CONCURRENCY, async (entry) => {
      const rel = `assets/docs/${entry.name}`;
      const remoteUrl = `${REMOTE_ORIGIN}/assets/docs/${encodeURIComponent(entry.name).replace(/%2F/g, '/')}`;
      const buf = await fetchBuffer(remoteUrl);
      const actualHash = crypto.createHash('sha256').update(buf).digest('hex');
      if (actualHash !== entry.hash) {
        console.warn(`Empreinte SHA-256 invalide ignorée pour ${entry.name}`);
        return;
      }
      const dest = path.join(cacheRoot, rel);
      ensureDir(dest);
      fs.writeFileSync(dest, buf);
      syncedDocs.push(entry.name);
    });

    if ((syncedFiles.length > 0 || syncedDocs.length > 0) && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.reloadIgnoringCache();
      if (Notification.isSupported() && syncedDocs.length > 0) {
        new Notification({
          title: 'Dossier Journalistes — Nouveaux documents',
          body: `${syncedDocs.length} nouveau(x) document(s) vérifié(s) (SHA-256) et enregistré(s) hors-ligne.`
        }).show();
      }
    }

    if (interactive && mainWindow && !mainWindow.isDestroyed()) {
      const msg = syncedDocs.length > 0
        ? `${syncedDocs.length} nouveau(x) document(s) téléchargé(s) et vérifié(s) en SHA-256.`
        : syncedFiles.length > 0
          ? 'Index du Dossier Journalistes mis à jour.'
          : 'Tous les documents sont déjà à jour et disponibles hors-ligne.';
      dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Synchronisation Dossier Journalistes',
        message: msg
      });
    }

    return { offline: false, newDocs: syncedDocs.length, updatedPages: syncedFiles.length };
  } catch (err) {
    if (interactive && mainWindow && !mainWindow.isDestroyed()) {
      dialog.showMessageBox(mainWindow, {
        type: 'warning',
        title: 'Mode hors-ligne actif',
        message: 'Impossible de joindre williamguindon.me pour le moment. Les documents locaux restent disponibles hors-ligne.',
        detail: err.message
      });
    }
    return { offline: true, newDocs: 0, updatedPages: 0 };
  } finally {
    isSyncing = false;
  }
}

function registerIpcHandlers() {
  ipcMain.handle('wg:get-stats', () => getVaultStats());
  ipcMain.handle('wg:sync-now', () => syncNewDocuments({ interactive: false }));
  ipcMain.handle('wg:audit-all', () => auditAllLocalDocs());
  ipcMain.handle('wg:open-vault', async () => {
    const cachedDocs = path.join(cacheRoot, 'assets', 'docs');
    const bundledDocs = path.join(LOCAL_SITE_ROOT, 'assets', 'docs');
    const target = fs.existsSync(cachedDocs) && fs.readdirSync(cachedDocs).length > 0 ? cachedDocs : bundledDocs;
    await shell.openPath(target);
    return { ok: true, path: target };
  });
  ipcMain.handle('wg:copy-citation', async (_evt, payload) => {
    const rawFile = String((payload && payload.file) || '');
    const cleanName = path.basename(rawFile.split('?')[0]);
    const entries = getManifestEntries();
    const match = entries.find((e) => path.basename(e.name) === cleanName);
    const title = String((payload && payload.title) || cleanName || 'Pièce officielle SEM-26-003');
    const url = `${REMOTE_ORIGIN}/assets/docs/${encodeURIComponent(match ? match.name : cleanName)}`;
    const hashLine = match ? `SHA-256 : ${match.hash}` : 'SHA-256 : non listé dans docs-sha256.txt';
    const text = `${title}\nSource officielle : ${url}\n${hashLine}`;
    clipboard.writeText(text);
    return { ok: true };
  });
}

function buildMenu() {
  const baseUrl = `http://127.0.0.1:${localPort}`;
  const template = [
    ...(process.platform === 'darwin'
      ? [{
          label: app.name,
          submenu: [
            { role: 'about', label: 'À propos de Dossier Journalistes' },
            { type: 'separator' },
            { role: 'hide', label: 'Masquer' },
            { role: 'quit', label: 'Quitter' }
          ]
        }]
      : []),
    {
      label: 'Dossier',
      submenu: [
        {
          label: 'Accueil du Dossier Journalistes (FR)',
          accelerator: 'CmdOrCtrl+H',
          click: () => mainWindow && mainWindow.loadURL(`${baseUrl}/dossier-journalistes.html`)
        },
        {
          label: 'Press Kit (EN)',
          click: () => mainWindow && mainWindow.loadURL(`${baseUrl}/en/dossier-journalistes.html`)
        },
        {
          label: 'Dossier de Prensa (ES)',
          click: () => mainWindow && mainWindow.loadURL(`${baseUrl}/es/dossier-journalistes.html`)
        },
        { type: 'separator' },
        {
          label: 'Synchroniser les nouveaux documents',
          accelerator: 'CmdOrCtrl+R',
          click: () => syncNewDocuments({ interactive: true })
        },
        {
          label: 'Audit intégrité SHA-256 (multi-cœurs)',
          click: async () => {
            const res = await auditAllLocalDocs();
            if (mainWindow && !mainWindow.isDestroyed()) {
              dialog.showMessageBox(mainWindow, {
                type: res.invalid.length === 0 ? 'info' : 'warning',
                title: 'Audit SHA-256',
                message: `${res.valid}/${res.checked} pièces locales conformes en ${res.ms} ms (${CPU_CORES} cœurs).`
              });
            }
          }
        },
        {
          label: 'Ouvrir le dossier des PDF',
          click: () => {
            const cachedDocs = path.join(cacheRoot, 'assets', 'docs');
            const bundledDocs = path.join(LOCAL_SITE_ROOT, 'assets', 'docs');
            shell.openPath(fs.existsSync(cachedDocs) && fs.readdirSync(cachedDocs).length > 0 ? cachedDocs : bundledDocs);
          }
        }
      ]
    },
    {
      label: 'Navigation',
      submenu: [
        {
          label: 'Précédent',
          accelerator: 'CmdOrCtrl+[',
          click: () => mainWindow && mainWindow.webContents.canGoBack() && mainWindow.webContents.goBack()
        },
        {
          label: 'Suivant',
          accelerator: 'CmdOrCtrl+]',
          click: () => mainWindow && mainWindow.webContents.canGoForward() && mainWindow.webContents.goForward()
        },
        { type: 'separator' },
        { role: 'resetZoom', label: 'Zoom normal' },
        { role: 'zoomIn', label: 'Zoom +' },
        { role: 'zoomOut', label: 'Zoom -' }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  const baseUrl = `http://127.0.0.1:${localPort}`;
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 820,
    minHeight: 600,
    title: 'Dossier Journalistes — William Guindon (Hors-ligne)',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  function openExternalClean(parsed) {
    const targetUrl = parsed.origin === baseUrl
      ? `${REMOTE_ORIGIN}${parsed.pathname}${parsed.search}${parsed.hash}`
      : parsed.href;
    if (targetUrl.startsWith('https://') || targetUrl.startsWith('http://')) {
      shell.openExternal(targetUrl);
    }
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.origin === baseUrl && isAllowedInAppRoute(parsed.pathname)) {
        return { action: 'allow' };
      }
      openExternalClean(parsed);
    } catch (_) {}
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    try {
      const parsed = new URL(url);
      if (parsed.origin === baseUrl && isAllowedInAppRoute(parsed.pathname)) {
        return;
      }
      event.preventDefault();
      openExternalClean(parsed);
    } catch (_) {
      event.preventDefault();
    }
  });

  mainWindow.loadURL(`${baseUrl}/dossier-journalistes.html`);
}

app.whenReady().then(async () => {
  cacheRoot = path.join(app.getPath('userData'), 'site-cache');
  fs.mkdirSync(cacheRoot, { recursive: true });
  registerIpcHandlers();
  await startLocalServer();
  buildMenu();
  createWindow();
  setTimeout(() => { syncNewDocuments({ interactive: false }); }, 2000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (localServer) localServer.close();
  if (process.platform !== 'darwin') app.quit();
});
