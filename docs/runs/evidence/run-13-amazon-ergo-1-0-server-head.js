const express = require('express');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const os = require('os');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const TRASH_DIR = path.join(DATA_DIR, 'trash');
const HOME = ROOT;
const ALLOWED_ROOTS = [ROOT, path.join(ROOT, 'public'), path.join(ROOT, 'data'), '/tmp/opencode'];

const DEFAULT_STATE = {
  settings: { theme: 'light', wallpaper: 'sequoia', accent: 'blue', reduceMotion: false },
  windows: [],
  notes: [
    { id: 'welcome', title: 'Welcome to OpenOS', body: 'Welcome to OpenOS!\n\nThis is a tiny desktop that lives in your browser. Your notes, calendar events, files and settings are saved on the server.\n\nTry Spotlight with ⌘/Ctrl + Space.', updated: Date.now() },
    { id: 'ideas', title: 'Ideas', body: '• Design something delightful\n• Take a walk\n• Make a great cup of coffee', updated: Date.now() - 86400000 }
  ],
  events: {},
  contacts: [
    { id: 'c1', name: 'Ada Lovelace', email: 'ada@example.com', phone: '+1 555 0100', color: '#bf5af2', favorite: true },
    { id: 'c2', name: 'Grace Hopper', email: 'grace@example.com', phone: '+1 555 0101', color: '#0a84ff', favorite: true },
    { id: 'c3', name: 'Alan Turing', email: 'alan@example.com', phone: '+1 555 0102', color: '#30d158', favorite: false },
    { id: 'c4', name: 'Katherine Johnson', email: 'katherine@example.com', phone: '+1 555 0103', color: '#ff9f0a', favorite: false }
  ],
  mail: [],
  trash: [],
  textDocuments: {},
  music: { volume: 0.7, liked: [] },
  clock: { city: 'Cupertino' }
};

let writeQueue = Promise.resolve();
function safeState(input) {
  const s = input && typeof input === 'object' ? input : {};
  return {
    ...structuredClone(DEFAULT_STATE),
    ...s,
    settings: { ...DEFAULT_STATE.settings, ...(s.settings || {}) },
    notes: Array.isArray(s.notes) ? s.notes.slice(0, 1000) : structuredClone(DEFAULT_STATE.notes),
    events: s.events && typeof s.events === 'object' ? s.events : {},
    contacts: Array.isArray(s.contacts) ? s.contacts : structuredClone(DEFAULT_STATE.contacts),
    windows: Array.isArray(s.windows) ? s.windows.slice(0, 50) : [],
    trash: Array.isArray(s.trash) ? s.trash : [],
    textDocuments: s.textDocuments && typeof s.textDocuments === 'object' ? s.textDocuments : {},
    mail: Array.isArray(s.mail) ? s.mail : [],
    music: { ...DEFAULT_STATE.music, ...(s.music || {}) },
    clock: { ...DEFAULT_STATE.clock, ...(s.clock || {}) }
  };
}
async function readState() {
  try { return safeState(JSON.parse(await fsp.readFile(STATE_FILE, 'utf8'))); }
  catch { const fresh = structuredClone(DEFAULT_STATE); await writeState(fresh); return fresh; }
}
async function writeState(state) {
  const data = JSON.stringify(safeState(state), null, 2);
  writeQueue = writeQueue.then(async () => {
    const tmp = STATE_FILE + '.tmp';
    await fsp.writeFile(tmp, data);
    await fsp.rename(tmp, STATE_FILE);
  });
  return writeQueue;
}
async function patchState(patch) {
  const current = await readState();
  const next = safeState({ ...current, ...patch });
  await writeState(next);
  return next;
}
function isAllowed(p) {
  const resolved = path.resolve(p);
  return ALLOWED_ROOTS.some(root => resolved === root || resolved.startsWith(root + path.sep));
}
function assertAllowed(p) {
  const resolved = path.resolve(p);
  if (!isAllowed(resolved)) { const e = new Error('Access denied'); e.status = 403; throw e; }
  return resolved;
}
async function describe(file, base) {
  const st = await fsp.lstat(file);
  const isDir = st.isDirectory();
  const ext = path.extname(file).toLowerCase();
  return {
    name: path.basename(file), path: file, relative: path.relative(HOME, file),
    type: isDir ? 'folder' : 'file', size: isDir ? null : st.size,
    modified: st.mtimeMs, created: st.ctimeMs, ext,
    kind: isDir ? 'Folder' : kindFor(ext),
    hidden: path.basename(file).startsWith('.')
  };
}
function kindFor(ext) {
  if (['.png','.jpg','.jpeg','.gif','.webp','.svg','.bmp'].includes(ext)) return 'Image';
  if (['.txt','.md','.json','.js','.css','.html','.log'].includes(ext)) return 'Text';
  if (['.mp3','.wav','.ogg','.m4a'].includes(ext)) return 'Audio';
  if (['.pdf'].includes(ext)) return 'PDF';
  return 'Document';
}
const MIME = { '.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.webp':'image/webp','.svg':'image/svg+xml','.bmp':'image/bmp','.txt':'text/plain; charset=utf-8','.md':'text/plain; charset=utf-8','.json':'application/json','.js':'text/javascript','.css':'text/css','.html':'text/html','.pdf':'application/pdf','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg' };

