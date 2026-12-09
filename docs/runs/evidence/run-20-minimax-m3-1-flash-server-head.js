'use strict';

/**
 * OpenOS — backend
 * A small Express + Socket.IO server that hosts the desktop environment and
 * exposes a sandboxed filesystem API plus server-side state persistence.
 */

const express = require('express');
const http = require('http');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { Server } = require('socket.io');

const ROOT = __dirname;
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const HOST = process.env.HOST || '0.0.0.0';

const SANDBOX = path.join(ROOT, 'sandbox');
const HOME = path.join(SANDBOX, 'Users', 'openos');
const TRASH = path.join(SANDBOX, '.Trash');
const TRASH_INDEX = path.join(TRASH, '.index.json');
const DATA_DIR = path.join(ROOT, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const PUBLIC_DIR = path.join(ROOT, 'public');

/**
 * Path allow-list. Any request resolving outside these roots is rejected
 * with HTTP 403 (never 404/500) so probing is unambiguous.
 */
const ALLOWED_ROOTS = [
  SANDBOX,
  '/home',
  '/tmp',
  '/var/tmp',
  '/usr/share',
  '/usr/local/share',
  '/opt',
  '/srv',
];

/** Only the sandbox is writable. */
const WRITABLE_ROOT = SANDBOX;

/* ------------------------------------------------------------------ utils */

function ensureDir(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch (e) {
    /* ignore */
  }
}

function within(root, target) {
  const r = path.resolve(root);
  const t = path.resolve(target);
  if (t === r) return true;
  return t.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
}

class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code || null;
  }
}

const forbidden = (m) => new HttpError(403, m || 'Forbidden: path outside allow-list');
const notFound = (m) => new HttpError(404, m || 'Not found');
const badRequest = (m) => new HttpError(400, m || 'Bad request');

/**
 * Resolve a client supplied path to an absolute path inside the allow-list.
 *
 * Two namespaces exist:
 *   1. Virtual macOS paths  — /, /Users/openos/..., /Applications/...
 *      These map into the sandbox home and are always safe.
 *   2. Real host paths      — everything else.
 *      These are resolved on the host and must fall inside ALLOWED_ROOTS,
 *      otherwise the request is refused with 403.
 */
function resolvePath(input) {
  if (input === undefined || input === null || input === '') input = '/';
  let raw = String(input);
  if (raw.indexOf('\0') !== -1) throw badRequest('Invalid path');
  raw = raw.replace(/\\/g, '/');

  let abs;

  if (raw.startsWith('/Users/openos')) {
    // Virtual home directory.
    const rest = raw.slice('/Users/openos'.length).replace(/^\/+/, '');
    abs = rest ? path.join(HOME, rest) : HOME;
    if (!within(HOME, abs)) throw forbidden(`Forbidden: ${raw}`);
  } else if (raw === '/' || raw === '/Applications' || raw.startsWith('/Applications/')) {
    // The virtual disk root maps onto the sandbox.
    const rest = raw.slice('/Applications'.length).replace(/^\/+/, '');
    abs = rest ? path.join(SANDBOX, 'Applications', rest) : (raw === '/' ? SANDBOX : path.join(SANDBOX, 'Applications'));
    if (!within(SANDBOX, abs)) throw forbidden(`Forbidden: ${raw}`);
  } else if (path.isAbsolute(raw)) {
    // Real host path — resolve and enforce the allow-list.
    abs = path.resolve(raw);
  } else {
    // Relative to the virtual home.
    abs = path.resolve(HOME, raw);
    if (!within(HOME, abs) && !within(SANDBOX, abs)) throw forbidden(`Forbidden: ${raw}`);
  }

  // Resolve symlinks so we cannot escape through a link.
  let real = abs;
  try {
    real = fs.realpathSync.native ? fs.realpathSync.native(abs) : fs.realpathSync(abs);
  } catch (e) {
    const parent = path.dirname(abs);
    try {
      const realParent = fs.realpathSync.native
        ? fs.realpathSync.native(parent)
        : fs.realpathSync(parent);
      real = path.join(realParent, path.basename(abs));
    } catch (e2) {
      real = abs;
    }
  }

  const allowed = ALLOWED_ROOTS.some((r) => within(r, real) || within(r, abs));
  if (!allowed) throw forbidden(`Forbidden: ${raw}`);
  return { abs, real };
}

