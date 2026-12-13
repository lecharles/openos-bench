# Comparison 11 - Rolling Leaderboard (run-11 publish, Dec 12)

Same frozen task spec ([eval/task-spec.md](../../eval/task-spec.md)), same one-session conditions, same three-tier instrument ([docs/EVALUATOR.md](../EVALUATOR.md)). Canonical board: [docs/BOARD.md](../BOARD.md).

## Leaderboard (structural tier unless tagged otherwise)

| Rank | Run | Model | Date | Struct /100 | Neutral harness | Operator (Tier 3) | Sessions |
|---|---|---|---|---|---|---|---|
| 1= | 05 | Kimi K3.1 | Nov | **88** (prov.) | 8/8 x3 boots | not yet walked | 1 × ~70 min |
| 1= | 07 | MiMo v2.6-Pro | Dec 10 | **88** (prov.) | 8/8 x3 boots | not yet walked | 1 × ~50 min |
| 3 | 20 | MiniMax-M3.1-Flash | Dec 9 | **86** (prov.) | 8/8 | not yet walked | 1 × ~55 min |
| **4=** | **11** | **Qwen3.8-27B** | **Dec 12** | **84 (prov.)** | 7/8 → **8/8 boot 2** | not yet walked | 1 build window (slot-jammed Dec 11-12) |
| 4= | 04 | MiniMax-M3 | Nov 24 | 84 (prov., revised from 100) | 8/8 v0.1; reval v2 | not yet walked | 1 × ~65 min |
| 6= | 21 | Qwen4-35B-A3B | Dec 9 | 80 (prov.) | 8/8 | not yet walked | 1 × ~60 min |
| 6= | 01 | Kimi K3 (baseline) | Jul | 80 | legacy 21/21 | 84 (operator, prov.) | 3 overnight |
| 8 | 27 | DeepSeek-V4.1-Flash-1017 | Dec 10 | 78 (prov.) | 8/8 | not yet walked | 1 × ~65 min |
| 9 | 05+ | GLM-5.4 | Dec 5 | 76 (prov.) | 8/8 | not yet walked | 1 × ~86 min |
| 10= | 17 | Qwen4-Max | Dec 9 | 74 (prov.) | 7/8 | not yet walked | 1 × ~50 min |
| 10= | 02 | GLM-5.3 | Nov 18 | 72 | 7/8 | not yet walked | 1 × 80 min |
| 10= | 03 | Qwen3.8-Max | Nov 19 | 72 | 7/8 | not yet walked | 1 × 82 min |
| 10= | 06 | DeepSeek-V4.1-Flash | Nov 19 | 72 (prov.) | 8/8 | not yet walked | 1 × ~72 min |
| ✦ | 30 | GPT-6.3 Astra (closed ref, not OSS rank) | Dec 12 | 72-76 (prov., 2 builds) | 7/8 x3 | operator-ordered | 1 × 7m + retry |
| 13 | 18 | Meta Muse Ember 1.1 | Dec 9 | 70 (prov.) | 7/8 | not yet walked | 1 × ~7 min (retry) |
| 14 | 13 | Amazon Ergo 1.0 | Dec 9 | 68 (prov.) | 7/8 | not yet walked | 1 × ~45 min |
| 15 | 08 | Kimi-K2.7-Code | Nov 25 | 64 (prov.) | 7/8 | not yet walked | 1 × ~16 min |
| 16 | 9 | LongCat-2.5 | Nov | 48 (prov.) | 5/8 | not yet walked | 1 |
| 17 | 26 | Gemma-4-26B-A4B | Dec 9 | 28 ⚠ kill-void | 3/8 | not yet walked | 1 (SIGKILL ~82 s) |

Blocked / did-not-serve (unscored): MiniMax-M4 (run 24), StepFun Step-5 (run 25), Flint v1.1 (run 14), Mistral-Large-4 (run 19).

## Head-to-head: Qwen3.8-27B vs the chase line

| Dimension | Qwen3.8-27B (11) | MiMo (07) | K3.1 (05) | M3.1-Flash (20) | M3 rev. (04) |
|---|---|---|---|---|---|
| Struct /100 | 84 (prov.) | **88** | **88** | 86 | 84 |
| Neutral harness | 7/8 → 8/8 (2 boots) | **8/8 x3** | **8/8 x3** | 8/8 | 8/8 (v0.1) |
| Spotlight | split: harness green (focus-only), click-path red | split (harness green / click-path red) | flaked one boot | green x3 signals | focus red x2 boots |
| Drag | red (`moved=false`) | red | red | green | green |
| **Typed-text survives reload** | **GREEN** | red | green only fresh-state | green | green |
| App frames | 4/5 both boots | **6/6** | 5/5 | 5/5 | 5/5 |
| Cold nodes / icons | 385 / 181 | 577 / 132 | ~550 | 3,224 | ~700-1,100 |
| LOC | ~4.8k | ~6.3k | n/c | ~3.2k | ~6.5k |
| Boot | 5.1 s, 0 errors | 4.9 s, 0 errors | ~5 s | 5.2 s | 5.0 s |

## What the board says now

Run-11 lands the board's most interesting intra-family inversion: **the Aug dense 27B (84) outranks every other Qwen row** - Qwen4-35B-A3B (80), Qwen4-Max (74), Qwen3.8-Max (72) - so the "newer generation = better builder" assumption fails on this task at every Qwen size except the pair swap at rank 1. Against the 88 tier the gap is exactly the two interaction probes everyone keeps dying on (drag, spotlight-launch), minus what run-11 buys back with the tier's rarest green: neutral-instrument typed-text survival that both 88s lack. If the second click-path run settles spotlight as flake, the honest band is 84-88; under single-pass doctrine it sits at 84, rank 4=. The top of the board is untouched; the MiniMax-vs-Moonshot-vs-Xiaomi three-way for the lead now has a fourth dense-model challenger with the best persistence evidence on the board. Tier-2 vision pass remains the gating instrument for the real ordering.

## Evidence

- Run 11 story: [run-11-qwen3.8-27b.md](../runs/run-11-qwen3.8-27b.md) · captures: `eval/harness/results/run-11-qwen3.8-27b/` + `run-11-qwen3.8-27b-boot2/`
- Previous board: [run-08-rolling-leaderboard.md](run-08-rolling-leaderboard.md) · canonical: [BOARD.md](../BOARD.md)
