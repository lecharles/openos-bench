#!/usr/bin/env python3
"""Generate docs/runs/special-gpt63-astra: COMPARE.md, README.md, gallery.html,
shots/*.jpg (compressed). Reads data/matrix.json produced by compare-matrix.py."""
import json, os, glob
from PIL import Image

ROOT = "/home/hermes/openos-work"
RES = os.path.join(ROOT, "eval/harness/results")
OUT = os.path.join(ROOT, "docs/runs/special-gpt63-astra")
SHOTS = os.path.join(OUT, "shots")
os.makedirs(SHOTS, exist_ok=True)
M = json.load(open(os.path.join(OUT, "data/matrix.json")))

GATE_ORDER = ["boot.dom-nodes","render.non-blank","shell.menubar-region","shell.dock-region",
              "spotlight.overlay-detect","apps.window-opens","persistence.survives-reload","stability.page-errors"]
GATE_SHORT = {"boot.dom-nodes":"boot DOM","render.non-blank":"render","shell.menubar-region":"menubar",
              "shell.dock-region":"dock","spotlight.overlay-detect":"spotlight","apps.window-opens":"apps open",
              "persistence.survives-reload":"persist","stability.page-errors":"0 errors"}

WALL = {"Qwen3.8-Max":"82m","MiniMax M3":"~65m","Kimi K3.1":"~70m","GLM-5.4":"~86m",
        "DeepSeek-V4.1-Flash":"~72m","MiMo v2.6-Pro":"~50m","MiniMax M3.1-Flash":"~51m",
        "Gemma-4-26B":"1.4m (killed)","GPT-6.3 Astra":"7.1m","Kimi K3 (GA)":"legacy"}

def gsym(r, g):
    v = r["gates"].get(g)
    if v is None: return "—"
    return "✅" if v.get("pass") else "❌"

def cell_steps(r, key, sub=None):
    s = (r.get("steps") or {}).get(key)
    if s is None: return "—"
    if sub: return "✅" if s.get(sub) else "❌"
    return "✅" if s.get("frameChanged") else "❌"

# ---------- COMPARE.md ----------
order = sorted(M.items(), key=lambda kv: -kv[1]["struct"])
L = []
L.append("# Section-by-section: GPT-6.3 Astra vs the whole open board\n")
L.append("One row per model, sorted by published struct /100. Every ✅/❌ below is a *section* of the bench, defined underneath each table. `—` = section not measured for that run (pre-v2 instrument, blocked run, or clickpath not run). Provenance and reproduction detail in [README.md](README.md).\n")
L.append("## Table 1 — Tier-1 harness v2 (8 gates, every scored run)\n")
L.append("| Model | Lab | Kind | Struct | " + " | ".join(GATE_SHORT[g] for g in GATE_ORDER) + " | Build wall |")
L.append("|---|---|---|---|" + "---|"*len(GATE_ORDER) + "---|")
for name, r in order:
    kind = {"oss":"open","oss*":"open*","closed":"**closed**","legacy":"legacy"}[r["kind"]] if r["kind"]!="oss" else "open"
    red = "—"
    L.append("| **%s**%s | %s | %s | %d | %s | %s |" % (
        name, " 🔒" if r["kind"]=="closed" else "", r["lab"], kind, r["struct"],
        " | ".join(gsym(r,g) for g in GATE_ORDER), WALL.get(name,"—")))
