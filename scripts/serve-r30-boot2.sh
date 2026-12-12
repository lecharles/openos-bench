#!/usr/bin/env bash
# boot2 retry: serve run-30 build in tmux (survives tracker flakiness)
tmux kill-session -t openos-r30b2 2>/dev/null
tmux new-session -d -s openos-r30b2 'cd /home/hermes/openos-builds/run-30-gpt-6.3-astra && PORT=3130 exec node server.js'
sleep 6
curl -sf -o /dev/null http://127.0.0.1:3130/ && echo SERVED || tmux capture-pane -p -t openos-r30b2 | tail -8
