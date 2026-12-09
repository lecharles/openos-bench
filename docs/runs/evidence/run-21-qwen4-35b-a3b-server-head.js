'use strict';
/*
 * OpenOS backend: Express server.
 *  - Serves the static frontend from /public
 *  - Sandboxed filesystem API with a strict path allow-list
 *    (anything outside the allow-list, e.g. /etc/shadow, returns 403)
 *  - Server-side JSON persistence for window layout + settings + app data
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
const { seedAll, SANDBOX } = require('./seed');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const TRASH_DIR = path.join(SANDBOX, '.Trash');
const TRASH_MANIFEST = path.join(TRASH_DIR, '.manifest.json');

// Ensure demo content exists (idempotent).
try { seedAll(); } catch (e) { console.error('seed failed', e); }

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

// ---------------- allow-list ----------------
const ALLOWED_ROOTS = [SANDBOX];

function isUnderRoot(abs, root) {
  const r = path.normalize(root);
  return abs === r || abs.startsWith(r + path.sep);
}

// Resolve a requested path safely. Returns absolute path or null if not allowed.
function resolveSafe(reqPath) {
  if (typeof reqPath !== 'string' || reqPath.length === 0) return null;
  let abs;
  try {
    abs = path.isAbsolute(reqPath) ? path.normalize(reqPath) : path.resolve(SANDBOX, reqPath);
    abs = path.normalize(abs);
  } catch (e) { return null; }
  // Reject null bytes / traversal oddities
  if (abs.includes('\0')) return null;
  const allowed = ALLOWED_ROOTS.some(root => isUnderRoot(abs, root));
  if (!allowed) return null;
  // Best-effort symlink-escape check for existing paths.
  try {
    const real = fs.realpathSync(abs);
    if (!ALLOWED_ROOTS.some(root => isUnderRoot(real, path.normalize(root)))) return null;
    return real;
  } catch (e) {
    // Path may not exist yet; the prefix check above is enough.
    return abs;
  }
}

function deny(res, msg) {
  return res.status(403).json({ error: msg || 'Forbidden: path outside allow-list' });
}

// ---------------- filesystem API ----------------
const MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.bmp': 'image/bmp', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
  '.csv': 'text/plain; charset=utf-8', '.json': 'application/json', '.log': 'text/plain; charset=utf-8',
  '.js': 'text/plain; charset=utf-8', '.css': 'text/plain; charset=utf-8', '.html': 'text/html; charset=utf-8',
  '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4',
  '.pdf': 'application/pdf', '.zip': 'application/zip',
};
function mimeFor(file) {
  return MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
}
const TEXT_EXT = new Set(['.txt', '.md', '.csv', '.json', '.log', '.js', '.css', '.html', '.xml', '.yml', '.yaml', '.sh', '.conf']);
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp', '.bmp', '.ico']);
const AUDIO_EXT = new Set(['.wav', '.mp3', '.ogg', '.m4a']);

// List a directory
app.get('/api/fs/list', (req, res) => {
  const abs = resolveSafe(req.query.path);
  if (!abs) return deny(res);
  fs.stat(abs, (err, st) => {
    if (err) {
      if (err.code === 'ENOENT') return res.status(404).json({ error: 'Not found' });
      return res.status(500).json({ error: err.message });
    }
    if (!st.isDirectory()) return res.status(400).json({ error: 'Not a directory' });
    fs.readdir(abs, { withFileTypes: true }, (e, entries) => {
      if (e) return res.status(500).json({ error: e.message });
      const showHidden = req.query.hidden === '1';
      const out = [];
      for (const ent of entries) {
        if (!showHidden && ent.name.startsWith('.')) continue;
        const full = path.join(abs, ent.name);
        let size = 0, mtime = 0, type = 'file';
        try {
          const s = fs.statSync(full);
          size = s.size; mtime = s.mtimeMs;
          type = s.isDirectory() ? 'dir' : (s.isSymbolicLink() ? 'link' : 'file');
        } catch (_) { /* ignore */ }
        out.push({ name: ent.name, path: full, type, size, mtime });
      }
      out.sort((a, b) => {
        if ((a.type === 'dir') !== (b.type === 'dir')) return a.type === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name, undefined, { numeric: true });
      });
      res.json({
        path: abs,
        parent: path.dirname(abs) === abs ? null : path.dirname(abs),
        name: path.basename(abs) || abs,
        entries: out,
      });
    });
  });
});