L.append("")
L.append("**What each gate is (explained):**\n")
L.append("- **boot DOM** (`boot.dom-nodes`) — does the first paint build a *real* DOM (≈300+ nodes) or a blank/one-div shell. Catches 'renders an idea of a desktop'.")
L.append("- **render** (`render.non-blank`) — pixel truth: screenshot is non-white, non-trivial size. Catches white-page liars.")
L.append("- **menubar** (`shell.menubar-region`) — a bar actually occupies the macOS top strip; geometry probe, not a styled `<div>` anywhere.")
L.append("- **dock** (`shell.dock-region`) — same for the bottom strip. Together 3–4 prove *shell shape*.")
L.append("- **spotlight** (`spotlight.overlay-detect`) — the board's hardest gate: press ⌘-Space and require **three signals**: viewport frame changed, a real overlay entered the DOM, and a focused search input exists. This is where the frontier closed models (Astra, Muse Ember) and the 72-cohort open models fall.")
L.append("- **apps open** (`apps.window-opens`) — launch 5 probed apps, count *unique* rendered frames (N/5). Catches 'every app is the same window'.")
L.append("- **persist** (`persistence.survives-reload`) — reload the page: layout/state must survive server-side (node count holds/grows).")
L.append("- **0 errors** (`stability.page-errors`) — zero JS console errors across the whole session.")
L.append("")
L.append("## Table 2 — clickpath deep-interactions (9-step scripted user journey)\n")
L.append("Only runs with clickpath passes shown; this instrument *does the motion* (drag mouse, type text, press chords) and compares frames.\n")
L.append("| Model | Struct | boot | app-open | **drag moves** | launchpad | spotlight | ctx-menu | **typed→reload** | boot ms |")
L.append("|---|---|---|---|---|---|---|---|---|---|")
for name, r in order:
    st = r.get("steps") or {}
    if not st: continue
    def s(k, sub="frameChanged"):
        v = st.get(k)
        if v is None or sub not in v: return "—"
        return "✅" if v[sub] else "❌"
    typed = st.get("8-persistence", {})
    tp = "—" if "survived" not in typed else ("✅" if typed["survived"] else "❌")
    L.append("| **%s** | %d | %s | %s | %s | %s | %s | %s | %s | %s |" % (
        name, r["struct"], s("1-first-sight","shellTop"), s("2-app-open"),
        "✅" if st.get("3-drag",{}).get("moved") else ("❌" if "moved" in st.get("3-drag",{}) else "—"),
        s("4-launchpad"), s("5-spotlight"), s("7-context-menu"), tp, r.get("bootMs") or "—"))
L.append("")
L.append("**Explained:** drag = window physically moves under scripted mouse; launchpad/spotlight/ctx-menu = overlay actually appears (frame change); typed→reload = text typed into Notes survives a full page reload (real backend persistence, not localStorage theatre).")
L.append("")
L.append("## Table 3 — Astra, boot 1 vs boot 2 (reproducibility of the special case)\n")
a = M["GPT-6.3 Astra"]
b2 = a.get("boot2", {})
L.append("| Gate | boot 1 | boot 2 | Verdict |")
L.append("|---|---|---|---|")
for g in GATE_ORDER:
    v1 = "✅" if gsym(a,g)=="✅" else ("❌" if gsym(a,g)=="❌" else "—")
    v2 = ("✅" if b2.get("gates",{}).get(g) else "❌") if b2 else "—"
    note = "stable" if v1==v2 else "differs"
    L.append("| %s | %s | %s | %s |" % (GATE_SHORT[g], v1, v2, note))
L.append("")
st1, st2 = a["steps"], (b2.get("steps") or {})
L.append("| Clickpath | boot 1 | boot 2 |")
L.append("|---|---|---|")
for k, lab in [("3-drag","drag moves"),("4-launchpad","launchpad"),("5-spotlight","spotlight overlay"),("6-spotlight-launch","spotlight launch"),("7-context-menu","ctx menu"),("8-persistence","typed survives")]:
    def fmt(s, k=k):
        v=s.get(k,{})
        if k=="8-persistence": return "—" if "survived" not in v else ("✅" if v["survived"] else "❌ (typed=%s)"%v.get("typed"))
        if k=="3-drag": return "—" if "moved" not in v else ("✅" if v["moved"] else "❌")
        return "—" if "frameChanged" not in v else ("✅" if v["frameChanged"] else "❌")
    L.append("| %s | %s | %s |" % (lab, fmt(st1), fmt(st2)))
L.append("")
L.append("Provisional struct: boot1 **72**, boot2 **72** — identical. The ❌s are the model's shape, not instrument flake. Full raw JSON: `eval/harness/results/run-30-gpt-6.3-astra*` + this folder's `data/matrix.json`.")
open(os.path.join(OUT,"COMPARE.md"),"w").write("\n".join(L)+"\n")
print("COMPARE.md", len(L), "lines")

# ---------- gallery ----------
GAL = [n for n,_ in order if n!="Gemma-4-26B" and n!="DeepSeek-V4.1-Flash"]  # keep tight
def pick(r, key):
    p = r["shots"].get(key)
    if not p: return None
    full = os.path.join(RES, p)
    return full if os.path.exists(full) else None

