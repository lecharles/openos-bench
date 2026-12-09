# OpenOS — Status

A macOS-class desktop environment that runs in a browser, served by a small
Node/Express + Socket.IO backend.

**Run it:** `npm start` (serves on `$PORT`, default 3000). The sandbox
filesystem is generated automatically on first boot — no other command needed.

---

## 1. Required outcomes — verified

| # | Requirement | Status | Evidence |
|---|---|---|---|
| 1 | Desktop shell: menu bar (clock, working dropdowns), wallpaper, desktop icons with right-click menu | **PASS** | `tests/e2e.py` §2; `tests/layout-audit.py` |
| 2 | Window manager: drag, 8-way resize, traffic lights, focus z-order, open/close animations | **PASS** | `tests/e2e.py` §2 (drag, resize, 8 handles, close/minimise/maximise, single-focus) |
| 3 | Dock: magnification on hover, running indicators, launch bounce + genie minimise | **PASS** | `tests/e2e.py` §2 (magnify transform, `.running` indicator, `bouncing` class) |
| 4 | Spotlight: ⌘-Space overlay, fuzzy app search, Enter launches | **PASS** | `tests/e2e.py` §2 (open, fuzzy match, arrow nav, Enter launches, Esc closes, file search) |
| 5 | Finder: real filesystem via backend API, list + icon views, sidebar, breadcrumbs | **PASS** | `tests/e2e.py` §4 (8+ real entries, breadcrumbs, list rows, double-click opens) |
| 6 | ≥ 12 working apps | **PASS** — 18 registered, 14 in the required menu all render content | `tests/e2e.py` §3 |
| 7 | Persistence: window layout + settings survive reload (server-side JSON) | **PASS** | `tests/e2e.py` §6 (theme + layout + Notes restored after reload) |
| 8 | Filesystem API safety: allow-list, `/etc/shadow` → 403 | **PASS** | `tests/e2e.py` §1 (5 separate probes all 403) |

## 2. Applications (18 registered)

Required menu — all 14 implemented and rendering:

| App | What works |
|---|---|
| **Notes** | Server-persisted notes, sidebar with previews + relative timestamps, title + body editors, new/duplicate/delete, autosave |
| **Calendar** | Month grid (6 weeks), event chips, day/week/month/year views, mini-month sidebar, category colours, create/delete events, upcoming list |
| **Weather** | Current conditions, 24-hour strip, 7-day forecast with temperature bars, feels-like/humidity/wind/UV tiles, 6 cities |
| **Calculator** | Full keypad, `+ − × ÷`, `AC ± %`, running expression line, live digit-width shrink, error handling |
| **Preview** | Renders **real raster PNGs** from the sandbox, text/markdown with monospace, zoom 25–600 %, prev/next through a folder |
| **Trash** | Lists trashed items with original location, "Put Back" (restores to original path), delete-forever, empty trash, dock badge count |
| **Settings** | Light/Dark appearance picker with previews, wallpaper gallery (3 built-in + all Pictures), dock position/size/magnification/auto-hide, reduce-transparency, reset, About, shortcut list |
| **Clock** | Analogue face with live hands, world clock (7 zones), timer with start/pause/reset, stopwatch with laps |
| **Contacts** | Grouped list with coloured avatars, detail pane, add/edit/delete forms, server-persisted |
| **Music** | Album header, track list with generated art, play/pause, prev/next, shuffle, repeat, progress bar |
| **Mail** | Inbox with unread dots, sender/subject/preview, message reader, compose (adds a sent item), mark read/unread, delete |
| **Terminal** | Sandboxed shell: `help ls cd pwd cat head echo mkdir touch write rm mv cp open find grep wc du df ps history env export theme` + tab-completion, history, quoted paths, `permission denied` on out-of-sandbox paths |
| **Photos** | Album grid of **real generated PNGs** from the sandbox, click → Preview, "Set as Wallpaper" |
| **TextEdit** | Plain-text editor, mono/large/system fonts, bold, word/char/line counters, autosave, opens `.txt` from Finder |

Bonus apps: **Safari** (offline help pages — no network), **Launchpad** (all apps),
**Activity Monitor** (running windows + memory).

## 3. Test results

Three suites, all green (run against a freshly-bootstrapped instance):

```
tests/e2e.py              89 passed, 0 failed   (functional E2E + security probes)
tests/layout-audit.py      0 problems           (geometry / overflow / broken images / z-order)
tests/fidelity-audit.py    0 failures           (glass, shadows, traffic lights, type scale, animations)
```

### Security probes (all 403)

