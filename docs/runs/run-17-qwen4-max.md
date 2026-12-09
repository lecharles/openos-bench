# Run 17 - Qwen4-Max (2026-12-09 publish, IMMEDIATE-FIRE batch 1)

**Model:** Qwen4-Max (Alibaba, `alibaba/qwen4-max` on Vercel AI Gateway; API-side flagship of the Dec 3 Qwen4 drop - the open-weight 35B-A3B is graded separately as run 21)
**Session:** Dec 9 immediate-fire (operator order ~21:15 PT Dec 8), one autonomous session, timeboxed build; harness pass 06:13 PT Dec 9
**Stack chosen by the model:** vanilla JS (ES modules) + Express + socket.io, no build step, no third-party network calls; dependency-free PNG encoder (`lib/png.js`) for seeded images
**Evaluator:** bench lane, Tier-1 `harness.js` 8-check neutral; struct band per click-path v2 doctrine (single boot, band rule applies)

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **74/100 (provisional)** - axes: visual-fidelity 4/5, app-functionality 3/5, perf/persistence 4/5; 486 DOM nodes at boot, 0 page errors | T1 `(struct)` |
| **Neutral harness (8-check)** | **7/8 (88%)** - sole red: `spotlight.overlay-detect` (`frame=false dom-overlay=false focused-search=false`) | T1 `(harness)` |
| Boot / shell | dom-nodes 486 (densest of the 7/8 tier), menubar 1 candidate, dock 2 candidates | T1 |
| Apps | window-opens 4/5 unique frames | T1 |
| Persistence | survives-reload green, nodes 486 → 985 (layout + app state rehydrate) | T1 |
| Stability | 0 page errors | T1 |
| Self-suite (recorded, NOT leaderboard) | model reports `scripts/e2e.js` 19/19, `audit.js` 23/23, 5/5 extra probes; claims all 8 hard requirements + 15 apps + path allow-list 403s | self-suite |
| Human/operator pass | not yet walked | T3 pending |

**Caveat (probe-flake band rule):** spotlight overlay-detect red on a single boot carries the same flake risk proven on the K3.1 Nov 27 reval - the model's own STATUS claims both ⌘-Space and Ctrl+Space chords wired with fuzzy search and Enter-launch. A two-boot reval can revise upward within the band; published score follows the instrument as measured.

## Category grades

![Qwen4-Max category grades](../../charts/cards/run-17-qwen4-max.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Board position

74 slots just above the 72 tier (GLM-5.3 / Qwen3.8-Max / DeepSeek-V4.1-Flash) on DOM density and persistence growth, below GLM-5.4's 76 which kept the spotlight green. Delta vs Kimi K3.1 (88): **-14**. Lineage read: **Qwen3.8-Max 72 → Qwen4-Max 74 at 486 vs unknown-thinner first-sight nodes** - incremental, not a tier jump; the API-flagship and open-weight sibling (run 21, 8/8, struct 80) inverted the usual API-leads-weights pattern this cycle.

## Read

- The 486-node first sight + 486→985 reload delta is the strongest persistence signal in the 7/8 tier - state genuinely rehydrates server-side (`data/state.json`, `sendBeacon` flush)
- STATUS.md is unusually honest and specific (403 proofs named, minimize-not-genie acknowledged, "visual polish validated structurally, not by viewing renders" - model has no vision here); recorded per rule 3 as self-suite, never as the score
- Spotlight red + 4/5 frames is the "chrome-with-partial-plumbing" pattern again: everything stateful passes, the key-chord overlay does not respond to the generic probe

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 17 | Qwen4-Max | vanilla JS ESM + Express + socket.io, no build step | ~14k (self-reported) | harness pass 06:13 PT | 1 × immediate-fire timebox |

## Evidence

- Build dir: `/home/hermes/openos-builds/run-17-qwen4-max/` (STATUS.md in-repo copy: `docs/runs/evidence/run-17-qwen4-max-STATUS.md`)
- Instrument JSON + screenshots: `eval/harness/results/run-17-qwen4-max/{results.json}` + 6 step PNGs
- Server head: `docs/runs/evidence/run-17-qwen4-max-server-head.js`
