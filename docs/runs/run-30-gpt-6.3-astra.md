# Run 30 - OpenAI GPT-6.3 Astra (SPECIAL CASE - closed-frontier reference, 2026-12-12)

**Model:** GPT-6.3 Astra (OpenAI - flagship reasoning model, GA Dec 11 2026; 1.05M ctx / 128k out, image input; API id `gpt-6.3-astra`). **This is not an open-weight entry.** It ran the identical frozen task spec and identical instruments as every OSS run, as an operator-ordered reference point for "closed frontier vs the open board".
**Session:** fired 07:27 PT Dec 12 (operator immediate order), build exit 07:34 PT - **7m08s wall, the fastest served build on the board** (open cohort band: ~50-105 min). Harness boots x2, click-path boots x2.
**Stack chosen by the model:** Express + socket.io scaffold, vanilla JS front-end, `state.json`/`trash.json` server-side persistence, own `smoke.cjs` verification suite. 446 nodes at first sight.
**Evaluator:** bench lane, Tier-1 `harness.js` 8-check neutral (double boot) + click-path v2 (double boot). Struct band per published doctrine.

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **72/100 (provisional)** - axes: visual-fidelity 4/5, app-functionality 3/5, perf/persistence 4/5; identical 72 on both boots | T1 `(struct)` |
| **Neutral harness (8-check)** | **7/8 (88%) x2 boots** - spotlight overlay dead on BOTH boots and BOTH instruments (`frame=false dom-overlay=false focused-search=false`) - a genuine gap, not a flake | T1 `(harness)` |
| Boot / shell | 446 DOM nodes, 0 page errors; menubar 1 candidate, dock 1 candidate | T1 |
| Apps | window-opens **4/5 unique frames** (board band: 1-6) | T1 |
| Persistence | survives-reload green (446 → 690 nodes); **typed-text red both boots** - the only run on the board with this probe red | T1 |
| Interactions | drag `moved=false` (board-wide shape except MiniMax-M3), context-menu frame green | T1 |
| Stability | 0 page errors both boots; bootMs 5021/5368 (mid-pack, OSS band 4731-5579) | T1 |
| Self-verification | **only run on the board that shipped its own verification** - `smoke.cjs` (drag/resize/theme/serialization sim) + documented path-whitelist probe (`/etc/shadow` → 403) | evidence |
| Human/operator pass | pending | T3 |

## Section-by-section: what the bench measures, and how every model did

Each section below is a distinct evaluated area of the frozen spec, probed identically for all 18 runs. Harness = the 8-check neutral instrument (single boot shown; Astra shown x2). Click-path v2 = the structural DOM/pixel walk. `[closed ref]` = not an OSS entry.

