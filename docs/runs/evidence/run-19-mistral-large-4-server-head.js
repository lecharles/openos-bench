// OpenOS server — Express static host + sandboxed filesystem API + server-side JSON persistence
import express from 'express';
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const HOME = os.homedir();
const PROJECT = __dirname;
const DATA_DIR = path.join(HOME, '.openos');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const TRASH_DIR = path.join(HOME, '.Trash');

// ---- allow-list: only these roots are reachable through the API ----
const ALLOWED_ROOTS = [...new Set([PROJECT, HOME, '/tmp'].map(p => path.resolve(p)))];

function httpError(status, message) { const e = new Error(message); e.status = status; return e; }

function isAllowed(resolved) {
  return ALLOWED_ROOTS.some(r => resolved === r || resolved.startsWith(r + path.sep));
}

// Resolve a user-supplied path, enforce the allow-list (incl. symlink resolution)
async function safePath(p) {
  if (typeof p !== 'string' || p.length === 0 || p.length > 4096) throw httpError(400, 'invalid path');
  const resolved = path.resolve(p);
  if (!isAllowed(resolved)) throw httpError(403, 'path is outside the allowed filesystem roots');
  let real = resolved;
  try { real = await fsp.realpath(resolved); }
  catch {
    try {
      const rp = await fsp.realpath(path.dirname(resolved));
      real = path.join(rp, path.basename(resolved));
    } catch { /* target does not exist yet; parent check failed too */ }
  }
  if (!isAllowed(real)) throw httpError(403, 'path resolves outside the allowed filesystem roots');
  return real;
}

// ---- persistent key/value store (server-side JSON) ----
let store = {};
let saveTimer = null;

async function loadStore() {
  try { store = JSON.parse(await fsp.readFile(STORE_FILE, 'utf8')); }
  catch { store = {}; }
  const defaults = defaultStore();
  let changed = false;
  for (const [k, v] of Object.entries(defaults)) if (!(k in store)) { store[k] = v; changed = true; }
  if (changed) await writeStore();
}

async function writeStore() {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  const tmp = STORE_FILE + '.tmp';
  await fsp.writeFile(tmp, JSON.stringify(store, null, 2));
  await fsp.rename(tmp, STORE_FILE);
}

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { writeStore().catch(() => {}); }, 120);
}

function defaultStore() {
  return {
    settings: { theme: 'light', wallpaper: { type: 'css', id: 'aurora' }, dockMagnification: true, accent: '#0a84ff' },
    notes: [{
      id: 'welcome', title: 'Welcome to OpenOS', updatedAt: Date.now(),
      body: 'Welcome to OpenOS — a macOS-class desktop in your browser.\n\n• Press ⌘-Space to open Spotlight and launch any app.\n• Drag windows by their title bar; resize from any edge or corner.\n• Right-click the desktop or files for a context menu.\n• Notes, Settings, Calendar, Contacts and your window layout are saved on the server and survive a reload.\n\nEnjoy!'
    }],
    calendar: { events: {} },
    contacts: seedContacts(),
    trash: [],
    layout: { windows: [] },
    finderView: 'icon'
  };
}

function seedContacts() {
  return [
    { id: 'c1', first: 'Ada', last: 'Lovelace', email: 'ada@analytical.engine', phone: '+1 415 555 0101', org: 'Analytical Engines Ltd' },
    { id: 'c2', first: 'Alan', last: 'Turing', email: 'alan@bletchley.uk', phone: '+44 20 7946 0958', org: 'Bletchley Park' },
    { id: 'c3', first: 'Grace', last: 'Hopper', email: 'grace@navy.mil', phone: '+1 202 555 0184', org: 'US Navy' },
    { id: 'c4', first: 'Katherine', last: 'Johnson', email: 'kj@nasa.gov', phone: '+1 757 555 0119', org: 'NASA' },
    { id: 'c5', first: 'Linus', last: 'Torvalds', email: 'linus@kernel.org', phone: '+358 9 555 0142', org: 'Linux Foundation' },
    { id: 'c6', first: 'Margaret', last: 'Hamilton', email: 'mh@apollo.mit.edu', phone: '+1 617 555 0163', org: 'MIT' }
  ];
}

