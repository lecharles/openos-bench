'use strict';
const express = require('express');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { seed, defaultState, HOME, TRASH, DATA } = require('./seed');

seed();

const app = express();
const PORT = process.env.PORT || 3000;
const STATE_FILE = path.join(DATA, 'state.json');
const TRASH_META = path.join(TRASH, 'trash.json');

app.disable('x-powered-by');
app.use(express.json({ limit: '8mb' }));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

/* ---------------- path safety ---------------- */

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const FORBIDDEN = () => new HttpError(403, 'Forbidden: path is outside the sandbox');
const NOT_FOUND = () => new HttpError(404, 'Not found');

function stripHome(p) {
  if (typeof p !== 'string') return '';
  return p.replace(/\0/g, '');
}

function inside(root, target) {
  const rel = path.relative(root, target);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

function safeResolve(input, opts = {}) {
  const { mustExist = false, allowRoot = true } = opts;
  let rel = stripHome(input || '');
  if (rel === '~') rel = '';
  if (rel.startsWith('~/')) rel = rel.slice(2);
  let target;
  if (path.isAbsolute(rel)) {
    target = path.resolve(rel);
    if (!inside(HOME, target)) throw FORBIDDEN();
  } else {
    target = path.resolve(HOME, rel);
    if (!inside(HOME, target)) throw FORBIDDEN();
  }
  if (!allowRoot && target === HOME) throw FORBIDDEN();
  if (fs.existsSync(target)) {
    let real;
    try { real = fs.realpathSync(target); } catch { throw FORBIDDEN(); }
    if (!inside(fs.realpathSync(HOME), real)) throw FORBIDDEN();
    target = real;
  } else if (mustExist) {
    throw NOT_FOUND();
  } else {
    const parent = path.dirname(target);
    let realParent;
    try { realParent = fs.realpathSync(parent); } catch { throw NOT_FOUND(); }
    if (!inside(fs.realpathSync(HOME), realParent)) throw FORBIDDEN();
  }
  return target;
}

function relPath(abs) {
  const rel = path.relative(HOME, abs).split(path.sep).join('/');
  return rel;
}

function badName(name) {
  return !name || typeof name !== 'string' || name.length > 255 || /[\/\\\0]/.test(name) || name === '.' || name === '..';
}

function statEntry(abs, name) {
  let st;
  try { st = fs.statSync(abs); } catch { return null; }
  const isDir = st.isDirectory();
  const ext = path.extname(name).slice(1).toLowerCase();
  const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'avif'];
  const textExts = ['txt', 'md', 'markdown', 'js', 'ts', 'json', 'css', 'html', 'xml', 'csv', 'log', 'yml', 'yaml', 'ini', 'sh'];
  return {
    name, path: relPath(abs), isDir, size: st.size, mtime: st.mtimeMs,
    ext, isImage: imageExts.includes(ext), isText: textExts.includes(ext) || (!isDir && !ext),
    kind: isDir ? 'folder' : imageExts.includes(ext) ? 'image' : textExts.includes(ext) ? 'text' : 'file',
  };
}

/* ---------------- helpers ---------------- */

function readTrashMeta() {
  try { return JSON.parse(fs.readFileSync(TRASH_META, 'utf8')); } catch { return []; }
}
function writeTrashMeta(list) {
  fs.writeFileSync(TRASH_META, JSON.stringify(list, null, 2));
}
function uniqueName(dir, name) {
  let candidate = name;
  let i = 1;
  const ext = path.extname(name);
  const base = path.basename(name, ext);
  while (fs.existsSync(path.join(dir, candidate))) candidate = `${base} ${i++}${ext}`;
  return candidate;
}
function readState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { return defaultState(); }
}
function writeState(state) {
  const tmp = STATE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, STATE_FILE);
}
async function wrap(fn) {
  try { await fn(); } catch (e) {
    const status = e.status || 500;
    if (status >= 500) console.error(e);
    if (!arguments) {}
    try { fn.res.status(status).json({ error: e.message || 'Server error' }); } catch {}
  }
}

/* ---------------- filesystem api ---------------- */

