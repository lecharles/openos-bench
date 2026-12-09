# Run 27 - DeepSeek-V4.1-Flash-1017 (2026-12-09 publish, IMMEDIATE-FIRE batch 3)

**Model:** DeepSeek-V4.1-Flash-1017 (DeepSeek — the Oct 17 refresh snapshot of the V4.1-Flash line, served via the Vercel gateway `deepseek-v4.1-flash-1017`; freshness-gate re-roll against run-06)
**Session:** Dec 9 batch 3 immediate-fire, one autonomous session, build exit=0 ~15 min (07:13→07:28 PT), harness pass 07:27 PT
**Stack chosen by the model:** Express + socket.io; 511-LOC server + 282-LOC seed script + ~6.4k LOC front-end (single index.html + js/css/assets tree), ~7.2k LOC total
**Evaluator:** bench lane, Tier-1 `harness.js` 8-check neutral; struct band per click-path v2 (single boot, band rule applies)

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **78/100 (provisional)** - axes: visual-fidelity 4/5, app-functionality 4/5, perf/persistence 4/5; 396 DOM nodes at boot, 0 page errors | T1 `(struct)` |
| **Neutral harness (8-check)** | **8/8 (100%)** - clean sweep; spotlight overlay-detect green but **partial** (`frame=true`, `dom-overlay=false`, `focused-search=false`) | T1 `(harness)` |
| Boot / shell | dom-nodes 396 (light shell), menubar 1 candidate, dock 2 candidates (geometry ambiguity) | T1 |
| Apps | window-opens **5/5 unique frames** - every probed dock icon produced a distinct window | T1 |
| Persistence | survives-reload green, nodes 396 → 769 (+373 rehydrate) | T1 |
| Stability | 0 page errors | T1 |
| Self-suite (recorded, NOT leaderboard) | none committed (no STATUS.md) | — |
| Human/operator pass | not yet walked | T3 pending |

**Caveats:** (1) **Single boot** — green overlay-detect on a `frame=true`-only pass carries the known probe-flake risk (K3.1 reval doctrine); the keyboard-focus half of spotlight is unproven, and a two-boot reval could move this row within the band. (2) The 8-check instrument's overlay-detect gate accepts frame-only passes — run-21's 80 required all three signals; that's the measured difference between 80 and 78 on the same harness verdict. (3) 396 first-sight nodes is half of run-21's 906 — breadth of interaction is real, density of first paint is not. (4) No STATUS.md, so app inventory beyond the 5 probed windows is unrecorded. (5) Gateway route; the only out-of-dir write was one rejected `> /tmp/openos-syntax.log` redirect (its own log) — no cross-run peeking.

## Category grades

![DeepSeek-V4.1-Flash-1017 category grades](../../charts/cards/run-27-deepseek-v4-1-flash-1017.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Board position

**78 slots at rank 5** — between the Qwen4 open-weight debut (80) and GLM-5.4 (76). Against GLM-5.4 it wins the decisive axis: 5/5 unique dock-launch frames where GLM-5.4 lost both launch probes. Against run-21 it loses exactly the spotlight-focus signal and ~half the DOM density. Lineage read — and this was run-06's posted open question: **DeepSeek-V4.1-Flash 72 → 1017 refresh 78 (+6)** with the same 8/8 harness verdict: the Oct refresh converts "answers gates, skims depth" into measurable depth (5/5 frames, +373 reload growth, vs run-06's three interaction reds behind its sweep). Not a tier jump, but the board's best refresh-delta since MiniMax-M3→M3.1-Flash (+2 at a higher base). Delta vs Kimi K3.1 (88): **-10**.

## Read

- Fastest useful session of batch 3: ~15 min build to a clean sweep, the whole batch-3 chain (24→27) drained inside 30 minutes
- The frame-only spotlight pass is the third variation of the same failure family on this board (run-05 GLM-5.4 launch-red, run-17 overlay-absent, run-27 focus-absent) — the overlay probe needs the v3 DOM-oracle treatment the sweep lane is already building
- 396→769 reload growth with 0 errors says the seed/state layer is doing server-side work (`seed.js` 282 LOC) — this is the flash variant finally showing state architecture, not just chrome

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 27 | DeepSeek-V4.1-Flash-1017 | Express + socket.io + seed script | ~7.2k | harness pass 07:27 PT | 1 × immediate-fire timebox |

## Evidence

- Build dir: `/home/hermes/openos-builds/run-27-deepseek-v4-1-flash-1017/`
- Instrument JSON + screenshots: `eval/harness/results/run-27-deepseek-v4-1-flash-1017/{results.json}` + 6 step PNGs
- Server head: `docs/runs/evidence/run-27-deepseek-v4-1-flash-1017-server-head.js`
- Build log: `/home/hermes/openos-builds/run-27-deepseek-v4-1-flash-1017.log` (493 lines)