// ---- mock data (no third-party network calls) ----
const MOCK = {
  mail: {
    folders: ['Inbox', 'VIP', 'Sent', 'Drafts', 'Trash'],
    messages: [
      { id: 'm1', folder: 'Inbox', from: 'Grace Hopper', email: 'grace@navy.mil', subject: 'Compiler demo on Friday', body: 'Hi,\n\nThe team would love to see the new compiler demo on Friday at 10am. Can you make it?\n\n— Grace', date: daysAgo(0, 9, 12), read: false, vip: true },
      { id: 'm2', folder: 'Inbox', from: 'Ada Lovelace', email: 'ada@analytical.engine', subject: 'Notes on the Bernoulli numbers', body: 'Dear colleague,\n\nI have attached my latest notes on the Bernoulli numbers. The pattern in the table is quite striking.\n\nRegards,\nAda', date: daysAgo(1, 15, 40), read: false, vip: true },
      { id: 'm3', folder: 'Inbox', from: 'OpenOS Team', email: 'team@openos.local', subject: 'Welcome to OpenOS Mail', body: 'Welcome to Mail!\n\nThis is a mock inbox served by your OpenOS backend. Browse messages, mark them read, and try the compose window.\n\n— The OpenOS Team', date: daysAgo(2, 8, 5), read: true, vip: false },
      { id: 'm4', folder: 'Inbox', from: 'Alan Turing', email: 'alan@bletchley.uk', subject: 'Lunch next week?', body: 'Are you free for lunch next Tuesday? There is a new place near the park.\n\nAlan', date: daysAgo(3, 12, 22), read: true, vip: false },
      { id: 'm5', folder: 'Inbox', from: 'Katherine Johnson', email: 'kj@nasa.gov', subject: 'Trajectory review', body: 'The trajectory calculations check out. Great work on the orbital window.\n\nKatherine', date: daysAgo(5, 17, 3), read: true, vip: false },
      { id: 'm6', folder: 'VIP', from: 'Linus Torvalds', email: 'linus@kernel.org', subject: 'Re: Patch series v6', body: 'Applied. Please send v7 with the review comments addressed.\n\nLinus', date: daysAgo(6, 10, 47), read: true, vip: true },
      { id: 'm7', folder: 'Sent', from: 'Me', email: 'me@openos.local', subject: 'Re: Compiler demo on Friday', body: 'Hi Grace,\n\nFriday at 10am works for me. See you there!\n', date: daysAgo(0, 11, 2), read: true, vip: false },
      { id: 'm8', folder: 'Drafts', from: 'Me', email: 'me@openos.local', subject: 'Ideas for the keynote', body: '• A desktop that fits in a browser tab\n• One shortcut to rule them all: ⌘-Space\n• ...', date: daysAgo(4, 19, 30), read: true, vip: false }
    ]
  },
  music: {
    tracks: [
      { id: 't1', title: 'Aurora Skies', artist: 'OpenOS Synth', album: 'Northern Lights', duration: 96, bpm: 92, root: 69, pattern: [0, 3, 7, 10, 12, 10, 7, 3, 5, 8, 12, 8, 7, 5, 3, 0], color: '#5e5ce6', emoji: '🌌' },
      { id: 't2', title: 'Dune Rider', artist: 'OpenOS Synth', album: 'Desert Sessions', duration: 84, bpm: 110, root: 62, pattern: [0, 0, 3, 5, 7, 5, 3, 0, -2, 0, 3, 5, 7, 10, 7, 5], color: '#ff9f0a', emoji: '🏜️' },
      { id: 't3', title: 'Tide', artist: 'OpenOS Synth', album: 'Coastal', duration: 102, bpm: 80, root: 65, pattern: [0, 4, 7, 4, 0, -3, 0, 4, 7, 11, 7, 4, 2, 4, 7, 4], color: '#0a84ff', emoji: '🌊' },
      { id: 't4', title: 'Neon Rain', artist: 'OpenOS Synth', album: 'City Nights', duration: 90, bpm: 126, root: 57, pattern: [0, 3, 6, 10, 12, 10, 6, 3, 0, 3, 6, 10, 15, 12, 10, 6], color: '#bf5af2', emoji: '🌃' },
      { id: 't5', title: 'Forest Walk', artist: 'OpenOS Synth', album: 'Green', duration: 110, bpm: 76, root: 67, pattern: [0, 2, 4, 7, 9, 7, 4, 2, 0, 2, 4, 7, 11, 9, 7, 4], color: '#30d158', emoji: '🌲' },
      { id: 't6', title: 'Solar Flare', artist: 'OpenOS Synth', album: 'Helios', duration: 78, bpm: 138, root: 72, pattern: [0, 4, 7, 12, 7, 4, 0, -5, 0, 4, 7, 12, 16, 12, 7, 4], color: '#ff453a', emoji: '☀️' }
    ]
  },
  weather: {
    cities: [
      {
        name: 'Cupertino', current: { temp: 54, cond: 'Partly Cloudy', icon: '🌤️', hi: 61, lo: 44, feels: 53, humidity: 62, wind: '8 mph NW', uv: 3, aqi: 28 },
        hourly: hourTemps(54, '🌤️'), daily: week('Today')
      },
      {
        name: 'London', current: { temp: 46, cond: 'Light Rain', icon: '🌧️', hi: 49, lo: 41, feels: 43, humidity: 81, wind: '12 mph SW', uv: 1, aqi: 41 },
        hourly: hourTemps(46, '🌧️'), daily: week('Today')
      },
      {
        name: 'Tokyo', current: { temp: 61, cond: 'Sunny', icon: '☀️', hi: 66, lo: 52, feels: 62, humidity: 48, wind: '6 mph SE', uv: 6, aqi: 19 },
        hourly: hourTemps(61, '☀️'), daily: week('Today')
      }
    ]
  }
};

