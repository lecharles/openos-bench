// OpenOS server: sandbox filesystem API + persisted state. No build step.
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC = path.join(__dirname, 'public');
const ROOT = path.join(__dirname, 'homefs');          // virtual home (allow-list)
const STATE_FILE = path.join(__dirname, 'data', 'state.json');

fs.mkdirSync(ROOT, { recursive: true });
fs.mkdirSync(path.join(ROOT, '.Trash'), { recursive: true });
fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });

app.use(express.json({ limit: '8mb' }));

// ---------- helpers ----------
let state = { windows: [], settings: {}, notes: [] };
try { state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch (e) { /* first run */ }
Object.assign(state, { windows: state.windows || [], settings: state.settings || {}, notes: state.notes || [] });

function saveState() {
  try { fs.writeFileSync(STATE_FILE, JSON.stringify(state)); } catch (e) { console.error('saveState', e); }
}
setInterval(saveState, 3000);
process.on('exit', saveState);

const TEXT_EXT = /\.(txt|md|json|log|html?|css|js|ts)$/i;
const IMG_EXT = /\.(png|jpe?g|gif|webp|svg|avif|bmp|ico)$/i;
const AUDIO_EXT = /\.(mp3|wav|ogg|m4a|flac)$/i;
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.bmp': 'image/bmp', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.txt': 'text/plain', '.md': 'text/plain', '.json': 'application/json', '.html': 'text/html' };

function safeJoin(reqPath) {
  if (typeof reqPath !== 'string' || !reqPath) return null;
  if (/\0/.test(reqPath)) return null;
  try { reqPath = decodeURIComponent(reqPath); } catch (e) { return null; }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(reqPath)) return null;   // scheme like file:
  let rel = path.normalize(reqPath).replace(/^([/\\])+/, '');
  if (!rel) rel = '.';
  const abs = path.resolve(ROOT, rel);
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) return null;  // allow-list enforcement
  return abs;
}
function relOf(abs) { const r = path.relative(ROOT, abs); return r ? '/' + r.split(path.sep).join('/') : '/'; }
function kindOf(name) {
  if (IMG_EXT.test(name)) return 'image';
  if (AUDIO_EXT.test(name)) return 'audio';
  if (TEXT_EXT.test(name)) return 'text';
  return 'file';
}
function cleanName(name) {
  if (!name || typeof name !== 'string') return null;
  name = name.trim();
  if (!name || name === '.' || name === '..' || /[/\\\0]/.test(name)) return null;
  return name;
}
function deny(res, code = 403) { return res.status(code).json({ error: code === 400 ? 'bad request' : 'forbidden' }); }
function fail(res, e) {
  if (!e || !e.code) return res.status(400).json({ error: String(e && e.message || 'error') });
  if (e.code === 'ENOENT') return res.status(404).json({ error: 'not found' });
  if (e.code === 'EEXIST') return res.status(409).json({ error: 'exists' });
  return res.status(400).json({ error: e.message });
}
function uniquePath(target) {
  if (!fs.existsSync(target)) return target;
  const d = path.dirname(target), b = path.basename(target);
  const i = b.lastIndexOf('.');
  const stem = i > 0 ? b.slice(0, i) : b, ext = i > 0 ? b.slice(i) : '';
  for (let n = 2; n < 1000; n++) { const c = path.join(d, `${stem} ${n}${ext}`); if (!fs.existsSync(c)) return c; }
  return target + ' ' + Date.now();
}
async function rimraf(target) {
  if (!(await fs.promises.lstat(target)).isDirectory()) return fs.promises.unlink(target);
  for (const e of await fs.promises.readdir(target)) await rimraf(path.join(target, e));
  return fs.promises.rmdir(target);
}

