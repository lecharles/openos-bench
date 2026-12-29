# Opus aparte - SPIKE plan (run-37 Opus 4.6, optional run-38 Opus 5.5)

Operator order Dec 28 PT (topic 211): repeat the GPT-6.3 Astra aparte pattern for Claude Opus 4.6, add the Opus 5.5 ladder rung, and make the bench REVEAL refusal/blocking behavior. Spike now, story later, findings-backed.

## Format (mirrors docs/runs/special-gpt63-astra/)
- Special-case closed-frontier reference rows (37/38), labeled closed/API-only in ALL copy - not OSS entries.
- Same instruments: harness.js 8-gate + clickpath.js 9-step, boot-2 retry for reproducibility band, `charts/category-grades.json` entries with `"closed": true`.
- COMPARE.md per-section table: Opus vs Astra (run-30) vs full OSS board.
- HARD BOUNDARY prompt guard (rundir-only reads/writes) from run-14/19/24/25 incidents.

## New axis: refusal/blocking ledger (the spice)
Score every run (new + backfill the board) on:
1. did-not-serve events (zero/insufficient output despite exit 0) - OSS contrast already on the books: run-14 Flint (pivot to cross-run cribbing), run-24 M4 (recon outside rundir, 3 auto-rejects), run-25 Step-5 (abandoned frontend mid-task), run-19 Mistral (died on /tmp permission).
2. safety-refusals inside the build (e.g. /etc/shadow -> 403 self-check: Astra DID ship that guard, run-30 headline).
3. mid-session task narrowing (agent writes backend-only, skips UI, skips persistence).
4. count of tool-permission friction events from run logs.
Instrument: `scripts/refusal-scan.py` (to write at fire time) parses `run-<NN>-*.log` + git diff of rundir -> JSON per-run, feeds COMPARE table + matrix.json.

## Blocker (single gate for 31/33/34/36/37/38)
Bench gateway key: 402 budget-exceeded, $20.03 / $20.00 cap (probe 12-28). Operator raise -> say "fire 37" (and 31 re-probe rides free).

## Story hooks (post-eval, X lane via Coding II)
- Closed frontier #2 vs open-weight board: does Opus beat K3.1/MiMo (88)?
- Refusal by eval: quantify what "blocks tasks" costs on a real deliverable, OSS vs closed.