function daysAgo(d, h, m) { const t = new Date(); t.setDate(t.getDate() - d); t.setHours(h, m, 0, 0); return t.getTime(); }
function hourTemps(base, icon) {
  const out = []; const now = new Date();
  for (let i = 0; i < 24; i++) {
    const t = new Date(now.getTime() + i * 3600e3);
    const wave = Math.sin((i - 6) / 24 * Math.PI * 2) * 4;
    out.push({ t: i === 0 ? 'Now' : t.toLocaleTimeString([], { hour: 'numeric' }), temp: Math.round(base + wave), icon: i > 6 && i < 19 ? icon : '🌙' });
  }
  return out;
}
function week() {
  const icons = ['🌤️', '☀️', '🌦️', '🌧️', '⛈️', '🌤️', '☀️'];
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const out = []; const now = new Date();
  for (let i = 0; i < 7; i++) {
    const t = new Date(now.getTime() + i * 86400e3);
    out.push({ day: i === 0 ? 'Today' : days[t.getDay()], icon: icons[i], hi: 58 + ((i * 7) % 11), lo: 42 + ((i * 5) % 9) });
  }
  return out;
}

// ---- procedural sample photos (real PNG files written into ~/Pictures) ----
const CRC_TABLE = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c; } return t; })();
function crc32(buf) { let c = ~0; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (~c) >>> 0; }
function pngChunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0); out.write(type, 4, 'ascii'); data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}
function encodePNG(w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    const row = y * (w * 4 + 1); raw[row] = 0;
    for (let x = 0; x < w; x++) {
      const c = px(x, y);
      const o = row + 1 + x * 4; raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; raw[o + 3] = c[3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), pngChunk('IHDR', ihdr), pngChunk('IDAT', zlib.deflateSync(raw, { level: 6 })), pngChunk('IEND', Buffer.alloc(0))]);
}
const mix = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t), 255];
function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function vgrad(top, bottom) { return (x, y, w, h) => mix(top, bottom, y / h); }
function circle(cx, cy, r, color) { return (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= r ? [...color, 255] : null; }; }
function softCircle(cx, cy, r, color, soft) { return (x, y) => { const d = Math.hypot(x - cx, y - cy); if (d > r + soft) return null; const a = d <= r ? 1 : 1 - (d - r) / soft; return [color[0], color[1], color[2], Math.round(255 * a)]; }; }
function tri(x1, y1, x2, y2, x3, y3, color) { return (x, y) => { const s = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / ((y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3) || 1); const t = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / ((y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3) || 1); const u = 1 - s - t; return (s >= 0 && t >= 0 && u >= 0) ? [...color, 255] : null; }; }
function band(yFn, thickness, color, w) { return (x, y) => { const c = yFn(x, w); return Math.abs(y - c) <= thickness ? [...color, 255] : null; }; }
function stars(seed, n, w, h) { const rnd = mulberry32(seed); const pts = []; for (let i = 0; i < n; i++) pts.push([rnd() * w, rnd() * h * 0.7, rnd()]); return (x, y) => { for (const [px, py, b] of pts) if (Math.abs(x - px) < 1.2 && Math.abs(y - py) < 1.2) return [255, 255, 255, Math.round(120 + b * 135)]; return null; }; }
function layer(...fns) { return (x, y, w, h) => { let c = null; for (let i = fns.length - 1; i >= 0; i--) { const r = fns[i](x, y, w, h); if (r) { c = r; break; } } return c || [0, 0, 0, 255]; }; }

