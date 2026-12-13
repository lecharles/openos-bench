# Run 11 - Qwen3.8-27B (2026-12-12 publish, morning train / Vercel AI Gateway)

**Model:** Qwen3.8-27B (Alibaba, Aug 5 2026, ~6.9M HF DLs) - open weights, dense 27B, served via gateway `qwen3.8-27b`. This is the *previous-generation* mid-size open model; the board's other Qwen rows are the newer Qwen3.8-Max (72), Qwen4-Max (74), and Qwen4-35B-A3B (80).
**Session:** the jammed-slot saga - `.train-state` sat on run 11 for days while later-numbered runs built and published around it. Verified build window (file mtimes): Dec 12 08:41 → 12:47 PT; STATUS.md frozen 12:04 PT; code unchanged after 12:47 PT. The gateway key then hit its provider spend cap on a 17:00 PT worker restart (no-op: the build was already frozen). Publish harness + click path ran Dec 12 ~17:00 PT (boot 1) and 17:02 PT (boot 2). A first 11:00 PT harness pass mid-build was discarded; only post-freeze boots are published.
**Stack chosen by the model:** Express + socket.io, vanilla-JS frontend (no build step, no bundler, no third-party network calls), server-side JSON persistence (`data/state.json`), sandboxed FS API (lexical allow-list + realpath walk, symlink escapes 403). **~4.8k LOC** (3,541 JS + 723 CSS + 76 HTML + 476 server), 12 JS modules, 15 apps.
**Evaluator:** bench lane, Tier-1. `harness.js` 8-check neutral on two boots + `clickpath.js` v2 on boot 1. STATUS.md committed in the rundir - self-report recorded as `self-suite` evidence (62/62 harness + 11/11 probe + 10/10 pixel QA claimed), never leaderboard-scored (EVALUATOR rule 3).

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **84/100 (provisional)** - axes: visual-fidelity 5/5, app-functionality 3/5, perf/persistence 5/5; 546 DOM nodes + 181 icons at first sight, boot 5.1 s, 0 page errors | T1 `(struct)` |
| **Neutral harness (8-check)** | **7/8 (88%) boot 1 → 8/8 (100%) boot 2** - the only boot-1 red was `spotlight.overlay-detect` (all three signals false cold); green on boot 2 via `focused-search=true` with `frame=false dom-overlay=false` - the same "focus-only green" shape as run-27 | T1 `(harness)` |
| Boot / shell | 385 nodes (boot 1, wiped state) / 953 nodes (boot 2, restored windows); menubar 1 candidate (canonical); dock 1-2 candidates | T1 |
| Apps | window-opens **4/5 unique frames both boots** - one dock probe re-rendered an identical frame; below the 5-6/5 ceiling (MiMo, K3.1, M3.1) | T1 |
| Persistence | survives-reload green both boots; boot 1 delta 385→554 (real rehydration growth); boot 2 953→953 (already-restored, byte-identical deterministic restore) | T1 |
| **Typed-text (click path)** | **green**: typed `true`, survived reload `true` - a fresh-state content-persistence pass that MiMo (88) and K3.1 (88) both failed at this probe | T1 |
| Drag (click path) | **red**: measurable but `moved=false` - the board's chronic casualty | T1 |
| Spotlight (click path) | **red** on boot 1: `frame=false, dom-overlay=false, focused-search=false` (two-chord toggle shape); harness boot 2 green on focus - cross-instrument disagreement, single-pass noise pending a second click-path run | T1 |
| Stability | 0 page errors on both boots | T1 |
| Human/operator pass | not yet walked | T3 pending |

**Caveats:** (1) The spotlight verdict straddles instruments exactly like run-07's (harness green / click-path red on different boots) - treated as flaky-probe family noise, not a hard red, but also not a clean sweep. (2) App-functionality landed 3/5 because spotlight-launch and drag both went red on the graded boot while app-open, launchpad, and context-menu went green - hence 84 despite vf/pp ceilings. (3) Boot 2's 953-node first sight is inflated by windows restored from boot 1's session; the clean cold number is 385 (lighter shell than MiMo's 577 or M3.1's 3,224 - depth is in behavior, not DOM mass).

## Board position

**84 (prov.) = rank 4=, tying the revised MiniMax-M3 (84)**, one step below MiniMax-M3.1-Flash (86) and four below the 88 pair (MiMo v2.6-Pro, Kimi K3.1); exact order at publication is 88 / 88 / 86 / **84 (run-11) = 84 (M3)** / 80 / 80 / …. The real story is intra-lineage: **Qwen3.8-27B (84) outbuilds every other Qwen row on the board** - +4 over the new open-weights Qwen4-35B-A3B (80), +10 over Qwen4-Max hosted flagship (74), +12 over Qwen3.8-Max (72). An Aug-2026 dense 27B beating both December Qwen4 rows means the Qwen4 generation regression on this task is real at the small/dense end: the A3B's sparsity trades exactly the long-horizon frontend coherence this build needs. It also decouples LOC from score: 4.8k LOC → 84 vs run-20's 3.2k nodes/18 apps → 86 and run-07's 6.3k → 88; this run buys its place with the board's rarest asset - a *green typed-text* pass at the top tier. [Rolling leaderboard](../comparisons/run-11-rolling-leaderboard.md).

## Read

- The only top-5 build whose content persistence is *proven* by the neutral instrument (typed text survived fresh-state reload) - the "shell persists, content doesn't" signature that capped MiMo and K3.1 does not apply here; its two reds are interaction physics (drag, spotlight-launch), not memory
- 385→554 rehydration growth on a wiped state + 953→953 byte-identical restore on a warm state: both persistence regimes verified clean in one session - the restore path is deterministic, not incidental
- 4/5 unique app frames is the recurring near-miss: one dock launch paints a frame identical to an existing window (likely a dedupe/focus short-circuit in the generic dock probe) - same class of casualty as run-13/17's single app-frame red
- STATUS.md is the second richest committed self-report on the board (after run-07): live curl security probes with 403/400 tables, 83 internal E2E checks, explicit "server on disk == running server" attestation - ideal targeting material for the Tier-2 vision pass
- The slot-jam is process news, not model news: the build is legitimate and frozen-clean; the jam cost us a day of board latency and burned the key spend allowance on no-op restarts. Fix tracked against `scripts/train.sh` line 37 (integer-expression bug on the state parse)

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 11 | Qwen3.8-27B | Express + socket.io, vanilla JS (no build step), server-side JSON state | ~4.8k | 5.1 s | 1 build window (Dec 12 08:41-12:47 PT; slot jammed since Dec 11) |

## Evidence

- Build dir: `/home/hermes/openos-runs/run-11-qwen3.8-27b/` (STATUS.md committed in rundir)
- Harness JSON + screenshots: `eval/harness/results/run-11-qwen3.8-27b/{results.json, evaluator.json}` (boot 1 + click path) and `eval/harness/results/run-11-qwen3.8-27b-boot2/results.json`
- Model's own suite (self-suite, not scored): `e2e/harness.js` 62/62, `e2e/probe2.js` 11/11, `e2e/screenshots.js`+`e2e/pixels.js` 10/10 per STATUS.md
