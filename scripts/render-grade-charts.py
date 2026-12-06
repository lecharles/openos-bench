#!/usr/bin/env python3
"""OpenOS Bench - grade charts (AA-style).

Reads charts/category-grades.json and renders:
  charts/cards/<doc-stem>.png   one category histogram per model (for run pages)
  charts/board.png              small-multiples grid, sorted by struct desc (homepage / X lane)
  charts/leaderboard.png        single AA-style bar chart of struct /100 per model

Usage:  python3 scripts/render-grade-charts.py
Update charts/category-grades.json when a run is published (axes + struct), then rerun.
"""
import json, os, sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = json.load(open(os.path.join(ROOT, "charts", "category-grades.json")))
CARDS = os.path.join(ROOT, "charts", "cards")
os.makedirs(CARDS, exist_ok=True)

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "text.color": "#111111",
    "axes.edgecolor": "#999999",
    "axes.labelcolor": "#333333",
    "xtick.color": "#333333",
    "ytick.color": "#666666",
})

CATS = DATA["categories"]
RUNS = sorted(DATA["runs"], key=lambda r: -r["struct"])


def card(run, ax=None, compact=False):
    """Per-model category histogram. Returns (fig, ax) when fig is created here."""
    fig = ax is None
    if ax is None:
        f, ax = plt.subplots(figsize=(5.6, 4.2), dpi=150)
    else:
        f = ax.figure
    ax.set_facecolor("#ffffff")
    f.patch.set_facecolor("#ffffff")

    labels, vals, colors = [], [], []
    for c in CATS:
        v = run["axes"].get(c["key"])
        labels.append(c["label"])
        vals.append(v * 20 if v is not None else 0)
        colors.append(c["color"] if v is not None else "#e8e8e8")

    x = range(len(labels))
    bars = ax.bar(x, [max(v, 2.5) for v in vals], width=0.62,
                  color=colors, edgecolor="none", zorder=3)
    for i, (c, v) in enumerate(zip(CATS, vals)):
        if run["axes"].get(c["key"]) is None:
            ax.text(i, 8, "pending", ha="center", va="bottom",
                    fontsize=8, color="#999999", rotation=90)
        else:
            ax.text(i, v + 2.5, str(v), ha="center", va="bottom",
                    fontsize=11 if compact else 13, fontweight="bold")

    tag = " (legacy)" if run.get("legacy") else ""
    title = f'{run["model"]}  -  struct {run["struct"]}/100{tag}'
    sub = f'OpenOS Bench  -  {run["provider"]}  -  {run["id"]}'
    ax.set_title(title if not compact else title,
                 fontsize=10 if compact else 13, fontweight="bold", pad=18 if compact else 22)
    ax.text(0.5, 1.02 if compact else 1.005, sub, transform=ax.transAxes,
            ha="center", fontsize=6.5 if compact else 9, color="#777777")

    ax.set_xticks(list(x))
    ax.set_xticklabels(labels, fontsize=6.5 if compact else 9)
    ax.set_ylim(0, 112)
    ax.set_yticks([0, 25, 50, 75, 100])
    ax.set_ylabel("grade (0-100)", fontsize=6.5 if compact else 9)
    ax.grid(axis="y", color="#dddddd", lw=0.7, zorder=0)
    for s in ("top", "right", "left"):
        ax.spines[s].set_visible(False)
    ax.spines["bottom"].set_color("#aaaaaa")
    return f, ax


# --- per-model cards -------------------------------------------------------
for run in RUNS:
    stem = os.path.splitext(run["doc"])[0]
    f, ax = card(run)
    f.tight_layout()
    f.savefig(os.path.join(CARDS, f"{stem}.png"), bbox_inches="tight")
    plt.close(f)

# --- board: small multiples ------------------------------------------------
n = len(RUNS)
ncols = 2
nrows = (n + 1) // 2
f, axes = plt.subplots(nrows, ncols, figsize=(11, 4.3 * nrows), dpi=150)
f.suptitle("OpenOS Bench - category grades per model",
           fontsize=16, fontweight="bold", y=0.995)
f.text(0.5, 0.977, "Tier-1 struct axes, normalized 0-100  -  sorted by published struct score",
       ha="center", fontsize=10, color="#777777")
flat = axes.flatten()
for i, run in enumerate(RUNS):
    card(run, ax=flat[i], compact=True)
for j in range(i + 1, len(flat)):
    flat[j].axis("off")
f.subplots_adjust(hspace=0.55, wspace=0.25, top=0.945, bottom=0.045)
f.savefig(os.path.join(ROOT, "charts", "board.png"), bbox_inches="tight")
plt.close(f)

# --- leaderboard: AA-style single axis ------------------------------------
f, ax = plt.subplots(figsize=(11, 5.2), dpi=150)
f.patch.set_facecolor("#ffffff")
ax.set_facecolor("#ffffff")
vals = [r["struct"] for r in RUNS]
bars = ax.bar(range(len(RUNS)), vals, width=0.66,
              color=[r["color"] for r in RUNS], edgecolor="none", zorder=3)
for i, r in enumerate(RUNS):
    ax.text(i, r["struct"] + 2, str(r["struct"]), ha="center",
            fontsize=12, fontweight="bold")
ax.set_xticks(range(len(RUNS)))
ax.set_xticklabels([f'{r["model"]}\n{r["provider"]}' for r in RUNS], fontsize=8.5)
ax.set_ylim(0, 112)
ax.set_yticks([0, 25, 50, 75, 100])
ax.set_title("OpenOS Bench - struct score /100 (higher is better)",
             fontsize=14, fontweight="bold", pad=26)
ax.text(0.5, 1.045, "same frozen task - build a macOS-class desktop in the browser - "
        "new open-weight model per overnight run",
        transform=ax.transAxes, ha="center", fontsize=9, color="#777777")
ax.grid(axis="y", color="#dddddd", lw=0.7, zorder=0)
for s in ("top", "right", "left"):
    ax.spines[s].set_visible(False)
f.tight_layout()
f.savefig(os.path.join(ROOT, "charts", "leaderboard.png"), bbox_inches="tight")
plt.close(f)

print(f"rendered {n} cards + board.png + leaderboard.png")
