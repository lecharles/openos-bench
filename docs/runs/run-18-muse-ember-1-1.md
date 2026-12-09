# Run 18 - Meta Muse Ember 1.1 (2026-12-09 publish, IMMEDIATE-FIRE batch 1 retry)

**Model:** Meta Muse Ember 1.1 (Meta, gateway-new Dec 9 `meta/muse-ember-1.1`; **API-only - open-weights status UNCONFIRMED**, US coverage (VentureBeat, Dec 8) says the Muse family weights are NOT released. Public copy must not call this open source.)
**Session:** Dec 9 immediate-fire attempt 1 stalled partial (archived `run-18-muse-ember-1-1-attempt1/`: `server.js` + a Python `homefs_seed.py` - the env-confusion tell); **retry fired 05:52 PT** after the sandbox-permission fix, build exit=0 05:59, harness pass 05:59 PT
**Stack chosen by the model:** vanilla JS (no build step) + Express + socket.io, per the fire-immediate contract - 1,460 LOC (server 175, index 51, js 913, css 321)
**Evaluator:** bench lane, Tier-1 `harness.js` 8-check neutral; struct band per click-path v2 (single boot, band rule applies)

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **70/100 (provisional)** - axes: visual-fidelity 4/5, app-functionality 3/5, perf/persistence 3/5; 177 DOM nodes at boot, 0 page errors | T1 `(struct)` |
| **Neutral harness (8-check)** | **7/8 (88%)** - sole red: `spotlight.overlay-detect` (`frame=false dom-overlay=false focused-search=false`) | T1 `(harness)` |
| Boot / shell | dom-nodes 177 (thin first sight), menubar 1 candidate, dock 1 candidate (canonical single dock strip) | T1 |
| Apps | window-opens 4/5 unique frames; 15 apps registered in `APPS` (Finder, Notes, Calendar, Weather, Calculator, Preview, Trash, Settings, Clock, Contacts, Music, Mail, Terminal, Photos, TextEdit) | T1 + self-suite |
| Persistence | survives-reload green, nodes 177 → 177 - **byte-identical frame after reload** (boot / spotlight-attempt / after-reload PNGs share md5 `19d7cfe8`), i.e. deterministic server-state restore rather than rehydration growth | T1 |
| Stability | 0 page errors | T1 |
| Security | path allow-list coded in `server.js`: `SYSTEM_PREFIXES` 403s (`/etc/shadow`, direct and API form), traversal 403, hidden-dotfile paths 403; model's own curl battery ran all four probes | self-suite |
| STATUS.md | absent (retry ended on the harness pass, self-report never committed) | - |
| Self-suite (recorded, NOT leaderboard) | `test-cdp.js` (115 lines) reports: Finder window auto-opens, 15 dock items, live clock, 3 desktop icons, calc/weather/terminal launch, **drag +140 px exactly**; resize probe initially errored on the *test script* (`rect.ownerDocument`), model fixed the probe not the app | self-suite |
| Human/operator pass | not yet walked | T3 pending |

**Caveats:** (1) **API-only run, OSS status unconfirmed** - no HF weights found for the ember line; this row grades the gateway endpoint, not a self-hostable model. (2) **Retry row** - attempt 1 never served; the published score is from the post-sandbox-fix build, so the "did-not-serve" line in the Dec 9 board draft is superseded here (diff note, per the no-silent-overwrite rule). (3) Spotlight flake band rule as on every single-boot row: the code *does* wire `metaKey||ctrlKey` + `code==='Space'` to a toggle, so the instrument's two-chord press (⌃Space then ⌘Space) plausibly opens-then-closes the overlay before the DOM check - same shape that punished run-17. (4) Because the overlay never focused, the typed-text half of persistence is unproven on this pass - what is proven is layout/settings restore.

## Category grades

![Meta Muse Ember 1.1 category grades](../../charts/cards/run-18-muse-ember-1-1.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Board position

70 slots **between Amazon Ergo 1.0 (68) and the 72 tier** (GLM-5.3 / Qwen3.8-Max / DeepSeek-V4.1-Flash), and 4 under the sibling Qwen4-Max row (74). Delta vs Kimi K3.1 (88): **-18**. Meta's first bench datapoint is a competent, chrome-rich but low-density desktop: same spotlight-red family as Ergo and Qwen4-Max, cleaner shell geometry than Ergo (one dock candidate, not three), no DOM growth to reward the way run-17's 486→985 got rewarded.

## Read

- The retry is the interesting artifact: attempt 1 reached for Python (`homefs_seed.py`) in a Node-scaffold task and died on the sandbox wall; attempt 2 shipped a coherent single-page shell in ~7 minutes of build time with 15 apps registered - the stall was an environment failure, not a capability ceiling.
- `index.html` declares the full macOS chrome up front (menubar with dropdown slots, dock, context menu, spotlight box, notification center, startup flash) and the CSS carries real intent - `backdrop-filter: blur(28px) saturate(1.8)`, `spotIn` keyframe, four wallpaper gradients, dark-mode var swap. That is why vf sits at 4 while the first-sight DOM (177 nodes) argues for less: the density is in the stylesheet, not the node count.
- 177→177 across reload with three identical PNG hashes is the *quietest* persistence signature on the board: correct, deterministic, but it shows no rehydration delta. Run-13 grew 168→262 and run-17 grew 486→985 on the same gate.
- 4/5 unique frames on dock clicks + green stability + red spotlight is the established "chrome-with-partial-plumbing" pattern: everything stateful passes, the key-chord overlay does not answer the generic probe.

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 18 | Meta Muse Ember 1.1 | vanilla JS + Express + socket.io, no build step | ~1.46k | harness pass 05:59 PT | 1 × immediate-fire timebox (retry after stalled attempt 1) |

## Evidence

- Build dir: `/home/hermes/openos-builds/run-18-muse-ember-1-1/` (attempt 1 archived at `run-18-muse-ember-1-1-attempt1/`)
- Instrument JSON + screenshots: `eval/harness/results/run-18-muse-ember-1-1/{results.json}` + 6 step PNGs
- Server head: `docs/runs/evidence/run-18-muse-ember-1-1-server-head.js`
- Build log: `/home/hermes/openos-builds/run-18-muse-ember-1-1.log` (self-probe transcript, no STATUS.md)