app.use(express.json({ limit: '20mb' }));
app.use((req,res,next) => { res.setHeader('X-Content-Type-Options','nosniff'); next(); });
app.use(express.static(path.join(ROOT, 'public'), { extensions: ['html'] }));

app.get('/api/health', (req,res) => res.json({ ok: true, name: 'OpenOS', time: Date.now() }));
app.get('/api/state', async (req,res) => { try { res.json(await readState()); } catch(e) { res.status(500).json({error:e.message}); } });
app.post('/api/state', async (req,res) => { try { const next = await patchState(req.body || {}); io.emit('state:changed', { keys: Object.keys(req.body || {}) }); res.json({ ok:true }); } catch(e) { res.status(500).json({error:e.message}); } });
app.put('/api/state', async (req,res) => { try { const next = await writeState(req.body); io.emit('state:changed', { keys: Object.keys(req.body || {}) }); res.json({ ok:true }); } catch(e) { res.status(500).json({error:e.message}); } });
app.get('/api/system', (req,res) => res.json({ home: HOME, user: os.userInfo().username, hostname: os.hostname(), platform: os.platform(), version: '1.0 Sequoia', memory: os.totalmem(), freeMemory: os.freemem() }));

app.get('/api/fs/list', async (req,res) => {
  try {
    const target = assertAllowed(req.query.path || HOME);
    const st = await fsp.stat(target);
    if (!st.isDirectory()) return res.status(400).json({ error: 'Not a folder' });
    const names = await fsp.readdir(target);
    let entries = await Promise.all(names.map(async n => { try { return await describe(path.join(target,n), target); } catch { return null; } }));
    entries = entries.filter(Boolean);
    entries.sort((a,b) => a.type === b.type ? a.name.localeCompare(b.name, undefined, {numeric:true}) : a.type === 'folder' ? -1 : 1);
    res.json({ path: target, parent: isAllowed(path.dirname(target)) ? path.dirname(target) : null, name: path.basename(target), entries });
  } catch(e) { res.status(e.status || (e.code === 'ENOENT' ? 404 : 500)).json({ error: e.status === 403 ? 'Access denied' : e.message }); }
});
app.get('/api/fs/stat', async (req,res) => {
  try { const target = assertAllowed(req.query.path || HOME); res.json(await describe(target)); }
  catch(e) { res.status(e.status || 404).json({ error: e.status === 403 ? 'Access denied' : e.message }); }
});
app.get('/api/fs/read', async (req,res) => {
  try {
    const target = assertAllowed(req.query.path || '');
    const st = await fsp.stat(target);
    if (!st.isFile()) return res.status(400).json({ error: 'Not a file' });
    if (st.size > 15 * 1024 * 1024) return res.status(413).json({ error: 'File too large' });
    if (req.query.raw === '1') {
      res.type(MIME[path.extname(target).toLowerCase()] || 'application/octet-stream');
      return fs.createReadStream(target).pipe(res);
    }
    const buf = await fsp.readFile(target);
    const ext = path.extname(target).toLowerCase();
    const isImage = ['.png','.jpg','.jpeg','.gif','.webp','.svg','.bmp'].includes(ext);
    if (isImage) return res.json({ ...(await describe(target)), dataUrl: `data:${MIME[ext]};base64,${buf.toString('base64')}` });
    res.json({ ...(await describe(target)), content: buf.toString('utf8') });
  } catch(e) { res.status(e.status || (e.code === 'ENOENT' ? 404 : 500)).json({ error: e.status === 403 ? 'Access denied' : e.message }); }
});
app.post('/api/fs/write', async (req,res) => {
  try {
    const target = assertAllowed(req.body.path || '');
    await fsp.mkdir(path.dirname(target), { recursive: true });
    await fsp.writeFile(target, req.body.content ?? '', 'utf8');
    io.emit('fs:changed', { path: path.dirname(target) });
    res.json({ ok:true, file: await describe(target) });
  } catch(e) { res.status(e.status || 500).json({ error: e.status === 403 ? 'Access denied' : e.message }); }
});
app.post('/api/fs/mkdir', async (req,res) => {
  try { const target = assertAllowed(req.body.path || ''); await fsp.mkdir(target, { recursive: false }); io.emit('fs:changed', {path:path.dirname(target)}); res.json({ok:true}); }
  catch(e) { res.status(e.status || 500).json({ error:e.status===403?'Access denied': e.code === 'EEXIST' ? 'A folder with that name already exists' : e.message }); }
});
app.post('/api/fs/rename', async (req,res) => {
  try {
    const from = assertAllowed(req.body.from || '');
    const to = assertAllowed(req.body.to || '');
    if (path.dirname(from) !== path.dirname(to)) return res.status(400).json({ error:'Move is not supported here' });
    await fsp.rename(from, to);
    io.emit('fs:changed', {path:path.dirname(to)});
    res.json({ok:true});
  } catch(e) { res.status(e.status || 500).json({ error:e.status===403?'Access denied':e.message }); }
});
app.post('/api/fs/trash', async (req,res) => {
  try {
    const target = assertAllowed(req.body.path || '');
    if (target === HOME || target === TRASH_DIR) return res.status(400).json({error:'This item cannot be moved to Trash'});
    await fsp.mkdir(TRASH_DIR, {recursive:true});
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2,7);
    const stored = path.join(TRASH_DIR, id + path.extname(target));
    await fsp.rename(target, stored);
    const state = await readState();
    state.trash.unshift({ id, name:path.basename(target), originalPath:target, storedPath:stored, deleted:Date.now(), type: (await fsp.stat(stored)).isDirectory()?'folder':'file' });
    await writeState(state);
    io.emit('fs:changed', {path:path.dirname(target)});
    res.json({ok:true, id});
  } catch(e) { res.status(e.status || 500).json({error:e.status===403?'Access denied':e.message}); }
});
app.get('/api/trash', async (req,res) => res.json((await readState()).trash));
app.post('/api/trash/restore', async (req,res) => {
  try {
    const state = await readState();
    const item = state.trash.find(t => t.id === req.body.id);
    if (!item) return res.status(404).json({error:'Item not found in Trash'});
    const dest = assertAllowed(item.originalPath);
    await fsp.mkdir(path.dirname(dest), {recursive:true});
    let finalDest = dest;
    try { await fsp.access(finalDest); finalDest = path.join(path.dirname(dest), 'restored-' + Date.now() + '-' + path.basename(dest)); } catch {}
    await fsp.rename(item.storedPath, finalDest);
    state.trash = state.trash.filter(t => t.id !== item.id);
    await writeState(state);
    io.emit('fs:changed', {path:path.dirname(finalDest)});
    res.json({ok:true, path:finalDest});
  } catch(e) { res.status(e.status || 500).json({error:e.status===403?'Access denied':e.message}); }
});
app.post('/api/trash/delete', async (req,res) => {
  try {
    const state = await readState();
    let items = state.trash;
    if (req.body.id) items = items.filter(t => t.id === req.body.id);
    for (const item of items) { const p = assertAllowed(item.storedPath); await fsp.rm(p,{recursive:true,force:true}); }
    state.trash = req.body.id ? state.trash.filter(t => t.id !== req.body.id) : [];
    await writeState(state);
    res.json({ok:true});
  } catch(e) { res.status(e.status || 500).json({error:e.status===403?'Access denied':e.message}); }
});

