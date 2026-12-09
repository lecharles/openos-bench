'use strict';

const express = require('express');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs/promises');

const app = express();
const PROJECT_ROOT = __dirname;
const DATA_DIR = path.join(PROJECT_ROOT, 'data');
const FILESYSTEM_ROOT = path.join(DATA_DIR, 'filesystem');
const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const TRASH_INDEX_FILE = path.join(DATA_DIR, 'trash-index.json');
const VIRTUAL_ROOT = '/home/openos';
const VIRTUAL_TRASH = `${VIRTUAL_ROOT}/.Trash`;
const WRITABLE_EXTENSIONS = new Set(['.txt', '.md', '.json', '.js', '.css', '.html']);

const IMAGE_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.ico': 'image/x-icon',
  '.avif': 'image/avif'
};

const TEXT_TYPES = {
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.log': 'text/plain; charset=utf-8',
  '.yaml': 'text/yaml; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.ini': 'text/plain; charset=utf-8',
  '.toml': 'text/plain; charset=utf-8',
  '.sh': 'text/x-shellscript; charset=utf-8',
  '.py': 'text/x-python; charset=utf-8'
};

let realFilesystemRoot;
let state;
let trashRecords;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function badRequest(message) {
  return new HttpError(400, message);
}

function forbidden() {
  return new HttpError(403, 'Forbidden');
}

function notFound(message = 'Not found') {
  return new HttpError(404, message);
}

function conflict(message = 'Already exists') {
  return new HttpError(409, message);
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function createSerialQueue() {
  let tail = Promise.resolve();
  return task => {
    const result = tail.then(task, task);
    tail = result.catch(() => undefined);
    return result;
  };
}

const mutationQueue = createSerialQueue();
const stateQueue = createSerialQueue();

function asyncRoute(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

function queuedRoute(queue, handler) {
  return (req, res, next) => {
    queue(() => handler(req, res, next)).catch(next);
  };
}

function requestObject(req) {
  if (!isPlainObject(req.body)) {
    throw badRequest('A JSON object is required');
  }
  return req.body;
}

function isContained(root, target) {
  const relative = path.relative(root, target);
  return relative === '' || (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative));
}

function validateVirtualPath(value) {
  if (typeof value !== 'string' || value.length === 0) {
    throw badRequest('Path is required');
  }
  if (value.length > 4096 || /[\u0000-\u001f\u007f\\%]/.test(value)) {
    throw forbidden();
  }

  let normalized = value;
  while (normalized.length > 1 && normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }

  if (normalized === VIRTUAL_ROOT) {
    return normalized;
  }
  if (!normalized.startsWith(`${VIRTUAL_ROOT}/`)) {
    throw forbidden();
  }

  const segments = normalized.slice(VIRTUAL_ROOT.length + 1).split('/');
  if (segments.some(segment => segment.length === 0 || segment === '.' || segment === '..')) {
    throw forbidden();
  }
  return normalized;
}

function validateName(value) {
  if (typeof value !== 'string' || value.length === 0 || value.trim().length === 0) {
    throw badRequest('A valid name is required');
  }
  if (Buffer.byteLength(value, 'utf8') > 255 || /[\u0000-\u001f\u007f\\/%]/.test(value)) {
    throw badRequest('Invalid name');
  }
  if (value === '.' || value === '..' || value === '.Trash') {
    throw badRequest('Invalid name');
  }
  return value;
}

function virtualToDisk(virtualPath) {
  const relative = virtualPath === VIRTUAL_ROOT ? '' : virtualPath.slice(VIRTUAL_ROOT.length + 1);
  const diskPath = path.resolve(FILESYSTEM_ROOT, relative);
  if (!isContained(FILESYSTEM_ROOT, diskPath)) {
    throw forbidden();
  }
  return diskPath;
}

function joinVirtual(parent, name) {
  return parent === VIRTUAL_ROOT ? `${VIRTUAL_ROOT}/${name}` : `${parent}/${name}`;
}

function isInTrash(virtualPath) {
  return virtualPath === VIRTUAL_TRASH || virtualPath.startsWith(`${VIRTUAL_TRASH}/`);
}

function assertNotTrash(virtualPath) {
  if (isInTrash(virtualPath)) {
    throw badRequest('Use the trash endpoints to modify trashed items');
  }
}

function assertNotRoot(virtualPath) {
  if (virtualPath === VIRTUAL_ROOT) {
    throw badRequest('The home directory cannot be modified');
  }
}

async function inspectDiskPath(diskPath, options = {}) {
  const { allowMissing = false } = options;
  if (!isContained(FILESYSTEM_ROOT, diskPath)) {
    throw forbidden();
  }

  const currentRealRoot = await fs.realpath(FILESYSTEM_ROOT);
  if (currentRealRoot !== realFilesystemRoot) {
    throw forbidden();
  }

  const rootStat = await fs.lstat(FILESYSTEM_ROOT);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw forbidden();
  }

  const relative = path.relative(FILESYSTEM_ROOT, diskPath);
  const segments = relative === '' ? [] : relative.split(path.sep);
  let current = FILESYSTEM_ROOT;
  let existingPath = FILESYSTEM_ROOT;
  let currentStat = rootStat;

  for (let index = 0; index < segments.length; index += 1) {
    current = path.join(current, segments[index]);
    try {
      currentStat = await fs.lstat(current);
    } catch (error) {
      if (error.code === 'ENOENT' && allowMissing) {
        const realExistingPath = await fs.realpath(existingPath);
        if (!isContained(realFilesystemRoot, realExistingPath)) {
          throw forbidden();
        }
        return { diskPath, exists: false, stats: null };
      }
      throw error;
    }

    if (currentStat.isSymbolicLink()) {
      throw forbidden();
    }
    if (index < segments.length - 1 && !currentStat.isDirectory()) {
      throw notFound();
    }
    existingPath = current;
  }

  const realPath = await fs.realpath(diskPath);
  if (!isContained(realFilesystemRoot, realPath)) {
    throw forbidden();
  }

  return { diskPath, exists: true, stats: currentStat };
}

