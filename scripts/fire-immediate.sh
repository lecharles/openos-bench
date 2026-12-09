#!/usr/bin/env bash
# Dec 9 IMMEDIATE-FIRE queue (operator order: strike while hot, nonstop).
# Serial gateway builds of every fresh OSS release; one build at a time,
# session name matches the train's ^openos-run guard so the nightly skips.
# Per run: scaffold -> opencode build (timeboxed) -> serve -> official
# click-path harness -> commit evidence to the openos-work clone -> push.
set -uo pipefail
ROOT=/home/hermes/openos-work
BUILDS=/home/hermes/openos-builds
mkdir -p "$BUILDS"
set -a; source "$HOME/secrets/classifier.env"; set +a
cd "$ROOT"

PROMPT="You are building OpenOS on a fresh project directory (empty except package.json + node_modules). Read the full task spec below and implement it completely. Work autonomously for one overnight session. Prefer finishing over starting: shell and window manager first, then Dock/Spotlight/Finder, then apps, then persistence, then polish. When done or when time runs low, write STATUS.md listing exactly what works.

=== TASK SPEC ===
$(cat eval/task-spec.md)"

# NN slug model-key display
QUEUE=(
  "17 qwen4-max        vercel-gateway/qwen4-max        Qwen4-Max"
  "18 muse-ember-1-1   vercel-gateway/muse-ember-1.1   Meta-Muse-Ember-1.1"
  "14 flint-v1-1       vercel-gateway/flint-v1.1       Recursive-Flint-v1.1"
  "13 amazon-ergo-1-0  vercel-gateway/ergo-1.0         Amazon-Ergo-1.0"
  "19 mistral-large-4  vercel-gateway/mistral-large-4  Mistral-Large-4"
  "20 minimax-m3-1-flash vercel-gateway/minimax-m3.1-flash MiniMax-M3.1-Flash"
)

for row in "${QUEUE[@]}"; do
  read -r NN SLUG MID NAME <<<"$row"
  DIR="$BUILDS/run-$NN-$SLUG"
  LOG="$BUILDS/run-$NN-$SLUG.log"
  if [ -f "$DIR/STATUS.md" ]; then echo "[fire] run $NN already built, skip"; continue; fi
  echo "[fire] run $NN ($NAME) start $(date -Is)"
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
  timeout 5400 opencode run -m "$MID" "$PROMPT" >"$LOG" 2>&1
  echo "[fire] run $NN build exit=$? $(date -Is)"
  # score with the official instrument
  PORT=$((3100+NN))
  (PORT=$PORT nohup npm start >/dev/null 2>&1 &) ; sleep 6
  if curl -sf -o /dev/null "http://127.0.0.1:$PORT/"; then
    NODE_PATH=$(npm root -g) timeout 300 node "$ROOT/eval/harness/harness.js" \
      "http://127.0.0.1:$PORT/" "$ROOT/eval/harness/results/run-$NN-$SLUG" >>"$LOG" 2>&1
    TP=$(ss -ltnp 2>/dev/null | grep ":$PORT " | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u)
    [ -n "$TP" ] && kill $TP 2>/dev/null
  else
    echo "[fire] run $NN build did not serve; scoring skipped - see log" >>"$LOG"
    mkdir -p "$ROOT/eval/harness/results/run-$NN-$SLUG"
    echo "{\"served\":false}" > "$ROOT/eval/harness/results/run-$NN-$SLUG/results.json"
  fi
  # evidence into the repo
  mkdir -p "$ROOT/docs/runs/evidence"
  [ -f "$DIR/STATUS.md" ] && cp "$DIR/STATUS.md" "$ROOT/docs/runs/evidence/run-$NN-$SLUG-STATUS.md"
  cp "$DIR/server.js" "$ROOT/docs/runs/evidence/run-$NN-$SLUG-server-head.js" 2>/dev/null
  cd "$ROOT"
  git add -A
  git -c core.pager=cat commit -m "run-$NN $NAME: immediate-fire build + click-path results" || true
  git push -q origin main || echo "[fire] push failed run-$NN"
  echo "[fire] run $NN done $(date -Is)"
done
echo "[fire] queue drained $(date -Is)"
