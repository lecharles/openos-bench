const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Security: Allow-list for filesystem access
const ALLOWED_PATHS = [
  path.resolve(__dirname, 'public'),
  path.resolve(__dirname, 'data'),
  process.cwd()
];

function isPathAllowed(targetPath) {
  const resolvedPath = path.resolve(targetPath);
  return ALLOWED_PATHS.some(allowed => resolvedPath.startsWith(allowed));
}

app.use(express.json());
app.use(express.static('public'));

// Filesystem API
app.get('/api/fs', (req, res) => {
  const targetPath = path.resolve(req.query.path || '.');
  
  if (!isPathAllowed(targetPath)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  try {
    const files = fs.readdirSync(targetPath, { withFileTypes: true });
    const result = files.map(f => ({
      name: f.name,
      isDirectory: f.isDirectory(),
      extension: path.extname(f.name)
    }));
    res.json({ path: targetPath, files: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/fs/read', (req, res) => {
  const targetPath = path.resolve(req.query.path);
  if (!isPathAllowed(targetPath)) return res.status(403).json({ error: 'Forbidden' });

  fs.readFile(targetPath, (err, data) => {
    if (err) return res.status(500).json({ error: err.message });
    res.send(data);
  });
});

// Persistence logic
let systemState = {
  settings: { wallpaper: 'default.jpg', theme: 'light' },
  windows: []
};

// Load state
const STATE_FILE = path.join(__dirname, 'data', 'state.json');
if (fs.existsSync(STATE_FILE)) {
  try {
    systemState = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  } catch (e) {
    console.error("Failed to load state", e);
  }
}

const saveState = () => {
  fs.writeFileSync(STATE_FILE, JSON.stringify(systemState, null, 2));
};

io.on('connection', (socket) => {
  socket.emit('init-state', systemState);

  socket.on('update-state', (newState) => {
    systemState = { ...systemState, ...newState };
    saveState();
  });
});

server.listen(PORT, () => {
  console.log(`OpenOS running on http://localhost:${PORT}`);
});