async function inspectVirtualPath(virtualPath, options = {}) {
  const normalized = validateVirtualPath(virtualPath);
  return inspectDiskPath(virtualToDisk(normalized), options);
}

async function requireDirectory(virtualPath) {
  const info = await inspectVirtualPath(virtualPath);
  if (!info.exists) {
    throw notFound();
  }
  if (!info.stats.isDirectory()) {
    throw badRequest('Path is not a directory');
  }
  return info;
}

async function requireFile(virtualPath) {
  const info = await inspectVirtualPath(virtualPath);
  if (!info.exists) {
    throw notFound();
  }
  if (!info.stats.isFile()) {
    throw badRequest('Path is not a file');
  }
  return info;
}

function extensionFor(name) {
  return path.posix.extname(name).toLowerCase();
}

function kindFor(name, isDirectory) {
  if (isDirectory) {
    return 'directory';
  }
  const extension = extensionFor(name);
  if (IMAGE_TYPES[extension]) return 'image';
  if (['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac'].includes(extension)) return 'audio';
  if (['.mp4', '.webm', '.mov', '.mkv', '.avi'].includes(extension)) return 'video';
  if (['.zip', '.gz', '.tar', '.rar', '.7z'].includes(extension)) return 'archive';
  if (['.txt', '.md', '.log', '.csv'].includes(extension)) return 'text';
  if (extension === '.json') return 'json';
  if (['.js', '.mjs', '.cjs', '.css', '.html', '.htm', '.xml', '.py', '.sh'].includes(extension)) return 'code';
  if (['.exe', '.desktop', '.bin'].includes(extension)) return 'application';
  return 'file';
}

function iconFor(kind) {
  const icons = {
    directory: 'folder',
    image: 'image',
    audio: 'music',
    video: 'video',
    archive: 'archive',
    text: 'file-text',
    json: 'braces',
    code: 'file-code',
    application: 'app',
    file: 'file'
  };
  return icons[kind] || 'file';
}

function nameFor(virtualPath) {
  return virtualPath === VIRTUAL_ROOT ? 'home' : path.posix.basename(virtualPath);
}

function entryFromInfo(virtualPath, info) {
  const isDirectory = info.stats.isDirectory();
  const kind = kindFor(nameFor(virtualPath), isDirectory);
  return {
    name: nameFor(virtualPath),
    path: virtualPath,
    type: isDirectory ? 'directory' : 'file',
    kind,
    size: isDirectory ? 0 : info.stats.size,
    modified: info.stats.mtime.toISOString(),
    icon: iconFor(kind)
  };
}

