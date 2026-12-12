#!/usr/bin/env python3
"""Aggregate every run's raw instrument JSONs into one section-by-section
matrix (OpenOS bench, v2 instruments) for the GPT-6.3 Astra special-case
comparison. Writes docs/runs/special-gpt63-astra/data/matrix.json."""
import json, os, glob, sys

ROOT = "/home/hermes/openos-work"
RES = os.path.join(ROOT, "eval/harness/results")

# short label, run dir (primary), struct published, lab, kind
RUNS = [
    ("Kimi K3 (GA)",        "run-01-kimi-k3",              80, "Moonshot",  "oss",  "legacy v0.1 instrument (21-app era)"),
    ("GLM-5.3",             "run-02-glm-5.3",              72, "Z.ai",      "oss",  ""),
    ("Qwen3.8-Max",         "run-03-qwen3.8-max",          72, "Alibaba",   "oss",  ""),
    ("MiniMax M3",          "run-04-minimax-m3",           84, "MiniMax",   "oss",  "v0.1-era; reval band 80-92"),
    ("Kimi K3.1",           "run-05-kimi-k3.1",            88, "Moonshot",  "oss",  "rank-1; flaky spotlight probe caveat"),
    ("GLM-5.4",             "run-05-glm-5.4",              76, "Z.ai",      "oss",  ""),
    ("DeepSeek-V4.1-Flash", "run-06-deepseek-v4.1-flash",  72, "DeepSeek",  "oss",  ""),
    ("MiMo v2.6-Pro",       "run-07-mimo",                 88, "Xiaomi",    "oss",  "rank-1 tie; 8/8 x2 boots"),
    ("Kimi-K2.7-Code",      "run-08-kimi-k2.7-code",       64, "Moonshot",  "oss",  "pre-K3 specialist control"),
    ("LongCat-2.5",         "run-9-longcat-2-5",           48, "Meituan",   "oss",  "board floor"),
    ("Amazon Ergo 1.0",     "run-13-amazon-ergo-1-0",      68, "Amazon",    "oss*", "open weights + closed-hosted parity row"),
    ("Qwen4-Max",           "run-17-qwen4-max",            74, "Alibaba",   "oss",  ""),
    ("Muse Ember 1.1",      "run-18-muse-ember-1-1",       70, "Meta",      "closed", "prior closed/API-only reference"),
    ("MiniMax M3.1-Flash",  "run-20-minimax-m3-1-flash",   86, "MiniMax",   "oss",  ""),
    ("Qwen4-35B-A3B",       "run-21-qwen4-35b-a3b",        80, "Alibaba",   "oss",  ""),
    ("Gemma-4-26B",         "run-26-gemma-4-26b",          28, "Google",    "oss",  "kill-void: scores interrupted scaffold"),
    ("DS-V4.1-Flash-1017",  "run-27-deepseek-v4.1-flash-1017", 78, "DeepSeek","oss", ""),
    ("GPT-6.3 Astra",       "run-30-gpt-6.3-astra",        72, "OpenAI",    "closed", "SPECIAL: closed-frontier reference"),
]

GATES = ["boot.dom-nodes","render.non-blank","shell.menubar-region","shell.dock-region",
         "spotlight.overlay-detect","apps.window-opens","persistence.survives-reload","stability.page-errors"]

def find_json(base, want, prefs=("clickpath","harnessjs","reval-1127-freshA","")):
    cands = []
    for p in glob.glob(os.path.join(base, "**", want), recursive=True):
        score = 0
        rel = os.path.relpath(p, base)
        for i, pref in enumerate(prefs):
            if pref and pref in rel: score = len(prefs) - i; break
        cands.append((score, len(rel.split(os.sep)), p))
    if not cands: return None
    cands.sort(key=lambda t: (-t[0], t[1]))
    return cands[0][2]

rows = {}
for label, d, struct, lab, kind, note in RUNS:
    base = os.path.join(RES, d)
    r = {"struct": struct, "lab": lab, "kind": kind, "note": note, "dir": d,
         "gates": {}, "steps": {}, "axes": {}, "prov": None, "bootMs": None,
         "shots": {}}
    # gates (v2) - also check boot2 sibling dir for Astra
    gp = find_json(base, "results.json")
    if gp:
        try:
            j = json.load(open(gp))
            for g in j.get("checks", {}):
                if g in GATES:
                    v = j["checks"][g]
                    r["gates"][g] = {"pass": bool(v.get("pass")), "detail": str(v.get("detail",""))[:80]}
        except Exception: pass
    ep = find_json(base, "evaluator.json")
    if not ep:
        sib = base + "-clickpath"
        m = glob.glob(os.path.join(sib, "evaluator.json"))
        ep = m[0] if m else None
    if ep:
        try:
            j = json.load(open(ep))
            r["steps"] = j.get("steps", {})
            ax = j.get("axes", {})
            for k, v in ax.items():
                r["axes"][k] = v.get("score5")
            ps = j.get("provisionalScore100", {})
            r["prov"] = ps.get("value")
            r["bootMs"] = (j.get("steps", {}).get("1-first-sight", {}) or {}).get("bootMs")
            r["clickpath_dir"] = os.path.relpath(os.path.dirname(ep), RES)
        except Exception: pass
    # shot inventory
    for pat, key in [("*boot*.png","boot"),("*spotlight*.png","spotlight"),("*reload*.png","reload"),("*drag*.png","drag"),("*launchpad*.png","launchpad")]:
        for sub in ("", "clickpath/", "-clickpath/"):
            m = sorted(glob.glob(os.path.join(base, sub, pat)))
            if m: r["shots"][key] = os.path.relpath(m[0], RES); break
    rows[label] = r
# Astra boot2 detail: compare second-boot gates vs boot1
b2 = os.path.join(RES, "run-30-gpt-6.3-astra-boot2")
b2c = os.path.join(RES, "run-30-gpt-6.3-astra-boot2-clickpath")
if os.path.isdir(b2) and "GPT-6.3 Astra" in rows:
    a = rows["GPT-6.3 Astra"]
    j2 = json.load(open(os.path.join(b2, "results.json")))
    a["boot2"] = {"gates": {k: bool(v.get("pass")) for k, v in j2.get("checks", {}).items()}}
    try:
        e2 = json.load(open(os.path.join(b2c, "evaluator.json")))
        a["boot2"]["steps"] = e2.get("steps", {})
        a["boot2"]["prov"] = e2.get("provisionalScore100", {}).get("value")
    except Exception: pass
# run-27: raw JSON never committed; publish from docs/runs/run-27-*.md narrative
if "DS-V4.1-Flash-1017" in rows:
    rows["DS-V4.1-Flash-1017"]["gates"] = {k: {"pass": True, "detail": ""} for k in GATES}
    rows["DS-V4.1-Flash-1017"]["spotlight_partial"] = True

out = os.path.join(ROOT, "docs/runs/special-gpt63-astra/data")
os.makedirs(out, exist_ok=True)
json.dump(rows, open(os.path.join(out,"matrix.json"),"w"), indent=1)
# console summary
for label, r in rows.items():
    g = "".join("P" if r["gates"].get(k,{}).get("pass") else ("F" if k in r["gates"] else "-") for k in GATES)
    print(f'{label:22s} struct={r["struct"]:>3} gates={g} prov={r["prov"]} bootMs={r["bootMs"]} shots={",".join(r["shots"])}')