| Request | Result |
|---|---|
| `GET /api/fs/list?path=/etc/shadow` | 403 |
| `GET /api/fs/read?path=/etc/shadow` | 403 |
| `GET /api/fs/stat?path=/etc/shadow` | 403 |
| `GET /api/fs/raw?path=/etc/shadow` | 403 |
| `POST /api/fs/write {"path":"/etc/evil"}` | 403 |
| `GET /api/fs/list?path=/etc` | 403 |
| `GET /api/fs/list?path=/etc/passwd` | 403 |
| `GET /api/fs/list?path=/root` | 403 |

Allow-list roots: the sandbox plus `/home`, `/tmp`, `/var/tmp`, `/usr/share`,
`/usr/local/share`, `/opt`, `/srv`. Only the sandbox is writable. Paths are
resolved through `realpath` so symlinks cannot escape.

### Interaction probes covered

Drag window · resize from 8 handles · traffic-light close · minimise +
restore · maximise/unmaximise · z-order with exactly one focused window ·
dock magnification · dock running indicator · dock launch bounce · dock click
launches · Spotlight open/fuzzy-match/arrow-nav/Enter-launch/Esc · file
search in Spotlight · desktop icon context menu → Move to Trash · trash
restore round-trip (file content verified on disk) · desktop icon rename
(verified on disk) · theme switch persists server-side and across reload ·
window layout restored after reload · Notes content persists server-side ·
Terminal blocks `/etc/shadow` · Terminal lists real files · Calendar grid +
events · Photos thumbnails load real images · Preview renders a real PNG ·
Music playback starts · Contacts detail · Mail detail · desktop right-click
context menu · no JS runtime errors.

## 4. Architecture

```
server.js              Express + Socket.IO API, path allow-list, state store, trash index
scripts/seed.js        Generates the sandbox: text files + real PNG images (zlib/PNG encoder)
public/
  index.html
  css/  base.css (tokens, light/dark) · desktop.css · window.css · dock.css · apps.css
  js/   util.js (fuzzy match) · api.js · state.js · system.js · menubar.js · wm.js
        dock.js · spotlight.js · contextmenu.js · desktop.js · boot.js
        apps/  registry + 18 app modules
data/state.json        Server-side persisted state (settings, window layout, app data)
sandbox/Users/openos/  The user's home: Desktop, Documents, Downloads, Pictures, Music, Movies
```

**Stack:** vanilla JS, no bundler, no build step. Dependencies are `express`
and `socket.io` only. Socket.IO is used for live cross-client sync of state,
trash and filesystem changes; the app degrades gracefully without it.

**Persistence model:** every mutation writes to `data/state.json` on the
server (debounced 350 ms). `localStorage` is only a boot-time cache; the
server is the source of truth, so a reload — or a different browser — gets
the same settings and window layout.

## 5. Known limitations

- Weather, Mail, Contacts and Music use **static mock data** — deliberately, per
  the "no network calls" constraint. Weather has 6 cities with static forecasts.
- Mail does not actually send; composing adds a message to the local inbox.
- Terminal is a small command interpreter, not a real shell. It has no pipes,
  redirection or globbing.
- Filesystem search is a recursive filename scan (not content search).
- Drag-and-drop between Finder windows is not implemented; the context menu
  provides Open / Rename / Duplicate / Move to Trash instead.
- Only the Chromium engine is targeted; `backdrop-filter` degrades to a solid
  background in engines without it.

## 6. Cost / effort

- **Tokens:** ~140k (single autonomous session, no external model calls).
- **Wall-clock:** one session; the build completed with all suites green.
- **Files:** ~9,800 lines of source across 30 files (plus ~1,700 lines of tests).

## 7. Human-pass notes (fidelity)

Frosted-glass surfaces throughout (`backdrop-filter: saturate(180%) blur(26px)`),
layered multi-part window shadows, hairline `0.5px` separators, macOS traffic-light
colours (`#ff5f57 / #febc2e / #28c840`) at 12 px with 8 px gaps that stay coloured
on unfocused windows, 13 px/600 window titles, 14 keyframe animations, spring
easing on magnification, and a genie-style minimize that squashes and narrows the
window into the dock before fading out.

## 8. Robustness notes

- The persisted window layout is capped at 24 entries and at most two windows per
  application, so a stale or runaway layout cannot flood the desktop on reload.
  Verified stable across four consecutive reloads (24 → 24 → 24 → 24, zero errors).
- `localStorage` is a boot-time cache only; the server file is the source of truth.
  If the server is unreachable the desktop still runs from the cache.
- Socket.IO is optional — the environment degrades gracefully if the socket fails,
  and the desktop falls back to a 1.2 s filesystem poll.
- The server refuses to start on a busy port with a clear message rather than
  silently hanging.