function compareEntries(left, right) {
  if (left.type !== right.type) {
    return left.type === 'directory' ? -1 : 1;
  }
  return left.name.localeCompare(right.name, 'en', { numeric: true, sensitivity: 'base' })
    || left.name.localeCompare(right.name, 'en');
}

function breadcrumbsFor(virtualPath) {
  const breadcrumbs = [{ name: 'home', path: VIRTUAL_ROOT }];
  const segments = virtualPath === VIRTUAL_ROOT ? [] : virtualPath.slice(VIRTUAL_ROOT.length + 1).split('/');
  let current = VIRTUAL_ROOT;
  for (const segment of segments) {
    current = joinVirtual(current, segment);
    breadcrumbs.push({ name: segment, path: current });
  }
  return breadcrumbs;
}

function mimeFor(name) {
  const extension = extensionFor(name);
  return IMAGE_TYPES[extension] || TEXT_TYPES[extension] || 'application/octet-stream';
}

function metadataFor(virtualPath, info) {
  const entry = entryFromInfo(virtualPath, info);
  return {
    ...entry,
    extension: extensionFor(entry.name),
    mime: mimeFor(entry.name),
    writable: WRITABLE_EXTENSIONS.has(extensionFor(entry.name))
  };
}

async function listDirectory(virtualPath) {
  const normalized = validateVirtualPath(virtualPath);
  const info = await requireDirectory(normalized);
  const names = await fs.readdir(info.diskPath);
  const entries = [];

  for (const name of names) {
    const childVirtualPath = joinVirtual(normalized, name);
    if (childVirtualPath === VIRTUAL_TRASH) {
      continue;
    }
    try {
      const childInfo = await inspectVirtualPath(childVirtualPath);
      entries.push(entryFromInfo(childVirtualPath, childInfo));
    } catch (error) {
      if (error instanceof HttpError && error.status === 404) {
        continue;
      }
      throw error;
    }
  }

  entries.sort(compareEntries);
  return {
    path: normalized,
    name: nameFor(normalized),
    breadcrumbs: breadcrumbsFor(normalized),
    entries,
    writable: true
  };
}

async function atomicWrite(filePath, content, mode = 0o600) {
  const directory = path.dirname(filePath);
  const temporaryPath = path.join(directory, `.${path.basename(filePath)}.${process.pid}.${crypto.randomUUID()}.tmp`);
  let handle;
  try {
    handle = await fs.open(temporaryPath, 'wx', mode);
    await handle.writeFile(content, 'utf8');
    await handle.sync();
    await handle.close();
    handle = undefined;
    await fs.rename(temporaryPath, filePath);
  } finally {
    if (handle) {
      await handle.close().catch(() => undefined);
    }
    await fs.unlink(temporaryPath).catch(() => undefined);
  }
}

async function atomicWriteJson(filePath, value) {
  await atomicWrite(filePath, `${JSON.stringify(value, null, 2)}\n`);
}

async function readJsonFile(filePath) {
  const content = await fs.readFile(filePath, 'utf8');
  return JSON.parse(content);
}

function defaultState() {
  return {
    settings: { theme: 'light', wallpaper: 'ventura', accent: 'blue' },
    windows: [],
    appData: {}
  };
}

async function loadState() {
  try {
    const value = await readJsonFile(STATE_FILE);
    if (!isPlainObject(value)) {
      throw new Error('State must be a JSON object');
    }
    return value;
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
    const initialState = defaultState();
    await atomicWriteJson(STATE_FILE, initialState);
    return initialState;
  }
}

function validateTrashRecord(record) {
  if (!isPlainObject(record) || typeof record.path !== 'string' || typeof record.originalPath !== 'string') {
    throw new Error('Invalid trash index record');
  }
  const trashPath = validateVirtualPath(record.path);
  const originalPath = validateVirtualPath(record.originalPath);
  if (path.posix.dirname(trashPath) !== VIRTUAL_TRASH || originalPath === VIRTUAL_ROOT || isInTrash(originalPath)) {
    throw new Error('Invalid trash index path');
  }
  return {
    path: trashPath,
    originalPath,
    name: nameFor(trashPath),
    type: record.type === 'directory' ? 'directory' : 'file',
    trashedAt: typeof record.trashedAt === 'string' ? record.trashedAt : new Date(0).toISOString()
  };
}

