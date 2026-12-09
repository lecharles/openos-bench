#!/usr/bin/env bash
# OpenOS Bench queue drain - token-free, keeps the train running nonstop (Carlos order, Dec 8 2026).
# Crontab (root, host): */20 * * * * bash /home/hermes/openos-bench/scripts/drain-queue.sh
# Logic: never touch a live worker; score finished builds if the 08:30 pass missed them;
# then start the first `queued` roster row (blocked/deferred rows carry different status text
# and are skipped by train.sh's /queued/ match).
set -uo pipefail
REPO=/home/hermes/openos-bench
LOGDIR=/home/hermes/openos-runs
LOG="$LOGDIR/drain.log"

if tmux ls 2>/dev/null | grep -q '^openos-run'; then exit 0; fi
# gateway batches (worker lane) count as "something alive" too
if pgrep -f "scripts/fire-immediate" >/dev/null; then exit 0; fi
if sudo -u hermes -H tmux ls 2>/dev/null | grep -q 'openos-run'; then exit 0; fi

read -r run slug rundir < "$REPO/.train-state" 2>/dev/null || true
runnum=$(echo "${run:-}" | tr -cd '0-9')

# 1) finished build awaiting neutral scoring -> score it, one action per tick
if [ -n "${rundir:-}" ] && [ -f "$rundir/STATUS.md" ] && [ ! -d "$REPO/eval/harness/results/run-${runnum}-${slug}" ]; then
  echo "[$(date -Is)] drain: scoring run $run ($slug)" >> "$LOG"
  bash "$REPO/scripts/train.sh" finish-last >> "$LOG" 2>&1
  exit 0
fi

# 2) nothing pending -> fire next queued row
out=$(bash "$REPO/scripts/train.sh" start-next 2>&1)
echo "[$(date -Is)] drain: $out" >> "$LOG"
