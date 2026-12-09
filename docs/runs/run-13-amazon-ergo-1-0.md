# Run 13 - Amazon Ergo 1.0 (2026-12-09 publish, IMMEDIATE-FIRE batch 1)

**Model:** Amazon Ergo 1.0 (Amazon/FMR, announced Dec 4 re:Invent; 1.1T MoE / 55B active; graded API-only via gateway `amazon/ergo-1.0` - **first API-path Ergo run**; open weights listed on HF `Amazon-FMR/Ergo`, permissive Amazon Ergo license)
**Session:** Dec 9 immediate-fire (folded from the Dec 5 slot that MISFIRED on the row-07 train jam), harness pass 06:22 PT Dec 9
**Stack chosen by the model:** Node/Express + socket.io scaffold (per fire-immediate contract)
**Evaluator:** bench lane, Tier-1 `harness.js` 8-check neutral; struct band per click-path v2 (single boot)

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **68/100 (provisional)** - axes: visual-fidelity 3/5, app-functionality 3/5, perf/persistence 3/5; 168 DOM nodes at boot, 0 page errors | T1 `(struct)` |
| **Neutral harness (8-check)** | **7/8 (88%)** - sole red: `spotlight.overlay-detect` (all three sub-signals false) | T1 `(harness)` |
| Boot / shell | dom-nodes 168 (thin first sight), menubar 1 candidate, dock 3 candidates | T1 |
| Apps | window-opens 4/5 unique frames | T1 |
| Persistence | survives-reload green but modest: nodes 168 → 262 | T1 |
| Stability | 0 page errors | T1 |
| STATUS.md | absent (build served before timebox end; no self-report committed) | - |
| Human/operator pass | not yet walked | T3 pending |

**Caveats:** (1) API-path first run for this model - weights route (HF `Amazon-FMR/Ergo`, self-hostable-class) untested, score describes the gateway endpoint only. (2) No STATUS.md means the app inventory and security claims are unverifiable beyond what the probe saw; no self-suite recorded. (3) Spotlight flake band rule applies as on every single-boot row.

## Category grades

![Amazon Ergo 1.0 category grades](../../charts/cards/run-13-amazon-ergo-1-0.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Board position

68 sits between Kimi-K2.7-Code (64) and the 72 tier - correct shape for a 7/8 whose shell is functional but thin: 168 nodes at first sight is the leanest boot on the board that still passes dom-nodes, and the 168→262 reload delta is real but small. Delta vs Kimi K3.1 (88): **-20**. Amazon's first bench datapoint lands mid-board on day one of GA - the "1.1T MoE" spec sheet translated to a competent-but-austere desktop, not the T1-saturated MiniMax-M3 shape.

## Read

- Dock reports 3 region candidates (menubar 1) - the probe found the chrome but the geometry reads busier/less canonical than the 72 tier
- 4/5 unique frames on window-opens: one dock app produced no frame change under generic clicking
- Sparse DOM + green persistence + green stability = a shell that renders, restores, and doesn't error, but didn't invest in density - the austere-build signature

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 13 | Amazon Ergo 1.0 | Express + socket.io scaffold | n/a (no STATUS.md) | harness pass 06:22 PT | 1 × immediate-fire timebox |

## Evidence

- Build dir: `/home/hermes/openos-builds/run-13-amazon-ergo-1-0/`
- Instrument JSON + screenshots: `eval/harness/results/run-13-amazon-ergo-1-0/{results.json}` + 6 step PNGs
- Server head: `docs/runs/evidence/run-13-amazon-ergo-1-0-server-head.js`