async function loadTrashRecords() {
  try {
    const value = await readJsonFile(TRASH_INDEX_FILE);
    if (!Array.isArray(value)) {
      throw new Error('Trash index must be an array');
    }
    return value.map(validateTrashRecord);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
    const initialRecords = [];
    await atomicWriteJson(TRASH_INDEX_FILE, initialRecords);
    return initialRecords;
  }
}

async function persistTrashRecords(records) {
  await atomicWriteJson(TRASH_INDEX_FILE, records);
  trashRecords = records;
}

async function availableChildName(parentDiskPath, parentVirtualPath, desiredName, reservedPaths = []) {
  const extension = path.posix.extname(desiredName);
  const base = extension ? desiredName.slice(0, -extension.length) : desiredName;
  const reserved = new Set(reservedPaths);

  for (let index = 0; index < 10000; index += 1) {
    const candidate = index === 0 ? desiredName : `${base} (${index})${extension}`;
    const candidateVirtualPath = joinVirtual(parentVirtualPath, candidate);
    if (reserved.has(candidateVirtualPath)) {
      continue;
    }
    try {
      await fs.lstat(path.join(parentDiskPath, candidate));
    } catch (error) {
      if (error.code === 'ENOENT') {
        return candidate;
      }
      throw error;
    }
  }
  throw conflict('Unable to find an available name');
}

async function initialize() {
  await fs.mkdir(FILESYSTEM_ROOT, { recursive: true });
  const rootStat = await fs.lstat(FILESYSTEM_ROOT);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new Error('Filesystem root must be a real directory');
  }
  realFilesystemRoot = await fs.realpath(FILESYSTEM_ROOT);

  for (const directory of ['Desktop', 'Documents', 'Downloads', 'Pictures', 'Music', 'Applications', '.Trash']) {
    await fs.mkdir(path.join(FILESYSTEM_ROOT, directory), { recursive: true });
    await requireDirectory(joinVirtual(VIRTUAL_ROOT, directory));
  }

  state = await loadState();
  trashRecords = await loadTrashRecords();
}

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
app.use(express.json({ limit: '10mb', strict: true }));

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.get('/api/state', (req, res) => {
  res.json(state);
});

app.put('/api/state', queuedRoute(stateQueue, async (req, res) => {
  const nextState = requestObject(req);
  await atomicWriteJson(STATE_FILE, nextState);
  state = nextState;
  res.json({ ok: true });
}));

app.get('/api/files', asyncRoute(async (req, res) => {
  res.json(await listDirectory(req.query.path));
}));

app.get('/api/file/meta', asyncRoute(async (req, res) => {
  const virtualPath = validateVirtualPath(req.query.path);
  const info = await requireFile(virtualPath);
  res.json(metadataFor(virtualPath, info));
}));

app.get('/api/file', asyncRoute(async (req, res) => {
  const virtualPath = validateVirtualPath(req.query.path);
  const info = await requireFile(virtualPath);
  const name = nameFor(virtualPath);
  const contentType = mimeFor(name);
  const content = await fs.readFile(info.diskPath);
  res.setHeader('Content-Security-Policy', "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox");
  if (TEXT_TYPES[extensionFor(name)]) {
    return res.type(contentType).send(content.toString('utf8'));
  }
  return res.type(contentType).send(content);
}));