app.get('/api/fs/list', (req, res) => {
  try {
    const abs = safeResolve(req.query.path || '', { mustExist: true });
    const st = fs.statSync(abs);
    if (!st.isDirectory()) return res.status(400).json({ error: 'Not a directory' });
    const names = fs.readdirSync(abs).filter(n => n !== '.DS_Store');
    const entries = names.map(n => statEntry(path.join(abs, n), n)).filter(Boolean);
    entries.sort((a, b) => (b.isDir - a.isDir) || a.name.localeCompare(b.name, undefined, { numeric: true }));
    const rel = relPath(abs);
    const crumbs = [{ name: 'Macintosh HD', path: '' }];
    let acc = '';
    for (const part of rel.split('/').filter(Boolean)) { acc = acc ? acc + '/' + part : part; crumbs.push({ name: part, path: acc }); }
    res.json({ path: rel, name: path.basename(abs) || 'Home', parent: rel ? path.posix.dirname(rel) === '.' ? '' : path.posix.dirname(rel) : null, breadcrumbs: crumbs, entries });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

app.get('/api/fs/read', (req, res) => {
  try {
    const abs = safeResolve(req.query.path || '', { mustExist: true });
    const st = fs.statSync(abs);
    if (st.isDirectory()) return res.status(400).json({ error: 'Is a directory' });
    if (st.size > 2 * 1024 * 1024) return res.status(413).json({ error: 'File too large to edit' });
    const content = fs.readFileSync(abs, 'utf8');
    res.json({ path: relPath(abs), content, size: st.size, mtime: st.mtimeMs });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

app.post('/api/fs/write', (req, res) => {
  try {
    const { path: p, content } = req.body || {};
    if (typeof content !== 'string') return res.status(400).json({ error: 'Missing content' });
    const abs = safeResolve(p, { mustExist: false });
    if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) return res.status(400).json({ error: 'Is a directory' });
    if (Buffer.byteLength(content) > 4 * 1024 * 1024) return res.status(413).json({ error: 'Too large' });
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
    res.json({ ok: true, path: relPath(abs), size: Buffer.byteLength(content) });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

app.post('/api/fs/mkdir', (req, res) => {
  try {
    const { path: p, name } = req.body || {};
    if (badName(name)) return res.status(400).json({ error: 'Invalid name' });
    const parent = safeResolve(p || '', { mustExist: true });
    if (!fs.statSync(parent).isDirectory()) return res.status(400).json({ error: 'Not a directory' });
    const target = safeResolve(path.join(relPath(parent), name));
    if (fs.existsSync(target)) return res.status(409).json({ error: 'An item with that name already exists' });
    fs.mkdirSync(target);
    res.json({ ok: true, path: relPath(target) });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

app.post('/api/fs/rename', (req, res) => {
  try {
    const { path: p, name } = req.body || {};
    if (badName(name)) return res.status(400).json({ error: 'Invalid name' });
    const abs = safeResolve(p, { mustExist: true });
    if (abs === HOME) return res.status(403).json({ error: 'Cannot rename root' });
    const target = path.join(path.dirname(abs), name);
    if (!inside(HOME, target)) return res.status(403).json({ error: 'Forbidden' });
    if (fs.existsSync(target)) return res.status(409).json({ error: 'An item with that name already exists' });
    fs.renameSync(abs, target);
    res.json({ ok: true, path: relPath(target) });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

app.post('/api/fs/trash', (req, res) => {
  try {
    const paths = Array.isArray(req.body?.paths) ? req.body.paths : [req.body?.path];
    if (!paths.length || paths.some(p => !p)) return res.status(400).json({ error: 'Missing path' });
    const meta = readTrashMeta();
    const moved = [];
    for (const p of paths) {
      const abs = safeResolve(p, { mustExist: true });
      if (abs === HOME) return res.status(403).json({ error: 'Cannot trash home' });
      const st = fs.statSync(abs);
      const base = path.basename(abs);
      const stored = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${base}`;
      fs.renameSync(abs, path.join(TRASH, stored));
      const entry = {
        id: 't' + Date.now() + Math.random().toString(36).slice(2, 6),
        name: base, stored, originalPath: relPath(abs), deletedAt: Date.now(),
        isDir: st.isDirectory(), size: st.size || 0,
      };
      meta.unshift(entry);
      moved.push(entry);
    }
    writeTrashMeta(meta);
    res.json({ ok: true, moved });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

app.get('/api/trash/list', (req, res) => {
  const meta = readTrashMeta().filter(e => fs.existsSync(path.join(TRASH, e.stored)));
  res.json({ entries: meta });
});

app.post('/api/trash/restore', (req, res) => {
  try {
    const { id } = req.body || {};
    const meta = readTrashMeta();
    const entry = meta.find(e => e.id === id);
    if (!entry) return res.status(404).json({ error: 'Trash item not found' });
    const storedAbs = path.join(TRASH, entry.stored);
    if (!fs.existsSync(storedAbs)) return res.status(404).json({ error: 'File missing' });
    let destRel = entry.originalPath || entry.name;
    let destAbs = safeResolve(destRel, { mustExist: false });
    if (fs.existsSync(destAbs)) {
      const dir = path.dirname(destAbs);
      destAbs = path.join(dir, uniqueName(dir, path.basename(destAbs)));
      destRel = relPath(destAbs);
    }
    fs.mkdirSync(path.dirname(destAbs), { recursive: true });
    fs.renameSync(storedAbs, destAbs);
    writeTrashMeta(meta.filter(e => e.id !== id));
    res.json({ ok: true, path: destRel });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

app.post('/api/trash/empty', (req, res) => {
  try {
    for (const f of fs.readdirSync(TRASH)) {
      if (f === 'trash.json') continue;
      fs.rmSync(path.join(TRASH, f), { recursive: true, force: true });
    }
    writeTrashMeta([]);
    res.json({ ok: true });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

app.get('/api/file', (req, res) => {
  try {
    const abs = safeResolve(req.query.path || '', { mustExist: true });
    const st = fs.statSync(abs);
    if (st.isDirectory()) return res.status(400).json({ error: 'Is a directory' });
    const ext = path.extname(abs).slice(1).toLowerCase();
    const types = {
      png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
      webp: 'image/webp', svg: 'image/svg+xml', avif: 'image/avif', bmp: 'image/bmp',
      txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8',
      json: 'application/json', pdf: 'application/pdf',
    };
    res.set('Content-Type', types[ext] || 'application/octet-stream');
    res.set('Cache-Control', 'private, max-age=60');
    fs.createReadStream(abs).pipe(res);
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

app.get('/api/fs/search', (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) return res.json({ results: [] });
    const results = [];
    const walk = (dir, depth) => {
      if (depth > 4 || results.length >= 60) return;
      let names;
      try { names = fs.readdirSync(dir); } catch { return; }
      for (const n of names) {
        if (n.startsWith('.')) continue;
        const abs = path.join(dir, n);
        let st;
        try { st = fs.statSync(abs); } catch { continue; }
        if (n.toLowerCase().includes(q)) results.push(statEntry(abs, n));
        if (st.isDirectory()) walk(abs, depth + 1);
        if (results.length >= 60) return;
      }
    };
    walk(HOME, 0);
    res.json({ results });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

/* ---------------- terminal ---------------- */

function tokenize(line) {
  const tokens = [];
  let cur = '', quote = null;
  for (const ch of line) {
    if (quote) {
      if (ch === quote) quote = null; else cur += ch;
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === ' ') { if (cur) { tokens.push(cur); cur = ''; } }
    else cur += ch;
  }
  if (cur) tokens.push(cur);
  return tokens;
}

app.post('/api/term', (req, res) => {
  try {
    const cmdline = String(req.body?.cmd || '').slice(0, 500).trim();
    let cwd = String(req.body?.cwd || '');
    let cwdAbs;
    try { cwdAbs = safeResolve(cwd, { mustExist: true }); } catch { cwdAbs = HOME; cwd = ''; }
    if (!fs.statSync(cwdAbs).isDirectory()) cwdAbs = HOME;
    const out = [];
    const escape = (s) => String(s);
    if (!cmdline) return res.json({ out: '', cwd: relPath(cwdAbs) });
    const tokens = tokenize(cmdline);
    const cmd = tokens[0];
    const args = tokens.slice(1);
    const resolveArg = (a) => safeResolve(path.isAbsolute(a) ? a : path.join(relPath(cwdAbs), a));
    const display = (rel) => rel === '' ? '~' : '~/' + rel;
    switch (cmd) {
      case 'help':
        out.push('OpenOS shell — sandboxed to your home folder.');
        out.push('');
        out.push('  ls [dir]        list files          cd <dir>       change directory');
        out.push('  pwd             print directory     cat <file>     show file');
        out.push('  mkdir <dir>     create folder       touch <file>   create file');
        out.push('  echo <text>     print text          open <file>    open in app');
        out.push('  rm <path>       move to Trash       tree [dir]     show tree');
        out.push('  date            current date        whoami         current user');
        out.push('  uname           system info         clear          clear screen');
        break;
      case 'ls': {
        const flags = args.filter(a => a.startsWith('-'));
        const rest = args.filter(a => !a.startsWith('-'));
        const target = rest.length ? resolveArg(rest[0]) : cwdAbs;
        if (!fs.existsSync(target)) { out.push(`ls: ${rest[0] || '.'}: No such file or directory`); break; }
        if (!fs.statSync(target).isDirectory()) { out.push(path.basename(target)); break; }
        const names = fs.readdirSync(target).filter(n => flags.some(f => f.includes('a')) || !n.startsWith('.'));
        const rows = names.sort().map(n => {
          if (flags.length) {
            const s = fs.statSync(path.join(target, n));
            return `${s.isDirectory() ? 'drwxr-xr-x' : '-rw-r--r--'}  ${String(s.size).padStart(7)}  ${n}${s.isDirectory() ? '/' : ''}`;
          }
          return n + (fs.statSync(path.join(target, n)).isDirectory() ? '/' : '');
        });
        if (!rows.length) out.push('(empty)');
        else if (flags.length) out.push(...rows);
        else out.push(rows.join('    '));
        break;
      }
      case 'cd': {
        const target = args[0] ? resolveArg(args[0]) : HOME;
        if (!fs.existsSync(target)) { out.push(`cd: no such file or directory: ${args[0]}`); break; }
        if (!fs.statSync(target).isDirectory()) { out.push(`cd: not a directory: ${args[0]}`); break; }
        cwdAbs = target;
        break;
      }
      case 'pwd': out.push('/Users/hermes' + (relPath(cwdAbs) ? '/' + relPath(cwdAbs) : '')); break;
      case 'cat': {
        if (!args[0]) { out.push('usage: cat <file>'); break; }
        const target = resolveArg(args[0]);
        if (!fs.existsSync(target)) { out.push(`cat: ${args[0]}: No such file or directory`); break; }
        if (fs.statSync(target).isDirectory()) { out.push(`cat: ${args[0]}: Is a directory`); break; }
        if (fs.statSync(target).size > 200000) { out.push('cat: file too large'); break; }
        out.push(fs.readFileSync(target, 'utf8'));
        break;
      }
      case 'mkdir': {
        const dir = args.find(a => !a.startsWith('-'));
        if (!dir) { out.push('usage: mkdir <dir>'); break; }
        const target = resolveArg(dir);
        if (fs.existsSync(target)) { out.push(`mkdir: ${dir}: File exists`); break; }
        fs.mkdirSync(target, { recursive: true });
        break;
      }
      case 'touch': {
        if (!args[0]) { out.push('usage: touch <file>'); break; }
        const target = resolveArg(args[0]);
        if (!fs.existsSync(target)) { fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, ''); }
        else fs.utimesSync(target, new Date(), new Date());
        break;
      }
      case 'echo': {
        const gt = args.indexOf('>');
        if (gt >= 0) {
          const content = args.slice(0, gt).join(' ');
          const name = args[gt + 1];
          if (!name) { out.push('usage: echo text > file'); break; }
          const target = resolveArg(name);
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.writeFileSync(target, content + '\n');
        } else out.push(args.join(' '));
        break;
      }
      case 'rm': {
        const name = args.find(a => !a.startsWith('-'));
        if (!name) { out.push('usage: rm <path>'); break; }
        const target = resolveArg(name);
        if (!fs.existsSync(target)) { out.push(`rm: ${name}: No such file or directory`); break; }
        if (target === HOME) { out.push('rm: refusing to remove home'); break; }
        const st = fs.statSync(target);
        const base = path.basename(target);
        const stored = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${base}`;
        const meta = readTrashMeta();
        fs.renameSync(target, path.join(TRASH, stored));
        meta.unshift({ id: 't' + Date.now() + Math.random().toString(36).slice(2, 6), name: base, stored, originalPath: relPath(target), deletedAt: Date.now(), isDir: st.isDirectory(), size: st.size || 0 });
        writeTrashMeta(meta);
        out.push(`Moved ${name} to Trash`);
        break;
      }
      case 'tree': {
        const root = args[0] ? resolveArg(args[0]) : cwdAbs;
        if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) { out.push('tree: not a directory'); break; }
        const lines = ['.'];
        const walk = (dir, prefix, depth) => {
          if (depth > 3) return;
          let names;
          try { names = fs.readdirSync(dir).filter(n => !n.startsWith('.')).sort(); } catch { return; }
          names.forEach((n, i) => {
            const last = i === names.length - 1;
            const abs = path.join(dir, n);
            const isDir = fs.statSync(abs).isDirectory();
            lines.push(`${prefix}${last ? '└── ' : '├── '}${n}${isDir ? '/' : ''}`);
            if (isDir) walk(abs, prefix + (last ? '    ' : '│   '), depth + 1);
          });
        };
        walk(root, '', 0);
        out.push(...lines);
        break;
      }
      case 'date': out.push(new Date().toString()); break;
      case 'whoami': out.push('hermes'); break;
      case 'uname': out.push('OpenOS 15.1 Sequoia x86_64'); break;
      case 'clear': return res.json({ out: '', cwd: relPath(cwdAbs), clear: true });
      case 'open': {
        if (!args[0]) { out.push('usage: open <file>'); break; }
        const target = resolveArg(args[0]);
        if (!fs.existsSync(target)) { out.push(`open: ${args[0]}: No such file or directory`); break; }
        return res.json({ out: `Opening ${relPath(target)}`, cwd: relPath(cwdAbs), open: statEntry(target, path.basename(target)) });
      }
      case 'sudo': out.push('hermes is not in the sudoers file. This incident has been reported.'); break;
      default:
        out.push(`zsh: command not found: ${cmd}`);
        out.push("Type 'help' for available commands.");
    }
    res.json({ out: out.join('\n'), cwd: relPath(cwdAbs) });
  } catch (e) { res.status(e.status || 500).json({ error: e.message }); }
});

/* ---------------- state ---------------- */

app.get('/api/state', (req, res) => {
  res.json(readState());
});

app.put('/api/state', (req, res) => {
  try {
    const incoming = req.body;
    if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return res.status(400).json({ error: 'Invalid state' });
    const merged = Object.assign(defaultState(), incoming);
    merged.settings = Object.assign(defaultState().settings, incoming.settings || {});
    if (!Array.isArray(merged.windows)) merged.windows = [];
    if (!Array.isArray(merged.notes)) merged.notes = [];
    if (!Array.isArray(merged.events)) merged.events = [];
    if (!Array.isArray(merged.contacts)) merged.contacts = [];
    const text = JSON.stringify(merged);
    if (text.length > 5 * 1024 * 1024) return res.status(413).json({ error: 'State too large' });
    writeState(merged);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

app.get('/api/system', (req, res) => {
  res.json({
    hostname: os.hostname(),
    platform: os.platform(),
    release: os.release(),
    cpus: os.cpus().length,
    totalMem: os.totalmem(),
    uptime: os.uptime(),
    username: 'hermes',
    home: '~',
    version: '15.1',
  });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API endpoint' }));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

const server = app.listen(PORT, () => {
  console.log(`OpenOS listening on http://localhost:${PORT}`);
});
process.on('SIGTERM', () => server.close(() => process.exit(0)));
process.on('SIGINT', () => server.close(() => process.exit(0)));