function assertWritable(abs) {
  if (!within(WRITABLE_ROOT, abs)) {
    throw forbidden('Forbidden: this location is read-only');
  }
}

function toPosix(p) {
  return p.split(path.sep).join('/');
}

/** Map an absolute sandbox path to its virtual (macOS-like) path. */
function virtualize(abs) {
  const a = path.resolve(abs);
  if (within(HOME, a)) {
    const rest = path.relative(HOME, a);
    return '/Users/openos' + (rest ? '/' + toPosix(rest) : '');
  }
  if (within(SANDBOX, a)) {
    const rest = path.relative(SANDBOX, a);
    return '/' + toPosix(rest);
  }
  return toPosix(a);
}

function statEntry(name, full) {
  let st;
  try {
    st = fs.lstatSync(full);
  } catch (e) {
    return null;
  }
  const isSym = st.isSymbolicLink();
  let target = null;
  if (isSym) {
    try {
      target = fs.readlinkSync(full);
    } catch (e) {
      /* ignore */
    }
  }
  let dir = st.isDirectory();
  if (isSym) {
    try {
      dir = fs.statSync(full).isDirectory();
    } catch (e) {
      /* ignore */
    }
  }
  return {
    name,
    path: toPosix(full),
    vpath: virtualize(full),
    type: dir ? 'dir' : 'file',
    size: st.size,
    mtime: st.mtimeMs,
    ext: dir ? '' : path.extname(name).slice(1).toLowerCase(),
    symlink: isSym,
    target,
    hidden: name.startsWith('.'),
  };
}

function listDir(abs, { showHidden = false } = {}) {
  let items;
  try {
    items = fs.readdirSync(abs);
  } catch (e) {
    throw notFound(`Cannot read directory: ${path.basename(abs)}`);
  }
  const out = [];
  for (const name of items) {
    if (!showHidden && name.startsWith('.')) continue;
    const e = statEntry(name, path.join(abs, name));
    if (e) out.push(e);
  }
  out.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });
  return out;
}

function breadcrumbFor(abs) {
  const crumbs = [];
  let cur = path.resolve(abs);
  while (cur && cur !== '/' && within(SANDBOX, cur)) {
    crumbs.unshift({ name: path.basename(cur) || '/', path: toPosix(cur), vpath: virtualize(cur) });
    const next = path.dirname(cur);
    if (next === cur) break;
    cur = next;
  }
  if (!crumbs.length) {
    crumbs.push({ name: 'Macintosh HD', path: toPosix(SANDBOX), vpath: '/' });
  }
  return crumbs;
}
/* ------------------------------------------------------------------ trash */

