# OpenOS — implementation and verification

Run `npm start` with `PORT` set to the assigned port (default `3000`). The start script runs `node server.js`. No frontend build, extra dependencies, external assets, or third-party API calls are needed. The server initializes `data/` on first start. The desktop opens with the weather and calendar widgets, filesystem icons, and Dock. Open **Applications** in the Dock to see the full app grid.

## Checks run

- **Passed: `node verify.js`**. Starts a disposable server in a copy inside this directory. Checks HTML, scripts, styles, all three wallpaper routes, reads a real SVG, creates a directory and file, renames the file, moves it to Trash, restarts the process, compares saved JSON (including layout, settings and notes), restores the file and checks its contents. Direct `/etc/shadow` and filesystem list/read requests for that path returned **403**.
- **Passed: `node smoke.js`**. Runs the frontend scripts together with a minimal DOM stand-in. Instantiates Finder and all 14 apps. Exercises window creation, maximize/restore, minimize/reopen, close, drag and eight resize directions, fuzzy `clcltr` → Calculator launch with Enter, `2 + 3 = 5`, note editing, and dark-mode selection.
- **Not verified in a real browser**: rendered appearance, native pointer and keyboard events, animations, audio playback, and end-to-end browser reload. No browser automation runtime was available inside the project. The smoke test covers handler logic only; the server restart check covers persistence separately. No external benchmark score is claimed.

## Implemented desktop

- Live menu bar clock, dropdown commands, desktop widgets, three original mountain-lake wallpapers, desktop items, right-click menus, new folders and text files, rename, info, and Move to Trash.
- Window focus and stacking, draggable title bars, eight edge/corner handles, traffic lights, double-click zoom, launch/close and minimize transitions. One window per app. Show Desktop minimizes all.
- Dock hover magnification, labels, running indicators, bounce, app grid and context menus. Spotlight via **⌘ Space**, **Ctrl Space**, or the menu-bar magnifier; fuzzy matching, arrows, Enter, Escape.
- Finder opens Desktop; sidebar favorites, Home, Applications, back/forward, breadcrumbs, icon/list views, current-folder search, double-click open, file operations and Trash. The API maps virtual paths to real files in `data/Home/{Desktop,Documents,Downloads,Pictures,Music}`. Only these roots are allowed. Top-level folders are protected. Trash has its own metadata and storage.
- `data/session.json` stores window geometry, z-order, minimized/zoomed state, paths, preferences, notes, events, contacts, local mail, favorites and a TextEdit draft. Changes are debounced and also submitted on page hide. A single desktop session is shared by clients of this server.

## Apps implemented (14 plus Finder)

| App | Functions |
| --- | --- |
| Notes | New, title/body editing, autosave, search and delete |
| Calendar | Month navigation, Today, select a date, add and remove all-day events |
| Weather | Four cities, local sample forecast, °C/°F switch |
| Calculator | Arithmetic, sign, decimal, percent, clear, keyboard input |
| Preview | Real image files, previous/next, zoom, fit and rotate |
| Trash | Restore to original location (Desktop fallback for missing parent), permanent delete, empty |
| Settings | Light/dark appearance, wallpaper, widgets and 24-hour clock |
| Clock | Analog and digital local time, stopwatch and countdown |
| Contacts | Search, add, edit, delete and compose local mail |
| Music | Three locally synthesized tracks, play/pause, seek and skip; open local MP3/WAV files from Finder |
| Mail | Sample inbox, search, compose, reply, Sent and Trash; local only |
| Terminal | Sandboxed command interpreter; `help` lists supported commands. No host shell execution |
| Photos | Pictures gallery, favorites, open in Preview |
| TextEdit | Plain-text file editing, new, open through Finder, save/save as, draft and text sizing |

Battery and network readouts are simulated. The lock screen is a visual screen cover. Browser/OS shortcuts and clipboard permissions can take precedence over web app commands.