// ---------- API: filesystem ----------
app.get('/api/fs', async (req, res) => {
  const abs = safeJoin(req.query.path || '/');
  if (!abs) return deny(res);
  try {
    const st = await fs.promises.stat(abs);
    if (!st.isDirectory()) return res.status(400).json({ error: 'not a directory' });
    const names = await fs.promises.readdir(abs);
    const entries = [];
    for (const name of names) {
      if (name === '.Trash') continue;
      const p = path.join(abs, name);
      try {
        const s = await fs.promises.lstat(p);
        const isDir = s.isDirectory();
        entries.push({ name, path: relOf(p), type: isDir ? 'folder' : kindOf(name), size: isDir ? 0 : s.size, mtime: s.mtimeMs });
      } catch (e) { /* skip broken */ }
    }
    entries.sort((a, b) => (a.type === 'folder' ? 0 : 1) - (b.type === 'folder' ? 0 : 1) || a.name.localeCompare(b.name));
    return res.json({ path: relOf(abs), entries });
  } catch (e) { return fail(res, e); }
});

app.get('/api/fs/read', async (req, res) => {
  const abs = safeJoin(req.query.path);
  if (!abs) return deny(res);
  try {
    const st = await fs.promises.stat(abs);
    if (st.isDirectory()) return res.status(400).json({ error: 'is a directory' });
    if (st.size > 2 * 1024 * 1024) return res.status(413).json({ error: 'file too large' });
    const data = await fs.promises.readFile(abs, 'utf8');
    return res.json({ path: relOf(abs), content: data, size: st.size, mtime: st.mtimeMs });
  } catch (e) { return fail(res, e); }
});

