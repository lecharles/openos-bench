'use strict';

const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const PORT = parseInt(process.env.PORT || '3000', 10);

const PROJECT_DIR = __dirname;
const HOME_DIR = path.join(PROJECT_DIR, 'OpenOS', 'Home');
const DATA_DIR = path.join(PROJECT_DIR, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const TRASH_DIR = path.join(DATA_DIR, 'trash');

app.use(express.json({ limit: '2mb' }));

// ---------------------------------------------------------------- allow list
// Only paths inside the curated OpenOS home and the project directory are
// reachable. Everything else (notably /etc/shadow) is rejected with 403.
const ALLOWED_ROOTS = [HOME_DIR, PROJECT_DIR].map((p) => path.resolve(p));
const SYSTEM_DENY = ['/etc', '/proc', '/sys', '/dev', '/root', '/boot', '/bin',
  '/sbin', '/lib', '/lib64', '/usr', '/var', '/run', '/tmp'];
const HIDE_DIRS = new Set(['node_modules', '.git', 'data', '.cache']);

function canonical(p) {
  try {
    return fs.realpathSync.native(path.resolve(p));
  } catch (e) {
    return path.resolve(p);
  }
}

function resolveSafe(input) {
  if (input === undefined || input === null) return null;
  const raw = String(input);
  if (!raw) return null;
  // Explicit system denials first (defense in depth).
  for (const d of SYSTEM_DENY) {
    if (raw === d || raw.startsWith(d + '/') || raw.startsWith(d + '\\')) return null;
  }
  const resolved = path.resolve(raw);
  const candidates = [canonical(resolved), resolved];
  for (const c of candidates) {
    for (const root of ALLOWED_ROOTS) {
      if (c === root || c.startsWith(root + path.sep)) {
        for (const d of SYSTEM_DENY) {
          if (c === d || c.startsWith(d + path.sep)) return null;
        }
        return c;
      }
    }
  }
  return null;
}

function parentSafe(p) {
  const dir = path.dirname(path.resolve(p));
  return resolveSafe(dir);
}

function send403(res) {
  return res.status(403).json({ error: 'Forbidden: path is outside the allowed roots' });
}

// ---------------------------------------------------------------- PNG seeds
function crc32(buf) {
  let table = crc32.t;
  if (!table) {
    table = crc32.t = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      table[n] = c;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function makePng(width, height, painter) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 2;   // color type truecolor
  ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((width * 3 + 1) * height);
  let o = 0;
  for (let y = 0; y < height; y++) {
    raw[o++] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b] = painter(x, y, width, height);
      raw[o++] = r; raw[o++] = g; raw[o++] = b;
    }
  }
  const zlib = require('zlib');
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function lerp(a, b, t) { return Math.round(a + (b - a) * t); }

function paintGradient(c1, c2, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad), dy = Math.sin(rad);
  return (x, y, w, h) => {
    let t = ((x / w) * dx + (y / h) * dy + 1) / 2;
    t = Math.max(0, Math.min(1, t));
    return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  };
}

function paintSunset() {
  const base = paintGradient([255, 122, 61], [48, 22, 84], 45);
  return (x, y, w, h) => {
    const [r, g, b] = base(x, y, w, h);
    const cx = w * 0.68, cy = h * 0.42, rad = w * 0.12;
    const d = Math.hypot(x - cx, y - cy);
    if (d < rad) {
      const t = 1 - d / rad;
      return [lerp(r, 255, t), lerp(g, 236, t * 0.8), lerp(b, 170, t * 0.6)];
    }
    return [r, g, b];
  };
}

function paintMountains() {
  const sky = paintGradient([90, 160, 255], [240, 248, 255], 90);
  return (x, y, w, h) => {
    const horizon = h * 0.62;
    const ridge1 = horizon - Math.abs(Math.sin(x / w * 5.1)) * h * 0.18;
    const ridge2 = horizon + h * 0.06 - Math.abs(Math.sin(x / w * 9.3 + 1.7)) * h * 0.10;
    if (y > ridge2) return [lerp(34, 90, (y - ridge2) / (h - ridge2)), lerp(60, 140, (y - ridge2) / (h - ridge2)), lerp(44, 110, (y - ridge2) / (h - ridge2))];
    if (y > ridge1) return [lerp(90, 60, (y - ridge1) / (ridge2 - ridge1)), lerp(130, 80, (y - ridge1) / (ridge2 - ridge1)), lerp(170, 100, (y - ridge1) / (ridge2 - ridge1))];
    return sky(x, y, w, h);
  };
}