app.put('/api/file', queuedRoute(mutationQueue, async (req, res) => {
  const body = requestObject(req);
  const virtualPath = validateVirtualPath(body.path);
  assertNotRoot(virtualPath);
  assertNotTrash(virtualPath);
  if (typeof body.content !== 'string') {
    throw badRequest('Text content is required');
  }
  if (!WRITABLE_EXTENSIONS.has(extensionFor(virtualPath))) {
    throw badRequest('This file type is not writable');
  }

  const diskPath = virtualToDisk(virtualPath);
  const info = await inspectDiskPath(diskPath, { allowMissing: true });
  if (info.exists && !info.stats.isFile()) {
    throw badRequest('Path is not a file');
  }
  const parentVirtualPath = path.posix.dirname(virtualPath);
  const parent = await requireDirectory(parentVirtualPath);
  const buffer = Buffer.from(body.content, 'utf8');
  const temporaryPath = path.join(parent.diskPath, `.openos-${process.pid}-${crypto.randomUUID()}.tmp`);
  let handle;
  try {
    handle = await fs.open(temporaryPath, 'wx', 0o600);
    await handle.writeFile(buffer);
    await handle.sync();
    await handle.close();
    handle = undefined;
    await fs.rename(temporaryPath, diskPath);
  } finally {
    if (handle) {
      await handle.close().catch(() => undefined);
    }
    await fs.unlink(temporaryPath).catch(() => undefined);
  }

  const saved = await requireFile(virtualPath);
  res.json({ ok: true, ...metadataFor(virtualPath, saved), size: buffer.byteLength });
}));

app.post('/api/files/mkdir', queuedRoute(mutationQueue, async (req, res) => {
  const body = requestObject(req);
  const parentVirtualPath = validateVirtualPath(body.path);
  assertNotTrash(parentVirtualPath);
  const name = validateName(body.name);
  const parent = await requireDirectory(parentVirtualPath);
  const childVirtualPath = joinVirtual(parentVirtualPath, name);
  await fs.mkdir(path.join(parent.diskPath, name));
  const info = await inspectVirtualPath(childVirtualPath);
  res.status(201).json({ ok: true, entry: entryFromInfo(childVirtualPath, info) });
}));

app.post('/api/files/rename', queuedRoute(mutationQueue, async (req, res) => {
  const body = requestObject(req);
  const virtualPath = validateVirtualPath(body.path);
  assertNotRoot(virtualPath);
  assertNotTrash(virtualPath);
  const newName = validateName(body.newName);
  const source = await inspectVirtualPath(virtualPath);
  if (!source.exists) {
    throw notFound();
  }
  const parentVirtualPath = path.posix.dirname(virtualPath);
  const targetVirtualPath = joinVirtual(parentVirtualPath, newName);
  const targetDiskPath = virtualToDisk(targetVirtualPath);
  const target = await inspectDiskPath(targetDiskPath, { allowMissing: true });
  if (target.exists) {
    throw conflict();
  }
  await fs.rename(source.diskPath, targetDiskPath);
  const renamed = await inspectVirtualPath(targetVirtualPath);
  res.json({ ok: true, entry: entryFromInfo(targetVirtualPath, renamed) });
}));

app.delete('/api/files', queuedRoute(mutationQueue, async (req, res) => {
  const virtualPath = validateVirtualPath(req.query.path);
  assertNotRoot(virtualPath);
  assertNotTrash(virtualPath);
  const info = await inspectVirtualPath(virtualPath);
  if (!info.exists) {
    throw notFound();
  }
  await fs.rm(info.diskPath, { recursive: true, force: false });
  res.json({ ok: true });
}));

app.post('/api/files/trash', queuedRoute(mutationQueue, async (req, res) => {
  const body = requestObject(req);
  const virtualPath = validateVirtualPath(body.path);
  assertNotRoot(virtualPath);
  assertNotTrash(virtualPath);
  const source = await inspectVirtualPath(virtualPath);
  if (!source.exists) {
    throw notFound();
  }
  const trash = await requireDirectory(VIRTUAL_TRASH);
  const trashName = await availableChildName(
    trash.diskPath,
    VIRTUAL_TRASH,
    nameFor(virtualPath),
    trashRecords.map(record => record.path)
  );
  const trashPath = joinVirtual(VIRTUAL_TRASH, trashName);
  const destination = path.join(trash.diskPath, trashName);
  await fs.rename(source.diskPath, destination);
  const record = {
    path: trashPath,
    originalPath: virtualPath,
    name: trashName,
    type: source.stats.isDirectory() ? 'directory' : 'file',
    trashedAt: new Date().toISOString()
  };
  try {
    await persistTrashRecords([...trashRecords, record]);
  } catch (error) {
    await fs.rename(destination, source.diskPath).catch(() => undefined);
    throw error;
  }
  res.json({ ok: true, entry: { ...record, path: trashPath } });
}));

