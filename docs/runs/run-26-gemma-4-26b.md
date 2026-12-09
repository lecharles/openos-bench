# Run 26 - Gemma-4-26B-A4B (2026-12-09 publish, IMMEDIATE-FIRE batch 3)

**Model:** Gemma-4-26B-A4B (Google — the open-weight Gemma line's newest text release, 26B/4B-active MoE, IT variant `google/gemma-4-26b-a4b-it` on the Vercel gateway live Dec 9)
**Session:** Dec 9 batch 3 immediate-fire; **SIGKILLed at ~82 s (exit 137) of a 105-min timebox**; harness ran at 07:12:41 PT against whatever was on disk
**Stack chosen by the model:** Express + socket.io scaffold; 411 LOC total on disk at kill (server 90, index 34, main.js 133, css 154)
**Evaluator:** bench lane, Tier-1 `harness.js` 8-check neutral; struct band per click-path v2 (single boot, band rule applies) — **but see the void caveat: this is a killed-session scaffold score, not a capability score**

## Score

| Metric | Result | Tier |
|---|---|---|
| **Struct click-path** | **28/100 (provisional, low-confidence)** - axes: visual-fidelity 1/5, app-functionality 2/5, perf/persistence 1/5; 27 DOM nodes at boot, 0 page errors | T1 `(struct)` |
| **Neutral harness (8-check)** | **3/8 (38%)** - green: menubar-region (1 candidate), spotlight.overlay-detect (all three signals), stability (0 errors) | T1 `(harness)` |
| Boot / shell | **boot.dom-nodes red (27 nodes)**, **render.non-blank red (10.5 KB PNG, transparent bg — CSS not loaded)**, **dock-region red (0 candidates)** | T1 |
| Apps | window-opens **2/5 unique frames** | T1 |
| Persistence | survives-reload red, nodes 27 → 27 (dead) | T1 |
| Stability | 0 page errors | T1 |
| Human/operator pass | not yet walked | T3 pending |

**Caveats (this row is a retry candidate, not a verdict):** (1) **The session was SIGKILLed 82 seconds in** — cause unprovable post-hoc (OOM suspected on the 16 GB host; not the 105-min timeout). The 411-line artifact is an interrupted first-draft, exactly the skeleton stage where every eventual 80+ run once sat. (2) The log shows a **non-hermes service squatting on :3000** — the model's in-session boots crashed `EADDRINUSE :::3000` twice (server.js does honor `PORT`, so scoring-boot worked); host-environment friction, not model behavior. (3) **Spotlight green on a 27-node page is a probe artifact** — a hidden overlay div satisfies the generic overlay-detect; with 2/5 frames and no dock, spotlight is NOT credited as working. (4) No STATUS.md; no cross-run peeking detected in the 1,621-line log.

## Category grades

![Gemma-4-26B-A4B category grades](../../charts/cards/run-26-gemma-4-26b.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Board position

**28 is the new board floor**, below LongCat-2.5's 48 (which at least booted 100 nodes and reached 5/8 with a full session). The number is honest but nearly meaningless: it measures ~82 seconds of build. If a clean two-timebox retry lands, that row supersedes this one with a diff note per the no-silent-overwrite rule; until then Gemma-4's real position is "unknown, instrument denied". The one genuine signal inside the kill: 0 page errors on a booting Express/socket.io shell in 82 seconds is fast, correct scaffolding.

## Read

- The 27-node first sight with all-three-green spotlight is the clearest evidence yet that overlay-detect alone can pass on chrome-only markup — feed to the click-path v3 DOM-oracle work (sweep-1209)
- Kill at 82 s + :3000 collision = two host-side infra items to fix before Gemma retries; batch-3's queue design (serial, no port quarantine) punished this run twice
- The menubar candidate that DID pass means the HTML skeleton named its regions correctly — the model understood the spec before it died

## Tech stack table row

| Run | Model | Stack (model's choice) | LOC (fe+srv) | Boot | Sessions |
|---|---|---|---|---|---|
| 26 | Gemma-4-26B-A4B | Express + socket.io scaffold | 411 at kill (session interrupted) | harness pass 07:12 PT | 1 × immediate-fire timebox (SIGKILL exit 137 at ~82 s) |

## Evidence

- Build dir: `/home/hermes/openos-builds/run-26-gemma-4-26b/`
- Instrument JSON + screenshots: `eval/harness/results/run-26-gemma-4-26b/{results.json}` + 6 step PNGs
- Server head: `docs/runs/evidence/run-26-gemma-4-26b-server-head.js`
- Build log: `/home/hermes/openos-builds/run-26-gemma-4-26b.log` (1,621 lines; EADDRINUSE traces at 1472/1583; kill marker in `fire-b3.log`)
