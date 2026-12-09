# Model Roster - the bench, single source of truth

One row per model, run # = build order. Status: `done` / `building` / `queued` / `blocked`. Scores carry tier tags per [docs/EVALUATOR.md](../docs/EVALUATOR.md). `scripts/train.sh` reads the first `queued` row each morning. This file merges the earlier MODELS.md cross-check notes (Nov 19) - no other roster file exists.

**Freshness gate (operator rule, Nov 19):** bench the LATEST refresh of each lineage at slot time; "post-Jul 2026" is a floor, not a target. K3 GA itself was Jul 2026 → the line is already on 3.1, which enters as run 05.

**Instrument ledger (Dec 6):** runs 01-03 graded under click-path v0.1; v2 rewrite landed Nov 25 18:38 PT; run-04 re-verified under v2 twice (100 reproduced - challenge pass in its run doc); runs 05+ native v2. Struct saturates at the T1 ceiling: 100 = every gate answered, not a perfect desktop; vision tier + agent-apps pending before final ranking.

| Run | Model | Lab | Release (verified Nov 19 cross-check) | Slot (PT) | Status | Harness | Struct /100 | Story |
|---|---|---|---|---|---|---|---|---|
| 01 | Kimi K3 (Jul GA) | Moonshot | 2026-07 | baseline | done | 21/21 legacy | 80 | docs/runs/run-01-kimi-k3.md |
| 02 | GLM-5.3 | Z.ai | Aug 10 | Nov 18 (fired 22:10) | done | 7/8 (88%) | 72 | docs/runs/run-02-glm-5.3.md |
| 03 | Qwen3.8-Max | Alibaba | Sep 3 | Nov 19 (fired 03:58, 82 min) | done | 7/8 (88%) | 72 | docs/runs/run-03-qwen3.8-max.md |
| 04 | MiniMax-M3 | MiniMax | Oct 27 | fired Nov 24 07:13, done ~08:18 (~65 min) | done | 8/8 (100%) | 100 (prov., T1-saturated) | docs/runs/run-04-minimax-m3.md |
| 05 | **Kimi K3.1** | Moonshot | verified at slot: `kimi-k3.1-pro` | fired Nov 26 08:14 PT, done ~09:25 (~70 min) | done | 8/8 (100%) - 2nd clean sweep, re-confirmed 11-27 (3 boots); Nov 27 reval: struct band 80-92, spotlight-launch probe flaky, typed-text persistence green fresh-state | **88 (prov.)** | docs/runs/run-05-kimi-k3.1.md |
| 05+ | **GLM-5.4** | Z.ai | Nov 23 (GLM Coding Plan + Z.ai Chat/ZCode rollout; pay-as-you-go API "soon" pending security assessment; open weights unreleased - per operator screenshot 11-25) | blocked Nov 27 (id not live); unblocked - fired Dec 3 05:00 PT, done ~06:25 (~86 min) | done | 8/8 (100%) - clean sweep, fresh-state click-path | **76 (prov.)** - spotlight-launch single-boot flake caveat | docs/runs/run-05-glm-5.4.md |
| 06 | DeepSeek-V4.1-Flash | DeepSeek | Nov refresh (supersedes V4-Flash placeholder) | fired Nov 19 04:13 PT (~72 min, early vs slot); published Nov 26 as run 06 - operator renumber resolves the run-03 alias collision | done | 8/8 (100%) neutral re-run; overnight crosscheck 7/10 retained | 72 (prov.) | docs/runs/run-06-deepseek-v4.1-flash.md |
| 07 | MiMo v2.6-Pro | Xiaomi | Sep 27 | Nov 22 | queued | | | |
| 08 | Kimi-K2.7-Code | Moonshot | Jun 11 (pre-K3 specialist control) | Nov 25 05:00 slot (misfire, fired early - see run-08 story) | done | 7/8 (88%) | 64 (prov.) | docs/runs/run-08-kimi-k2.7-code.md |
| 09 | LongCat-2.0 | Meituan | verify at slot (HF listing unconfirmed) | Nov 24 | queued (slot-time check) | | | |
| 10 | Hunyuan hy4-preview | Tencent | verify at slot | Nov 25 | queued | | | |
| 11 | Qwen3.8-27B | Alibaba | Aug 5 (~6.9M DLs) | Nov 26 | queued | | | |
| 12 | omen-alpha | (key listing) | Nov wildcard | Nov 27 | queued | | | |
| 14 | **Recursive Flint v1.1** | Recursive Superintelligence (US, Richard Socher) | Oct 18 2026; Apache 2.0 open weights HF `recursivesi/flint-v1.1` (40B MoE / 2.5B active, 512k ctx, local-first agentic coding; SOTA claims <50B MoE on SWE-Bench Pro v2 / Terminal-Bench 2.1 / SWE-Bench Verified); verified Dec 6: LIVE + chat-probe OK on Vercel AI Gateway `recursive/flint-v1.1`; not yet in OpenCode Go | Dec 8 slot MISFIRED (train jammed on stale row 07); folded into IMMEDIATE-FIRE Dec 9 run 3 via gateway | queued→firing | | | |
| 13 | **Amazon Ergo 1.0** | Amazon (FMR) | announced Dec 4 2026 (re:Invent); open weights live HF `Amazon-FMR/Ergo` (1.1T MoE, 55B active, permissive Amazon Ergo license); Bedrock GA $1/$3 per M; OpenRouter `amazon/ergo-1.0` listed Dec 4 | Dec 5 slot MISFIRED (same jam); folded into IMMEDIATE-FIRE Dec 9 run 4, API-only via gateway `amazon/ergo-1.0` (chat-probe OK Dec 9) | queued→firing | | | |
| 15 | **MiniCPM5-15B-A2.5B** | OpenBMB (Tsinghua NLP) | Nov 18; verified Dec 6 via HF API: `openbmb/MiniCPM5-15B-A2.5B` (Apache-2.0) + `-GGUF` sibling (98.5k DL); 15B MoE / 2.5B active - self-hostable, run-11-class budget; NOT in Vercel AI Gateway nor OpenCode Go listings (scan 12-06) → HF-weights route, no provider id | Dec 9 (after run-14 slot; next free wildcard number) | queued | | | |
| 17 | **Qwen4** (Qwen4-35B-A3B weights + `qwen4-max` API) | Alibaba | weights Dec 3 HF `Qwen/Qwen4-35B-A3B` (155k DL in 6d; multimodal tag); gateway ids verified live Dec 9: `alibaba/qwen4-35b-a3b`, `alibaba/qwen4-max` | **IMMEDIATE-FIRE Dec 9** (operator order ~21:15 PT: run now, not Dec 10) | building | | | |
| 18 | **Meta Muse Ember 1.1** | Meta | gateway-new Dec 9 (`meta/muse-ember-1.1`), no HF weights found; muse family on gateway: ember/glimmer-30b/spark/image | IMMEDIATE-FIRE Dec 9 run 2 (API-only; OSS status unconfirmed - grade with caveat) | queued | | | |
| 19 | **Mistral-Large-4-1T-A52B** | Mistral | Sep 30 HF (22k DL); gateway `mistral/mistral-large-4` live Dec 9; license "other" - verify OSS terms before publishing claim | IMMEDIATE-FIRE Dec 9 run 5 | queued | | | |
| 20 | **MiniMax-M3.1-Flash** | MiniMax | Oct 17, 134k DL - missed by 12-06 scan (tag bug, fixed); gateway `minimax/minimax-m3.1-flash` live Dec 9 | IMMEDIATE-FIRE Dec 9 run 6 | queued | | | |
| 16+ | wildcards: step-5-preview, DeepSeek-V4.1-Flash-1017 refresh check, muse-glimmer-30b, Nemotron-550B (availability check), Dec drops | various | rolling | daily | queued | | | |

