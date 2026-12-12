# Section-by-section: GPT-6.3 Astra vs the whole open board

One row per model, sorted by published struct /100. Every ✅/❌ below is a *section* of the bench, defined underneath each table. `—` = section not measured for that run (pre-v2 instrument, blocked run, or clickpath not run). Provenance and reproduction detail in [README.md](README.md).

## Table 1 — Tier-1 harness v2 (8 gates, every scored run)

| Model | Lab | Kind | Struct | boot DOM | render | menubar | dock | spotlight | apps open | persist | 0 errors | Build wall |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Kimi K3.1** | Moonshot | open | 88 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ~70m |
| **MiMo v2.6-Pro** | Xiaomi | open | 88 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ~50m |
| **MiniMax M3.1-Flash** | MiniMax | open | 86 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ~51m |
| **MiniMax M3** | MiniMax | open | 84 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ~65m |
| **Kimi K3 (GA)** | Moonshot | open | 80 | — | — | — | — | — | — | — | — | legacy |
| **Qwen4-35B-A3B** | Alibaba | open | 80 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| **DS-V4.1-Flash-1017** | DeepSeek | open | 78 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| **GLM-5.4** | Z.ai | open | 76 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ~86m |
| **Qwen4-Max** | Alibaba | open | 74 | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | — |
| **GLM-5.3** | Z.ai | open | 72 | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | — |
| **Qwen3.8-Max** | Alibaba | open | 72 | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | 82m |
| **DeepSeek-V4.1-Flash** | DeepSeek | open | 72 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ~72m |
| **GPT-6.3 Astra** 🔒 | OpenAI | **closed** | 72 | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | 7.1m |
| **Muse Ember 1.1** 🔒 | Meta | **closed** | 70 | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | — |
| **Amazon Ergo 1.0** | Amazon | open* | 68 | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | — |
| **Kimi-K2.7-Code** | Moonshot | open | 64 | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | — |
| **LongCat-2.5** | Meituan | open | 48 | ❌ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | — |
| **Gemma-4-26B** | Google | open | 28 | ❌ | ❌ | ✅ | ❌ | ✅ | ❌ | ❌ | ✅ | 1.4m (killed) |

**What each gate is (explained):**

- **boot DOM** (`boot.dom-nodes`) — does the first paint build a *real* DOM (≈300+ nodes) or a blank/one-div shell. Catches 'renders an idea of a desktop'.
- **render** (`render.non-blank`) — pixel truth: screenshot is non-white, non-trivial size. Catches white-page liars.
- **menubar** (`shell.menubar-region`) — a bar actually occupies the macOS top strip; geometry probe, not a styled `<div>` anywhere.
- **dock** (`shell.dock-region`) — same for the bottom strip. Together 3–4 prove *shell shape*.
- **spotlight** (`spotlight.overlay-detect`) — the board's hardest gate: press ⌘-Space and require **three signals**: viewport frame changed, a real overlay entered the DOM, and a focused search input exists. This is where the frontier closed models (Astra, Muse Ember) and the 72-cohort open models fall.
- **apps open** (`apps.window-opens`) — launch 5 probed apps, count *unique* rendered frames (N/5). Catches 'every app is the same window'.
- **persist** (`persistence.survives-reload`) — reload the page: layout/state must survive server-side (node count holds/grows).
- **0 errors** (`stability.page-errors`) — zero JS console errors across the whole session.

## Table 2 — clickpath deep-interactions (9-step scripted user journey)

Only runs with clickpath passes shown; this instrument *does the motion* (drag mouse, type text, press chords) and compares frames.

| Model | Struct | boot | app-open | **drag moves** | launchpad | spotlight | ctx-menu | **typed→reload** | boot ms |
|---|---|---|---|---|---|---|---|---|---|
| **Kimi K3.1** | 88 | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ | 5062 |
| **MiMo v2.6-Pro** | 88 | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ | ❌ | 4887 |
| **MiniMax M3** | 84 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | 5014 |
| **Kimi K3 (GA)** | 80 | ✅ | ✅ | ❌ | ✅ | ❌ | ✅ | ❌ | 4927 |
| **GLM-5.4** | 76 | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ | 4957 |
| **GLM-5.3** | 72 | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | 5579 |
| **Qwen3.8-Max** | 72 | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | 4839 |
| **DeepSeek-V4.1-Flash** | 72 | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | 5257 |
| **GPT-6.3 Astra** | 72 | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | 5021 |
| **Kimi-K2.7-Code** | 64 | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ | 4731 |

**Explained:** drag = window physically moves under scripted mouse; launchpad/spotlight/ctx-menu = overlay actually appears (frame change); typed→reload = text typed into Notes survives a full page reload (real backend persistence, not localStorage theatre).

## Table 3 — Astra, boot 1 vs boot 2 (reproducibility of the special case)

| Gate | boot 1 | boot 2 | Verdict |
|---|---|---|---|
| boot DOM | ✅ | ✅ | stable |
| render | ✅ | ✅ | stable |
| menubar | ✅ | ✅ | stable |
| dock | ✅ | ✅ | stable |
| spotlight | ❌ | ❌ | stable |
| apps open | ✅ | ✅ | stable |
| persist | ✅ | ✅ | stable |
| 0 errors | ✅ | ✅ | stable |

| Clickpath | boot 1 | boot 2 |
|---|---|---|
| drag moves | ❌ | ❌ |
| launchpad | ❌ | ❌ |
| spotlight overlay | ❌ | ❌ |
| spotlight launch | ❌ | ❌ |
| ctx menu | ✅ | ✅ |
| typed survives | ❌ (typed=False) | ❌ (typed=False) |

Provisional struct: boot1 **72**, boot2 **72** — identical. The ❌s are the model's shape, not instrument flake. Full raw JSON: `eval/harness/results/run-30-gpt-6.3-astra*` + this folder's `data/matrix.json`.
