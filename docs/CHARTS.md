# Grade charts - maintenance

- Canonical data: `charts/category-grades.json` (one row per scored run).
- Axes are the Tier-1 struct `score5` values (0-5) normalized to 0-100. `Agent/VPS Apps` stays `null` ("pending") until the vision-tier pass grades it.
- `struct` is the published headline /100 exactly as on the roster (K3 row is the legacy 80).

## Publishing checklist (bench lane, 211)
1. Add/fix the run row in `charts/category-grades.json` (id, doc, model, provider, color, struct, axes).
2. `python3 scripts/render-grade-charts.py` -> rewrites `charts/cards/<stem>.png`, `charts/board.png`, `charts/leaderboard.png`, `charts/by-category.png`, `charts/struct-index.png`.
3. Commit charts + JSON + roster/doc changes together (`charts: <model> <struct>`).

Provider colors in use: Moonshot `#1a1a1a`, Z.ai `#7b2fbf`, Alibaba `#2563eb`, MiniMax `#e0453a`, DeepSeek `#38bdf8`. Reuse for siblings; pick a new muted tone for new labs.

X lane: `charts/struct-index.png`, `charts/by-category.png`, `charts/board.png` and `charts/leaderboard.png` are the screenshot targets; raw URL = `https://raw.githubusercontent.com/lecharles/openos-bench/main/charts/<file>`.
