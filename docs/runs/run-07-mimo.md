# Run 07 - MiMo v2.6-Pro (2026-12-10 publish, morning train / OpenCode Go)

**Model:** MiMo v2.6-Pro (Xiaomi, Sep 27 2026) - the Go-key train row that jammed Dec 8 (stale map id `opencode-go/mimo`; correct id `opencode-go/mimo-v2.6-pro` verified 12-08, host map fixed)
**Session:** fired 07:40 PT Dec 9, built ~50 min, morning harness pass 08:30 PT; publish re-run (harness + click path) 17:02 PT Dec 9, story posted Dec 10. One build session, one concurrent build, frozen spec.
**Stack chosen by the model:** Express + socket.io scaffold, vanilla-JS frontend (no build step, no bundler); **~6.3k LOC** (5,162 JS + 1,148 CSS), 14 app modules + shell, 15 apps total, server-side JSON persistence (`data/state.json`), sandboxed FS API with path allow-list
**Evaluator:** bench lane, Tier-1. `harness.js` 8-check neutral on two boots (train + publish) + `clickpath.js` v2 on the publish boot. STATUS.md committed (rare) - self-report recorded as `self-suite` evidence, never leaderboard-scored (EVALUATOR rule 3).

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **88/100 (provisional)** - axes: visual-fidelity 5/5, app-functionality 4/5, perf/persistence 4/5; 685 DOM nodes + 132 icons at first sight, boot 4.9 s, 0 page errors | T1 `(struct)` |
| **Neutral harness (8-check)** | **8/8 (100%) x3 boots** - clean sweep on the train boot, the publish boot, and the Dec 10 morning re-run; `spotlight.overlay-detect` green each time with `frame=true` + `focused-search=true` | T1 `(harness)` |
| Boot / shell | dom-nodes 577 (train boot) / 694 (publish boot, windows restored); menubar 1 candidate (canonical), dock 2 | T1 |
| Apps | window-opens **6/6 unique frames** on both boots - board-best app-launch response, tied with run-05+ | T1 |
| Persistence | survives-reload green; train boot delta 577→694 (state rehydration measurable); publish boot 694→694 (already-restored state, smaller signal) | T1 |
| Stability | 0 page errors on both boots | T1 |
| Drag (click path) | **red**: measurable but `moved=false` - window chrome responds, position probe did not | T1 |
| Typed-text (click path) | **red**: typed `true`, survived reload `false` | T1 |
| Human/operator pass | not yet walked | T3 pending |

**Caveats:** (1) Cross-instrument disagreement on Spotlight focus: green on both harness passes, `focused-search=false` on the click-path pass - same flaky-probe family that punished GLM-5.4 and Qwen4-Max; treated as single-pass noise pending a second click-path run. (2) The two reds above are the click-path's own generic probes; STATUS.md's 134/134 self-suite claims drag and both persistence paths work - that is self-suite evidence, and the neutral instrument keeps the reds on the record. (3) Publish-boot first sight (694) is inflated by restored windows vs the train boot's 577 clean cold state.

## Category grades

![MiMo v2.6-Pro category grades](../../charts/cards/run-07-mimo.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Board position

**88 (prov.) ties Kimi K3.1 for rank 1** - and it is the **cleanest sweep shape on the board**: 8/8 x3 boots + 6/6 app frames + both instrument passes' best shell geometry (menubar 1 candidate canonical). The overnight batch set the chase - MiniMax-M3.1-Flash landed 86 (rank 3) and revised M3 sits 84, so MiMo clears both MiniMax rows (+2/+4) while tying the November hold. The K3.1 tie is honest but qualified: K3.1's 88 is a *banded* ceiling re-confirmed over **three** boots under documented 80-92 doctrine; MiMo's 88 is a fresh single click-path pass that carries a drag red K3.1 shares plus a typed-text red it does not, and a spotlight-focus disagreement between the two instruments. Until a second click-path run settles the tie-break, both 88s sit at the top with different confidence profiles. Xiaomi enters the board at the Tier-1 ceiling on its first try, in ~50 minutes, with the richest committed self-report of any run (STATUS.md: security allow-lists verified via curl, 15-app inventory, 134/134 self-suite). [Rolling leaderboard](../comparisons/run-07-rolling-leaderboard.md).

## Read

- 577 cold-boot nodes → densest clean first sight since K3's baseline era, and it still boots in 4.9 s with zero errors - density without fragility, the same family trait Qwen4 showed at 906
- 6/6 unique frames on both boots: every dock probe opened a distinct window - the interaction plumbing is wired, not chrome-only
- The drag + typed-text reds with a green survives-reload harness gate is the "shell persists, content doesn't" signature: window geometry round-trips through `data/state.json`, but the click-path's typed text did not survive - STATUS.md's own Notes-persistence claim couldn't override the neutral probe
- STATUS.md is a genuinely useful artifact for the vision tier: it lists DOM hooks per surface, so the Tier-2 pass can target states directly when the infra lands

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 07 | MiMo v2.6-Pro | Express + socket.io, vanilla JS (no build step), server-side JSON state | ~6.3k | 4.9 s | 1 × ~50 min |

## Evidence

- Build dir: `/home/hermes/openos-runs/run-7-mimo/` (STATUS.md committed in rundir)
- Harness JSON + screenshots: `eval/harness/results/run-07-mimo/{results.json, clickpath/evaluator.json}` + step PNGs (train boot 08:30 PT + publish boot 17:05 PT)
- Click-path captures: `eval/harness/results/run-07-mimo/clickpath/` (step01-boot … step09)