function paintForest() {
  const sky = paintGradient([168, 216, 234], [255, 244, 214], 90);
  return (x, y, w, h) => {
    const t = y / h;
    const treeLine = (amp, freq, phase) => h * 0.55 + Math.abs(Math.sin(x / w * freq + phase)) * h * amp;
    const layers = [[0.10, 7, 0, [46, 106, 72]], [0.16, 5, 1.2, [34, 84, 58]], [0.22, 9, 2.4, [22, 64, 44]]];
    for (const [amp, freq, phase, col] of layers) {
      if (y > treeLine(amp, freq, phase)) return col;
    }
    return sky(x, y, w, h);
  };
}

function paintBeach() {
  return (x, y, w, h) => {
    const t = y / h;
    if (t < 0.48) {
      const u = t / 0.48;
      return [lerp(120, 190, u), lerp(200, 235, u), lerp(235, 250, u)];
    }
    if (t < 0.55) {
      const u = (t - 0.48) / 0.07;
      return [lerp(190, 245, u), lerp(235, 240, u), lerp(250, 215, u)];
    }
    const u = (t - 0.55) / 0.45;
    return [lerp(245, 214, u), lerp(222, 184, u), lerp(168, 138, u)];
  };
}

// ---------------------------------------------------------------- state store
function defaultState() {
  return {
    settings: {
      theme: 'dark',
      accent: '#0a84ff',
      wallpaper: 'aurora',
      wallpaperImage: '',
      name: 'Guest',
      volume: 60,
      brightness: 100,
      reduceMotion: false,
      clockFormat: 'menu'
    },
    layout: { windows: [], open: [] },
    notes: [
      {
        id: 'note-welcome',
        title: 'Welcome to OpenOS',
        body: 'This note is stored on the server.\n\nTry the Dock, Spotlight (Cmd+Space), Finder and the Terminal.',
        updated: Date.now()
      }
    ],
    calendar: { events: [] },
    contacts: [
      { id: 'c1', name: 'Ada Lovelace', email: 'ada@openos.local', phone: '+1 555 0100', note: 'Analytical engineer' },
      { id: 'c2', name: 'Grace Hopper', email: 'grace@openos.local', phone: '+1 555 0111', note: 'Compiler pioneer' },
      { id: 'c3', name: 'Alan Turing', email: 'alan@openos.local', phone: '+1 555 0122', note: 'Code breaker' }
    ]
  };
}

function loadState() {
  try {
    const raw = fs.readFileSync(STATE_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    const def = defaultState();
    return {
      settings: Object.assign({}, def.settings, parsed.settings || {}),
      layout: Object.assign({}, def.layout, parsed.layout || {}),
      notes: Array.isArray(parsed.notes) ? parsed.notes : def.notes,
      calendar: Object.assign({}, def.calendar, parsed.calendar || {}),
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : def.contacts
    };
  } catch (e) {
    return defaultState();
  }
}

function saveState(state) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = STATE_FILE + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, STATE_FILE);
}

let state = loadState();

// ---------------------------------------------------------------- trash
function ensureTrash() {
  fs.mkdirSync(TRASH_DIR, { recursive: true });
}

function trashList() {
  ensureTrash();
  const out = [];
  for (const entry of fs.readdirSync(TRASH_DIR)) {
    const full = path.join(TRASH_DIR, entry);
    try {
      const st = fs.statSync(full);
      let meta = {};
      try { meta = JSON.parse(fs.readFileSync(path.join(full, '.meta.json'), 'utf8')); } catch (e) {}
      out.push({
        id: entry,
        name: meta.name || entry,
        originalPath: meta.originalPath || '',
        isDir: st.isDirectory(),
        deletedAt: meta.deletedAt || st.mtimeMs
      });
    } catch (e) {}
  }
  out.sort((a, b) => b.deletedAt - a.deletedAt);
  return out;
}

