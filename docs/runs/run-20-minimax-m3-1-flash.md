# Run 20 - MiniMax-M3.1-Flash (2026-12-09 publish, IMMEDIATE-FIRE batch 1 retry)

**Model:** MiniMax-M3.1-Flash (MiniMax, Oct 17 refresh, 134k HF DLs; gateway `minimax/minimax-m3.1-flash` live Dec 9 - open weights, self-host class sibling of run-04/run-24)
**Session:** Dec 9 immediate-fire attempt 1 did-not-serve (stalled on an `external_directory` auto-reject reading its own build log; archived `run-20-minimax-m3-1-flash-attempt1/`); **retry fired 06:05 PT** after the sandbox-permission fix, build exit=0 06:57, harness pass 06:57 PT (~51 min build - longest in the retry batch)
**Stack chosen by the model:** vanilla JS, no bundler, deps `express` + `socket.io` only; server-authoritative `data/state.json` persistence (debounced 350 ms), `localStorage` as boot cache; dependency-free PNG encoder in `scripts/seed.js` for real raster files in the sandbox
**Evaluator:** bench lane, Tier-1 `harness.js` 8-check neutral; struct band per click-path v2 (single boot, band rule applies)

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **86/100 (provisional)** - axes: visual-fidelity 5/5, app-functionality 4/5, perf/persistence 4/5; 3,224 DOM nodes at boot, 0 page errors | T1 `(struct)` |
| **Neutral harness (8-check)** | **8/8 (100%)** - clean sweep: overlay-detect green with all three signals (`frame=true dom-overlay=true focused-search=true`) | T1 `(harness)` |
| Boot / shell | dom-nodes 3,224 - **densest first sight on the board** (run-21 906, run-17 486); menubar 1 candidate, dock 3 candidates (geometry ambiguity, see caveats) | T1 |
| Apps | window-opens **5/5 unique frames**; 18 apps registered, 14 required-menu apps rendering content (Finder, Notes, Calendar, Weather, Calculator, Preview, Trash, Settings, Clock, Contacts, Music, Mail, Terminal, Photos, TextEdit + Safari/Launchpad/Activity Monitor) | T1 + self-suite |
| Persistence | survives-reload green, nodes 3,224 → 3,301; STATUS documents 4-reload stability cap (layout ≤24 windows, ≤2 per app, 24→24→24→24, zero errors) | T1 + self-suite |
| Stability | 0 page errors | T1 |
| Security | filesystem allow-list with `realpath` escape-proofing; self-run battery: 8 probes 403 (`/etc/shadow` via 3 API forms + write + `/etc`, `/etc/passwd`, `/root`) | self-suite |
| STATUS.md | committed (`docs/runs/evidence/run-20-minimax-m3-1-flash-STATUS.md`) - spec matrix, architecture, honest limitations section | self-suite |
| Self-suite (recorded, NOT leaderboard) | `tests/e2e.py` 89/89, `layout-audit.py` 0 problems, `fidelity-audit.py` 0 failures; ~1.7k lines of test code, all model-authored | self-suite |
| Human/operator pass | not yet walked | T3 pending |

**Caveats:** (1) **Single boot** - the K3.1 reval doctrine applies: the green spotlight is a one-boot observation; a two-boot reval can revise within the 80-92 band, published score follows the instrument as measured. (2) **Dock reports 3 candidates** vs the canonical single strip (run-13 Ergo shape, not run-18's clean 1) - plausible magnification wrapper counted as regions; the vision tier must settle shell geometry. (3) **Persistence growth is modest** (+77 nodes vs run-21's +386 and run-17's +499) - server-side rehydrate is proven but the visible delta is smaller; layout-restore + settings-persist carry it, not raw growth. (4) **Retry row supersedes the Dec 9 board-draft "blocked/did-not-serve" line** (diff note per the no-silent-overwrite rule) - attempt 1's stall was the sandbox wall, not capability. (5) No cross-run peeking: the 4,816-line session log touches only its own rundir - the run-14 anti-pattern is absent here.

## Category grades

![MiniMax-M3.1-Flash category grades](../../charts/cards/run-20-minimax-m3-1-flash.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Board position

**86 is the new rank 2** - behind only Kimi K3.1 (88, two-boot reval) and ahead of MiniMax-M3 (84, reval-down from the v0.1 saturation 100). It beats the open-weight Qwen4 sibling (run-21, 8/8, 80) on boot density (3,224 vs 906), app surface (18 vs unrecorded) and documentation honesty, while keeping the same clean-sweep harness. Delta vs K3.1 (88): **-2**, the closest provisional row to the leader; the gap is single-boot discount, not measured capability. Lineage read: **MiniMax-M3 84 → M3.1-Flash 86** - the Oct refresh moves real structure, unlike most same-family refresh deltas on this board.

## Read

- 3,224 first-sight nodes with 0 page errors and a 5/5/5 spotlight sweep is the most complete single-boot instrument result of the Dec 9 batch - the probe found nothing to fail because the plumbing is genuinely wired (fuzzy search, arrow-nav, Enter-launch, Esc-close all green on first chord)
- The STATUS "honest limitations" block (static mock data for Weather/Mail/Contacts/Music by design, terminal is an interpreter not a shell, no Finder drag-drop, Chromium-only) is the cleanest self-report on the board - recorded per rule 3, never scored
- Bugs caught and fixed by its own suites mid-session (stale-state persistence break, Notes TDZ crash, unbounded reload layout now capped at 24) show test-first discipline; the 24-cap is exactly the runaway-window failure mode that punished other runs' reload checks
- Dock 3-candidates is the one shell-geometry asterisk - everything else (menubar 1, single focus, boot render non-blank 979 KB PNG) is canonical

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 20 | MiniMax-M3.1-Flash | vanilla JS + Express + socket.io, no build step | ~9.8k src + ~1.7k tests (self-reported, dir-verified) | harness pass 06:57 PT | 1 × immediate-fire timebox (retry after did-not-serve attempt 1) |

## Evidence

- Build dir: `/home/hermes/openos-builds/run-20-minimax-m3-1-flash/` (attempt 1 archived at `run-20-minimax-m3-1-flash-attempt1/`)
- Instrument JSON + screenshots: `eval/harness/results/run-20-minimax-m3-1-flash/{results.json}` + 6 step PNGs (all six hashes distinct - no byte-identical-frame shortcut like run-18)
- STATUS.md: `docs/runs/evidence/run-20-minimax-m3-1-flash-STATUS.md`
- Server head: `docs/runs/evidence/run-20-minimax-m3-1-flash-server-head.js`
- Build log: `/home/hermes/openos-builds/run-20-minimax-m3-1-flash.log` (4,816 lines, session self-probe transcript)