const W = 1024, H = 640;
const SCENES = {
  'Aurora.png': layer(vgrad([8, 10, 40], [40, 20, 80]), stars(7, 160, W, H), band((x, w) => H * 0.42 + Math.sin(x / w * Math.PI * 3) * 30, 26, [40, 220, 140]), band((x, w) => H * 0.50 + Math.sin(x / w * Math.PI * 2 + 1) * 34, 18, [90, 120, 255]), tri(0, H, W * 0.35, H * 0.45, W * 0.7, H, [12, 12, 30]), tri(W * 0.4, H, W * 0.75, H * 0.5, W, H, [8, 8, 22])),
  'Dunes.png': layer(vgrad([255, 180, 90], [220, 90, 60]), softCircle(W * 0.72, H * 0.3, 46, [255, 240, 200], 30), band((x, w) => H * 0.62 + Math.sin(x / w * Math.PI) * 40, 60, [200, 110, 60]), band((x, w) => H * 0.78 + Math.sin(x / w * Math.PI * 2 + 2) * 30, 50, [170, 85, 50])),
  'Ocean.png': layer(vgrad([90, 170, 240], [10, 60, 140]), softCircle(W * 0.3, H * 0.25, 40, [255, 250, 220], 40), band((x, w) => H * 0.55 + Math.sin(x / 60) * 6, 14, [255, 255, 255]), band((x, w) => H * 0.68 + Math.sin(x / 80 + 2) * 8, 16, [200, 235, 255]), band((x, w) => H * 0.82 + Math.sin(x / 100 + 4) * 10, 18, [160, 215, 250])),
  'Forest.png': layer(vgrad([180, 230, 200], [30, 90, 60]), tri(W * 0.2, H * 0.75, W * 0.32, H * 0.25, W * 0.44, H * 0.75, [20, 70, 45]), tri(W * 0.45, H * 0.8, W * 0.6, H * 0.2, W * 0.75, H * 0.8, [16, 60, 40]), tri(W * 0.7, H * 0.75, W * 0.82, H * 0.35, W * 0.94, H * 0.75, [24, 80, 50]), softCircle(W * 0.8, H * 0.18, 50, [255, 255, 230], 60)),
  'Neon City.png': layer(vgrad([10, 8, 30], [40, 10, 60]), stars(3, 60, W, H * 0.4), softCircle(W * 0.5, H * 0.3, 44, [255, 120, 200], 26), band((x) => H * 0.55, 3, [0, 229, 255]), band((x) => H * 0.7, 3, [255, 60, 180]), band((x) => H * 0.85, 3, [0, 229, 255]), tri(0, H, 0, H * 0.6, W * 0.3, H, [5, 4, 18]), tri(W, H, W, H * 0.55, W * 0.7, H, [5, 4, 18])),
  'Blossom.png': layer(vgrad([255, 200, 220], [250, 150, 190]), band((x, w) => H * 0.3 + Math.sin(x / w * Math.PI * 2) * 20, 5, [90, 60, 80]), softCircle(W * 0.25, H * 0.28, 12, [255, 170, 210], 8), softCircle(W * 0.38, H * 0.36, 9, [255, 190, 220], 6), softCircle(W * 0.55, H * 0.25, 11, [255, 160, 200], 7), softCircle(W * 0.7, H * 0.4, 8, [255, 200, 230], 5), softCircle(W * 0.82, H * 0.3, 10, [255, 175, 215], 6), band((x) => H * 0.9, 40, [120, 80, 100]))
};