function moveToTrash(safePath) {
  ensureTrash();
  const id = Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex');
  const dest = path.join(TRASH_DIR, id);
  const st = fs.statSync(safePath);
  fs.mkdirSync(dest, { recursive: true });
  const target = path.join(dest, path.basename(safePath));
  try {
    fs.renameSync(safePath, target);
  } catch (e) {
    copyRecursive(safePath, target);
    fs.rmSync(safePath, { recursive: true, force: true });
  }
  fs.writeFileSync(path.join(dest, '.meta.json'), JSON.stringify({
    name: path.basename(safePath),
    originalPath: safePath,
    isDir: st.isDirectory(),
    deletedAt: Date.now()
  }, null, 2));
  return id;
}

function copyRecursive(src, dest) {
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const e of fs.readdirSync(src)) copyRecursive(path.join(src, e), path.join(dest, e));
  } else {
    fs.copyFileSync(src, dest);
  }
}

function restoreFromTrash(id) {
  const dir = path.join(TRASH_DIR, id);
  if (!fs.existsSync(dir)) return false;
  let meta = {};
  try { meta = JSON.parse(fs.readFileSync(path.join(dir, '.meta.json'), 'utf8')); } catch (e) {}
  const src = path.join(dir, meta.name || path.basename(dir));
  const dest = meta.originalPath;
  if (!dest) return false;
  if (resolveSafe(dest) == null) return false;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    fs.renameSync(src, dest);
  } catch (e) {
    copyRecursive(src, dest);
    fs.rmSync(src, { recursive: true, force: true });
  }
  fs.rmSync(dir, { recursive: true, force: true });
  return true;
}

// ---------------------------------------------------------------- fs helpers
function statSafe(p) {
  try { return fs.statSync(p); } catch (e) { return null; }
}

function listingFor(safePath) {
  const st = statSafe(safePath);
  if (!st) return null;
  if (!st.isDirectory()) return null;
  const entries = [];
  let names = [];
  try { names = fs.readdirSync(safePath); } catch (e) { return []; }
  for (const name of names) {
    if (name.startsWith('.') && name !== '.' && name !== '..') continue;
    const full = path.join(safePath, name);
    if (HIDE_DIRS.has(name) && path.resolve(safePath) === path.resolve(PROJECT_DIR)) continue;
    const s = statSafe(full);
    if (!s) continue;
    entries.push({
      name,
      path: full,
      type: s.isDirectory() ? 'directory' : 'file',
      size: s.size,
      mtime: s.mtimeMs,
      ext: s.isDirectory() ? '' : (path.extname(name).slice(1).toLowerCase())
    });
  }
  entries.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'directory' ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });
  return entries;
}

const TEXT_EXT = new Set(['txt', 'md', 'markdown', 'json', 'csv', 'log', 'js', 'mjs', 'css', 'html', 'htm', 'xml', 'yaml', 'yml', 'sh', 'py', 'ts', 'ini', 'conf']);
const IMG_EXT = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif']);
const AUDIO_EXT = new Set(['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac']);

function kindOf(ext) {
  if (IMG_EXT.has(ext)) return 'image';
  if (AUDIO_EXT.has(ext)) return 'audio';
  if (TEXT_EXT.has(ext)) return 'text';
  return 'file';
}

// ---------------------------------------------------------------- API: fs
app.get('/api/fs/list', (req, res) => {
  const safe = resolveSafe(req.query.path || HOME_DIR);
  if (!safe) return send403(res);
  const entries = listingFor(safe);
  if (entries === null) return res.status(404).json({ error: 'Not found or not a directory' });
  res.json({ path: safe, entries });
});

app.get('/api/fs/read', (req, res) => {
  const safe = resolveSafe(req.query.path);
  if (!safe) return send403(res);
  const st = statSafe(safe);
  if (!st || !st.isFile()) return res.status(404).json({ error: 'Not a file' });
  const ext = path.extname(safe).slice(1).toLowerCase();
  if (kindOf(ext) === 'text' || ext === 'md') {
    return res.type('text/plain; charset=utf-8').send(fs.readFileSync(safe));
  }
  res.sendFile(safe);
});

