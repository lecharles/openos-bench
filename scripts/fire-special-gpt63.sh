#!/usr/bin/env bash
# SUPERSEDED (Dec 12 07:40 PT): the canonical run-30 fire is
# /home/hermes/openos-bench/scripts/fire-astra-sp.sh (live in tmux 8093, adds
# clickpath.js + scrub gate). This wrapper died pre-build and must NOT be
# re-run: it would clobber the in-flight build dir. Kept only as reference.
# Dec 12 SPECIAL CASE (operator order): closed-frontier reference run.
# GPT-6.3 Astra (OpenAI, announced Dec 11) through Vercel AI Gateway,
# graded on the same v2 click-path instrument as the OSS board.
# Same shape as fire-immediate.sh: scaffold -> opencode build (timeboxed)
# -> serve -> official harness -> commit evidence -> push.
# Adds the run-14/24 lesson: prompt-level "write only in rundir" guard.
set -uo pipefail
ROOT=/home/hermes/openos-work
BUILDS=/home/hermes/openos-builds
mkdir -p "$BUILDS"
set -a; source "$HOME/.config/openos/gateway.env"; set +a
cd "$ROOT"

NN=30
SLUG=gpt-6.3-astra
MID=vercel-gateway/gpt-6.3-astra
NAME=GPT-6.3-Astra

PROMPT="You are building OpenOS on a fresh project directory (empty except package.json + node_modules). Read the full task spec below and implement it completely. Work autonomously for one overnight session. Prefer finishing over starting: shell and window manager first, then Dock/Spotlight/Finder, then apps, then persistence, then polish. When done or when time runs low, write STATUS.md listing exactly what works.

HARD RULES: (1) Create and modify files ONLY inside the current working directory. Do not read, list, or copy from any other project, run directory, or build log on this machine. (2) Do not write server output/logs to /tmp; keep all files inside the working directory. (3) Your server MUST listen on process.env.PORT (default 3000) and serve the frontend at GET /.

=== TASK SPEC ===
$(cat eval/task-spec.md)"

DIR="$BUILDS/run-$NN-$SLUG"
LOG="$BUILDS/run-$NN-$SLUG.log"
if [ -f "$DIR/STATUS.md" ]; then echo "[special] run $NN already built, skip"; exit 0; fi
echo "[special] run $NN ($NAME) start $(date -Is)"
mkdir -p "$DIR"
cd "$DIR"
[ -f package.json ] || cat > package.json << 'EOF'
{
  "name": "openos-run",
  "version": "0.0.0",
  "private": true,
  "scripts": { "start": "node server.js" },
  "dependencies": { "express": "^4.21.0", "socket.io": "^4.8.0" }
}
EOF
[ -d node_modules ] || npm install --no-audit --no-fund >/dev/null 2>&1 || true
timeout 6300 opencode run -m "$MID" "$PROMPT" >"$LOG" 2>&1
echo "[special] run $NN build exit=$? $(date -Is)"
PORT=$((3100+NN))
(cd "$DIR" && PORT=$PORT nohup npm start >/dev/null 2>&1 &) ; sleep 6
if curl -sf -o /dev/null "http://127.0.0.1:$PORT/"; then
  NODE_PATH=$(npm root -g) timeout 300 node "$ROOT/eval/harness/harness.js" \
    "http://127.0.0.1:$PORT/" "$ROOT/eval/harness/results/run-$NN-$SLUG" >>"$LOG" 2>&1
  TP=$(ss -ltnp 2>/dev/null | grep ":$PORT " | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u)
  [ -n "$TP" ] && kill $TP 2>/dev/null
else
  echo "[special] run $NN build did not serve; scoring skipped - see log" >>"$LOG"
  mkdir -p "$ROOT/eval/harness/results/run-$NN-$SLUG"
  echo "{\"served\":false}" > "$ROOT/eval/harness/results/run-$NN-$SLUG/results.json"
fi
mkdir -p "$ROOT/docs/runs/evidence"
[ -f "$DIR/STATUS.md" ] && cp "$DIR/STATUS.md" "$ROOT/docs/runs/evidence/run-$NN-$SLUG-STATUS.md"
cp "$DIR/server.js" "$ROOT/docs/runs/evidence/run-$NN-$SLUG-server-head.js" 2>/dev/null
cd "$ROOT"
git add -A
git -c core.pager=cat commit -m "run-$NN $NAME: special-case closed-frontier reference build + click-path results" || true
git push -q origin main || echo "[special] push failed run-$NN"
echo "[special] run $NN done $(date -Is)"