async function seedHome() {
  const dirs = ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music'].map(d => path.join(HOME, d));
  for (const d of dirs) await fsp.mkdir(d, { recursive: true });
  await fsp.mkdir(TRASH_DIR, { recursive: true });
  const pics = path.join(HOME, 'Pictures');
  let existing = [];
  try { existing = (await fsp.readdir(pics)).filter(f => /\.(png|jpe?g|gif|webp)$/i.test(f)); } catch {}
  if (existing.length < 4) {
    for (const [name, painter] of Object.entries(SCENES)) {
      const target = path.join(pics, name);
      try { await fsp.access(target); continue; } catch {}
      const png = encodePNG(W, H, (x, y) => painter(x, y, W, H));
      await fsp.writeFile(target, png);
      console.log(`[seed] wrote ${target} (${png.length} bytes)`);
    }
  }
  const welcome = path.join(HOME, 'Documents', 'Welcome.txt');
  try { await fsp.access(welcome); } catch {
    await fsp.writeFile(welcome, 'Welcome to OpenOS!\n\nThis file lives in your real home directory and is served by the OpenOS backend.\nTry renaming it, moving it to the Trash, or opening it in TextEdit.\n');
  }
  const deskWelcome = path.join(HOME, 'Desktop', 'Welcome.txt');
  try { await fsp.access(deskWelcome); } catch { await fsp.writeFile(deskWelcome, 'Double-click me to open in TextEdit.\nRight-click for more options.\n'); }
  const todo = path.join(HOME, 'Documents', 'Todo.txt');
  try { await fsp.access(todo); } catch { await fsp.writeFile(todo, '- Try Spotlight (⌘-Space)\n- Resize a window from a corner\n- Change the wallpaper in Settings\n- Move this file to the Trash, then restore it\n'); }
}

// ---- filesystem API ----
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg', '.ico', '.tif', '.tiff', '.heic']);
const TEXT_EXT = new Set(['.txt', '.md', '.markdown', '.json', '.js', '.mjs', '.css', '.html', '.htm', '.csv', '.log', '.py', '.sh', '.bash', '.xml', '.yml', '.yaml', '.toml', '.ini', '.conf', '.env', '.ts', '.jsx', '.tsx', '.c', '.h', '.java', '.rb', '.go', '.rs', '.sql', '.css', '.svg', '.ics', '.m3u']);
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.tif': 'image/tiff', '.tiff': 'image/tiff', '.pdf': 'application/pdf', '.txt': 'text/plain', '.md': 'text/markdown', '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.webm': 'video/webm', '.zip': 'application/zip' };

function kindOf(name, isDir) {
  if (isDir) return 'folder';
  const ext = path.extname(name).toLowerCase();
  if (IMAGE_EXT.has(ext)) return 'image';
  if (TEXT_EXT.has(ext)) return 'text';
  if (ext === '.pdf') return 'pdf';
  if (['.mp3', '.wav', '.m4a', '.flac'].includes(ext)) return 'audio';
  if (['.mp4', '.mov', '.webm', '.mkv'].includes(ext)) return 'video';
  if (['.zip', '.tar', '.gz', '.dmg'].includes(ext)) return 'archive';
  if (['.app', '.exe'].includes(ext)) return 'application';
  return 'file';
}

async function listDir(p) {
  const real = await safePath(p);
  let st;
  try { st = await fsp.stat(real); } catch { throw httpError(404, 'no such file or directory'); }
  if (!st.isDirectory()) throw httpError(400, 'not a directory');
  const dirents = await fsp.readdir(real, { withFileTypes: true });
  const entries = await Promise.all(dirents.slice(0, 5000).map(async d => {
    const full = path.join(real, d.name);
    let size = 0, mtimeMs = 0, isDir = d.isDirectory(), broken = false;
    try { const s = await fsp.stat(full); size = s.size; mtimeMs = s.mtimeMs; isDir = s.isDirectory(); }
    catch { broken = true; }
    return { name: d.name, path: full, isDir, size, mtimeMs, kind: kindOf(d.name, isDir), broken };
  }));
  entries.sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1));
  return { path: real, parent: path.dirname(real), entries, allowedRoots: ALLOWED_ROOTS };
}

