# Comparison - Rolling Leaderboard (through run 05+ GLM-5.4 publish, Dec 3)

Same frozen task spec ([eval/task-spec.md](../../eval/task-spec.md)), same empty-scaffold conditions, same three-tier instrument ([docs/EVALUATOR.md](../EVALUATOR.md)). Previous board: [run-06 board](run-06-rolling-leaderboard.md).

## Leaderboard (structural tier unless tagged otherwise)

| Rank | Run | Model | Date | Struct /100 | Neutral harness (8-check) | Operator (Tier 3) | Sessions |
|---|---|---|---|---|---|---|---|
| **1** | 04 | **MiniMax-M3** | Nov 24 | **100** (prov.) | 8/8 - first clean sweep | not yet walked | 1 × ~65 min |
| **2** | 05 | **Kimi K3.1** | Nov 26 | **88** (prov.; Nov 27 reval band 80-92, launch-probe flake, typed-text green fresh-state) | **8/8 - 2nd clean sweep, 5 boots confirmed** | not yet walked | 1 × ~70 min |
| 3 | 01 | Kimi K3 | Jul | 80 (legacy instrument) | pending re-run | 84 (operator, prov.) | 3 overnight |
| **4** | 05+ | **GLM-5.4** | **Dec 3** | **76 (prov.; single boot, spotlight-launch flake caveat)** | **8/8 - clean sweep, fresh-state click-path** | not yet walked | 1 × ~86 min |
| 5= | 02 | GLM-5.3 | Nov 18 | 72 | 7/8 | not yet walked | 1 × 80 min |
| 5= | 03 | Qwen3.8-Max | Nov 19 | 72 | 7/8 | not yet walked | 1 × 82 min |
| 5= | 06 | DeepSeek-V4.1-Flash | Nov 19 (pub. Nov 26) | 72 (prov.) | 8/8 - but click-path 3 reds (widest instrument split) | not yet walked | 1 × ~72 min |
| 8 | 08 | Kimi-K2.7-Code | Nov 25 | 64 (prov.) | 7/8 | not yet walked | 1 × ~16 min |

## The headline: Z.ai lineage moves, and the 72-tier splits

**GLM-5.3 (72, 7/8, ~80 min) → GLM-5.4 (76, 8/8, ~86 min)** - same budget, +4 struct, harness sweep cleared. The Nov 27 "blocked" row unblocked when the id went live and fired Dec 3; slot honored, not burned. Second cross-generational datapoint on the board (after the Moonshot K-line), this one within Z.ai.

## New tier shape: 72 is no longer one tier

Three runs share "72 geometry" but the interaction evidence separates them: GLM-5.3/Qwen miss harness probes outright; DeepSeek sweeps the harness yet fails three of four click-path interactions; **GLM-5.4 sweeps the harness with spotlight toggle+overlay+focused-search fully green and loses only the two launch-response probes**, and it is the first Nov run **green on typed-text persistence in its own publish-pass** (perf/persistence axis 5/5 - K3.1's green needed a reval patch; GLM-5.4 landed it clean on a fresh-state boot). The axis previously listed board-wide red is now refuted twice.

## Open items carried

- **Drag probe** (`moved=false`): board-wide artifact since run 05, applies uniformly, flagged for operator pass - GLM-5.4 inherits it, no ordering impact.
- **Spotlight-launch flake**: proven flappy on K3.1 reval; GLM-5.4's red is single-boot. A two-boot reval (A/B, fresh state) would convert the caveat to a band, same as row 05.
- **Tier-2 vision pass** still pending infra; all struct scores remain provisional against the full 100-pt rubric (agent/VPS 25 + deep visual 15 excluded).

## Up next

Row 07 **MiMo v2.6-Pro** (overdue since Nov 22 - next queued row), then 09 LongCat-2.0, 10 Hunyuan hy4-preview, 11 Qwen3.8-27B, 12 omen-alpha, December wildcards.

## Evidence

- Stories: [run-05-glm-5.4.md](../runs/run-05-glm-5.4.md) · [run-05-kimi-k3.1.md](../runs/run-05-kimi-k3.1.md) · [run-04-minimax-m3.md](../runs/run-04-minimax-m3.md)
- Instruments: `eval/harness/results/run-05-glm-5.4/` · galleries: `screenshots/run-05-glm-5.4/`
- Prior board: [run-06](run-06-rolling-leaderboard.md) · [run-08](run-08-rolling-leaderboard.md) · [run-04](run-04-rolling-leaderboard.md)
