# Run 9 - LongCat-2.5 (2026-12-09 publish, IMMEDIATE-FIRE batch 2)

**Model:** LongCat-2.5 (Meituan, Nov release, 1.6T MoE, MIT license; freshness-gate upgrade from the 2.0 placeholder; gateway `meituan/longcat-2.5` live - the Go-key route was region-blocked on the 12-08 probe, so this is the gateway route)
**Session:** Dec 9 gateway batch 2 (added by `fire-immediate-2.sh` chaining after batch 1), harness pass 07:26 PT Dec 9
**Stack chosen by the model:** Express + socket.io scaffold; 100 nodes at first sight
**Evaluator:** bench lane, Tier-1 `harness.js` 8-check neutral; struct band per click-path v2 (single boot)

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **48/100 (provisional)** - axes: visual-fidelity 2/5, app-functionality 1/5, perf/persistence 1/5; 100 DOM nodes at boot, 2 page errors | T1 `(struct)` |
| **Neutral harness (8-check)** | **5/8 (63%)** - reds: `boot.dom-nodes` (nodes=100, under threshold), `spotlight.overlay-detect`, `apps.window-opens` (1/5 unique frames), `persistence.survives-reload` (nodes 100→100, zero state growth) | T1 `(harness)` |
| Boot / shell | render non-blank green (925KB PNG, `rgb(5,6,10)` bg - it *painted* something), menubar 1, dock 1 candidates | T1 |
| Apps | **1/5** unique frames - dock clicks almost entirely inert | T1 |
| Persistence | **dead**: identical 100-node DOM after reload | T1 |
| Stability | gate green by threshold but **errors=2 recorded** | T1 |
| STATUS.md | absent | - |
| Human/operator pass | not walked | T3 pending |

**Caveats:** (1) First LongCat datapoint; timebox may have cut it mid-build - the boot is a painted static shell, not a wired desktop. (2) The `stability.page-errors` pass at errors=2 is the instrument's threshold, not a clean bill - the two errors belong in the story record per screenshot-honesty rule. (3) No STATUS.md, no self-suite: nothing the model claims survives outside the probe view.

## Category grades

![LongCat-2.5 category grades](../../charts/cards/run-9-longcat-2-5.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Board position

**48 is the new floor of the board**, 16 below Kimi-K2.7-Code (64). Delta vs Kimi K3.1 (88): **-40**. The shape is diagnostic: a huge 1.6T MoE that produced a pretty, dead picture - non-blank render + shell regions found, but zero app response and zero persistence delta. This is the benchmark's clearest "renders ≠ operates" separation to date, and an honest argument that the freshness-gated MIT weights are not yet a coding-flagship-class agent in this harness. A two-boot retry is warranted before the number is treated as final.

## Read

- 925KB non-blank boot PNG on a near-black bg: the model invested in wallpaper/canvas, not chrome
- 100→100 nodes across reload with 1/5 app frames = no state layer at all; the reload is a re-render, not a restore
- Dock and menubar *regions* pass - so the geometry vocabulary was understood; the interaction plumbing was never connected

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 9 | LongCat-2.5 | Express + socket.io scaffold | n/a (no STATUS.md) | harness pass 07:26 PT | 1 × immediate-fire timebox |

## Evidence

- Build dir: `/home/hermes/openos-builds/run-9-longcat-2-5/`
- Instrument JSON + screenshots: `eval/harness/results/run-9-longcat-2-5/{results.json}` + 6 step PNGs
- Server head: `docs/runs/evidence/run-9-longcat-2-5-server-head.js`