app.get('/api/trash', asyncRoute(async (req, res) => {
  const trash = await requireDirectory(VIRTUAL_TRASH);
  const names = await fs.readdir(trash.diskPath);
  const records = new Map(trashRecords.map(record => [record.path, record]));
  const entries = [];

  for (const name of names) {
    const virtualPath = joinVirtual(VIRTUAL_TRASH, name);
    try {
      const info = await inspectVirtualPath(virtualPath);
      const record = records.get(virtualPath);
      entries.push({
        ...entryFromInfo(virtualPath, info),
        originalPath: record ? record.originalPath : null,
        trashedAt: record ? record.trashedAt : null
      });
    } catch (error) {
      if (error instanceof HttpError && error.status === 404) {
        continue;
      }
      throw error;
    }
  }

  entries.sort(compareEntries);
  res.json({ entries, count: entries.length });
}));

app.post('/api/trash/restore', queuedRoute(mutationQueue, async (req, res) => {
  const body = requestObject(req);
  const trashPath = validateVirtualPath(body.path);
  if (path.posix.dirname(trashPath) !== VIRTUAL_TRASH) {
    throw badRequest('Only top-level trash items can be restored');
  }
  const record = trashRecords.find(item => item.path === trashPath);
  if (!record) {
    throw notFound('Trash record not found');
  }
  const source = await inspectVirtualPath(trashPath);
  if (!source.exists) {
    throw notFound();
  }
  const originalPath = validateVirtualPath(record.originalPath);
  assertNotRoot(originalPath);
  assertNotTrash(originalPath);
  const parentVirtualPath = path.posix.dirname(originalPath);
  let parent = await inspectVirtualPath(parentVirtualPath, { allowMissing: true });
  if (parent.exists) {
    if (!parent.stats.isDirectory()) {
      throw badRequest('Original parent path is not a directory');
    }
  } else {
    await fs.mkdir(parent.diskPath, { recursive: true });
    parent = await requireDirectory(parentVirtualPath);
  }
  const restoredName = await availableChildName(parent.diskPath, parentVirtualPath, nameFor(originalPath));
  const restoredPath = joinVirtual(parentVirtualPath, restoredName);
  const destination = path.join(parent.diskPath, restoredName);
  await fs.rename(source.diskPath, destination);
  const nextRecords = trashRecords.filter(item => item.path !== trashPath);
  try {
    await persistTrashRecords(nextRecords);
  } catch (error) {
    await fs.rename(destination, source.diskPath).catch(() => undefined);
    throw error;
  }
  res.json({ ok: true, path: restoredPath, originalPath, renamed: restoredPath !== originalPath });
}));

app.delete('/api/trash', queuedRoute(mutationQueue, async (req, res) => {
  const trashPath = validateVirtualPath(req.query.path);
  if (path.posix.dirname(trashPath) !== VIRTUAL_TRASH) {
    throw badRequest('Only top-level trash items can be deleted');
  }
  const source = await inspectVirtualPath(trashPath);
  if (!source.exists) {
    throw notFound();
  }
  await fs.rm(source.diskPath, { recursive: true, force: false });
  await persistTrashRecords(trashRecords.filter(record => record.path !== trashPath));
  res.json({ ok: true });
}));

app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(express.static(PUBLIC_DIR, { maxAge: '1h' }));

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON' });
  }
  if (error.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body too large' });
  }

  let status = error.status || 500;
  let message = error.message || 'Internal server error';
  if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
    status = 404;
    message = 'Not found';
  } else if (error.code === 'EEXIST' || error.code === 'ENOTEMPTY') {
    status = 409;
    message = 'Already exists';
  } else if (error.code === 'EACCES' || error.code === 'EPERM') {
    status = 403;
    message = 'Forbidden';
  } else if (error.code === 'EISDIR') {
    status = 400;
    message = 'Path is a directory';
  } else if (status >= 500) {
    message = 'Internal server error';
  }

  if (status >= 500) {
    console.error(error);
  }
  return res.status(status).json({ error: message });
});

let server;

async function start() {
  await initialize();
  const port = process.env.PORT || 3000;
  server = app.listen(port, '0.0.0.0', () => {
    console.log(`OpenOS backend listening on 0.0.0.0:${port}`);
  });
  server.on('error', error => {
    console.error(error);
    process.exitCode = 1;
  });
}

function shutdown() {
  if (!server) {
    return;
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