// Stat a path
app.get('/api/fs/info', (req, res) => {
  const abs = resolveSafe(req.query.path);
  if (!abs) return deny(res);
  fs.stat(abs, (err, st) => {
    if (err) {
      if (err.code === 'ENOENT') return res.status(404).json({ error: 'Not found' });
      return res.status(500).json({ error: err.message });
    }
    res.json({
      path: abs,
      name: path.basename(abs),
      isDirectory: st.isDirectory(),
      isFile: st.isFile(),
      size: st.size,
      mtime: st.mtimeMs,
      ext: path.extname(abs).toLowerCase(),
      kind: st.isDirectory() ? 'folder' : (IMAGE_EXT.has(path.extname(abs).toLowerCase()) ? 'image'
        : (AUDIO_EXT.has(path.extname(abs).toLowerCase()) ? 'audio'
          : (TEXT_EXT.has(path.extname(abs).toLowerCase()) ? 'text' : 'file'))),
    });
  });
});

// Serve raw file bytes (images, audio, etc.)
app.get('/api/fs/file', (req, res) => {
  const abs = resolveSafe(req.query.path);
  if (!abs) return deny(res);
  fs.stat(abs, (err, st) => {
    if (err) {
      if (err.code === 'ENOENT') return res.status(404).json({ error: 'Not found' });
      return res.status(500).json({ error: err.message });
    }
    if (!st.isFile()) return res.status(400).json({ error: 'Not a file' });
    res.setHeader('Content-Type', mimeFor(abs));
    res.setHeader('Cache-Control', 'no-store');
    const stream = fs.createReadStream(abs);
    stream.on('error', () => { if (!res.headersSent) res.status(500).end(); });
    stream.pipe(res);
  });
});

// Read text content (for TextEdit / opening text files)
app.get('/api/fs/read', (req, res) => {
  const abs = resolveSafe(req.query.path);
  if (!abs) return deny(res);
  fs.stat(abs, (err, st) => {
    if (err) {
      if (err.code === 'ENOENT') return res.status(404).json({ error: 'Not found' });
      return res.status(500).json({ error: err.message });
    }
    if (!st.isFile()) return res.status(400).json({ error: 'Not a file' });
    if (st.size > 2 * 1024 * 1024) return res.status(413).json({ error: 'File too large' });
    fs.readFile(abs, 'utf8', (e, data) => {
      if (e) return res.status(500).json({ error: e.message });
      res.json({ path: abs, name: path.basename(abs), content: data });
    });
  });
});

// ---------------- Trash ----------------
function ensureTrash() {
  if (!fs.existsSync(TRASH_DIR)) fs.mkdirSync(TRASH_DIR, { recursive: true });
  if (!fs.existsSync(TRASH_MANIFEST)) fs.writeFileSync(TRASH_MANIFEST, JSON.stringify({}));
}
function loadManifest() {
  try { return JSON.parse(fs.readFileSync(TRASH_MANIFEST, 'utf8')); } catch (e) { return {}; }
}
function saveManifest(m) {
  ensureTrash();
  fs.writeFileSync(TRASH_MANIFEST, JSON.stringify(m, null, 2));
}

