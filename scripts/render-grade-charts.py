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

# Dec 9 fix (operator): axes that no run has ever measured (Agent/VPS apps =
# Tier-2 vision pass, pending infra) are EXCLUDED from all charts instead of
# rendering as gray zero-bars that read like failures. The axis returns to the
# cards automatically as soon as any run carries a value. Struct scores never
# included it (provisional /100 over measurable axes only, docs/EVALUATOR.md).
CATS = [c for c in DATA["categories"]
        if any(r["axes"].get(c["key"]) is not None for r in DATA["runs"])]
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
    tag += "  [closed ref]" if run.get("closed") else ""
    title = f'{run["model"]}  -  struct {run["struct"]}/100{tag}{"  (challenged)" if run.get("challenged") else ""}'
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
f.text(0.5, 0.977, "Tier-1 struct axes, normalized 0-100  -  sorted by published struct score  -  "
       "measured axes only (Agent/VPS = Tier-2 vision pass, pending for all runs, not part of any score)",
       ha="center", fontsize=9, color="#777777")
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
    if r.get("closed"):
        bars[i].set_hatch("//")
        bars[i].set_edgecolor("#ffffff")
    ax.text(i, r["struct"] + 2, str(r["struct"]), ha="center",
            fontsize=12, fontweight="bold")
ax.set_xticks(range(len(RUNS)))
ax.set_xticklabels([f'{r["model"]}\n{r["provider"]}' + ("  [closed ref]" if r.get("closed") else "") for r in RUNS], fontsize=8.5)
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

# --- by-category: AA-style lines, one series per model ---------------------
# Provider colors collide across sibling runs (three Moonshot #1a1a1a), so this
# chart uses a per-run palette; families stay tonally related.
BY_COLOR = {
    "run-01-kimi-k3": "#71717a", "run-05-kimi-k3.1": "#09090b", "run-08-kimi-k2.7-code": "#a1a1aa",
    "run-02-glm-5.3": "#c4a3e8", "run-05-glm-5.4": "#7b2fbf",
    "run-03-qwen3.8-max": "#2563eb", "run-04-minimax-m3": "#e0453a", "run-06-deepseek": "#38bdf8",
}
BY_CATS = [c for c in CATS if c["key"] != "agent"] + [
    {"key": "overall", "label": "Overall\nstruct (75)", "weight": 75, "color": "#111111"}]
xs = list(range(len(BY_CATS)))
f, ax = plt.subplots(figsize=(11, 6.4), dpi=150)
f.patch.set_facecolor("#ffffff")
ax.set_facecolor("#ffffff")
series = []
for run in reversed(RUNS):  # weakest first so leaders draw on top (RUNS is struct-desc)
    pts, ok = [], True
    for c in BY_CATS:
        v = run["struct"] if c["key"] == "overall" else run["axes"].get(c["key"])
        if v is None:
            ok = False
            break
        pts.append(v * 20 if c["key"] != "overall" else v)
    if not ok:
        continue
    col = BY_COLOR.get(run["id"], run["color"])
    closed = bool(run.get("closed"))
    ax.plot(xs, pts, color=col, lw=2.2, zorder=3, ls="--" if closed else "-",
            marker="s" if closed else "o", ms=6, mfc="white", mec=col, mew=2)
    series.append((run, pts, col))
# inline end labels with vertical collision spreading (AA-style)
MIN_GAP = 4.5  # data units on the 0-108 axis
series_sorted = sorted(series, key=lambda s: s[1][-1])
ys = [s[1][-1] for s in series_sorted]
for i in range(1, len(ys)):
    if ys[i] - ys[i - 1] < MIN_GAP:
        ys[i] = ys[i - 1] + MIN_GAP
for (run, pts, col), ly in zip(series_sorted, ys):
    if abs(ly - pts[-1]) > 1.5:
        ax.plot([xs[-1] + 0.06, xs[-1] + 0.12], [pts[-1], ly], color=col, lw=0.8, alpha=0.55, zorder=2)
    ax.text(xs[-1] + 0.16, ly, f'{run["model"]}  ({run["struct"]}){"  CHALLENGED" if run.get("challenged") else ""}{"  CLOSED REF" if run.get("closed") else ""}',
            fontsize=10, fontweight="bold", color=col, va="center", zorder=4)