app.get('/api/fs/file', async (req, res) => {
  const abs = safeJoin(req.query.path);
  if (!abs) return deny(res);
  try {
    const st = await fs.promises.stat(abs);
    if (st.isDirectory()) return res.status(400).json({ error: 'is a directory' });
    res.type(MIME[path.extname(abs).toLowerCase()] || 'application/octet-stream');
    res.set('Content-Disposition', 'inline; filename="' + path.basename(abs).replace(/"/g, '') + '"');
    return await new Promise((resolve) => { const s = fs.createReadStream(abs); s.on('error', () => resolve()); s.pipe(res).on('finish', resolve); });
  } catch (e) { return fail(res, e); }
});

app.post('/api/fs/write', async (req, res) => {
  const abs = safeJoin(req.body && req.body.path);
  if (!abs) return deny(res);
  const content = typeof (req.body && req.body.content) === 'string' ? req.body.content : '';
  try {
    const st = await fs.promises.stat(path.dirname(abs));
    if (!st.isDirectory()) return res.status(400).json({ error: 'parent is not a directory' });
    await fs.promises.writeFile(abs, content.slice(0, 2 * 1024 * 1024), 'utf8');
    return res.json({ path: relOf(abs), saved: true });
  } catch (e) { return fail(res, e); }
});

app.post('/api/fs/create', async (req, res) => {
  const dir = safeJoin((req.body && req.body.parent) || '/');
  if (!dir) return deny(res);
  const name = cleanName(req.body && req.body.name);
  if (!name) return deny(res, 400);
  const type = req.body.type === 'folder' ? 'folder' : 'file';
  const target = path.join(dir, name);
  try {
    if (await fs.promises.stat(dir).then((s) => !s.isDirectory()).catch(() => true)) return res.status(400).json({ error: 'parent not a directory' });
    if (type === 'folder') await fs.promises.mkdir(target); else await fs.promises.writeFile(target, '', 'utf8');
    return res.json({ path: relOf(target), created: true });
  } catch (e) { return fail(res, e); }
});

app.post('/api/fs/rename', async (req, res) => {
  const abs = safeJoin(req.body && req.body.path);
  if (!abs) return deny(res);
  const name = cleanName(req.body && req.body.name);
  if (!name || abs === ROOT) return deny(res, 400);
  const dest = path.join(path.dirname(abs), name);
  try {
    await fs.promises.stat(abs);
    await fs.promises.rename(abs, dest);
    return res.json({ path: relOf(dest), renamed: true });
  } catch (e) { return fail(res, e); }
});

app.post('/api/fs/delete', async (req, res) => {
  const abs = safeJoin(req.body && req.body.path);
  if (!abs || abs === ROOT) return deny(res);
  try {
    await fs.promises.stat(abs);
    if (path.dirname(abs) === ROOT) { await rimraf(abs); return res.json({ deleted: true }); }
    // to Trash keeps a manifest for restore
    const trashDir = path.join(ROOT, '.Trash');
    await fs.promises.mkdir(trashDir, { recursive: true });
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const tname = id + '__' + path.basename(abs);
    await fs.promises.rename(abs, path.join(trashDir, tname));
    await fs.promises.writeFile(path.join(trashDir, id + '.json'), JSON.stringify({ name: path.basename(abs), orig: relOf(abs), id, deletedAt: Date.now() }), 'utf8');
    return res.json({ trashed: true, id });
  } catch (e) { return fail(res, e); }
});

app.get('/api/trash', async (req, res) => {
  const trashDir = path.join(ROOT, '.Trash');
  try {
    const files = (await fs.promises.readdir(trashDir)).filter((f) => f.endsWith('.json'));
    const out = [];
    for (const f of files) {
      try { const m = JSON.parse(await fs.promises.readFile(path.join(trashDir, f), 'utf8')); const st = await fs.promises.stat(path.join(trashDir, m.id + '__' + m.name)).catch(() => null); out.push({ ...m, size: st ? st.size : 0, type: st && st.isDirectory() ? 'folder' : kindOf(m.name) }); } catch (e) { /* skip */ }
    }
    out.sort((a, b) => b.deletedAt - a.deletedAt);
    return res.json({ items: out });
  } catch (e) { return res.json({ items: [] }); }
});

app.post('/api/trash/restore', async (req, res) => {
  const id = req.body && req.body.id;
  if (!id || typeof id !== 'string' || /[/\\]/.test(id)) return deny(res, 400);
  const trashDir = path.join(ROOT, '.Trash');
  const metaP = path.join(trashDir, id + '.json');
  try {
    const m = JSON.parse(await fs.promises.readFile(metaP, 'utf8'));
    const src = path.join(trashDir, id + '__' + m.name);
    await fs.promises.stat(src);
    const dest = safeJoin(m.orig);
    if (!dest) return deny(res);
    let final = dest;
    await fs.promises.mkdir(path.dirname(final), { recursive: true });
    if (fs.existsSync(final)) final = uniquePath(final);
    await fs.promises.rename(src, final);
    await fs.promises.unlink(metaP).catch(() => {});
    return res.json({ restored: true, path: relOf(final) });
  } catch (e) { return fail(res, e); }
});

app.post('/api/trash/empty', async (req, res) => {
  const trashDir = path.join(ROOT, '.Trash');
  try {
    for (const f of await fs.promises.readdir(trashDir)) { const p = path.join(trashDir, f); await rimraf(p).catch(() => {}); }
    return res.json({ emptied: true });
  } catch (e) { return fail(res, e); }
});

// ---------- API: state (persistence across reloads) ----------
app.get('/api/state', (req, res) => res.json(state));
app.post('/api/state', (req, res) => {
  const b = req.body || {};
  if (Array.isArray(b.windows)) state.windows = b.windows.slice(0, 40);
  if (b.settings && typeof b.settings === 'object') state.settings = { ...state.settings, ...b.settings };
  if (Array.isArray(b.notes)) state.notes = b.notes.slice(0, 200);
  saveState();
  return res.json({ saved: true });
});

// ---------- static frontend + fallbacks ----------
app.use(express.static(PUBLIC, { index: 'index.html', fallthrough: true }));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'not found' });
  return res.sendFile(path.join(PUBLIC, 'index.html'));
});

app.listen(PORT, HOST, () => console.log(`OpenOS listening on ${HOST}:${PORT} (root=${ROOT})`));