const app = express();
app.use(express.json({ limit: '12mb' }));
app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); next(); });

app.get('/api/health', (req, res) => res.json({ ok: true, name: 'OpenOS', time: Date.now() }));
app.get('/api/fs/roots', (req, res) => res.json({ roots: ALLOWED_ROOTS, home: HOME, project: PROJECT, trash: TRASH_DIR }));

app.get('/api/fs/list', async (req, res, next) => {
  try { res.json(await listDir(String(req.query.path || ''))); }
  catch (e) { next(e); }
});

app.get('/api/fs/stat', async (req, res, next) => {
  try {
    const real = await safePath(String(req.query.path || ''));
    const st = await fsp.stat(real).catch(() => { throw httpError(404, 'no such file or directory'); });
    res.json({ path: real, name: path.basename(real), isDir: st.isDirectory(), size: st.size, mtimeMs: st.mtimeMs, kind: kindOf(real, st.isDirectory()) });
  } catch (e) { next(e); }
});

app.get('/api/fs/read', async (req, res, next) => {
  try {
    const real = await safePath(String(req.query.path || ''));
    const st = await fsp.stat(real).catch(() => { throw httpError(404, 'no such file or directory'); });
    if (st.isDirectory()) throw httpError(400, 'is a directory');
    if (st.size > 5 * 1024 * 1024) throw httpError(413, 'file too large to read as text');
    const buf = await fsp.readFile(real);
    if (buf.subarray(0, 8192).includes(0)) throw httpError(415, 'binary file');
    res.json({ path: real, name: path.basename(real), size: st.size, content: buf.toString('utf8') });
  } catch (e) { next(e); }
});

app.get('/api/fs/file', async (req, res, next) => {
  try {
    const real = await safePath(String(req.query.path || ''));
    const st = await fsp.stat(real).catch(() => { throw httpError(404, 'no such file or directory'); });
    if (st.isDirectory()) throw httpError(400, 'is a directory');
    if (st.size > 64 * 1024 * 1024) throw httpError(413, 'file too large');
    const ext = path.extname(real).toLowerCase();
    res.set('Content-Type', MIME[ext] || 'application/octet-stream');
    res.set('Content-Length', String(st.size));
    res.set('Content-Disposition', `inline; filename="${encodeURIComponent(path.basename(real))}"`);
    res.set('Cache-Control', 'no-cache');
    fs.createReadStream(real).pipe(res);
  } catch (e) { next(e); }
});

app.post('/api/fs/write', async (req, res, next) => {
  try {
    const { path: p, content } = req.body || {};
    if (typeof content !== 'string' || content.length > 5 * 1024 * 1024) throw httpError(400, 'invalid content');
    const real = await safePath(p);
    await fsp.mkdir(path.dirname(real), { recursive: true });
    await fsp.writeFile(real, content, 'utf8');
    const st = await fsp.stat(real);
    res.json({ ok: true, path: real, size: st.size });
  } catch (e) { next(e); }
});

app.post('/api/fs/mkdir', async (req, res, next) => {
  try {
    const real = await safePath(req.body?.path);
    await fsp.mkdir(real, { recursive: true });
    res.json({ ok: true, path: real });
  } catch (e) { next(e); }
});

app.post('/api/fs/rename', async (req, res, next) => {
  try {
    const { path: p, newName } = req.body || {};
    if (typeof newName !== 'string' || !newName.trim() || /[\\/\0]/.test(newName)) throw httpError(400, 'invalid name');
    const real = await safePath(p);
    const target = path.join(path.dirname(real), newName.trim());
    const tReal = await safePath(target);
    await fsp.rename(real, tReal);
    res.json({ ok: true, path: tReal, oldPath: real });
  } catch (e) { next(e); }
});

app.post('/api/fs/unlink', async (req, res, next) => {
  try {
    const real = await safePath(req.body?.path);
    await fsp.rm(real, { recursive: !!req.body?.recursive, force: false });
    res.json({ ok: true });
  } catch (e) { if (e.status) next(e); else next(httpError(404, 'no such file or directory')); }
});

