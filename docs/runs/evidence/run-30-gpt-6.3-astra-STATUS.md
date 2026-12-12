# OpenOS status

Run `npm start` from this directory. Express listens on `PORT` (default `3000`). No build, API keys or remote assets are required. The first session opens Finder. Subsequent sessions load the saved desktop.

## Verification performed

- **Passed, local HTTP:** served the page, styles and scripts; listed Home; served a real SVG; created and renamed a folder; wrote a text file inside it; moved the folder to Trash, restored it, checked the contents and permanently removed the test folder. `GET /api/fs/read?path=/etc/shadow` returned **403**. A JSON settings/layout write and read matched, then the original state was restored.
- **Passed, `node smoke.cjs`:** real backend with simulated DOM and canvas. Initialized Finder and all 14 apps, exercised drag and eight resize directions with synthetic coordinates, maximize/restore, minimize/reopen, Calculator multiplication, Notes editing, Finder list view and desktop state serialization including Dark mode. Run against the initial desktop data; the simulation does not post client state.
- **Not verified in a real browser:** visual fidelity, browser event routing, animations, audio, keyboard shortcuts and full reload behavior. No browser automation dependency was present in the project. No official benchmark score is claimed.

## Implemented

- Menu bar, live date/time, dropdowns, desktop files and context menus, three original canvas landscapes, SVG app icons, translucent Dock with hover magnification, launch bounce and running indicators. Spotlight via menu icon or Command/Control-Space, subsequence search, arrow keys, Enter and Escape.
- Window focus/stacking, title-bar drag, edge/corner resize, traffic lights, double-click zoom, opening/closing/minimizing transitions and Dock restore. One window per app.
- Finder browses the server's real `Home/` tree. Favorites, breadcrumbs, history, icon/list views, current-folder filter, double-click open, folder creation, rename and Trash actions. Standard home folders are protected. Filesystem requests resolve only inside Home; hidden components except the designated Trash and symlink components are rejected.
- **Notes:** create, search, edit, delete and autosave. **Calendar:** month navigation, today, add/edit/delete dated events. **Weather:** sample forecasts for four cities and unit toggle. **Calculator:** arithmetic, sign, decimal, percentage, clear and keyboard input.
- **Preview:** image viewing, zoom, fit, rotate and picture navigation. **Photos:** thumbnails from Pictures and open in Preview. **Trash:** restore to recorded path, permanent deletion and empty. **Settings:** light/dark mode and wallpaper selection.
- **Clock:** local/world times and stopwatch. **Contacts:** search, add, edit and delete. **Music:** three locally synthesized looping tracks with playback controls. **Mail:** local sample messages, compose, reply and delete; no external delivery. **Terminal:** limited command interpreter; type `help` for commands. **TextEdit:** plain-text editing and saving `.txt` files, defaulting to Documents.
- `state.json` stores window geometry, stacking, minimized/maximized state, app data, theme and wallpaper. `trash.json` stores original locations. This is a single shared desktop, with no per-user accounts or concurrent session merging.

## Limits

Weather, battery and Wi-Fi are simulated. Edit-menu commands depend on browser focus and clipboard permissions. Terminal does not execute OS shell commands. Calendar has no reminders or sync. Preview rotation changes the view only. Closing TextEdit discards unsaved changes; use Save to write to Home. Small windows may require scrolling.