app.post('/api/fs/trash', (req, res) => {
  const abs = resolveSafe(req.body && req.body.path);
  if (!abs) return deny(res);
  ensureTrash();
  fs.stat(abs, (err, st) => {
    if (err) {
      if (err.code === 'ENOENT') return res.status(404).json({ error: 'Not found' });
      return res.status(500).json({ error: err.message });
    }
    const base = path.basename(abs);
    let dest = path.join(TRASH_DIR, base);
    let n = 1;
    while (fs.existsSync(dest)) {
      dest = path.join(TRASH_DIR, `${base}.${Date.now()}.${n}`);
      n++;
    }
    try {
      fs.renameSync(abs, dest);
      const manifest = loadManifest();
      manifest[path.basename(dest)] = { originalPath: abs, trashedAt: Date.now(), name: base };
      saveManifest(manifest);
      res.json({ ok: true, trashed: path.basename(dest), originalPath: abs });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });
});

app.get('/api/trash/list', (req, res) => {
  ensureTrash();
  const manifest = loadManifest();
  const entries = [];
  for (const [trashedName, meta] of Object.entries(manifest)) {
    const full = path.join(TRASH_DIR, trashedName);
    let exists = fs.existsSync(full);
    let isDir = false, size = 0;
    if (exists) {
      try { const s = fs.statSync(full); isDir = s.isDirectory(); size = s.size; } catch (e) { exists = false; }
    }
    entries.push({ trashedName, name: meta.name, originalPath: meta.originalPath, trashedAt: meta.trashedAt, exists, isDir, size });
  }
  entries.sort((a, b) => (b.trashedAt || 0) - (a.trashedAt || 0));
  res.json({ entries });
});

app.post('/api/fs/restore', (req, res) => {
  const trashedName = req.body && req.body.trashedName;
  if (!trashedName || typeof trashedName !== 'string' || trashedName.includes('/') || trashedName.includes('\\')) {
    return res.status(400).json({ error: 'Invalid trashed name' });
  }
  ensureTrash();
  const manifest = loadManifest();
  const meta = manifest[trashedName];
  if (!meta) return res.status(404).json({ error: 'Not in trash' });
  const src = path.join(TRASH_DIR, trashedName);
  if (!fs.existsSync(src)) return res.status(404).json({ error: 'Trashed item missing' });
  // Ensure destination is allowed and its parent exists
  const dest = resolveSafe(meta.originalPath);
  if (!dest) return deny(res);
  try {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    let target = dest;
    let n = 1;
    while (fs.existsSync(target)) {
      target = path.join(path.dirname(dest), `${path.basename(dest)}.${n}`);
      n++;
    }
    fs.renameSync(src, target);
    delete manifest[trashedName];
    saveManifest(manifest);
    res.json({ ok: true, restored: target });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/fs/delete', (req, res) => {
  const abs = resolveSafe(req.body && req.body.path);
  if (!abs) return deny(res);
  fs.rm(abs, { recursive: true, force: true }, (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ ok: true });
  });
});

app.post('/api/fs/mkdir', (req, res) => {
  const abs = resolveSafe(req.body && req.body.path);
  if (!abs) return deny(res);
  fs.mkdir(abs, { recursive: true }, (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ ok: true, path: abs });
  });
});

app.post('/api/fs/rename', (req, res) => {
  const from = resolveSafe(req.body && req.body.from);
  const to = resolveSafe(req.body && req.body.to);
  if (!from || !to) return deny(res);
  fs.rename(from, to, (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ ok: true, to });
  });
});

app.post('/api/fs/write', (req, res) => {
  const abs = resolveSafe(req.body && req.body.path);
  if (!abs) return deny(res);
  const content = req.body && typeof req.body.content === 'string' ? req.body.content : '';
  fs.mkdir(path.dirname(abs), { recursive: true }, (err) => {
    if (err) return res.status(500).json({ error: err.message });
    fs.writeFile(abs, content, 'utf8', (e) => {
      if (e) return res.status(500).json({ error: e.message });
      res.json({ ok: true, path: abs, size: Buffer.byteLength(content) });
    });
  });
});

// ---------------- State persistence ----------------
function defaultState() {
  return {
    settings: { theme: 'light', wallpaper: 'wall-0', accent: 'blue', dockSize: 'medium' },
    windows: [],
    notes: [],
    events: [],
    mail: [],
  };
}
function loadState() {
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Object.assign(defaultState(), parsed);
  } catch (e) {
    return defaultState();
  }
}
let state = loadState();
function persistState() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = STATE_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
    fs.renameSync(tmp, STATE_FILE);
  } catch (e) { console.error('persist failed', e); }
}

app.get('/api/state', (req, res) => res.json(state));

app.put('/api/state', (req, res) => {
  if (!req.body || typeof req.body !== 'object') return res.status(400).json({ error: 'Invalid state' });
  // Merge shallowly at known top-level keys to avoid clobbering.
  for (const key of ['settings', 'windows', 'notes', 'events', 'mail']) {
    if (key in req.body) state[key] = req.body[key];
  }
  persistState();
  res.json(state);
});

app.get('/api/health', (req, res) => res.json({ ok: true, sandbox: SANDBOX, port: PORT }));

// 404 for unknown API routes
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

app.listen(PORT, () => {
  console.log(`OpenOS server running on http://localhost:${PORT}`);
  console.log(`Sandbox root: ${SANDBOX}`);
});