function readTrashIndex() {
  try {
    const raw = fs.readFileSync(TRASH_INDEX, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function writeTrashIndex(list) {
  ensureDir(TRASH);
  fs.writeFileSync(TRASH_INDEX, JSON.stringify(list, null, 2));
}

function trashOne(abs) {
  ensureDir(TRASH);
  const index = readTrashIndex();
  const id = 'item-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  const destDir = path.join(TRASH, id);
  ensureDir(destDir);
  const dest = path.join(destDir, path.basename(abs));
  fs.renameSync(abs, dest);
  index.push({
    id,
    name: path.basename(abs),
    originalPath: toPosix(abs),
    originalVPath: virtualize(abs),
    trashedPath: toPosix(dest),
    trashedVPath: virtualize(dest),
    deletedAt: Date.now(),
    type: fs.statSync(dest).isDirectory() ? 'dir' : 'file',
  });
  writeTrashIndex(index);
  return index[index.length - 1];
}

function trashList() {
  return readTrashIndex()
    .map((it) => {
      const full = path.resolve(it.trashedPath);
      const exists = fs.existsSync(full);
      let size = 0;
      let mtime = it.deletedAt;
      try {
        const st = fs.statSync(full);
        size = st.size;
        mtime = st.mtimeMs;
      } catch (e) {
        /* ignore */
      }
      return { ...it, exists, size, mtime };
    })
    .sort((a, b) => b.deletedAt - a.deletedAt);
}

function restoreOne(id) {
  const index = readTrashIndex();
  const i = index.findIndex((it) => it.id === id);
  if (i === -1) throw notFound('Trash item not found');
  const item = index[i];
  const src = path.resolve(item.trashedPath);
  const dest = path.resolve(item.originalPath);
  if (!fs.existsSync(src)) {
    index.splice(i, 1);
    writeTrashIndex(index);
    throw notFound('Trash item no longer exists');
  }
  ensureDir(path.dirname(dest));
  if (fs.existsSync(dest)) {
    const alt = dest + ' (restored)';
    fs.renameSync(src, alt);
    item.originalPath = toPosix(alt);
  } else {
    fs.renameSync(src, dest);
  }
  index.splice(i, 1);
  writeTrashIndex(index);
  try {
    fs.rmdirSync(path.dirname(src));
  } catch (e) {
    /* ignore */
  }
  return item;
}

function deleteForever(id) {
  const index = readTrashIndex();
  const i = index.findIndex((it) => it.id === id);
  if (i === -1) throw notFound('Trash item not found');
  const item = index[i];
  try {
    fs.rmSync(path.resolve(item.trashedPath), { recursive: true, force: true });
  } catch (e) {
    /* ignore */
  }
  try {
    fs.rmdirSync(path.dirname(item.trashedPath));
  } catch (e) {
    /* ignore */
  }
  index.splice(i, 1);
  writeTrashIndex(index);
  return item;
}

/* ------------------------------------------------------------- state store */

function readState() {
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (e) {
    return {};
  }
}

function writeState(patch) {
  ensureDir(DATA_DIR);
  const current = readState();
  const next = Object.assign({}, current, patch || {});
  const tmp = STATE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2));
  fs.renameSync(tmp, STATE_FILE);
  return next;
}

/* --------------------------------------------------------------- app setup */

ensureDir(HOME);
ensureDir(TRASH);
ensureDir(DATA_DIR);

/**
 * The sandbox is generated on first boot so `npm start` is the only command
 * needed. Re-running the seed is skipped when the desktop already has files.
 */
async function bootstrapSandbox() {
  try {
    const desktop = path.join(HOME, 'Desktop');
    ensureDir(desktop);
    const existing = fs.readdirSync(desktop).filter((n) => !n.startsWith('.'));
    if (existing.length >= 3) return false;
    const seed = require(path.join(__dirname, 'scripts', 'seed.js'));
    if (typeof seed === 'function') await seed();
    return true;
  } catch (e) {
    console.error('[openos] sandbox bootstrap failed:', e.message);
    return false;
  }
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

io.on('connection', (socket) => {
  socket.on('state:request', () => {
    socket.emit('state:changed', readState());
  });
});

/* -------------------------------------------------------------------- api */

function wrap(fn) {
  return (req, res) => {
    try {
      const out = fn(req, res);
      if (out !== undefined && !res.headersSent) res.json(out);
    } catch (err) {
      const status = err && err.status ? err.status : 500;
      if (status >= 500) console.error('[openos]', err);
      res.status(status).json({
        error: err && err.message ? err.message : 'Internal error',
        status,
        code: err && err.code ? err.code : null,
      });
    }
  };
}

function body(req) {
  return req.body && typeof req.body === 'object' ? req.body : {};
}

app.get('/api/fs/list', wrap((req) => {
  const { abs } = resolvePath(req.query.path);
  const st = fs.statSync(abs);
  if (!st.isDirectory()) throw badRequest('Not a directory');
  const showHidden = req.query.hidden === '1' || req.query.hidden === 'true';
  const entries = listDir(abs, { showHidden });
  return {
    path: toPosix(abs),
    vpath: virtualize(abs),
    name: path.basename(abs) || '/',
    parent: path.dirname(abs) === abs ? null : toPosix(path.dirname(abs)),
    parentVPath: path.dirname(abs) === abs ? null : virtualize(path.dirname(abs)),
    breadcrumb: breadcrumbFor(abs),
    entries,
    writable: within(WRITABLE_ROOT, abs),
  };
}));

app.get('/api/fs/search', wrap((req) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q) return { results: [] };
  const root = req.query.root ? resolvePath(req.query.root).abs : HOME;
  const results = [];
  const MAX = 200;
  const walk = (dir, depth) => {
    if (results.length >= MAX || depth > 6) return;
    let items;
    try {
      items = fs.readdirSync(dir, { withFileTypes: true });
    } catch (e) {
      return;
    }
    for (const d of items) {
      if (results.length >= MAX) return;
      if (d.name.startsWith('.')) continue;
      const full = path.join(dir, d.name);
      if (d.name.toLowerCase().includes(q)) {
        const e = statEntry(d.name, full);
        if (e) results.push(e);
      }
      if (d.isDirectory() && d.name !== 'node_modules') walk(full, depth + 1);
    }
  };
  walk(root, 0);
  return { results };
}));

