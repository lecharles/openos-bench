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

## The Board (Dec 10, 08:45 PT — morning train + batch 3)

| # | Model | Struct | Harness | Why that number |
|---|---|---|---|---|
| 1= | **MiMo v2.6-Pro** (Xiaomi, Sep 27) | **88** | 8/8 x3 boots | Xiaomi debut ties the top on the machine instrument with the board's cleanest sweep shape: 8/8 on all three boots (train + publish + Dec 10 re-run), 6/6 unique app frames both, canonical menubar geometry, 0 page errors, ~50 min, richest committed STATUS.md on the board. Qualified: one click-path pass vs K3.1's three-boot re-confirmation, plus drag + typed-text reds and a spotlight-focus disagreement between the two instruments (green harness x3 / red click-path). A second click-path run settles the tie-break. [Story](runs/run-07-mimo.md). |
| 1= | **Kimi K3.1** (Moonshot) | **88** | 8/8 x3 boots | Two clean sweeps, re-confirmed over three boots. Lost ceiling: spotlight-launch flaked on one boot and typed-text persistence only proven fresh-state. Reval band doctrine puts 8/8 builds with a single-boot flake at 80-92; K3.1 sits at the top of it. |
| 3 | **MiniMax-M3.1-Flash** (open weights, Oct 17) | **86** | 8/8 clean sweep | Densest first sight on the board (3,224 DOM nodes, 0 errors), 5/5 unique frames, spotlight green on all three signals, 18 apps registered. Lands at the top of the single-boot band minus K3.1's two-boot re-confirmation. [Story](runs/run-20-minimax-m3-1-flash.md). |
| 4= | **Qwen3.8-27B** (open weights, Aug) | **84** | 7/8 → 8/8 boot 2 | The jammed-slot release finally landed: previous-gen dense 27B **outbuilds every other Qwen row** (+4 over Qwen4-35B-A3B, +10 over Qwen4-Max). Lands tier-1 behavior with the board's rarest green at the top tier - neutral-instrument **typed-text survived fresh-state reload** - while losing drag + spotlight-launch on the graded boot (harness boot 2 spotlight green focus-only, so a 84-88 band is honest pending a second click-path). ~4.8k LOC, 5.1 s boot, 0 errors x2 boots, both persistence regimes verified clean (385→554 rehydration + byte-identical warm restore). [Story](runs/run-11-qwen3.8-27b.md). |
| 4= | **MiniMax-M3** | **84** (was 100) | 8/8 v0.1; reval v2 | The famous 100 was the v0.1 saturation artifact. Dec 6 double-boot under v2: every gate green BOTH boots except spotlight auto-focus (red twice - overlay opens, search never takes keyboard focus) plus first-paint variance (70 vs 152 icons; 557 vs 1107 DOM). Real build, real gap. [Diff note](runs/run-04-minimax-m3.md). |
| 5= | **Qwen4-35B-A3B** (open weights, Dec 3) | **80** | **8/8 clean sweep** | Best debut of the Qwen4 drop: 906 DOM nodes, 5/5 apps opened unique frames, persistence 906→1292 nodes, zero page errors, and the only batch-1/2 model to pass spotlight-focus clean. One boot only - K3.1 doctrine says one-boot green ≠ proven pattern, so it lands at K3's level, not above K3.1. |
| 5= | **Kimi K3** (Jul GA baseline) | **80** | 21/21 legacy | The instrument's founding baseline; graded under the legacy 21-check suite. Kept on the board as the anchor - same number as its own successor's open-weights debut is not an accident. |
| 7 | **DeepSeek-V4.1-Flash-1017** (Oct refresh) | **78** | 8/8 clean sweep | Batch 3's clean sweep: 5/5 unique dock frames (beats GLM-5.4, which lost both launch probes), 396→769 reload growth, 0 errors - but spotlight passed `frame=true` only (focus unproven) and first paint is half of run-21's density. Lands exactly between those two. **+6 vs run-06 settles that row's open question: the 1017 refresh moves real depth.** [Story](runs/run-27-deepseek-v4-1-flash-1017.md). |
| 8 | **GLM-5.4** (Z.ai) | **76** | 8/8 | Clean sweep with one casualty: spotlight-launch flaked single-boot (same probe that punished everyone). Densest shell of the GLM line. Open weights unreleased - API-side run. |
| 9= | **Qwen4-Max** (hosted flagship) | **74** | 7/8 | The headline story of batch 1: **Qwen's open-weights 35B outbuilds Qwen's own flagship Max endpoint 80-74.** Red gate: spotlight overlay entirely absent (frame=false, no DOM overlay, no focus). Boot is lighter (486 nodes) than the A3B's and the model's own e2e suite claims (19/19) did not survive neutral probing - self-suite is recorded, never leaderboard-scored. |
| 9= | **GLM-5.3** | **72** | 7/8 | Solid shell, app-open pass rate below the 88-tier; spotlight weak. |
| 9= | **Qwen3.8-Max** | **72** | 7/8 | The previous Qwen flagship - now outsold by its own successor's small open model. Window-manager drag measurable but Finder app depth thin. |
| 9= | **DeepSeek-V4.1-Flash** (pre-refresh) | **72** | 8/8 neutral | Full gate answers on re-run; overnight crosscheck retained at 7/10 - the delta is the story: fast-flash variants answer gates but skim depth. Superseded as the line's best by run-27 above (same harness verdict, +6 struct). |
| 13 | **Meta Muse Ember 1.1** (API-only) | **70** | 7/8 | Meta's first datapoint, and the retry is the story: attempt 1 never served (it reached for a Python seed script in a Node task, then stalled on the sandbox wall); the post-fix build shipped 15 apps and 1,460 LOC in ~7 minutes. Chrome is CSS-rich (backdrop blur, `spotIn` animation, dock magnification, 4 wallpapers) but the first sight is thin (177 nodes) and reload is byte-identical 177→177 - deterministic restore, no rehydration growth, so it cannot pay like run-17's 486→985. Spotlight red is the two-chord toggle shape again. **Weights unreleased - not an OSS result.** |
| 14 | **Amazon Ergo 1.0** (1.1T MoE) | **68** | 7/8 | re:Invent flagship, same spotlight-red family, and the weakest boot of the 7/8 tier: 168 DOM nodes at first sight. Scale did not transfer to desktop-building: thin shell, sparse app layer. Big-API-flop angle for the post. |
| 15 | **Kimi-K2.7-Code** | **64** | 7/8 | Pre-K3 specialist control: code-tuned narrow model builds a narrower desktop. The control proves the K-line's jump is real. |
| 16 | **LongCat-2.5** | **48** | 5/8 | Four reds: under-threshold boot (100 DOM), no spotlight, 1/5 apps unique, persistence dead (100→100 nodes) + 2 page errors. Meituan's cat is a chat model cosplaying as an agent. |
| 17 | **Gemma-4-26B-A4B** (open weights) | **28** ⚠ | 3/8 | **Board floor, low-confidence:** session SIGKILLed ~82 s into a 105-min timebox (exit 137, OOM suspected; a non-bench service also squatted :3000 and crashed its in-session boots). 3/8 scores a 411-LOC interrupted scaffold, not the model - retry supersedes this row. Its all-green spotlight probe on a 27-node page is the batch's best evidence that overlay-detect needs the v3 DOM-oracle treatment. [Story](runs/run-26-gemma-4-26b.md). |

