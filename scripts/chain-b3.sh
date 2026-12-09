#!/usr/bin/env bash
# Batch 3 "latest and greatest" (Dec 9). Waits for the retry chain, then fires
# serially: MiniMax-M4, Step-5 GA, Gemma-4-26B-A4B, DeepSeek-V4.1-Flash-1017.
set -uo pipefail
BUILDS=/home/hermes/openos-builds
while tmux ls 2>/dev/null | grep -q '^openos-run'; do sleep 120; done
python3 - <<'EOF'
s = open('/home/hermes/openos-work/scripts/fire-immediate.sh').read()
i, j = s.index('QUEUE=('), s.index(')\n', s.index('QUEUE=(')) + 2
new_q = '''QUEUE=(
  "24 minimax-m4 vercel-gateway/minimax-m4 MiniMax-M4"
  "25 step-5 vercel-gateway/step-5 StepFun-Step-5"
  "26 gemma-4-26b vercel-gateway/gemma-4-26b Gemma-4-26B-A4B"
  "27 deepseek-v4-1-flash-1017 vercel-gateway/deepseek-v4.1-flash-1017 DeepSeek-V4.1-Flash-1017"
)
'''
s = s[:i] + new_q + s[j:]
s = s.replace('for NN in 14 18 19 20; do', 'for NN in 24 25 26 27; do')
open('/home/hermes/openos-work/scripts/fire-b3.sh', 'w').write(s)
EOF
chmod +x /home/hermes/openos-work/scripts/fire-b3.sh
cd /home/hermes/openos-work && tmux new-session -d -s openos-runfire "bash scripts/fire-b3.sh 2>&1 | tee $BUILDS/fire-b3.log"
