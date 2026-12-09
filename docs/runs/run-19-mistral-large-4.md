# Run 19 - Mistral-Large-4 (2026-12-09 publish, IMMEDIATE-FIRE batch 1 retry) — BLOCKED

**Model:** Mistral-Large-4-1T-A52B (Mistral, Sep 30 HF, 22k DLs; gateway `mistral/mistral-large-4` live Dec 9; HF license field **"other"** — OSS terms unverified, do not publish an open-source claim for this row)
**Session:** attempt 1 did-not-serve (stalled probing `/home/hermes/openos-bench/eval/*` outside its dir, zero source written; archived `run-19-mistral-large-4-attempt1/`); **retry fired 05:59 PT** after the sandbox-permission fix, build exit=0 06:05 (~6 min), harness `{served:false}` - scoring skipped.

**BLOCKED / did-not-serve:** the retry was disciplined this time — a real **465-line ESM backend** (Express static host + allow-listed sandboxed FS API with symlink-resolved 403s + server-side JSON persistence to `~/.openos/store.json`), `node --check` green, package.json written. But the session died at its own verification step: `nohup node server.js > /tmp/openos-server.log` tripped the `external_directory (/tmp/*)` auto-reject and the run ended there — **`public/` was never produced** (its own todo list still shows Shell/WM/Dock/14-apps unchecked), so `npm start` served a 404 catch-all. Orphaned :3119 listener killed 06:06 PT. No score published per doctrine.

**Cause one-liner:** complete backend, zero frontend, death-by-`/tmp` — the fix is a `/tmp` allowance (or logging into the rundir), **not another code retry**. No out-of-dir reads on the retry pass (attempt 1 had them; retry stayed inside its rundir — the permission fix changed behavior there, unlike run-14).

- Build dir: `/home/hermes/openos-builds/run-19-mistral-large-4/` (server.js only)
- Instrument: `eval/harness/results/run-19-mistral-large-4/results.json` (`served:false`)
- Server head: `docs/runs/evidence/run-19-mistral-large-4-server-head.js` (465 lines)
- Session log: `/home/hermes/openos-builds/run-19-mistral-large-4.log` (96 lines)
