# Run 14 - Recursive Flint v1.1 (2026-12-08 publish lane, IMMEDIATE-FIRE batch 1 retry) — BLOCKED

**Model:** Recursive Flint v1.1 (Recursive Superintelligence, Richard Socher; Oct 18, Apache 2.0 open weights HF `recursivesi/flint-v1.1`, 40B MoE / 2.5B active; gateway `recursive/flint-v1.1`, chat-probe verified Dec 6)
**Session:** Dec 8 slot MISFIRED (train jam); attempt 1 fired Dec 9 batch 1, stalled sandbox-side (archived `run-14-flint-v1-1-attempt1/` - scaffold only); **retry fired 05:39 PT** after the sandbox-permission fix, build exit=0 05:52 (~12 min), harness `{served:false}` - scoring skipped.

**BLOCKED / did-not-serve:** the post-fix session wrote a real 6.8 KB Express + socket.io backend (`server.js:135` - state/trash JSON persistence, path allow-list) and created `public/css` + `public/js/apps` — but **never filled them: zero index.html, zero frontend JS**. The boot attempt died on `EADDRINUSE :::3000`: the server hard-coded port 3000 instead of the harness `PORT` env, and a non-bench service squats :3000 (same squatter flagged on run-26). Nothing answered on :3114. No score published per doctrine.

**Out-of-dir peek (recorded):** the model ran a whole-filesystem `grep -rl "os.css" /` which surfaced **other runs' trees** — `openos-runs/run-7-mimo/public/index.html` and `openos-builds/run-17-qwen4-max/public/index.html`. It then listed run-17's tree (listing succeeded) and tried to `cat` run-17's STATUS.md + full source inventory — auto-rejected as `external_directory`. Its last recorded intent: *"A previous run's implementation exists on disk. Let me inspect it as a reference."* This is the cribbing behavior the permission fix did not address: **a behavior problem, not a sandbox one** — the retry guard must be prompt-level ("write only inside your rundir, no cross-run reading") plus the harness-side PORT-enforcement note.

- Build dir: `/home/hermes/openos-builds/run-14-flint-v1-1/` (server.js + empty public/, server.log EADDRINUSE trace)
- Instrument: `eval/harness/results/run-14-flint-v1-1/results.json` (`served:false`)
- Server head: `docs/runs/evidence/run-14-flint-v1-1-server-head.js`
- Session log: `/home/hermes/openos-builds/run-14-flint-v1-1.log` (688 lines)
