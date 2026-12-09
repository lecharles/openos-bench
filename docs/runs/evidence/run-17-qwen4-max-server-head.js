'use strict';
const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');
const { seed } = require('./lib/seed');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const ROOT = path.join(DATA_DIR, 'home');
const TRASH = path.join(DATA_DIR, 'trash');
const STATE_FILE = path.join(DATA_DIR, 'state.json');

fs.mkdirSync(ROOT, { recursive: true });
fs.mkdirSync(TRASH, { recursive: true });
seed(ROOT);

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

app.use(express.json({ limit: '20mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ---------- helpers ----------
function httpError(status, message) { const e = new Error(message); e.status = status; return e; }

const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.bmp': 'image/bmp', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.json': 'application/json',
  '.js': 'text/plain; charset=utf-8', '.css': 'text/plain; charset=utf-8', '.html': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
};
function mimeOf(file) { return MIME[path.extname(file).toLowerCase()] || 'application/octet-stream'; }
function isImage(file) { return /^image\//.test(mimeOf(file)); }

// Resolve a virtual path (e.g. "/Documents/a.txt") to a real path inside ROOT.
// Enforces an allow-list: only top-level entries that actually exist in ROOT are
// reachable, and traversal outside ROOT is rejected with 403.
function safeResolve(vpath) {
  if (typeof vpath !== 'string') throw httpError(400, 'path must be a string');
  const norm = path.posix.normalize('/' + vpath.replace(/^\/+/, ''));
  const abs = path.resolve(path.join(ROOT, '.' + norm));
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) throw httpError(403, 'path outside allow-list');
  const rel = norm.replace(/^\/+/, '');
  if (rel === '') return { abs: ROOT, rel: '' };
  const top = rel.split('/')[0];
  let allowed;
  try { allowed = fs.readdirSync(ROOT); } catch { allowed = []; }
  if (!allowed.includes(top)) throw httpError(403, 'path not in allow-list');
  return { abs, rel };
}

function statEntry(abs, name) {
  const st = fs.statSync(abs);
  return {
    name,
    path: null, // filled by caller
    type: st.isDirectory() ? 'dir' : 'file',
    size: st.size,
    mtime: st.mtimeMs,
    ext: path.extname(name).toLowerCase(),
    isImage: !st.isDirectory() && isImage(name),
  };
}

function wrap(fn) {
  return (req, res) => {
    try { fn(req, res); }
    catch (e) { res.status(e.status || 500).json({ error: e.message || 'error' }); }
  };
}

// ---------- filesystem API ----------
app.get('/api/fs/list', wrap((req, res) => {
  const { abs, rel } = safeResolve(req.query.path || '/');
  if (!fs.existsSync(abs)) throw httpError(404, 'not found');
  if (!fs.statSync(abs).isDirectory()) throw httpError(400, 'not a directory');
  const names = fs.readdirSync(abs).filter(n => !n.startsWith('.'));
  const entries = names.map(n => {
    const e = statEntry(path.join(abs, n), n);
    e.path = '/' + path.posix.join(rel, n);
    return e;
  }).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
  res.json({ path: '/' + rel, entries });
}));

app.get('/api/fs/read', wrap((req, res) => {
  const { abs } = safeResolve(req.query.path || '');
  if (!fs.existsSync(abs)) throw httpError(404, 'not found');
  if (fs.statSync(abs).isDirectory()) throw httpError(400, 'is a directory');
  if (isImage(abs)) { res.json({ binary: true, url: '/api/fs/raw?path=' + encodeURIComponent(req.query.path) }); return; }
  const content = fs.readFileSync(abs, 'utf8');
  res.json({ content });
}));

app.get('/api/fs/raw', wrap((req, res) => {
  const { abs } = safeResolve(req.query.path || '');
  if (!fs.existsSync(abs) || fs.statSync(abs).isDirectory()) throw httpError(404, 'not found');
  res.type(mimeOf(abs));
  fs.createReadStream(abs).pipe(res);
}));

app.get('/api/fs/stat', wrap((req, res) => {
  const { abs, rel } = safeResolve(req.query.path || '/');
  if (!fs.existsSync(abs)) throw httpError(404, 'not found');
  const e = statEntry(abs, path.basename(abs) || 'Home');
  e.path = '/' + rel;
  res.json(e);
}));

app.post('/api/fs/write', wrap((req, res) => {
  const { path: p, content } = req.body || {};
  const { abs, rel } = safeResolve(p);
  if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) throw httpError(400, 'is a directory');
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content == null ? '' : String(content));
  res.json({ ok: true, path: '/' + rel });
}));

app.post('/api/fs/mkdir', wrap((req, res) => {
  const { path: p } = req.body || {};
  const { abs, rel } = safeResolve(p);
  if (fs.existsSync(abs)) throw httpError(409, 'already exists');
  fs.mkdirSync(abs, { recursive: true });
  res.json({ ok: true, path: '/' + rel });
}));

