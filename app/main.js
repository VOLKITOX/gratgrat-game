// Coquille de bureau : elle affiche le jeu et remplace ses fichiers quand une version plus récente est publiée.
const { app, BrowserWindow, Menu, ipcMain, protocol, net, shell } = require('electron');
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const APP_VERSION = 1; // à augmenter seulement si main.js ou preload.js changent
const { depot } = require('./depot.json');
const PAGE = `https://github.com/${depot}/releases/latest`;
const SOURCE = (!app.isPackaged && process.env.GRATGRAT_TEST) || `${PAGE}/download`;
const NOM = /^[a-z0-9_-]+(\.[a-z0-9_-]+)+$/i, MAX = 30e6;
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2', txt: 'text/plain', json: 'application/json' };
protocol.registerSchemesAsPrivileged([{ scheme: 'gratgrat', privileges: { standard: true, secure: true } }]);

const livre = path.join(__dirname, 'jeu'), dossier = () => path.join(app.getPath('userData'), 'maj'), etatF = () => path.join(dossier(), 'etat.json');
const lire = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const ecrire = e => { fs.mkdirSync(dossier(), { recursive: true }); fs.writeFileSync(etatF(), JSON.stringify(e)); };
let win, actif = livre, version = 0, prete = 0, enCours = null;

// Choisit la version à lancer. Une mise à jour qui n'a pas démarré correctement est écartée.
function choisir() {
  const base = lire(path.join(livre, 'version.json')).version, e = lire(etatF()) || {};
  actif = livre; version = base;
  if (e.version > base && fs.existsSync(path.join(dossier(), String(e.version), 'index.html'))) {
    if (e.essai && !e.valide) ecrire({ refusee: e.version });
    else { actif = path.join(dossier(), String(e.version)); version = e.version; ecrire({ ...e, essai: true }); }
  }
  try { for (const d of fs.readdirSync(dossier())) if (/^\d+$/.test(d) && +d !== version) fs.rmSync(path.join(dossier(), d), { recursive: true, force: true }); } catch {}
}

async function telecharger(nom) {
  const r = await net.fetch(`${SOURCE}/${nom}`, { cache: 'no-store', signal: AbortSignal.timeout(60000) });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const b = Buffer.from(await r.arrayBuffer());
  if (b.length > MAX) throw new Error('trop gros');
  return b;
}
function verifier() { return enCours ||= chercher().catch(() => 'err').finally(() => { enCours = null; }); }
async function chercher() {
  const v = await telecharger('version.json');
  if (!v) return 'ok';
  const m = JSON.parse(v), e = lire(etatF()) || {};
  if (!Number.isSafeInteger(m.version) || m.version <= Math.max(version, prete) || m.version === e.refusee) return prete ? 'maj' : 'ok';
  if (m.app > APP_VERSION) return 'app';
  const b = await telecharger('jeu.json');
  if (!b || crypto.createHash('sha256').update(b).digest('hex') !== m.sha256) return 'err';
  const f = JSON.parse(b), tmp = path.join(dossier(), 'tmp'), but = path.join(dossier(), String(m.version));
  if (!f['index.html'] || !Object.keys(f).every(n => NOM.test(n))) return 'err';
  fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp, { recursive: true });
  for (const [n, c] of Object.entries(f)) fs.writeFileSync(path.join(tmp, n), Buffer.from(c, 'base64'));
  fs.rmSync(but, { recursive: true, force: true }); fs.renameSync(tmp, but);
  ecrire({ version: m.version }); prete = m.version;
  win?.webContents.send('maj');
  return 'maj';
}

function create() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 420, minHeight: 480, show: false, backgroundColor: '#eeeeec', title: 'GratGrat',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { win = null; });
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.loadURL('gratgrat://jeu/index.html');
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    protocol.handle('gratgrat', async q => {
      const n = new URL(q.url).pathname.slice(1);
      if (!NOM.test(n)) return new Response('', { status: 404 });
      try { return new Response(await fs.promises.readFile(path.join(actif, n)), { headers: { 'content-type': MIME[n.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' } }); }
      catch { return new Response('', { status: 404 }); }
    });
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
    choisir(); create();
    setTimeout(verifier, 4000); setInterval(verifier, 30 * 60000);
    app.on('activate', () => { if (!win) create(); });
  });
  ipcMain.on('quit', () => app.quit());
  ipcMain.on('pret', () => { const e = lire(etatF()); if (e && e.version === version) ecrire({ ...e, valide: true }); });
  ipcMain.on('installer', () => { if (!prete) return; choisir(); prete = 0; win?.loadURL('gratgrat://jeu/index.html'); });
  ipcMain.on('version', e => { e.returnValue = version; });
  ipcMain.on('page', () => shell.openExternal(PAGE));
  ipcMain.handle('verifier', verifier);
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
}
