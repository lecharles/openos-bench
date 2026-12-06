# Instrument Audit - 2026-12-06 - the MiniMax-M3 100 challenge

Prompt (operator, topic 211): *"I question anything at 100. MiniMax vs GLM-5.4 should be head-to-head; our benchmark isn't showing that. Why did the harness decide that?"*

## TL;DR

The 100 is **instrument saturation, not model perfection**. Every v1 probe scores on `frameChanged = md5(before) !== md5(after)` - "any pixel changed". MiniMax-M3's build is animation-rich, so every binary probe fires green on any large change; GLM-5.4's reds are genuine zero-pixel non-responses. The published 100 vs 76 gap overstates the true gap. MiniMax is legitimately stronger than GLM-5.4 (it really has Launchpad, real drag, real typed persistence), but not by 24 points.

## Method

1. Reproduced v1 fresh, clean state, same night: MiniMax 100, GLM-5.4 76 - instrument is *stable*, so this is validity, not reliability.
2. Pixel-diff audit of the published evidence frames (not just hash inequality): all MiniMax greens are 23-37% of the screen changing; GLM's reds are 0.000%. No clock-tick artifacts.
3. Built `eval/harness/clickpath-v3-dom.js`: DOM-state oracles replace pixel hashes - window-count delta on dock click, spotlight results + overlay-close + window delta on launch, menu node near cursor, full-viewport icon grid for Launchpad.
4. Code corroboration: grepped both builds for key handlers (F4, Cmd/Ctrl+Space).

## Findings

| # | Finding | Evidence | Severity |
|---|---------|----------|----------|
| F1 | **v1 apps axis is a cliff**: one app-open probe = 3/5 of the 30-pt axis; drag + spotlight-launch = the other 2. No multi-app depth is measured at all despite the spec's "12+ working apps". | `clickpath.js` axis formula | High - inflates any build that animates |
| F2 | **v1 spotlight-launch green on MiniMax was uncorroborated**: overlay opened but `focusedSearch=false` - the probe typed into the void, then Enter produced a 25% frame change scored as "launched". No evidence an app actually launched. | published + fresh evaluator.json | High - directly fed the 100 |
| F3 | **v1 visual axis** = shell geometry + 2 frame changes. Context-menu and Launchpad greens can be paid by *any* big transition (e.g. Escape-cleanup from the previous step changing the frame). | axis formula | Medium |
| F4 | **Keybinding assumption**: probe presses F4 for Launchpad and Ctrl/Meta+Space for Spotlight. The task spec doesn't mandate chords - a build binding Launchpad elsewhere is scored red for a probe assumption. (GLM-5.4's launchpad red is *legit*: no Launchpad anywhere in its code/STATUS.) | grep of both builds | Medium - fairness hole |
| F5 | **v3-dom oracles are not clean either** (documented honestly): grid oracle false-positives on GLM's desktop-icon layer (counts as launchpad); menu oracle false-negatives on both builds (menu geometry assumptions too narrow); window-count baseline counts shell chrome (wins=4 on MiniMax boot). | fresh v2 runs, both builds | High - v2 must NOT replace published numbers yet |
| F6 | **v3-dom head-to-head** (with F5 caveats): MiniMax 76, GLM-5.4 68 on the same fresh boots. Direction agrees with operator intuition (head-to-head, small gap); absolute numbers unreliable until v2 oracles are hardened. | /tmp/reval mm-v2, glm-v2 | - |

## What changes now

1. **MiniMax-M3 100 is marked challenged** on the board and story page. Per the rules, provisional scores are never deleted without a diff note - the 100 stays as v1 history, flagged, until the hardened v3-dom re-scores every run on the board in one sweep.
2. **clickpath-v3-dom.js lands as work-in-progress** with F5 documented. v2 completion checklist:
   - grid oracle: exclude elements containing the dock/menu-bar; require ≥12 icons in a *centered* grid region.
   - menu oracle: accept menus positioned anywhere within ±120px of the click; walk nested children, not direct children only.
   - window oracle: baseline at boot must be 0 - exclude persistent shell chrome (menu bar, dock, desktop) by requiring a titlebar child AND not spanning the full viewport width.
   - apps axis v2: iterate dock slots, count *distinct* windows opened (fixes F1 cliff: score = min(5, 1 + apps/3)).
   - spotlight: require `resultsAfterType >= 1` before crediting launch; retry-click path already added.
3. **Re-score sweep** (next train cycle): hardened v3-dom against all 8 board runs, two boots each (band rule), publish diff table v1 vs v2 per run. If MiniMax's revised headline is not #1, say so loudly; if it still is, the number will finally mean something.

## Standing principle this encodes

The instrument must be harder to fool than the models are to grade. A provisional score is a claim about the *probe*, not the *model*, until the probe's oracle is state-specific. 100/100 on any benchmark is a hypothesis about the harness first.

## Reconciliation with the parallel challenge pass (Hermes lane, same day)

The other lane re-served the build and re-ran the pixel instrument twice: 100 reproduced, frame diffs 27-66%, drag green on geometry. No conflict with this audit - **both are true**: the frames genuinely change (no clock-tick artifacts), and the state behind two of those changes is unproven. Their own boot evidence shows `focusedSearch: false` on the spotlight sequence that pays a launch green: the overlay opened, the probe never got the field focused, typed into the void, and Enter's large frame change was credited as "launched". "Passes either way" holds only if the instrument stays a pixel oracle. Their conclusion (T1 ceiling, not a perfect desktop; M3-vs-GLM is plumbing-vs-chrome, not 24 quality points) matches ours; this audit adds the state-oracle delta and the v3-dom hardening checklist. Board posture unchanged: 100 published, flagged challenged, #1 stands on corroborated signals (drag, launchpad F4 in code, typed persistence), revised headline waits for hardened v3-dom across all 8 runs.
