# run 03 qwen3.8 max (auto-scored)

**Model:** <name, org, release date, weights location>
**Session:** <kickoff → end PT, wall-clock, tokens burned if known>
**Stack chosen by the model:** <language/framework/build, never mandated - recorded as a scored signal>
**Evaluator:** Hermes bench lane, neutral harness `scripts/bench-crosscheck.py` v1

## Machine verdict

| Probe | Result |
|-------|--------|
| boot-paint | |
| apps-render | N/N |
| spotlight open/launch | |
| window drag/maximize/close | |
| persistence across reload | |
| security (shadow/traversal) | |
| **Harness total** | **N/10** |

Adapter config used: `eval/harness-configs/<run>.json` (selector translation only)


## Category grades

![Qwen3.8-Max category grades](../../charts/cards/run-03-qwen3.8-max.png)

*Axes normalized 0-100 (Tier-1 struct); Agent/VPS apps awaits the vision-tier pass. Full board: [charts/board.png](../../charts/board.png).*

## Screenshots

boot / apps-open / spotlight / after-reload from `screenshots/run-NN-<model>/`
+ full-resolution gallery in `runs/run-NN-<model>/screenshots/`

## What impressed

## What didn't

## Verdict vs baseline

<one paragraph: scope, polish, speed, cost vs the K3 bar>

## Tech stack notes

<what the model picked and what it says about its judgment>

## Human pass

Status: queued / done <date> - async, this row does not block the leaderboard.
