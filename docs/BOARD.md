# The Board - every grade and why

Single page that explains the leaderboard in plain terms. Updated Dec 9 as the
immediate-fire batch posts. Provisional scores carry `(prov.)`; nothing is
silently overwritten - revisions link to their diff notes.

## What this bench is

Every model gets one autonomous session to build a complete macOS-class desktop
on a frozen spec (shell, window manager, Dock, Spotlight, Launchpad, Finder,
apps, persistence) using only the spec + `package.json`. No hand-holding, no
second chances, timeboxed. Morning after, a neutral Playwright instrument
(click-path v2) boots the build and probes eight gates: first sight, app-open,
drag, launchpad, spotlight + launch, context menu, persistence across reload,
error-free boot. Struct /100 is the band score of that pass; the axes are
visual fidelity (30), app functionality (30), agent/VPS apps (25, pending),
perf/persistence (15). **Chart note (Dec 9 fix):** the Agent/VPS-apps axis (25 pts) is a Tier-2 vision pass that no run has been graded on yet - it was rendering as a gray zero bar on every card and reading like a universal failure. It is now excluded from all charts until first measured; no struct score ever included it.

**Instrument honesty rule:** click-path v0.1 (runs 01-04's first pass) scored
"every gate answered = 100". That saturated at the Tier-1 ceiling and is NOT a
perfect desktop. v0.1 numbers were re-graded under v2; the one published
revision so far is MiniMax-M3 below.

## The Board (Dec 9, 06:05 PT)

| # | Model | Struct | Harness | Why that number |
|---|---|---|---|---|
| 1 | **Kimi K3.1** (Moonshot) | **88** | 8/8 x3 boots | Two clean sweeps, re-confirmed over three boots. Lost ceiling: spotlight-launch flaked on one boot and typed-text persistence only proven fresh-state. Reval band doctrine puts 8/8 builds with a single-boot flake at 80-92; K3.1 sits at the top of it. |
| 2 | **MiniMax-M3** | **84** (was 100) | 8/8 v0.1; reval v2 | The famous 100 was the v0.1 saturation artifact. Dec 6 double-boot under v2: every gate green BOTH boots except spotlight auto-focus (red twice - overlay opens, search never takes keyboard focus) plus first-paint variance (70 vs 152 icons; 557 vs 1107 DOM). Real build, real gap. [Diff note](runs/run-04-minimax-m3.md). |
| 3= | **Qwen4-35B-A3B** (open weights, Dec 3) | **80** | **8/8 clean sweep** | Best debut on the board: densest second-place boot (906 DOM nodes), 5/5 apps opened unique frames, persistence 906→1292 nodes, zero page errors, and the ONLY batch model to pass spotlight-focus clean. One boot only - K3.1 doctrine says one-boot green ≠ proven pattern, so it lands at K3's level, not above K3.1. |
| 3= | **Kimi K3** (Jul GA baseline) | **80** | 21/21 legacy | The instrument's founding baseline; graded under the legacy 21-check suite. Kept on the board as the anchor - same number as its own successor's open-weights debut is not an accident. |
| 5 | **GLM-5.4** (Z.ai) | **76** | 8/8 | Clean sweep with one casualty: spotlight-launch flaked single-boot (same probe that punished everyone). Densest shell of the GLM line. Open weights unreleased - API-side run. |
| 6= | **Qwen4-Max** (hosted flagship) | **74** | 7/8 | The headline story of the batch: **Qwen's open-weights 35B outbuilds Qwen's own flagship Max endpoint 80-74.** Red gate: spotlight overlay entirely absent (frame=false, no DOM overlay, no focus). Boot is lighter (486 nodes) than the A3B's and the model's own e2e suite claims (19/19) did not survive neutral probing - self-suite is recorded, never leaderboard-scored. |
| 6= | **GLM-5.3** | **72** | 7/8 | Solid shell, app-open pass rate below the 88-tier; spotlight weak. |
| 6= | **Qwen3.8-Max** | **72** | 7/8 | The previous Qwen flagship - now outsold by its own successor's small open model. Window-manager drag measurable but Finder app depth thin. |
| 6= | **DeepSeek-V4.1-Flash** | **72** | 8/8 neutral | Full gate answers on re-run; overnight crosscheck retained at 7/10 - the delta is the story: fast-flash variants answer gates but skim depth. The 1017 refresh (run-27, queued) tests whether that holds. |
| 10 | **Meta Muse Ember 1.1** (API-only) | **70** | 7/8 | Meta's first datapoint, and the retry is the story: attempt 1 never served (it reached for a Python seed script in a Node task, then stalled on the sandbox wall); the post-fix build shipped 15 apps and 1,460 LOC in ~7 minutes. Chrome is CSS-rich (backdrop blur, `spotIn` animation, dock magnification, 4 wallpapers) but the first sight is thin (177 nodes) and reload is byte-identical 177→177 - deterministic restore, no rehydration growth, so it cannot pay like run-17's 486→985. Spotlight red is the two-chord toggle shape again. **Weights unreleased - not an OSS result.** |
| 11 | **Amazon Ergo 1.0** (1.1T MoE) | **68** | 7/8 | re:Invent flagship, same spotlight-red family, and the weakest boot of the 7/8 tier: 168 DOM nodes at first sight. Scale did not transfer to desktop-building: thin shell, sparse app layer. Big-API-flop angle for the post. |
| 12 | **Kimi-K2.7-Code** | **64** | 7/8 | Pre-K3 specialist control: code-tuned narrow model builds a narrower desktop. The control proves the K-line's jump is real. |
| 13 | **LongCat-2.5** | **48** | 5/8 | Four reds: under-threshold boot (100 DOM), no spotlight, 1/5 apps unique, persistence dead (100→100 nodes) + 2 page errors. Meituan's cat is a chat model cosplaying as an agent. |

## In flight

- **Retry lane (running, tmux `openos-runfire`, since 05:39 PT):** **Meta Muse Ember 1.1 retried clean and is now GRADED at 70** (row above); Flint v1.1 **retried and still did not serve** (post-permission-fix it read a sibling run's build dir instead of writing code - now a behavior problem, see roster row 14); Mistral-Large-4 **retried and still did not serve** (465-line backend, no `public/` - it died on an `/tmp` auto-reject; needs a `/tmp` allowance, not another code retry); MiniMax-M3.1-Flash building now (~06:06 PT).
- **Batch 3 (latest-and-greatest, queued tonight):** MiniMax-M4 (gateway-live today), StepFun Step-5 GA, Gemma 4 26B-A4B, DeepSeek-V4.1-Flash-1017.
- Pending for all rows: Tier-2 vision pass (visual-fidelity upgrade + the 25-pt agent/VPS column). Blocked on the documented Tier-2 infra (docs/EVALUATOR.md), honestly excluded meanwhile.

## Chart set

`charts/board.png` (small multiples), `charts/leaderboard.png` (struct bars),
`charts/by-category.png` (axis groups), `charts/cards/` (per-run histogram).
Regenerated by `scripts/render-grade-charts.py` on every grade post.