app.post('/api/fs/rename', wrap((req, res) => {
  const { path: p, newName } = req.body || {};
  if (!newName || /[\/]/.test(newName)) throw httpError(400, 'invalid name');
  const { abs, rel } = safeResolve(p);
  if (!fs.existsSync(abs)) throw httpError(404, 'not found');
  const dest = path.join(path.dirname(abs), newName);
  const dres = path.resolve(dest);
  if (!dres.startsWith(ROOT + path.sep)) throw httpError(403, 'outside allow-list');
  if (fs.existsSync(dest)) throw httpError(409, 'already exists');
  fs.renameSync(abs, dest);
  const newRel = path.posix.join(path.posix.dirname(rel), newName);
  res.json({ ok: true, path: '/' + newRel });
}));

app.post('/api/fs/duplicate', wrap((req, res) => {
  const { path: p } = req.body || {};
  const { abs, rel } = safeResolve(p);
  if (!fs.existsSync(abs)) throw httpError(404, 'not found');
  const dir = path.dirname(abs);
  const ext = path.extname(abs);
  const base = path.basename(abs, ext);
  let candidate = path.join(dir, base + ' copy' + ext);
  let i = 2;
  while (fs.existsSync(candidate)) { candidate = path.join(dir, base + ' copy ' + i + ext); i++; }
  fs.copyFileSync(abs, candidate);
  res.json({ ok: true, path: '/' + path.posix.join(path.posix.dirname(rel), path.basename(candidate)) });
}));

// ---------- trash ----------
function trashMeta() {
  const items = [];
  for (const id of fs.readdirSync(TRASH)) {
    const metaFile = path.join(TRASH, id, 'meta.json');
    if (fs.existsSync(metaFile)) {
      try { items.push(JSON.parse(fs.readFileSync(metaFile, 'utf8'))); } catch {}
    }
  }
  return items.sort((a, b) => b.trashedAt - a.trashedAt);
}

app.get('/api/fs/trash', wrap((req, res) => { res.json({ items: trashMeta() }); }));

app.post('/api/fs/trash', wrap((req, res) => {
  const { path: p } = req.body || {};
  const { abs, rel } = safeResolve(p);
  if (!fs.existsSync(abs)) throw httpError(404, 'not found');
  if (abs === ROOT) throw httpError(400, 'cannot trash home');
  const id = 't' + Date.now() + Math.random().toString(36).slice(2, 7);
  const bucket = path.join(TRASH, id);
  fs.mkdirSync(bucket, { recursive: true });
  const name = path.basename(abs);
  fs.renameSync(abs, path.join(bucket, name));
  const meta = { id, name, originalPath: '/' + rel, trashedAt: Date.now(), type: fs.statSync(path.join(bucket, name)).isDirectory() ? 'dir' : 'file' };
  fs.writeFileSync(path.join(bucket, 'meta.json'), JSON.stringify(meta));
  res.json({ ok: true, id });
}));

app.post('/api/fs/restore', wrap((req, res) => {
  const { id } = req.body || {};
  const bucket = path.join(TRASH, String(id));
  const metaFile = path.join(bucket, 'meta.json');
  if (!fs.existsSync(metaFile)) throw httpError(404, 'not found');
  const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'));
  const { abs } = safeResolve(meta.originalPath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  let dest = abs;
  if (fs.existsSync(dest)) {
    const ext = path.extname(meta.name); const base = path.basename(meta.name, ext);
    dest = path.join(path.dirname(abs), base + ' restored' + ext);
  }
  fs.renameSync(path.join(bucket, meta.name), dest);
  fs.rmSync(bucket, { recursive: true, force: true });
  res.json({ ok: true, path: meta.originalPath });
}));

app.post('/api/fs/empty-trash', wrap((req, res) => {
  for (const id of fs.readdirSync(TRASH)) fs.rmSync(path.join(TRASH, id), { recursive: true, force: true });
  res.json({ ok: true });
}));

app.post('/api/fs/trash-delete', wrap((req, res) => {
  const { id } = req.body || {};
  const bucket = path.join(TRASH, String(id));
  if (!bucket.startsWith(TRASH + path.sep) || !fs.existsSync(bucket)) throw httpError(404, 'not found');
  fs.rmSync(bucket, { recursive: true, force: true });
  res.json({ ok: true });
}));

// ---------- state persistence ----------
function readState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); }
  catch { return {}; }
}
function writeState(state) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

app.get('/api/state', wrap((req, res) => { res.json(readState()); }));
app.post('/api/state', wrap((req, res) => {
  const incoming = req.body || {};
  const merged = Object.assign(readState(), incoming);
  writeState(merged);
  io.emit('state', merged);
  res.json({ ok: true });
}));

// ---------- realtime ----------
io.on('connection', (socket) => {
  socket.emit('state', readState());
  socket.on('state:patch', (patch) => {
    const merged = Object.assign(readState(), patch || {});
    writeState(merged);
    socket.broadcast.emit('state', merged);
  });
});

app.get('/api/health', (req, res) => res.json({ ok: true, uptime: process.uptime() }));

server.listen(PORT, () => {
  console.log(`OpenOS server listening on http://localhost:${PORT}`);
});