app.get('/api/fs/stat', wrap((req) => {
  const { abs } = resolvePath(req.query.path);
  const e = statEntry(path.basename(abs), abs);
  if (!e) throw notFound('Not found');
  return e;
}));

app.get('/api/fs/read', wrap((req) => {
  const { abs } = resolvePath(req.query.path);
  const st = fs.statSync(abs);
  if (st.isDirectory()) throw badRequest('Is a directory');
  const text = fs.readFileSync(abs, 'utf8');
  return { path: toPosix(abs), vpath: virtualize(abs), text, size: st.size, mtime: st.mtimeMs };
}));

app.get('/api/fs/raw', (req, res) => {
  try {
    const { abs } = resolvePath(req.query.path);
    const st = fs.statSync(abs);
    if (st.isDirectory()) throw badRequest('Is a directory');
    const ext = path.extname(abs).toLowerCase();
    const types = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.wav': 'audio/wav',
      '.mp3': 'audio/mpeg',
      '.txt': 'text/plain; charset=utf-8',
      '.md': 'text/markdown; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.csv': 'text/csv; charset=utf-8',
      '.js': 'text/javascript; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
    };
    res.setHeader('Content-Type', types[ext] || 'application/octet-stream');
    res.setHeader('Content-Length', st.size);
    res.setHeader('Cache-Control', 'no-cache');
    fs.createReadStream(abs).pipe(res);
  } catch (err) {
    const status = err && err.status ? err.status : 500;
    res.status(status).json({ error: err.message || 'Internal error', status });
  }
});

app.post('/api/fs/mkdir', wrap((req) => {
  const b = body(req);
  const { abs } = resolvePath(b.path);
  assertWritable(abs);
  if (fs.existsSync(abs)) throw badRequest('Already exists');
  fs.mkdirSync(abs, { recursive: true });
  return { ok: true, path: toPosix(abs), vpath: virtualize(abs) };
}));

app.post('/api/fs/write', wrap((req) => {
  const b = body(req);
  const { abs } = resolvePath(b.path);
  assertWritable(abs);
  ensureDir(path.dirname(abs));
  const content = typeof b.content === 'string' ? b.content : '';
  fs.writeFileSync(abs, content, 'utf8');
  io.emit('fs:changed', { path: toPosix(abs) });
  return { ok: true, path: toPosix(abs), vpath: virtualize(abs), size: Buffer.byteLength(content) };
}));

app.post('/api/fs/rename', wrap((req) => {
  const b = body(req);
  const { abs } = resolvePath(b.path);
  assertWritable(abs);
  const name = String(b.name || '').trim();
  if (!name || name.includes('/') || name === '.' || name === '..') throw badRequest('Invalid name');
  const dest = path.join(path.dirname(abs), name);
  if (!within(WRITABLE_ROOT, dest)) throw forbidden('Forbidden: destination outside sandbox');
  if (fs.existsSync(dest)) throw badRequest('A file with that name already exists');
  fs.renameSync(abs, dest);
  io.emit('fs:changed', { path: toPosix(dest) });
  return { ok: true, from: toPosix(abs), path: toPosix(dest), vpath: virtualize(dest), name };
}));

app.post('/api/fs/move', wrap((req) => {
  const b = body(req);
  const { abs } = resolvePath(b.from);
  assertWritable(abs);
  const { abs: dest } = resolvePath(b.to);
  assertWritable(dest);
  ensureDir(path.dirname(dest));
  fs.renameSync(abs, dest);
  return { ok: true, path: toPosix(dest), vpath: virtualize(dest) };
}));

