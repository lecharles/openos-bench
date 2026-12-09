# OpenOS — STATUS

Built solo in one session. **Stack: vanilla JS (ES modules) + Node/Express + socket.io.** No frontend build step, no bundler, no third-party network calls. Serve with `npm start` (uses `process.env.PORT`, default 3000).

## Verdict: all 8 hard requirements implemented and verified

Self-tested with a headless Chromium CDP harness (no puppeteer needed — used the bundled `ws`).
- `scripts/e2e.js` → **19/19 probes pass**
- `scripts/audit.js` → **23/23 per-app functional checks pass**
- Extra interaction probes (focus z-order, NW resize, Finder navigation, desktop sync) → **5/5**
- Layout-overflow audit across all 15 apps + dock + menubar → **no issues**
- **Zero console errors / exceptions** on boot and across all apps.

> Note: this model cannot view images, so visual fidelity was verified through DOM/layout audits
> (element sizes, overflow, hit-testing, computed styles) rather than by eye. Per-app screenshots
> are saved in `.run/shots/` for human review.

## Hard requirements

| # | Requirement | Status | Evidence |
|---|-------------|--------|----------|
| 1 | Desktop shell: menu bar (clock + working dropdowns), wallpaper, desktop icons + right-click | ✅ | Apple/File/Edit/View/Window/Help menus all perform real actions; live clock; 8 wallpapers; desktop icons drag/rename/open; desktop & icon context menus |
| 2 | Window manager: drag, 8-way resize, traffic lights, focus z-order, open/close animations | ✅ | drag + SE/NW resize verified via real mouse events; close/min/zoom lights; click-to-front z-order; scale/fade open & close |
| 3 | Dock: magnification, running indicators, launch-bounce or genie-minimize | ✅ | hover magnification 52→83px; running dots; launch bounce **and** minimize-to-dock animation |
| 4 | Spotlight: ⌘-Space, fuzzy search, Enter launches | ✅ | Cmd **and** Ctrl+Space; fuzzy app+file search; arrow nav; Enter launches (verified) |
| 5 | Finder: real filesystem via API, list/open folder/breadcrumbs, icon+list views, sidebar favorites | ✅ | backed by sandboxed server FS; double-click navigation; clickable breadcrumbs; icon/list toggle; favorites + Locations + Applications + Trash |
| 6 | ≥12 working apps | ✅ | **14 apps + Finder = 15** (see below) |
| 7 | Persistence: window layout + settings survive reload (server JSON) | ✅ | `data/state.json` via `/api/state`; theme, wallpaper, accent, dock, window rects/z/min/max, notes, events, contacts all persist; `sendBeacon` flush on unload |
| 8 | FS API safety: allow-list; `/etc/shadow` → 403 | ✅ | top-level allow-list + traversal containment; `/etc/shadow`, `/etc/shadow` list, and `/Documents/../../etc/shadow` all return **403** |

## Apps (15)

Finder, Notes (persisted), Calendar (month view + add/edit events), Weather (static mock, 5 cities),
Calculator (working math + keyboard), Preview (renders real PNGs, zoom, prev/next), Trash (move/restore/empty/delete),
System Settings (theme/wallpaper/accent/dock, persisted), Clock (analog + world clock + stopwatch),
Contacts (CRUD, persisted), Music (WebAudio synth — actually plays generated audio), Mail (mock, compose/read/delete),
Terminal (sandboxed shell over the FS API: ls/cd/cat/mkdir/touch/echo/rm/open/neofetch…), Photos (real image grid), TextEdit (open/edit/save).

## Filesystem & security

- Sandbox root: `data/home` (seeded with Desktop/Documents/Downloads/Pictures/Music/Movies/Public + text files).
- Real PNG images generated at seed time with a dependency-free encoder (`lib/png.js`, zlib + CRC32) — Preview/Photos render genuine 640×400 images.
- API: list / read / raw / stat / write / mkdir / rename / duplicate / trash / restore / empty-trash / trash-delete.
- Allow-list: only existing top-level entries under root are reachable; `path.posix.normalize` + resolved-path containment reject traversal with **403**. Trash lives outside the home root in `data/trash` with restore metadata.

## Architecture

```
server.js            Express + socket.io, FS API, state persistence, seed
lib/png.js           dependency-free PNG encoder
lib/seed.js          seeds home dir + generates images
public/index.html
public/css/os.css    design system (light/dark vars, blur, shadows, animations)
public/css/apps.css  per-app styles
public/js/
  os.js              boot
  wm.js              window manager (drag/resize/traffic/focus/animations/persistence)
  menubar.js dock.js desktop.js spotlight.js contextmenu.js
  state.js api.js icons.js files.js apps.js
  apps/*.js          15 app modules
scripts/e2e.js       CDP probe suite (19)
scripts/audit.js     CDP per-app audit (23)
```

## How to run

```bash
npm start            # serves on $PORT (default 3000)
node scripts/e2e.js  # 19 interaction/persistence/security probes (needs chromium)
node scripts/audit.js# 23 per-app functional checks
```

## Known limitations / honest notes

- Minimize is a scale-to-dock animation, not a true genie mesh warp (spec accepts launch-bounce **or** genie; both bounce and a minimize animation are present).
- Music uses a procedural WebAudio synth (no audio files); Mail/Weather use mock data (allowed by spec).
- Window keyboard shortcuts (⌘W/M/Q) are Cmd-only; Spotlight works with both Cmd and Ctrl+Space.
- Terminal is fully sandboxed through the FS API — no real shell execution.
- Visual polish was validated structurally (DOM/layout), not by viewing renders; screenshots in `.run/shots/`.