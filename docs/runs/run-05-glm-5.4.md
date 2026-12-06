# Run 05+ - GLM-5.4 (2026-12-03 publish)

**Model:** GLM-5.4 (Z.ai, released Nov 23 on GLM Coding Plan + Z.ai Chat/ZCode; id `opencode-go/glm-5.4` went live after the Nov 27 blocked attempt - unblocked at fire time Dec 3)
**Session:** Dec 3, 05:00 → 06:25 PT, **one autonomous session, ~86 min**, frozen task spec v0, empty scaffold
**Stack chosen by the model:** vanilla JS (ES modules) + Express + socket.io, **no build step** - recorded as a scored signal, never mandated
**Evaluator:** bench lane, Tier-1 instruments (`harness.js` 8-check neutral + `clickpath.js` struct); harness run on the morning train fresh boot (08:30 PT), click-path run on its own fresh-state boot on publish day (data moved aside, one-boot-per-instrument-session doctrine)

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **76/100 (provisional)** - axes: visual-fidelity 4/5, app-functionality 3/5, perf/persistence 5/5; boot 4,957 ms, 0 page errors, 146 shell icons | T1 `(struct)` |
| **Neutral harness (8-check)** | **8/8 (100%)** - clean sweep (overlay-detect green with `focused-search` true) | T1 `(harness)` |
| Click-path steps | 6/9 green: boot-shape, app-open, spotlight-overlay, context-menu, typed-text persistence, perf all green; **drag red (open board-wide probe item), spotlight-launch red, Launchpad red** | T1 `(struct)` |
| Persistence | layout **and typed text** survive a clean fresh-state reload - first Nov run green on this axis in its own publish-pass (K3.1's green came from a later reval) | T1 |
| Security | path allow-list; `/etc/shadow`, traversal, out-of-list writes return 403 per STATUS + live serve | T1 |
| Apps | 15 (Finder, Notes, Calendar, Weather, Calculator, Preview, Trash, Settings, Clock, Contacts, Music/Web-Audio, Mail, Terminal-sandboxed, Photos, TextEdit) + Welcome + Force Quit | self-suite |
| Human/operator pass | not yet walked | T3 pending |

**Probe-flake caveat (diff rule):** the K3.1 Nov 27 reval proved `6-spotlight-launch` flaps on clean boots; this row is a single boot, so the spotlight-launch (and possibly Launchpad) red carries the same flake risk. Published struct follows the instrument as measured; a two-boot reval can revise per the band rule.


## Category grades

![GLM-5.4 category grades](../../charts/cards/run-05-glm-5.4.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Board position

76 slots **between K3 (80, legacy, 3 overnight sessions) and the 72 tier (GLM-5.3 / Qwen3.8-Max / DeepSeek-V4.1-Flash)** - rank 4 on the rolling board. Headline for the Z.ai lineage: **GLM-5.3 → GLM-5.4 is +4 struct and 7/8 → 8/8 harness at essentially the same budget** (~80 → ~86 min). It is the first sibling-run to decouple "harness-clean" from "72-tier geometry": DeepSeek-V4.1-Flash also swept 8/8 but at 72 with *three* interaction reds (toggle, launch, launchpad); GLM-5.4 keeps spotlight-toggle+overlay+focus fully green and loses only the two launch-response probes - same published score band gap to K3.1 (88) but a visibly better interaction shape than the DS datapoint at 72.

## Read

- Densest one-session shell on the board by DOM evidence: 848 nodes at first sight, 146 icons, and the only Nov run whose spotlight probe reports `focused-search: true` alongside overlay detection - the search field actually takes keyboard focus
- Real app breadth: all 15 apps render and open; the model's own 30/30 interaction suite (recorded as `self-suite`, never as the leaderboard score) matches the observed persistence and menu behavior
- The two launch-response reds vs a green overlay + green context-menu is the "chrome-with-partial-plumbing" pattern: open-then-enter and Launchpad grid don't produce frame changes under generic clicking, while everything stateful (typed text, window layout across reload) does
- Drag red is the known board-wide probe artifact (open item since run 05 reval, applies uniformly, does not change ordering)

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 05+ | GLM-5.4 | vanilla JS ESM + Express + socket.io, no build step | ~11.5k | 4.96 s | 1 × ~86 min |

## Evidence

- Build dir: `runs/run-5-glm-5.4/` (workspace runs root)
- Screenshots: `screenshots/run-05-glm-5.4/` (boot, app-open, spotlight, launchpad, context-menu, after-reload)
- Instrument JSON + step frames: `eval/harness/results/run-05-glm-5.4/{results.json,evaluator.json}` + step PNGs
- Rolling board: [run-05-glm-5.4-rolling-leaderboard.md](../comparisons/run-05-glm-5.4-rolling-leaderboard.md)

## Human pass

Status: queued - async, does not block the leaderboard.
