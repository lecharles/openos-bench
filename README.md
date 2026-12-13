# OpenOS Bench

**A benchmark for how well language models can build a desktop operating system experience.**

Same task since July 2026. New open-weight model every night. Daily evidence in the open.

**→ [ROADMAP.md](ROADMAP.md): 10+ scored runs by New Year's Eve.**

## The baseline, photographed

| Desktop | Finder (column view) | Spotlight | Launchpad |
|---|---|---|---|
| ![Desktop](screenshots/run-01-kimi-k3/01-desktop.png) | ![Finder](screenshots/run-01-kimi-k3/05-finder-columns.png) | ![Spotlight](screenshots/run-01-kimi-k3/02-spotlight.png) | ![Launchpad](screenshots/run-01-kimi-k3/09-launchpad.png) |

Full evidence gallery (11 states), grading rubric and scorecard: [docs/runs/run-01-kimi-k3.md](docs/runs/run-01-kimi-k3.md). Want to judge it yourself? The 3-minute click path is [docs/DEMO.md](docs/DEMO.md).

## Grade charts

Per-model category histograms (Visual Fidelity / App Functionality / Agent-VPS Apps / Perf & Persistence), Artificial-Analysis style - one card per run page, the whole board here:

![OpenOS Bench board](charts/board.png)

One chart across the whole board - grade per task category, one line per model, ordered by the published struct score (Artificial-Analysis "all published results" style):

![OpenOS Bench grade by task category](charts/by-category.png)

Headline index, Omniscience-Index style - one bar per run, sorted, colored by provider lab:

![OpenOS Bench Struct Index](charts/struct-index.png)

Rolling leaderboard (published struct score, higher is better):

![OpenOS Bench leaderboard](charts/leaderboard.png)

Data: `charts/category-grades.json` - regenerate with `python3 scripts/render-grade-charts.py`.

Same task, new model, every time. The task: build a macOS-class desktop that runs in the browser on a Linux server - Finder, Dock, Spotlight, Launchpad, windows with the animations that make macOS feel like macOS, and a suite of working apps (Mail, Calendar, Chat, Notes, Weather, Preview, Terminal, and GUI panels for AI coding agents). Score it with automated end-to-end probes plus a human pass. Collect the screenshots. Repeat whenever a notable new model ships.

## Why

Every capable open-weight model claims to write real software. OpenOS Bench turns that claim into something you can click. It is deliberately ambitious: a desktop is frontend fidelity, state persistence, file-system APIs, animation physics, and app integration at once - failures show up as feel, not just as stack traces.

This project also doubles as a story about agent-built software: how an overnight coding-agent run produced the baseline, what the harness looks like, and where each model lands on the same measured bar.

## Run 01 - baseline: Kimi K3 (July 2026)

Built by an OpenCode coding agent driving the model over multiple overnight sessions (implementation pass + logo fix pass + final polish pass), on an Ubuntu server, served over HTTP from a small Node/Express backend.

Run-01 verification (recorded in STATUS.md and the supervisor build logs from the July sessions):
- **21/21 apps render**, **15/15 interaction probes pass**, persistence verified across reloads
- The E2E harness itself was run ephemerally in those sessions and is **not yet committed** - rebuilding it as a permanent part of the benchmark is task #1 of this repo's roadmap (see `docs/` and the supervisor logs for what was probed)

Feature highlights of the baseline:
- **Finder**, macOS-grade: icon / list / column / gallery views, sidebar with Favorites, Locations and Tags, Get Info, inline rename, context menus, path + status bar with real free-space stats
- **Dock**: cosine magnification, launch bounce, genie minimize-to-dock, running indicators
- **Windows**: multi-layer shadows, open/close/zoom animations, 8-way resize, traffic-light controls
- **Spotlight** and **Launchpad**
- **Apps**: Mail, Calendar, Chat, Notes, Weather, Preview, Calculator, Terminal (sandboxed), plus agent GUI panels
- **Real filesystem APIs** behind the browser app: browse, rename, move-to-trash, thumbnails, free space - with whitelist + denylist protections server-side

## Repository layout

```
server.js, routes/      Express backend (fs API with path allow-lists)
public/                 frontend (desktop shell, apps, styles)
supervisor/             autonomous phase runners + build logs (the overnight agent harness)
docs/                   build stories and pass notes
docs/runs/              one story page per scored run (run-01: Kimi K3)
docs/DEMO.md            human-pass click path, with Run 01 reference captures
docs/HUMAN_EVAL_RUBRIC.md  grading: weights, scales, automated-probe mapping
eval/                   task spec + model adapter contract
screenshots/            per-run evidence (<run-id>/ galleries, committed with each score)
```

## How to run

```bash
npm install
node server.js            # serves the desktop (default port 3080)
# E2E harness is being re-committed as roadmap task #1;
# until then, STATUS.md + supervisor/ logs are the run-01 evidence.
```

## The benchmark loop

1. Pick the model under test. Wire it into the adapter contract (`eval/adapter-contract.md`) - any provider that speaks the harness CLI pattern works.
2. Run the fixed task spec against it (`eval/task-spec.md`): build-or-extend the desktop per the spec's scope, same prompts, same sessions ceiling.
3. Score: automated suites, then a short human pass (feel, fidelity, broken surfaces), then optional LLM-judge for a second opinion.
4. Record: screenshots to `screenshots/<run-id>/`, results row added below, story notes to `docs/`.

## Results table

