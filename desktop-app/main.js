'use strict';

const { app, BrowserWindow, Menu, dialog, shell } = require('electron');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const path = require('path');

const REMOTE_ORIGIN = 'https://williamguindon.me';
const LOCAL_SITE_ROOT = fs.existsSync(path.join(process.resourcesPath || '', 'site', 'dossier-journalistes.html'))
  ? path.join(process.resourcesPath, 'site')
  : path.resolve(__dirname, '..');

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

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

async function fetchBuffer(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status} pour ${url}`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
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

async function syncNewDocuments({ interactive = false } = {}) {
  if (isSyncing) return;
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

    for (const rel of coreFiles) {
      const buf = await fetchBuffer(`${REMOTE_ORIGIN}/${rel}`);
      const dest = path.join(cacheRoot, rel);
      const prevHash = fs.existsSync(dest) ? sha256File(dest) : null;
      const nextHash = crypto.createHash('sha256').update(buf).digest('hex');
      if (prevHash !== nextHash) {
        ensureDir(dest);
        fs.writeFileSync(dest, buf);
        syncedFiles.push(rel);
      }
    }

    const manifestPath = resolveStaticFile('/data/docs-sha256.txt');
    if (manifestPath) {
      const manifest = parseSha256Manifest(fs.readFileSync(manifestPath, 'utf8'));
      for (const entry of manifest) {
        const rel = `assets/docs/${entry.name}`;
        const existing = resolveStaticFile('/' + rel);
        if (existing && sha256File(existing) === entry.hash) {
          continue;
        }
        const remoteUrl = `${REMOTE_ORIGIN}/assets/docs/${encodeURIComponent(entry.name).replace(/%2F/g, '/')}`;
        const buf = await fetchBuffer(remoteUrl);
        const actualHash = crypto.createHash('sha256').update(buf).digest('hex');
        if (actualHash !== entry.hash) {
          console.warn(`Empreinte SHA-256 invalide ignorée pour ${entry.name}`);
          continue;
        }
        const dest = path.join(cacheRoot, rel);
        ensureDir(dest);
        fs.writeFileSync(dest, buf);
        syncedDocs.push(entry.name);
      }
    }

    if ((syncedFiles.length > 0 || syncedDocs.length > 0) && mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.reloadIgnoringCache();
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
  } catch (err) {
    if (interactive && mainWindow && !mainWindow.isDestroyed()) {
      dialog.showMessageBox(mainWindow, {
        type: 'warning',
        title: 'Mode hors-ligne actif',
        message: 'Impossible de joindre williamguindon.me pour le moment. Les documents locaux restent disponibles hors-ligne.',
        detail: err.message
      });
    }
  } finally {
    isSyncing = false;
  }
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
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (parsed.origin === baseUrl && isAllowedInAppRoute(parsed.pathname)) {
        return { action: 'allow' };
      }
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        shell.openExternal(url);
      }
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
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        shell.openExternal(url);
      }
    } catch (_) {
      event.preventDefault();
    }
  });

  mainWindow.loadURL(`${baseUrl}/dossier-journalistes.html`);
}

app.whenReady().then(async () => {
  cacheRoot = path.join(app.getPath('userData'), 'site-cache');
  fs.mkdirSync(cacheRoot, { recursive: true });
  await startLocalServer();
  buildMenu();
  createWindow();
  setTimeout(() => { syncNewDocuments({ interactive: false }); }, 2500);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (localServer) localServer.close();
  if (process.platform !== 'darwin') app.quit();
});
