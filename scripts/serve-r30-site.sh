#!/usr/bin/env bash
# persistent static route for the run-30 special-case folder (survives tracker flakiness)
tmux kill-session -t openos-r30site 2>/dev/null
tmux new-session -d -s openos-r30site 'python3 -m http.server 8096 --bind 0.0.0.0 --directory /home/hermes/openos-work/docs/runs/special-gpt63-astra'
sleep 3
curl -sf -o /dev/null -w "gallery:%{http_code} " http://127.0.0.1:8096/gallery.html
curl -sf -o /dev/null -w "readme:%{http_code}\n" http://127.0.0.1:8096/README.md