f.text(0.012, 0.985, "OpenOS Bench - all published results\nTier-1 struct axes, normalized 0-100 - "
       "last column = published struct /100\nAgent/VPS apps pending vision tier for every run - excluded",
       fontsize=10.5, color="#333333", va="top")
ax.set_xticks(xs)
ax.set_xticklabels([c["label"] for c in BY_CATS], fontsize=10)
ax.set_ylim(0, 108)
ax.set_xlim(-0.35, len(xs) - 1 + 2.15)
ax.set_yticks([0, 25, 50, 75, 100])
ax.set_title("Task category grade  -  higher is better", fontsize=15, fontweight="bold", pad=40, loc="left", x=0.012)
ax.grid(axis="y", color="#dddddd", lw=0.7, zorder=0)
for s in ("top", "right", "left"):
    ax.spines[s].set_visible(False)
ax.spines["bottom"].set_color("#aaaaaa")
f.savefig(os.path.join(ROOT, "charts", "by-category.png"), bbox_inches="tight")
plt.close(f)

# --- index: AA Omniscience-style single-metric bars -------------------------
# Descending bars, provider colors, value on top, rotated model labels,
# provider legend chips underneath - matches the AA index screenshot style.
f, ax = plt.subplots(figsize=(11, 6.0), dpi=150)
f.patch.set_facecolor("#ffffff")
ax.set_facecolor("#ffffff")
order = sorted(RUNS, key=lambda r: -r["struct"])
vals = [r["struct"] for r in order]
cols = [r["color"] for r in order]
ax.bar(range(len(order)), vals, width=0.72, color=cols, edgecolor="none", zorder=3)
for i, r in enumerate(order):
    ax.text(i, r["struct"] + 2.5, str(r["struct"]) + ("*" if r.get("challenged") else ""), ha="center", va="bottom",
            fontsize=11, fontweight="bold", color="#111111")
ax.set_xticks(range(len(order)))
ax.set_xticklabels([f'{r["model"]}  ({r["id"].split("-")[1]})' for r in order],
                   fontsize=8.5, rotation=90)
ax.set_ylim(0, 118)
ax.set_yticks([0, 25, 50, 75, 100])
ax.tick_params(axis="x", pad=2)
ax.grid(axis="y", color="#dddddd", lw=0.7, zorder=0)
for s in ("top", "right", "left"):
    ax.spines[s].set_visible(False)
ax.spines["bottom"].set_color("#aaaaaa")
f.text(0.012, 0.985, "OpenOS Bench Struct Index",
       fontsize=14, fontweight="bold", color="#111111", va="top")
f.text(0.012, 0.935, "Higher is better. The index measures how much of the frozen task a model\n"
       "completed at the structural tier (provisional /100 over the 75-pt measurable axes).\n"
       "Bars colored by provider lab - see legend below.  * = score challenged by instrument audit\n"
       "2026-12-06 (docs/instrument-audit-2026-12-06.md) - pending hardened-v2 re-score.",
       fontsize=9.5, color="#555555", va="top")
f.text(0.988, 0.985, "Artificial-Analysis-style index - OpenOS Bench", fontsize=8.5,
       color="#999999", ha="right", va="top")
# provider legend chips (below the rotated labels)
providers = []
for r in order:
    if r["provider"] not in [p[0] for p in providers]:
        providers.append((r["provider"], r["color"]))
import matplotlib.patches as mpatches
handles = [mpatches.Patch(color=c, label=p) for p, c in providers]
ax_leg = f.add_axes([0.012, 0.005, 0.976, 0.03]); ax_leg.axis("off")
ax_leg.legend(handles=handles, loc="center", ncol=len(handles), frameon=False,
              fontsize=8.5, handlelength=1.1, handleheight=1.1, columnspacing=1.4)
f.subplots_adjust(bottom=0.34, top=0.88)
f.savefig(os.path.join(ROOT, "charts", "struct-index.png"), bbox_inches="tight")
plt.close(f)

print(f"rendered {n} cards + board.png + leaderboard.png + by-category.png + struct-index.png")
