const express = require('express');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
app.use(express.json());

const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const TRASH_FILE = path.join(DATA_DIR, 'trash.json');

const ALLOWED_ROOTS = [__dirname, '/home', '/tmp'];
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp']);
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.txt': 'text/plain', '.md': 'text/markdown', '.json': 'application/json' };

const APPS = [
  { id: 'finder', name: 'Finder', icon: '📁', keywords: 'finder browse files folders' },
  { id: 'notes', name: 'Notes', icon: '📝', keywords: 'notes text write' },
  { id: 'calendar', name: 'Calendar', icon: '📅', keywords: 'calendar events month' },
  { id: 'weather', name: 'Weather', icon: '🌤', keywords: 'weather temp forecast' },
  { id: 'calculator', name: 'Calculator', icon: '🧮', keywords: 'calculator math' },
  { id: 'preview', name: 'Preview', icon: '🖼', keywords: 'preview image view' },
  { id: 'trash', name: 'Trash', icon: '🗑', keywords: 'trash delete' },
  { id: 'settings', name: 'Settings', icon: '⚙', keywords: 'settings theme wallpaper' },
  { id: 'clock', name: 'Clock', icon: '🕛', keywords: 'clock time date' },
  { id: 'contacts', name: 'Contacts', icon: '👥', keywords: 'contacts people' },
  { id: 'music', name: 'Music', icon: '🎵', keywords: 'music play songs' },
  { id: 'mail', name: 'Mail', icon: '✉', keywords: 'mail email inbox' },
  { id: 'terminal', name: 'Terminal', icon: '⌨', keywords: 'terminal shell' },
  { id: 'photos', name: 'Photos', icon: '📷', keywords: 'photos images' },
  { id: 'textedit', name: 'TextEdit', icon: '✏', keywords: 'textedit text edit' }
];

const WALLPAPERS = [
  { id: 'aurora', name: 'Aurora', css: 'linear-gradient(135deg,#1e2a6c,#2b5876)' },
  { id: 'sunset', name: 'Sunset', css: 'linear-gradient(135deg,#ff9a56,#ff6a88)' },
  { id: 'forest', name: 'Forest', css: 'linear-gradient(135deg,#134e5e,#71b280)' },
  { id: 'dusk', name: 'Dusk', css: 'linear-gradient(135deg,#41295a,#2f0743)' },
  { id: 'mono', name: 'Mono', css: '#0b0b10' }
];

function loadJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return fallback; }
}
let state = loadJson(STATE_FILE, null) || { windows: [], settings: { theme: 'dark', wallpaper: 'aurora', dockMagnify: true, dockSize: 56 } };
let trash = loadJson(TRASH_FILE, []);
if (!Array.isArray(trash)) trash = [];

function saveState() { fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2)); }
function saveTrash() { fs.writeFileSync(TRASH_FILE, JSON.stringify(trash, null, 2)); }

function resolveAllowed(p) {
  if (typeof p !== 'string' || !p.trim()) return { error: 'bad' };
  let full;
  try { full = path.resolve(p); } catch (e) { return { error: 'bad' }; }
  for (const r of ALLOWED_ROOTS) {
    const rp = path.resolve(r);
    if (full === rp || full.startsWith(rp + path.sep)) return { path: full };
  }
  return { error: 'forbidden' };
}

function sendList(res, full) {
  let names;
  try { names = fs.readdirSync(full, { withFileTypes: true }); } catch (e) { return res.status(403).json({ error: 'Forbidden' }); }
  const entries = names.map(d => {
    const p = path.join(full, d.name);
    return { name: d.name, isDir: d.isDirectory(), type: d.isDirectory() ? "dir" : "file", size: d.isFile() ? fs.statSync(p).size : 0 };
  });
  res.json({ path: full, entries });
}

app.get('/api/apps', (req, res) => res.json(APPS));
app.get('/api/wallpapers', (req, res) => res.json(WALLPAPERS));
app.get('/api/fs', (req, res) => {
  const p = req.query.path;
  if (p === undefined || p === null || p === '') return res.json({ roots: ALLOWED_ROOTS });
  const r = resolveAllowed(p);
  if (r.error) return res.status(403).json({ error: 'Forbidden' });
  sendList(res, r.path);
});
app.get('/api/fs/file', (req, res) => {
  const r = resolveAllowed(req.query.path);
  if (r.error) return res.status(403).json({ error: 'Forbidden' });
  let buf;
  try { buf = fs.readFileSync(r.path); } catch (e) { return res.status(404).json({ error: 'NotFound' }); }
  const ext = path.extname(r.path).toLowerCase();
  res.setHeader('Content-Type', MIME[ext] || 'application/octet-stream');
  res.send(buf);
});
app.post('/api/fs/trash', (req, res) => {
  const b = req.body || {};
  if (b.action === 'move') {
    const r = resolveAllowed(b.path);
    if (r.error) return res.status(403).json({ error: 'Forbidden' });
    try {
      const st = fs.statSync(r.path);
      if (!st.isFile()) return res.status(400).json({ error: 'NotAFile' });
      trash.push({ path: r.path, name: path.basename(r.path), type: path.extname(r.path).toLowerCase() || 'file' });
      saveTrash();
      res.json({ ok: true });
    } catch (e) { res.status(404).json({ error: 'NotFound' }); }
  } else if (b.action === 'restore') {
    const idx = trash.findIndex(t => t.path === b.path);
    if (idx < 0) return res.status(404).json({ error: 'NotInTrash' });
    trash.splice(idx, 1);
    saveTrash();
    res.json({ ok: true });
  } else res.status(400).json({ error: 'bad' });
});
app.get('/api/fs/trash', (req, res) => res.json({ items: trash }));

app.get('/api/state', (req, res) => res.json(state));
app.put('/api/state', (req, res) => { Object.assign(state, req.body || {}); saveState(); res.json({ ok: true, state }); });

app.get('/api/notes', (req, res) => res.json({ text: state.notes || '' }));
app.put('/api/notes', (req, res) => { state.notes = req.body ? (req.body.text || '') : ''; saveState(); res.json({ ok: true }); });
app.get('/api/textedit', (req, res) => res.json({ text: state.textedit || '' }));
app.put('/api/textedit', (req, res) => { state.textedit = req.body ? (req.body.text || '') : ''; saveState(); res.json({ ok: true }); });

app.get('/api/calendar', (req, res) => res.json({ events: state.calendarEvents || [] }));
app.put('/api/calendar', (req, res) => { state.calendarEvents = req.body && req.body.events ? req.body.events : []; saveState(); res.json({ ok: true }); });

app.get('/api/theme', (req, res) => res.json({ theme: (state.settings && state.settings.theme) || 'dark' }));

app.use(express.static(path.join(__dirname, 'public')));
app.use((req, res) => res.status(404).send('Not found'));

const server = http.createServer(app);
const io = new Server(server);
io.on('connection', (s) => { s.on('openos:save', () => {}); });
server.listen(3000, () => console.log('OpenOS listening on 3000'));
module.exports = app;