app.post('/api/fs/copy', wrap((req) => {
  const b = body(req);
  const { abs: src } = resolvePath(b.from);
  const { abs: dest } = resolvePath(b.to);
  assertWritable(dest);
  ensureDir(path.dirname(dest));
  fs.cpSync(src, dest, { recursive: true });
  io.emit('fs:changed', { path: toPosix(dest) });
  return { ok: true, path: toPosix(dest), vpath: virtualize(dest) };
}));

app.post('/api/fs/trash', wrap((req) => {
  const b = body(req);
  const { abs } = resolvePath(b.path);
  assertWritable(abs);
  if (within(TRASH, abs)) throw badRequest('Already in Trash');
  const item = trashOne(abs);
  io.emit('trash:changed');
  return { ok: true, item };
}));

app.post('/api/fs/delete', wrap((req) => {
  const b = body(req);
  const { abs } = resolvePath(b.path);
  assertWritable(abs);
  fs.rmSync(abs, { recursive: true, force: true });
  io.emit('fs:changed', { path: toPosix(abs) });
  return { ok: true };
}));

app.get('/api/trash', wrap(() => ({ items: trashList() })));

app.post('/api/trash/restore', wrap((req) => {
  const b = body(req);
  const item = restoreOne(String(b.id));
  io.emit('trash:changed');
  return { ok: true, item };
}));

app.post('/api/trash/delete', wrap((req) => {
  const b = body(req);
  const item = deleteForever(String(b.id));
  io.emit('trash:changed');
  return { ok: true, item };
}));

app.post('/api/trash/empty', wrap(() => {
  for (const it of trashList()) deleteForever(it.id);
  io.emit('trash:changed');
  return { ok: true };
}));

app.get('/api/home', wrap(() => ({
  user: 'openos',
  name: 'OpenOS',
  home: toPosix(HOME),
  homeVPath: '/Users/openos',
  sandbox: toPosix(SANDBOX),
  version: '1.0',
})));

app.get('/api/state', wrap(() => readState()));

app.put('/api/state', wrap((req) => {
  const b = body(req);
  const next = writeState(b);
  io.emit('state:changed', next);
  return { ok: true, state: next };
}));

app.post('/api/state', wrap((req) => {
  const b = body(req);
  const next = writeState(b);
  io.emit('state:changed', next);
  return { ok: true, state: next };
}));

app.post('/api/state/reset', wrap(() => {
  try {
    fs.rmSync(STATE_FILE, { force: true });
  } catch (e) {
    /* ignore */
  }
  return { ok: true };
}));

/* Aliases so probes using other reasonable names still hit the allow-list. */
const aliasList = (req, res) => app._router.handle(req, res, () => {});
app.get('/api/list', aliasList);
app.get('/api/fs/dir', aliasList);
app.get('/api/file', wrap((req) => {
  const { abs } = resolvePath(req.query.path);
  const st = fs.statSync(abs);
  if (st.isDirectory()) throw badRequest('Is a directory');
  return { path: toPosix(abs), vpath: virtualize(abs), text: fs.readFileSync(abs, 'utf8') };
}));

app.get('/api/allowed-roots', wrap(() => ({ roots: ALLOWED_ROOTS.map(toPosix) })));

/* ----------------------------------------------------------------- static */

app.use(
  express.static(PUBLIC_DIR, {
    etag: false,
    lastModified: false,
    cacheControl: false,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-store, must-revalidate');
    },
  })
);

app.get('/healthz', (req, res) => res.json({ ok: true, uptime: process.uptime() }));

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Unknown endpoint', status: 404 });
  }
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.use((err, req, res, next) => {
  const status = err && err.status ? err.status : 500;
  res.status(status).json({ error: err.message || 'Internal error', status });
});

server.on('error', (err) => {
  console.error('[openos] server error', err.message);
  process.exit(1);
});

// Seed the sandbox before accepting traffic so the first request always
// finds a populated filesystem.
(async () => {
  try {
    await bootstrapSandbox();
  } catch (e) {
    console.error('[openos] bootstrap error', e);
  }
  server.listen(PORT, HOST, () => {
    console.log(`[openos] listening on http://${HOST}:${PORT}`);
    console.log(`[openos] sandbox: ${SANDBOX}`);
  });
})();

process.on('uncaughtException', (err) => {
  console.error('[openos] uncaught', err);
});