app.get('/api/fs/download', (req, res) => {
  const safe = resolveSafe(req.query.path);
  if (!safe) return send403(res);
  const st = statSafe(safe);
  if (!st || !st.isFile()) return res.status(404).json({ error: 'Not a file' });
  res.download(safe, path.basename(safe));
});

app.post('/api/fs/mkdir', (req, res) => {
  const parent = resolveSafe(req.body.parent || HOME_DIR);
  if (!parent) return send403(res);
  const name = String(req.body.name || '').trim();
  if (!name || /[\/\\]/.test(name) || name === '.' || name === '..') {
    return res.status(400).json({ error: 'Invalid folder name' });
  }
  const target = path.join(parent, name);
  try { fs.mkdirSync(target, { recursive: false }); } catch (e) {
    return res.status(409).json({ error: 'Could not create folder' });
  }
  res.json({ ok: true, path: target });
});

app.post('/api/fs/rename', (req, res) => {
  const from = resolveSafe(req.body.from);
  if (!from) return send403(res);
  const name = String(req.body.name || '').trim();
  if (!name || /[\/\\]/.test(name) || name === '.' || name === '..') {
    return res.status(400).json({ error: 'Invalid name' });
  }
  const to = path.join(path.dirname(from), name);
  if (resolveSafe(to) == null) return send403(res);
  try { fs.renameSync(from, to); } catch (e) {
    return res.status(409).json({ error: 'Rename failed' });
  }
  res.json({ ok: true, path: to });
});

app.post('/api/fs/delete', (req, res) => {
  const paths = Array.isArray(req.body.paths) ? req.body.paths : (req.body.path ? [req.body.path] : []);
  const moved = [];
  for (const p of paths) {
    const safe = resolveSafe(p);
    if (!safe) return send403(res);
    try { moved.push(moveToTrash(safe)); } catch (e) {}
  }
  res.json({ ok: true, moved });
});

app.get('/api/fs/trash', (req, res) => res.json({ items: trashList() }));

app.post('/api/fs/restore', (req, res) => {
  const id = String(req.body.id || '');
  if (!id || id.includes('/') || id.includes('..')) return res.status(400).json({ error: 'Bad id' });
  const ok = restoreFromTrash(id);
  res.json({ ok });
});

app.post('/api/fs/delete-item', (req, res) => {
  const id = String(req.body.id || '');
  if (!id || id.includes('/') || id.includes('..')) return res.status(400).json({ error: 'Bad id' });
  fs.rmSync(path.join(TRASH_DIR, id), { recursive: true, force: true });
  res.json({ ok: true });
});

app.post('/api/fs/empty-trash', (req, res) => {
  ensureTrash();
  for (const e of fs.readdirSync(TRASH_DIR)) {
    fs.rmSync(path.join(TRASH_DIR, e), { recursive: true, force: true });
  }
  res.json({ ok: true });
});

app.post('/api/fs/write', (req, res) => {
  const safe = resolveSafe(req.body.path);
  if (!safe) return send403(res);
  const ext = path.extname(safe).slice(1).toLowerCase();
  if (!TEXT_EXT.has(ext)) return res.status(415).json({ error: 'Unsupported file type for writing' });
  const content = String(req.body.content ?? '');
  try {
    fs.mkdirSync(path.dirname(safe), { recursive: true });
    fs.writeFileSync(safe, content);
  } catch (e) {
    return res.status(500).json({ error: 'Write failed' });
  }
  res.json({ ok: true, path: safe, size: Buffer.byteLength(content) });
});

// Convenience aliases for clients probing alternate routes.
app.get('/api/files', (req, res) => {
  const safe = resolveSafe(req.query.path || HOME_DIR);
  if (!safe) return send403(res);
  const entries = listingFor(safe);
  if (entries === null) return res.status(404).json({ error: 'Not found' });
  res.json({ path: safe, entries });
});
app.get('/api/files/read', (req, res) => {
  const safe = resolveSafe(req.query.path);
  if (!safe) return send403(res);
  const st = statSafe(safe);
  if (!st || !st.isFile()) return res.status(404).json({ error: 'Not a file' });
  res.sendFile(safe);
});

// ---------------------------------------------------------------- API: state
app.get('/api/state', (req, res) => res.json(state));