const WEATHER = [
  { city:'Cupertino', temp:72, condition:'Sunny', high:76, low:58, icon:'☀️', humidity:42, wind:6, days:[['Tue','☀️',76,58],['Wed','⛅',73,57],['Thu','☀️',75,56],['Fri','🌤️',71,55],['Sat','☀️',74,57]] },
  { city:'San Francisco', temp:64, condition:'Partly Cloudy', high:67, low:54, icon:'⛅', humidity:68, wind:12, days:[['Tue','⛅',67,54],['Wed','🌫️',65,54],['Thu','☀️',68,53],['Fri','☀️',69,53],['Sat','⛅',66,55]] },
  { city:'New York', temp:51, condition:'Light Rain', high:55, low:46, icon:'🌦️', humidity:75, wind:9, days:[['Tue','🌧️',55,46],['Wed','⛅',58,45],['Thu','☀️',61,44],['Fri','☀️',63,46],['Sat','🌦️',59,47]] },
  { city:'London', temp:48, condition:'Cloudy', high:52, low:43, icon:'☁️', humidity:81, wind:11, days:[['Tue','☁️',52,43],['Wed','🌧️',50,44],['Thu','⛅',54,42],['Fri','☀️',57,43],['Sat','⛅',55,45]] },
  { city:'Tokyo', temp:59, condition:'Clear', high:63, low:49, icon:'🌙', humidity:55, wind:7, days:[['Tue','☀️',63,49],['Wed','☀️',65,50],['Thu','⛅',62,51],['Fri','🌧️',58,50],['Sat','⛅',61,48]] }
];
const TRACKS = [
  { id:'t1', title:'Midnight Sun', artist:'The OpenOS Orchestra', album:'Desktop Dreams', duration:224, color:'#ff5f57', genre:'Electronic' },
  { id:'t2', title:'Pacific Coast', artist:'Coastal Lines', album:'Blue Hour', duration:198, color:'#0a84ff', genre:'Ambient' },
  { id:'t3', title:'Golden Gate', artist:'Bay Area Sound', album:'Postcards', duration:246, color:'#ff9f0a', genre:'Jazz' },
  { id:'t4', title:'Cupertino Stars', artist:'Silicon Valley Strings', album:'Night Drive', duration:187, color:'#bf5af2', genre:'Classical' },
  { id:'t5', title:'Hello, World', artist:'The Exceptions', album:'First Boot', duration:212, color:'#30d158', genre:'Indie' },
  { id:'t6', title:'After the Rain', artist:'Soft Static', album:'Window Seat', duration:235, color:'#64d2ff', genre:'Chill' }
];
app.get('/api/weather', (req,res) => res.json(WEATHER));
app.get('/api/music', (req,res) => res.json(TRACKS));
app.get('/api/mail', async (req,res) => {
  const state = await readState();
  const seed = [
    { id:'m1', from:'Apple', email:'news@apple.example', subject:'Welcome to your new Mac', preview:'There’s so much to do with your new OpenOS desktop.', body:'Hi there,\n\nWelcome to OpenOS. Make yourself at home, arrange your windows, and find your new favorite apps in the Dock.\n\nEnjoy!', date:Date.now()-3600000, read:false, mailbox:'inbox' },
    { id:'m2', from:'Grace Hopper', email:'grace@example.com', subject:'A little reminder', preview:'The most dangerous phrase is “we’ve always done it this way.”', body:'Hi,\n\nJust a reminder that a ship in port is safe, but that is not what ships are built for.\n\nBest,\nGrace', date:Date.now()-7200000, read:false, mailbox:'inbox' },
    { id:'m3', from:'OpenOS Team', email:'team@openos.local', subject:'Your weekly summary', preview:'Notes are synced, files are safe, and your desktop is ready.', body:'Hello,\n\nYour OpenOS workspace is up to date. Everything is saved on your server.\n\n— The OpenOS Team', date:Date.now()-86400000, read:true, mailbox:'inbox' },
    { id:'m4', from:'Ada Lovelace', email:'ada@example.com', subject:'Notes on the Analytical Engine', preview:'That brain of mine is something more than merely mortal.', body:'My dear friend,\n\nI have been working on some notes that I think you will find interesting.\n\nYours,\nAda', date:Date.now()-172800000, read:true, mailbox:'inbox' }
  ];
  res.json([...seed, ...(state.mail || [])].sort((a,b)=>b.date-a.date));
});
app.post('/api/mail/send', async (req,res) => {
  const state = await readState();
  const msg = { id:'m'+Date.now(), from:'Me', email:'me@openos.local', to:String(req.body.to||'').slice(0,200), subject:String(req.body.subject||'(no subject)').slice(0,300), body:String(req.body.body||'').slice(0,20000), preview:String(req.body.body||'').slice(0,100), date:Date.now(), read:true, mailbox:'sent' };
  state.mail = [msg, ...(state.mail||[])].slice(0,200);
  await writeState(state);
  res.json({ok:true, message:msg});
});
app.post('/api/terminal', async (req,res) => {
  try {
    const line = String(req.body.command || '').slice(0,1000).trim();
    const cwd = assertAllowed(req.body.cwd || HOME);
    const [cmd, ...args] = line.split(/\s+/);
    const argPath = args.join(' ');
    if (!cmd) return res.json({output:'',cwd});
    if (cmd === 'help') return res.json({output:'Available commands: help, ls, pwd, cd, cat, echo, date, whoami, uname, clear, open, history', cwd});
    if (cmd === 'pwd') return res.json({output:cwd,cwd});
    if (cmd === 'whoami') return res.json({output:os.userInfo().username,cwd});
    if (cmd === 'date') return res.json({output:new Date().toString(),cwd});
    if (cmd === 'uname') return res.json({output:'OpenOS 1.0 '+os.platform()+' '+os.arch(),cwd});
    if (cmd === 'echo') return res.json({output:args.join(' '),cwd});
    if (cmd === 'clear') return res.json({output:'\u001bc',cwd});
    if (cmd === 'history') return res.json({output:(req.body.history||[]).join('\n'),cwd});
    if (cmd === 'open') {
      const target = argPath ? assertAllowed(path.resolve(cwd,argPath)) : cwd;
      return res.json({output:'Opening '+target, cwd, open:target});
    }
    if (cmd === 'cd') {
      const target = args[0] ? assertAllowed(path.resolve(cwd,args[0])) : HOME;
      const st = await fsp.stat(target);
      if (!st.isDirectory()) return res.json({output:'cd: not a directory: '+args[0],cwd});
      return res.json({output:'',cwd:target});
    }
    if (cmd === 'ls') {
      const target = argPath ? assertAllowed(path.resolve(cwd,argPath)) : cwd;
      const names = await fsp.readdir(target);
      const detailed = args.includes('-l') || args.includes('-la');
      const filtered = args.includes('-la') ? names : names.filter(n=>!n.startsWith('.'));
      if (!detailed) return res.json({output:filtered.join('   '),cwd});
      const lines = await Promise.all(filtered.map(async n => { try { const d = await describe(path.join(target,n)); return `${d.type==='folder'?'d':'−'}  ${String(d.size??'').padStart(8)}  ${new Date(d.modified).toLocaleDateString()}  ${d.name}`; } catch { return n; } }));
      return res.json({output:lines.join('\n'),cwd});
    }
    if (cmd === 'cat') {
      if (!argPath) return res.json({output:'usage: cat <file>',cwd});
      const target = assertAllowed(path.resolve(cwd,argPath));
      const st = await fsp.stat(target);
      if (st.isDirectory()) return res.json({output:'cat: '+argPath+': Is a directory',cwd});
      if (st.size > 100000) return res.json({output:'cat: file too large',cwd});
      return res.json({output:await fsp.readFile(target,'utf8'),cwd});
    }
    return res.json({output:`zsh: command not found: ${cmd}\nThis is a sandboxed terminal. Type "help" for available commands.`, cwd});
  } catch(e) { res.status(200).json({output:e.status===403?'Permission denied':(e.code==='ENOENT'?'No such file or directory':e.message), cwd:req.body.cwd||HOME}); }
});

app.get('/api/fs/find-images', async (req,res) => {
  try {
    const root = assertAllowed(req.query.path || HOME);
    const out = [];
    async function walk(dir, depth) {
      if (depth > 3 || out.length > 100) return;
      let names = [];
      try { names = await fsp.readdir(dir); } catch { return; }
      for (const n of names) {
        if (n.startsWith('.') || n === 'node_modules') continue;
        const p = path.join(dir,n);
        try {
          const st = await fsp.stat(p);
          if (st.isDirectory()) await walk(p, depth+1);
          else if (['.png','.jpg','.jpeg','.gif','.webp','.svg'].includes(path.extname(n).toLowerCase()) && st.size < 8*1024*1024) out.push(await describe(p));
        } catch {}
      }
    }
    await walk(root,0);
    res.json(out);
  } catch(e) { res.status(e.status||500).json({error:e.status===403?'Access denied':e.message}); }
});

app.use('/api', (req,res) => res.status(404).json({error:'Not found'}));
app.use((err,req,res,next) => res.status(500).json({error:err.message}));

server.listen(PORT, '0.0.0.0', () => console.log(`OpenOS running at http://0.0.0.0:${PORT}`));