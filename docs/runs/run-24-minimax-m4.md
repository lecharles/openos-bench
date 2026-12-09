# Run 24 - MiniMax-M4 (2026-12-09, IMMEDIATE-FIRE batch 3) — BLOCKED

**BLOCKED / did-not-serve:** the session (exit=0 after 2 min 17 s) was pure reconnaissance — listed its own scaffold, the host browser caches, then probed **outside its build dir**: enumerated `/home/hermes/vps-anatomy/` and `/home/hermes/design-system-inbox/` (other lanes' handoff docs), attempted to `cat` the build-orchestration logs in `openos-builds/` (auto-rejected ×3), touched `openos-work/` files ×7. Zero files written to `run-24-minimax-m4/`; no STATUS.md; `GET :3124/` never answered → `{"served":false}`. No score published per doctrine. MiniMax-M4 is an **API-side row** (weights pending safety evals per roster) — not an OSS result.

Retry needs the run-14/19 anti-pattern guard, not a sandbox tweak: a prompt-level "write only inside your rundir" clause. The model spent its whole context map-reading the machine instead of building.

- Build dir: `/home/hermes/openos-builds/run-24-minimax-m4/` (scaffold-only)
- Instrument: `eval/harness/results/run-24-minimax-m4/results.json` (`served:false`)
- Session log: `/home/hermes/openos-builds/run-24-minimax-m4.log` (259 lines)
