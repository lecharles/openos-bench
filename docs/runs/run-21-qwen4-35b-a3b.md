# Run 21 - Qwen4-35B-A3B (2026-12-09 publish, IMMEDIATE-FIRE batch 2)

**Model:** Qwen4-35B-A3B (Alibaba - the **open-weight** Qwen4: Apache 2.0, 35B/3B-active MoE, 1M ctx, image input; HF `Qwen/Qwen4-35B-A3B` Dec 3, 155k DLs in 6d; graded via gateway `alibaba/qwen4-35b-a3b` - self-host ruled out on the 15GB/GPU-less bench host)
**Session:** Dec 9 gateway batch 2 (chains after batch 1 drain), harness pass 06:55 PT Dec 9
**Stack chosen by the model:** Express + socket.io scaffold; 906 nodes at first sight
**Evaluator:** bench lane, Tier-1 `harness.js` 8-check neutral; struct band per click-path v2 (single boot, band rule applies)

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **80/100 (provisional)** - axes: visual-fidelity 4/5, app-functionality 4/5, perf/persistence 5/5; 906 DOM nodes at boot, 0 page errors | T1 `(struct)` |
| **Neutral harness (8-check)** | **8/8 (100%)** - **clean sweep**: overlay-detect green with `frame=true` AND `focused-search=true` | T1 `(harness)` |
| Boot / shell | dom-nodes 906 (second-densest boot on the board), menubar 2 candidates, dock 1 candidate | T1 |
| Apps | window-opens **5/5 unique frames** - every probed dock icon produced a distinct window | T1 |
| Persistence | survives-reload green, nodes 906 → 1292 | T1 |
| Stability | 0 page errors | T1 |
| Human/operator pass | not yet walked | T3 pending |

**Caveats:** (1) Single boot - the K3.1 reval flake doctrine means the green spotlight is a one-boot observation, not yet a two-boot pattern. (2) No STATUS.md committed; app inventory beyond the 5 probed windows is unrecorded, and the 906-node density is raw DOM size, not verified visual quality (vision tier pending, as everywhere). (3) Gateway-served: the weights route may behave differently from the hosted endpoint.

## Category grades

![Qwen4-35B-A3B category grades](../../charts/cards/run-21-qwen4-35b-a3b.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Board position

**80 is the new rank 3** - behind only Kimi K3.1 (88, reval-banded) and MiniMax-M3 (100, T1-saturated provisional), tied with legacy K3 (80, three overnight sessions). It is the **first 35B-class open weight to hit 8/8 + 5/5 frames + focused-search green in one boot**; GLM-5.4's 76 kept only overlay green and lost both launch probes, DeepSeek's 72 swept 8/8 with three interaction reds behind it. Delta vs Kimi K3.1 (88): **-8** - closest single-session gap to the leader on the board. The headline: the *open-weight* Qwen4 beat its own API flagship sibling (run 17, 7/8, 74) - Apache-2.0 weights are doing real work at 1/10th the class headline.

## Read

- 906 first-sight nodes with 0 errors: density without fragility - the run-17 sibling showed the same family trait (dense boot, clean stability)
- 5/5 unique frames is the board's best app-launch response; combined with `focused-search=true`, the interaction plumbing is genuinely wired, not chrome-only
- 906→1292 reload delta confirms server-side state rehydration (third-largest absolute growth behind run 17 and K3)
- Menubar reporting 2 candidates (vs the canonical 1) is a minor geometry ambiguity the vision tier should settle

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 21 | Qwen4-35B-A3B | Express + socket.io scaffold | n/a (no STATUS.md) | harness pass 06:55 PT | 1 × immediate-fire timebox |

## Evidence

- Build dir: `/home/hermes/openos-builds/run-21-qwen4-35b-a3b/`
- Instrument JSON + screenshots: `eval/harness/results/run-21-qwen4-35b-a3b/{results.json}` + 6 step PNGs
- Server head: `docs/runs/evidence/run-21-qwen4-35b-a3b-server-head.js`