Excluded: GLM-5.3-Vision (tooling mismatch), GLM-Titanium-Preview (too large), Qwen3.8 - no such id, MiniMax-M3-base (no instruct tuning), DeepSeek-R1 (reasoner pre-OS-era) + the retired Nov 18 first-pass model names (superseded by HF re-scan). Dec 6 scan also skipped: google/cellgemma-e4b (on-device) + microsoft/Aion-1.0-Instruct-2.3B (2.3B, sub-bench class), ibm-granite-4.2-3b/8b/30b (enterprise line, not coding-flagship), tencent/Qwen3.8-27B-DSpine-b16 (re-derivative of run-11), DeepSeek-V4-Flash-0731/Pro-0813 + MiMo V2.6-Flash variants + Hy3 + Nemotron-3.5 quants (lineages already rowed at their latest refresh per freshness gate).

Cross-lane build contract (both lanes): rundir `runs/run-<NN>-<slug>/` under the bench runs root, tmux session `openos-run<NN>`, log `run-<NN>-<slug>.log`, state line `<NN> <slug> <rundir>` in the repo-root `.train-state`, model key id from the runs-root `model-ids.map` (not committed). One concurrent build at a time; the train skips if any `openos-run` session is alive.

Corroborating evidence: Hermes' independent crosscheck (Nov 19): K3 10/10 vs GLM 8/10 structural - agrees with Tier-1 ordering (80 vs 72).

Freshness scan: `python3 scripts/scan-roster.py` (weekly, Sundays) writes `docs/roster-scans/<date>.md`; the newest scan wins slot decisions.

Numbering reconciliation (Nov 19, two lanes): the official train state has **Qwen3.8-Max fired 03:58 → run-03** (build order wins). The Hermes lane fired DeepSeek-V4.1-Flash at 04:13 (early vs its Nov 21 slot) and published its story under a run-03 alias. Both artifacts stand; the DeepSeek run carries its crosscheck 7/10 in the board below and awaits Tier-1 click path + operator renumber (likely 04 by fire order, replacing the MiniMax slot, or 06 as scheduled). Not resolved silently in either lane's favor - operator note.
