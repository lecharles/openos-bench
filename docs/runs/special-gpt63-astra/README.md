# Run-30 SPECIAL CASE — OpenAI GPT-6.3 Astra 🔒 (closed-frontier reference)

**Not an OSS entry.** First closed frontier flagship benched as a reference point against the open-weight board, on operator order (Carlos, topic 211, Dec 12 2026 ~07:25 PT): "assess how the closed source frontier is doing vs the open source one we've been doing."

Label everywhere: **closed / API-only**. GPT-6.3 Astra was announced Dec 11 with no weights — same class of row as run-18 Muse Ember (Meta, closed/API).

- Full section-by-section comparison vs every board model: **[COMPARE.md](COMPARE.md)**
- Visual side-by-side (same probe motions, same instrument): **[gallery.html](gallery.html)**
- Machine-readable matrix: `data/matrix.json`
- Raw instrument JSON + PNGs: `eval/harness/results/run-30-gpt-6.3-astra*`

## Provenance & route

- Model: `openai/gpt-6.3-astra` on the bench gateway provider (bench-scoped access). New listing since Dec 11 — siblings `gpt-6.3-astra-fast` also live; `gpt-6.2-astra` still on the catalog.
- Chat probe Dec 12: `PONG`, gateway routing `finalProvider: openai`, real OpenAI response ids — not a fallback alias.
- OpenCode map-id added + end-to-end PONG before fire (run-07 lesson).

## Method (identical instrument, one deliberate difference)

- Frozen task spec v0 (Nov 19): macOS-class in-browser desktop, 12+ apps, persistence, fs allow-list; scaffold `package.json` = express + socket.io only; ceiling 6300s.
- Builder: `opencode run` autonomous session, then the official instruments: **harness v2 (8 gates)** + **clickpath (9-step scripted user journey)**.
- Difference vs the OSS batches: this fire included a prompt-level **HARD BOUNDARY** guard (write/read only inside rundir) after run-14/24 cheated by cribbing other runs' builds. The OSS rows ran without it; the guard removes a cheat vector, it does not add capability. Noted for scoring honesty.

## Timeline

| When (PT) | Event |
|---|---|
| Dec 12 07:27:12 | fired (`openos-bench/scripts/fire-astra-sp.sh`) |
| 07:34:20 | build exit=0 — **7m08s wall** |
| 07:35:19 | harness v2 + clickpath done, evidence committed + pushed (`70771b2`) |
| 08:41–08:42 | **boot-2 retry** (operator ask): both instruments re-run |

## Results

- **Harness v2: 7/8** — all green except `spotlight.overlay-detect`, dead on all three signals (frame, DOM overlay, focused search).
- **Clickpath: 72 (prov., v2 axes)** — reds: drag doesn't move, launchpad no frame change, spotlight no overlay, typed Notes text doesn't survive reload. Greens: app-open, context menu, 0 errors. Boot ≈5.0s, 163 desktop icons, DOM 683.
- **Boot-2: 7/8 + 72 — exact reproduction.** The ❌s are the model's shape, not instrument flake.
- Self-reported: 14 apps, own `smoke.cjs` DOM-sim suite, `/etc/shadow → 403`, all data inside rundir. Backend hygiene was unusually strong — it was the *only* Dec run to write its own verification harness.

## Where it lands

| vs | struct | read |
|---|---|---|
| Kimi K3.1 / MiMo v2.6-Pro | 88 / 88 | top open beats Astra's shape AND its interactions (both sweep 8/8; drag+typed green) |
| MiniMax M3.1-Flash | 86 | same story, denser build |
| Qwen4-35B / GLM-5.4 | 80 / 76 | still ahead |
| **Astra (this run)** | **72** | mid-board, tied with GLM-5.3 / Qwen3.8-Max / DeepSeek-V4.1-Flash |
| Muse Ember 1.1 (other closed) | 70 | Astra +2; same spotlight signature — closed API models share a blind spot on this gate |

**Speed is the headline:** 7m08s to a served, self-verified, 7/8 desktop vs 50–105 min across the open board — ~8–15× faster at ~90% of the mid-board shape. Struct crown: the open board keeps it, today, on this instrument.

## Caveats

1. Single build sample (two boots, one desktop).
2. Vision tier + Agent/VPS apps axes (25 pts) still pending for *every* row, Astra included — 72 is provisional over measurable axes.
3. 14-app claim is self-report + 5-app harness probe; human pass not yet run.
4. Public copy must not call Astra open — API-only.

## Links

- Roster: `eval/model-roster.md` row 30
- X-lane chart targets: `charts/leaderboard.png`, `charts/by-category.png`, `charts/board.png`, `charts/cards/run-30-gpt-6.3-astra.png`
- Raw: `https://raw.githubusercontent.com/lecharles/openos-bench/main/docs/runs/special-gpt63-astra/…`

## Retry (run-30a2, fresh build)

Fired 08:43:57 PT after the train freed, built 10m35s, exit 0. Harness **7/8** (spotlight red, 3rd consecutive), clickpath **76** (pp 4→5 via typed-text green; same shape otherwise). Two independent builds bracket the result at **72-76 (prov.)** - mid-board, behind the open leaders (88/88/86/84), ≈ GLM-5.4/Qwen4-Max band. Verdict unchanged; see [COMPARE.md](COMPARE.md) Table 3.