ROWS = {"boot":"first sight","spotlight":"⌘-Space attempt","reload":"after reload"}
made = {}
html = ["<!DOCTYPE html><html><head><meta charset=utf-8><title>OpenOS special run-30: GPT-6.3 Astra vs board — visual compare</title>",
        "<style>body{background:#0b0d10;color:#e6e6e6;font-family:system-ui,sans-serif;margin:24px}h1{font-size:20px}h2{font-size:15px;color:#9ab;margin-top:28px}",
        "table{border-collapse:collapse}td,th{padding:6px;vertical-align:top;font-size:12px}th{color:#8fa;text-align:left}img{width:300px;border-radius:8px;border:1px solid #2a2f36;display:block}",
        ".closed{color:#ffb86c;font-weight:600}.cap{color:#777;font-size:11px;max-width:300px}</style></head><body>",
        "<h1>OpenOS bench — run-30 GPT-6.3 Astra 🔒 special case vs open board</h1>",
        "<div class='cap'>Screenshots from the official clickpath instrument, identical probe motions for every model. Full-res PNG originals live under eval/harness/results/ in the repo.</div>"]

def compress(src, dst, w=640):
    im = Image.open(src); im = im.convert("RGB")
    im.thumbnail((w, 10000))
    im.save(dst, "JPEG", quality=64)

for step, caption in ROWS.items():
    html.append(f"<h2>{caption}</h2><table><tr>")
    # Astra first
    a_rows = [("GPT-6.3 Astra 🔒 b1", pick(a, step)), ("GPT-6.3 Astra 🔒 b2", None)]
    b2shot = os.path.join(RES,"run-30-gpt-6.3-astra-boot2-clickpath", {"boot":"step01-boot.png","spotlight":"step04-spotlight.png","reload":"step08-after-reload.png"}[step])
    if os.path.exists(b2shot): a_rows[1] = ("GPT-6.3 Astra 🔒 b2", b2shot)
    top_oss = [("Kimi K3.1", M["Kimi K3.1"]), ("MiMo v2.6-Pro", M["MiMo v2.6-Pro"]), ("MiniMax M3.1-Flash", M["MiniMax M3.1-Flash"]), ("Qwen4-35B-A3B", M["Qwen4-35B-A3B"]), ("GLM-5.4", M["GLM-5.4"]), ("Muse Ember 1.1 🔒", M["Muse Ember 1.1"])]
    cols = a_rows + [(nm, pick(mm, step)) for nm, mm in top_oss]
    for label, src in cols:
        if not src: 
            html.append(f"<td><div class='cap'>{label}<br>(no shot committed)</div></td>")
            continue
        fn = f"{step}-{label.split()[0].lower().replace('','') if False else os.path.basename(os.path.dirname(src) if 'boot2' in src else src)}-{GATE_ORDER and step}.jpg"
        fn = (label.split()[0]+"-"+step+("-b2" if "b2" in label else "")+".jpg").lower()
        fn = fn.replace("gpt","astra").replace("gpt-6.3","astra")
        if label.startswith("Kimi K3.1"): fn="k31-"+step+".jpg"
        if label.startswith("MiMo"): fn="mimo-"+step+".jpg"
        if label.startswith("MiniMax"): fn="m31f-"+step+".jpg"
        if label.startswith("Qwen4"): fn="q435-"+step+".jpg"
        if label.startswith("GLM"): fn="glm54-"+step+".jpg"
        if label.startswith("Muse"): fn="muse-"+step+".jpg"
        if label.startswith("GPT-6.3") and "b2" not in label: fn="astra-"+step+".jpg"
        compress(src, os.path.join(SHOTS, fn))
        cls = "closed" if "🔒" in label else ""
        html.append(f"<td><b class='{cls}'>{label}</b><br><img src='shots/{fn}'><div class='cap'>{os.path.relpath(os.path.dirname(src), RES)}</div></td>")
    html.append("</tr></table>")
html.append("</body></html>")
open(os.path.join(OUT,"gallery.html"),"w").write("\n".join(html))
print("gallery + shots:", sorted(os.listdir(SHOTS)))
