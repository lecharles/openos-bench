# Comparison 07 - Rolling Leaderboard (through run-07, MiMo v2.6-Pro)

Same frozen task spec ([eval/task-spec.md](../../eval/task-spec.md)), same empty-scaffold conditions, same three-tier instrument ([docs/EVALUATOR.md](../EVALUATOR.md)). Canonical board: [docs/BOARD.md](../BOARD.md). Previous snapshot: [run-08 board](run-08-rolling-leaderboard.md) (superseded by BOARD.md's Dec 9 immediate-fire batch posts).

## Leaderboard (structural tier unless tagged otherwise)

| Rank | Run | Model | Date | Struct /100 | Neutral harness | Operator (Tier 3) | Sessions |
|---|---|---|---|---|---|---|---|
| **1=** | 05 | **Kimi K3.1** (Moonshot) | Nov 26 | **88** (struct, prov. - banded, 80-92 top) | **8/8 x3 boots** | not yet walked | 1 × ~70 min |
| **1=** | 07 | **MiMo v2.6-Pro** (Xiaomi) | Dec 9 | **88** (struct, prov. - fresh single click-path) | **8/8 x3 boots** + 6/6 app frames both | not yet walked | 1 × ~50 min |
| 3 | 20 | MiniMax-M3.1-Flash (open weights) | Dec 10 | 86 (prov.) | 8/8 clean sweep | not yet walked | 1 × immediate-fire |
| 4 | 04 | MiniMax-M3 | Nov 24 | 84 (revised; was 100 under v0.1) | 8/8 v0.1; reval v2 | not yet walked | 1 × ~65 min |
| 5= | 21 | Qwen4-35B-A3B (open weights) | Dec 9 | 80 (prov.) | 8/8 clean sweep | not yet walked | 1 × immediate-fire |
| 5= | 01 | Kimi K3 (baseline) | Jul | 80 (struct) | 21/21 legacy | 84/100 (operator, prov.) | 3 overnight |
| 7 | 27 | DeepSeek-V4.1-Flash-1017 | Dec 10 | 78 (prov.) | 8/8 clean sweep | not yet walked | 1 × immediate-fire |
| 8 | 05+ | GLM-5.4 (Z.ai) | Dec 3 | 76 (prov.) | 8/8 | not yet walked | 1 × ~86 min |
| 9= | 17 | Qwen4-Max | Dec 9 | 74 (prov.) | 7/8 | not yet walked | 1 × immediate-fire |
| 9= | 02 | GLM-5.3 | Nov 18 | 72 (struct) | 7/8 | not yet walked | 1 × 80 min |
| 9= | 03 | Qwen3.8-Max | Nov 19 | 72 (struct) | 7/8 | not yet walked | 1 × 82 min |
| 9= | 06 | DeepSeek-V4.1-Flash | Nov 19 | 72 (prov.) | 8/8 neutral (crosscheck 7/10) | not yet walked | 1 × ~72 min |
| 13 | 18 | Meta Muse Ember 1.1 (API-only) | Dec 10 | 70 (prov.) | 7/8 | not yet walked | 1 × retry ~7 min |
| 14 | 13 | Amazon Ergo 1.0 | Dec 9 | 68 (prov.) | 7/8 | not yet walked | 1 × immediate-fire |
| 15 | 08 | Kimi-K2.7-Code | Nov 25 | 64 (prov.) | 7/8 | not yet walked | 1 × ~16 min |
| 16 | 09 | LongCat-2.5 | Dec 9 | 48 (prov.) | 5/8 | not yet walked | 1 × batch 2 |
| 17 | 26 | Gemma-4-26B-A4B | Dec 10 | 28 (kill-void, low-confidence) | 3/8 | not yet walked | interrupted ~82 s |

## Head-to-head: MiMo v2.6-Pro vs the board

| Dimension | MiMo (07) | K3.1 (05) | M3.1-Flash (20) | M3 (04) | Qwen4-A3B (21) |
|---|---|---|---|---|---|
| Struct /100 | **88 (prov.)** | **88 (prov., banded)** | 86 | 84 | 80 |
| Neutral harness | **8/8 x3 boots** | 8/8 x3 boots | 8/8 x1 | 8/8 (v0.1 era) | 8/8 x1 |
| App-open frames | **6/6 both boots** | 12/13 dock-click | 5/5 | green | 5/5 |
| Spotlight focus probe | green BOTH harness boots / red on click-path pass | flaked one boot | green all three signals | red twice (reval) | green (one boot) |
| Window drag | red (measurable, no move) | red | n/c | green | green |
| Typed-text persistence | **red** | only proven fresh-state | n/c | green | n/c |
| Cold-boot DOM | 577 (685 click-path) | n/c | 3,224 (board-densest) | 70/152 icon variance | 906 |
| STATUS.md | **committed, 134/134 self-suite** | yes | yes | yes | no |
| Sessions | 1 × ~50 min | 1 × ~70 min | immediate-fire | 1 × ~65 min | immediate-fire |

## What the board says now

Xiaomi debuts at the Tier-1 ceiling: **88 ties Kimi K3.1 for rank 1** and outcrops the overnight MiniMax-M3.1-Flash (86) - and run-07 posts the board's cleanest sweep shape: 8/8 on three boots now (train + publish + Dec 10 re-run), 6/6 unique app frames on both scored boots, canonical shell geometry, zero page errors, in ~50 minutes. The tie stays qualified rather than a coronation: K3.1's 88 was re-confirmed across three boots and banded under documented doctrine, while MiMo's is one click-path pass that also carries a drag red K3.1 shares and a typed-text red it does not, plus a cross-instrument spotlight-focus disagreement (green on both harness passes, red on the click-path pass). One second click-path run settles it; until then both 88s sit at the top with different confidence profiles.

Lineage context: three of the top four are now the December drop wave (MiMo 88, M3.1-Flash 86, M3 84 revised), with K3.1 the November hold. MiMo beats the earlier MiMo-class expectations and every API-path debut in the batch (Muse 70, Ergo 68) by double digits. The Dec 8 train jam (stale map id, not a provider outage) cost ~24 h, not quality - the fixed row published with the richest committed STATUS.md of any run. Tier-2 vision pass remains the gating instrument for the real ordering; the retry lane closed overnight (Flint + Mistral still did-not-serve, M4/Step-5 blocked, Gemma kill-void retry pending).

## Evidence

- Run 07 story: [run-07-mimo.md](../runs/run-07-mimo.md) · captures: `eval/harness/results/run-07-mimo/` (harness + clickpath)
- Canonical board: [docs/BOARD.md](../BOARD.md) · Prior snapshots: [run-08](run-08-rolling-leaderboard.md) · [run-05+](run-05-glm-5.4-rolling-leaderboard.md) · [run-06](run-06-rolling-leaderboard.md)