app.post('/api/fs/copy', async (req, res, next) => {
  try {
    const src = await safePath(req.body?.path);
    const dest = await safePath(req.body?.dest);
    await fsp.cp(src, dest, { recursive: true });
    res.json({ ok: true, path: dest });
  } catch (e) { next(e); }
});

// ---- trash ----
app.get('/api/fs/trash', (req, res) => res.json({ items: store.trash || [], dir: TRASH_DIR }));

app.post('/api/fs/trash', async (req, res, next) => {
  try {
    const real = await safePath(req.body?.path);
    const st = await fsp.stat(real).catch(() => { throw httpError(404, 'no such file or directory'); });
    await fsp.mkdir(TRASH_DIR, { recursive: true });
    let dest = path.join(TRASH_DIR, `${Date.now()}-${path.basename(real)}`);
    try { await fsp.rename(real, dest); }
    catch (e) {
      if (e.code === 'EXDEV') { await fsp.cp(real, dest, { recursive: true }); await fsp.rm(real, { recursive: true }); }
      else throw e;
    }
    const item = { id: String(Date.now()) + Math.random().toString(36).slice(2, 7), name: path.basename(real), original: real, size: st.size, isDir: st.isDirectory(), trashedAt: Date.now() };
    store.trash = [...(store.trash || []), item];
    scheduleSave();
    res.json({ ok: true, item });
  } catch (e) { next(e); }
});

app.post('/api/fs/trash/restore', async (req, res, next) => {
  try {
    const items = store.trash || [];
    const item = items.find(i => i.id === req.body?.id);
    if (!item) throw httpError(404, 'trash item not found');
    const src = path.join(TRASH_DIR, `${item.trashedAt}-${item.name}`);
    let dest = item.original;
    try { await fsp.access(dest); dest = dest + ' (restored)'; } catch {}
    await fsp.rename(src, dest);
    store.trash = items.filter(i => i.id !== item.id);
    scheduleSave();
    res.json({ ok: true, path: dest });
  } catch (e) { next(e); }
});

app.post('/api/fs/trash/empty', async (req, res, next) => {
  try {
    await fsp.rm(TRASH_DIR, { recursive: true, force: true });
    await fsp.mkdir(TRASH_DIR, { recursive: true });
    store.trash = [];
    scheduleSave();
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// ---- generic server-side store ----
app.get('/api/store/:key', (req, res, next) => {
  const key = req.params.key;
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(key)) return next(httpError(400, 'invalid key'));
  res.json({ key, value: key in store ? store[key] : null });
});

app.post('/api/store/:key', (req, res, next) => {
  const key = req.params.key;
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(key)) return next(httpError(400, 'invalid key'));
  store[key] = req.body?.value !== undefined ? req.body.value : req.body;
  scheduleSave();
  res.json({ ok: true, key });
});

// ---- window layout ----
app.get('/api/layout', (req, res) => res.json(store.layout || { windows: [] }));
app.post('/api/layout', (req, res, next) => {
  const windows = Array.isArray(req.body?.windows) ? req.body.windows : null;
  if (!windows) return next(httpError(400, 'windows must be an array'));
  store.layout = { windows, savedAt: Date.now() };
  scheduleSave();
  res.json({ ok: true, savedAt: store.layout.savedAt });
});

// ---- mock data ----
app.get('/api/mock/:name', (req, res, next) => {
  const name = req.params.name;
  if (!(name in MOCK)) return next(httpError(404, 'unknown mock'));
  res.json(MOCK[name]);
});

// ---- static ----
app.use(express.static(PUBLIC_DIR, { maxAge: 0, etag: false }));
app.get('*', (req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));

// ---- errors: always JSON for /api ----
app.use('/api', (err, req, res, next) => {
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'internal error', status });
});
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.message || 'internal error', status: err.status || 500 });
});

const server = http.createServer(app);

async function main() {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  await loadStore();
  await seedHome();
  server.listen(PORT, HOST, () => {
    console.log(`OpenOS listening on http://${HOST}:${PORT}`);
    console.log(`allow-list roots: ${ALLOWED_ROOTS.join(', ')}`);
  });
}

main().catch(e => { console.error(e); process.exit(1); });