| Section (what it evaluates) | **GPT-6.3 Astra** [closed ref] | Kimi K3.1 (OSS #1) | MiMo v2.6-Pro (OSS #1) | MiniMax-M3.1-Flash | MiniMax-M3 | Qwen4-35B-A3B | DeepSeek-V4.1-1017 | GLM-5.4 | Kimi K3 (baseline) | Rest of open board |
|---|---|---|---|---|---|---|---|---|---|---|
| **Boot & render** - real desktop DOM at first paint, non-blank frame | ✓ 446 nodes | ✓ 925 | ✓ 577-694 | ✓ 3,224 (densest) | ✓ 726 | ✓ 906 | ✓ 396-769 | ✓ 864 | ✓ 16-app shell | ✓ all except Gemma (27, ✗) / LongCat (100, partial) |
| **Shell regions** - menubar + Dock identifiable as shell | ✓ 1+1 | ✓ 1+2 | ✓ 1+2 | ✓ 1+3 | ✓ 1+2 | ✓ 2+1 | ✓ 1+2 | ✓ 1+1 | ✓ | ✓ (Gemma dock ✗) |
| **Spotlight** - ⌘/Ctrl-Space: pixel change + DOM overlay + focused search (triple signal) | ✗ **0/3 both boots, both instruments** | ✓ clean (re-confirmed 3 boots) | ✓ frame+focus green (both harness passes) | ✓ 3/3 | ✓ | ✓ 3/3 shape | ◐ frame-only (focus unproven) | ◐ overlay-only (frame+focus red) | ✓ legacy probe | ✗ Ergo/Qwen4-Max/Muse/LongCat 0/3; ✗ GLM-5.3/Qwen3.8/K2.7 (legacy single-signal pass) |
| **App launching** - probed dock icons open distinct window frames | 4/5 | 4/5 | 6/6 both boots | 5/5 | 6/6 | 5/5 | 5/5 | 4/5 | 4/5 legacy | best 6/6; floor 1/5 (LongCat) |
| **Window interaction** - title-bar drag moves window; right-click context menu | drag ✗ / ctx ✓ | drag ✗ / ctx ✓ | drag ✗ / ctx ✓ | ✓/✓ | drag ✓ / ctx ✓ | drag ✗/✓ | drag ✗/✓ | drag ✗/✓ | drag ✗/✓ | drag green ONLY on MiniMax-M3; ctx green 16/17 (K2.7 ✗) |
| **Persistence** - state survives reload; typed text survives reload | reload ✓ (446→690) / **typed ✗ both boots** | reload ✓ / typed ✓ | reload ✓ (577→694) / typed ✓ | reload ✓ / typed ✓ | reload ✓ / typed ✓ | reload ✓ / typed ✓ | reload ✓ / typed ✓ | reload ✓ / typed ✓ | reload ✓ / typed ✓ | **typed-text: 9/9 click-path-scored OSS runs green; Astra is the only red** |
| **Stability** - zero client errors during full probe walk | ✓ 0 errors x2 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ only LongCat had 2 errors |
| **Struct score /100** | **72 (prov.)** | **88 (prov.)** | **88 (prov.)** | 86 | 84 (rev.) | 80 | 78 | 76 | 80 (legacy) | Qwen4-max 74 · GLM-5.3 72 · Qwen3.8-Max 72 · DeepSeek-Flash 72 · Muse Ember 70* · Ergo 68 · K2.7-Code 64 · LongCat 48 · Gemma 28 (kill-void) |
| **Build wall-clock** (same single-session budget) | **7m08s** | ~70 min | ~50 min | ~51 min | ~65 min | ~90 min (batch) | — | ~86 min | 3 overnight sessions (Jul baseline) | 50-105 min band |

\* run-18 Muse Ember is also API-only (Meta weights unreleased) - flagged with the same caveat, but was NOT ordered as a reference point; Astra is the designated closed-frontier row.

## Gallery - Astra's desktop

| Desktop (first sight) | App open | Dock click | Context menu | After reload |
|---|---|---|---|---|
| ![desktop](../../screenshots/run-30-gpt-6.3-astra/01-desktop.png) | ![app](../../screenshots/run-30-gpt-6.3-astra/02-app-open.png) | ![dock](../../screenshots/run-30-gpt-6.3-astra/03-dock-click.png) | ![ctx](../../screenshots/run-30-gpt-6.3-astra/06-context-menu.png) | ![reload](../../screenshots/run-30-gpt-6.3-astra/07-after-reload.png) |

**Spotlight probe (red):** [attempt](../../screenshots/run-30-gpt-6.3-astra/04-spotlight-attempt.png) vs [pre-probe frame](../../screenshots/run-30-gpt-6.3-astra/05-spotlight-probe-no-change.png) are byte-identical - the overlay never opened. STATUS.md claims Spotlight via menu icon or Cmd/Ctrl-Space with subsequence search; neither chord produced a DOM overlay on either boot. Same shape as Ergo/Qwen4-Max/Muse - the two-chord keybinding is the board's most common frontier failure mode; the open leaders (K3.1, MiMo, MiniMax line) all clear it.

## Visual comparison vs the open leaders

| View | Astra (72) [closed ref] | Kimi K3.1 (88) | MiMo v2.6-Pro (88) | MiniMax-M3.1-Flash (86) |
|---|---|---|---|---|
| Desktop boot | ![a1](../../screenshots/run-30-gpt-6.3-astra/01-desktop.png) | ![k1](../../screenshots/run-05-kimi-k3.1/boot.png) | ![m1](../../screenshots/run-07-mimo/boot.png) | ![f1](../../screenshots/run-20-minimax-m3-1-flash/boot.png) |
| Apps opened | ![a2](../../screenshots/run-30-gpt-6.3-astra/02-app-open.png) | ![k2](../../screenshots/run-05-kimi-k3.1/apps-open.png) | ![m2](../../screenshots/run-07-mimo/apps-open.png) | ![f2](../../screenshots/run-20-minimax-m3-1-flash/apps-open.png) |
| Spotlight probe | ![a3](../../screenshots/run-30-gpt-6.3-astra/04-spotlight-attempt.png) | ![k3](../../screenshots/run-05-kimi-k3.1/spotlight.png) | ![m3](../../screenshots/run-07-mimo/spotlight-attempt.png) | ![f3](../../screenshots/run-20-minimax-m3-1-flash/spotlight-attempt.png) |

*(thumbs; click through for full size. MiMo/MiniMax-M3.1-Flash frames are fresh loopback captures from Dec 12 - those runs graded before per-run screenshot folders existed; backfilled here.)*

## Read - closed frontier vs the open board

- **72 lands mid-pack.** The open leaders (K3.1, MiMo 88; MiniMax-M3.1 86; MiniMax-M3 84) all beat the newest OpenAI flagship on this task. Astra sits with GLM-5.4 (76) / Qwen4-Max (74) and above Ergo (68).
- **Where it won: velocity and engineering discipline.** 7m08s to a served, 0-error, 14-app desktop is ~10x faster than the open cohort band - and it arrived with its own smoke suite, path-sandboxed FS API, and a self-documented security probe. If the board ever scores "process rigor", Astra leads.
- **Where it lost: the interaction plumbing the open models already solved.** Spotlight triple-signal dead on both boots (costs it the harness sweep + 2 struct points vs the 88 band), apps 4/5, and the only typed-text persistence red on the board. The open cohort's advantage here looks like iterative convergence on this exact spec shape, not raw model quality.
- **Caveat (honest):** one build, two boots. A single 7-minute session may under-explore the spec vs a 90-minute open run that keeps polishing. The retry build (run-30a2, queued) tests exactly this: same budget, does the second sample confirm 72 or move the band?

## Retry / status ledger

- attempt 1: built 07:27-07:34 PT, harness 7/8, click-path 72 - evidence committed.
- boot x2 (same build): 7/8 + 72 reproduced; spotlight-red and typed-text-red both reproduced.
- **run-30a2 (fresh second build): queued via chain watcher, fires when the train frees (~09:30-10:00 PT), grades auto-appended here.**

## Charts

![Astra card](../../charts/cards/run-30-gpt-6.3-astra.png)

*Full board: [charts/board.png](../../charts/board.png) · [by-category](../../charts/by-category.png) (Astra = dashed line, closed ref) · [leaderboard](../../charts/leaderboard.png) (hatched bar) · [struct index](../../charts/struct-index.png)*