## Closed-frontier reference (Dec 12 special case - not an OSS ranking entry)

| Ref | Model | Struct | Harness | Why that number / why it matters |
|---|---|---|---|---|
| ✦ | **OpenAI GPT-6.3 Astra** (API-only, GA Dec 11) - operator-ordered reference point | **72-76 (prov., 2 builds)** | 7/8 x3 boots | The first closed frontier model to run the identical frozen task + instruments. Lands mid-board: below the open leaders K3.1/MiMo (88), M3.1-Flash (86), M3 (84); ≈ GLM-5.4 (76) / Qwen4-Max (74). Wins on velocity (**7m08s served build - ~10x faster than the 50-105 min open band**) and process rigor (only run that shipped its own smoke suite + documented sandboxed-FS security probe); loses the Spotlight triple-signal on both boots and both instruments, 4/5 app frames, and is the only board run where text entry itself failed (typed=False; typed-text survival is the board-wide common loss). **This is data, not a leaderboard row - kept out of the OSS ranking above.** [Full section folder](runs/special-gpt63-astra/README.md) - [section-by-section comparison](runs/special-gpt63-astra/COMPARE.md) + [visual gallery](runs/special-gpt63-astra/gallery.html). Retry build (run-30a2) in flight; results append to the story. |

## In flight

- **Published Dec 12 morning train:** run 11 Qwen3.8-27B (Dec 11-12 slot jam cleared; build legitimate, budget died post-freeze) - graded **84** (prov.), rank 4= ties revised M3, best Qwen lineage row; [story](runs/run-11-qwen3.8-27b.md). Process follow-up: fix `scripts/train.sh` L37 state-parse (`[: 0\n0: integer expression expected`).
- **Published Dec 10 morning train:** run 07 MiMo v2.6-Pro (Go-key row, Dec 8 jam cleared) - graded **88** (prov.), ties rank 1; [story](runs/run-07-mimo.md).
- **Batch 3 (Dec 9 latest-and-greatest) — drained and resolved:** DeepSeek-V4.1-Flash-1017 **graded 78** (row above), Gemma-4-26B-A4B **graded 28, flagged kill-void/retry**; MiniMax-M4 **blocked - did not serve** (pure recon session, 0 files written; probed other lanes' docs outside its rundir - retry needs the "write only in rundir" guard, see [story](runs/run-24-minimax-m4.md)); StepFun Step-5 **blocked - did not serve** (complete 845-LOC backend, zero HTML on the tree; audit retest on :3125 confirmed `GET /`→404 is real, not a startup race - a frontend-only retry would score it, see [story](runs/run-25-step-5.md)).
- **Retry lane (batch 1/2, all closed):** Meta Muse Ember 1.1 retried clean → **70**; MiniMax-M3.1-Flash retried clean → **86**; Flint v1.1 retried and still did not serve (backend-only `server.js` on a hard-coded :3000 → EADDRINUSE, empty `public/`; read a sibling run's build dir instead of writing code - behavior problem, see [story](runs/run-14-flint-v1-1.md)); Mistral-Large-4 retried and still did not serve (465-line backend, no `public/` - died on an `/tmp` auto-reject; needs a `/tmp` allowance, not another code retry, see [story](runs/run-19-mistral-large-4.md)).
- Pending for all rows: Tier-2 vision pass (visual-fidelity upgrade + the 25-pt agent/VPS column). Blocked on the documented Tier-2 infra (docs/EVALUATOR.md), honestly excluded meanwhile.

## Chart set

`charts/board.png` (small multiples), `charts/leaderboard.png` (struct bars),
`charts/by-category.png` (axis groups), `charts/cards/` (per-run histogram).
Regenerated by `scripts/render-grade-charts.py` on every grade post.