function mergeState(body) {
  if (!body || typeof body !== 'object') return;
  if (body.settings && typeof body.settings === 'object') {
    state.settings = Object.assign({}, state.settings, body.settings);
  }
  if (body.layout && typeof body.layout === 'object') {
    state.layout = Object.assign({}, state.layout, body.layout);
  }
  if (Array.isArray(body.notes)) state.notes = body.notes.slice(0, 500);
  if (body.calendar && typeof body.calendar === 'object') {
    state.calendar = Object.assign({}, state.calendar, body.calendar);
  }
  if (Array.isArray(body.contacts)) state.contacts = body.contacts.slice(0, 500);
}

app.put('/api/state', (req, res) => {
  mergeState(req.body || {});
  saveState(state);
  res.json({ ok: true });
});
app.post('/api/state', (req, res) => {
  mergeState(req.body || {});
  saveState(state);
  res.json({ ok: true });
});

app.get('/api/meta', (req, res) => res.json({
  home: HOME_DIR,
  project: PROJECT_DIR,
  platform: os.platform(),
  hostname: os.hostname()
}));

app.get('/api/health', (req, res) => res.json({ ok: true, uptime: process.uptime() }));

// ---------------------------------------------------------------- static
const PUBLIC_DIR = path.join(PROJECT_DIR, 'public');
app.use(express.static(PUBLIC_DIR, { extensions: ['html'], maxAge: 0 }));

app.use((req, res) => res.status(404).send('Not found'));

// ---------------------------------------------------------------- seeds
function seed() {
  fs.mkdirSync(HOME_DIR, { recursive: true });
  for (const d of ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Movies', 'Applications']) {
    fs.mkdirSync(path.join(HOME_DIR, d), { recursive: true });
  }

  const docs = [
    ['Welcome.txt', 'Welcome to OpenOS!\n\nEverything you see is served by a small Node/Express backend.\nRight-click the desktop, drag windows by their title bars, and press Cmd+Space for Spotlight.\n'],
    ['ToRead.md', '# Ideas\n\n- Give the Dock a magnification curve\n- Add a genie minimise animation\n- Persist window layouts server-side\n- Sandbox the Terminal filesystem\n'],
    ['Shopping List.txt', 'Coffee beans\nOat milk\nNotebook\nUSB-C cable\nSocks\n'],
    ['Notes.json', JSON.stringify({ todos: ['Ship the shell', 'Polish animations', 'Write STATUS.md'], done: 2 }, null, 2)]
  ];
  for (const [name, body] of docs) {
    const f = path.join(HOME_DIR, 'Documents', name);
    if (!fs.existsSync(f)) fs.writeFileSync(f, body);
  }

  const pics = [
    ['Sunset.png', paintSunset(), 900, 640],
    ['Mountains.png', paintMountains(), 900, 640],
    ['Forest.png', paintForest(), 900, 640],
    ['Beach.png', paintBeach(), 900, 640],
    ['Nebula.png', paintGradient([12, 8, 48], [120, 40, 180], 135), 900, 640],
    ['Lagoon.png', paintGradient([10, 60, 90], [80, 220, 200], 20), 900, 640]
  ];
  for (const [name, painter, w, h] of pics) {
    const f = path.join(HOME_DIR, 'Pictures', name);
    if (!fs.existsSync(f)) fs.writeFileSync(f, makePng(w, h, painter));
  }

  const desktopReadme = path.join(HOME_DIR, 'Desktop', 'README.txt');
  if (!fs.existsSync(desktopReadme)) {
    fs.writeFileSync(desktopReadme, 'This folder maps to ~/Desktop on the server.\nDrop files here from the Finder.\n');
  }
  const dl = path.join(HOME_DIR, 'Downloads', 'release-notes.txt');
  if (!fs.existsSync(dl)) {
    fs.writeFileSync(dl, 'OpenOS Bench v0\n-------------\n- Fixed spec frozen 2026-11-19\n- Vanilla JS frontend, Express backend\n');
  }
}

seed();

server.listen(PORT, '0.0.0.0', () => {
  console.log(`OpenOS listening on http://0.0.0.0:${PORT}`);
});