| Run | Model      | Date   | Apps (21) | Probes (15) | Persist | Human pass | Notes |
|-----|------------|--------|-----------|-------------|---------|------------|-------|
| 01  | Kimi K3    | 2026-07| 21/21     | 15/15       | ✅      | 84/100 (operator, provisional) | baseline; 16/16 hard reqs |
| 02  | GLM-5.3    | 2026-11| 21/21*    | 16 apps     | ✅      | 75/100 (agent prov.) | neutral harness 7/8 (88%); walkthrough can override |
| 03  | Qwen3.8-Max| 2026-11| 50/50*    | 15+3 apps   | ✅      | not yet walked | struct 72/100 (struct); neutral harness 7/8 (88%); no Launchpad - the one real structural loss |
| 04  | MiniMax-M3 | 2026-11| 17 apps   | 28/28*      | ✅      | not yet walked | struct **100/100 (struct, provisional) - CHALLENGED by [instrument audit 2026-12-06](docs/instrument-audit-2026-12-06.md)**; neutral harness **8/8 (100%)** - first clean sweep; 1 × ~65 min |
| 08  | Kimi-K2.7-Code | 2026-11| 15 apps*  | 4/9 click-steps red | layout-only | not yet walked | struct 64/100 (struct, provisional); neutral harness 7/8 (88%); pre-K3 control; fired on K3.1's slot via map-grep bug (fixed), 1 × ~16 min |
| 05  | **Kimi K3.1** | 2026-11| 12/13 dock-click + 14 apps self | spotlight/launchpad/menu green, drag probe red | layout-only | not yet walked | struct **88/100 (struct, provisional)**; neutral harness **8/8 (100%)** - clears K3 baseline in one session; 1 × ~70 min |
| 06  | DeepSeek-V4.1-Flash | 2026-11| apps open, thin depth | 3 interaction reds (spotlight/launch/launchpad) | layout-only | not yet walked | struct 72/100 (struct, provisional); neutral harness 8/8 (100%) - widest harness-vs-clickpath split on board; 1 × ~72 min |
| 05+ | GLM-5.4 | 2026-12| 15 apps | drag/spotlight-launch/launchpad reds, spotlight+focus green | ✅ typed-text green fresh-state | not yet walked | struct 76/100 (struct, provisional); neutral harness 8/8 (100%); Z.ai lineage +4 vs GLM-5.3 at same budget; 1 × ~86 min |
| 07  | **MiMo v2.6-Pro** | 2026-12| 15 apps | **6/6 app frames both boots**, drag + typed-text reds | ✅ survives-reload green (both boots) | not yet walked | struct **88/100 (struct, provisional) - ties rank 1**; neutral harness **8/8 (100%) x3 boots** - cleanest sweep shape on the board; 1 × ~50 min; [story](docs/runs/run-07-mimo.md) |
| 11  | **Qwen3.8-27B** | 2026-12| 15 apps | drag + spotlight red (click path), app frames 4/5 | ✅ **typed-text green fresh-state** (rare at top tier) | not yet walked | struct **84/100 (struct, provisional) - rank 4=, ties revised M3**; neutral harness 7/8 → **8/8 boot 2**; **best Qwen row on the board (84 > Qwen4-35B 80 > Qwen4-Max 74 > Qwen3.8-Max 72)**; ~4.8k LOC, 5.1 s boot, 0 errors; [story](docs/runs/run-11-qwen3.8-27b.md) |

Run-02 story: [docs/runs/run-02-glm-5.3.md](docs/runs/run-02-glm-5.3.md) · Run-03 story: [docs/runs/run-03-qwen3.8-max.md](docs/runs/run-03-qwen3.8-max.md) · Run-04 story: [docs/runs/run-04-minimax-m3.md](docs/runs/run-04-minimax-m3.md) · Run-05 story: [docs/runs/run-05-kimi-k3.1.md](docs/runs/run-05-kimi-k3.1.md) · Run-05+ story: [docs/runs/run-05-glm-5.4.md](docs/runs/run-05-glm-5.4.md) · Run-06 story: [docs/runs/run-06-deepseek-v4.1-flash.md](docs/runs/run-06-deepseek-v4.1-flash.md) · Run-08 story: [docs/runs/run-08-kimi-k2.7-code.md](docs/runs/run-08-kimi-k2.7-code.md) · Rolling leaderboard: [docs/comparisons/run-11-rolling-leaderboard.md](docs/comparisons/run-11-rolling-leaderboard.md) · Canonical board: [docs/BOARD.md](docs/BOARD.md)

*Nov 19 numbering note (resolved 11-26 by operator): train-state Qwen owns run-03; the DeepSeek-V4.1-Flash early run was renumbered to run 06 and published. Prior rolling boards: [run-08](docs/comparisons/run-08-rolling-leaderboard.md) · [run-07 snapshot](docs/comparisons/run-07-rolling-leaderboard.md).*

Instrument audit (why 100 is hard): [docs/instrument-audit-2026-12-06.md](docs/instrument-audit-2026-12-06.md) · Grading rubric: [docs/HUMAN_EVAL_RUBRIC.md](docs/HUMAN_EVAL_RUBRIC.md) · Demo & human-pass click path: [docs/DEMO.md](docs/DEMO.md)

The bench fills nightly: GLM-5.3 (done, run-02), Qwen3.8-Max (done, run-03), MiniMax-M3 (done, run-04), MiMo-v2.5-Pro, Kimi-K2.7-Code, LongCat-2.0, Hunyuan hy4-preview, plus December wildcards. Full schedule and scoring plan in [ROADMAP.md](ROADMAP.md).

## License

MIT - fork it, make it your own, run your own model bake-off.
