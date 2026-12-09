#!/usr/bin/env python3
"""Roster scan (Sun+Wed): notable open-weight text-gen releases + provider-listing diffs.
Writes docs/roster-scans/<date>.md. Criterion: createdAt >= BASELINE (2026-07-01),
downloads >= MIN_DL, org in the major-lab list or the name matches a known family.
Also diffs the Vercel AI Gateway model listing and the OpenCode Go cached listing
against baselines in eval/ (gateway-models.txt, opencode-models.txt) and reports
NEW model ids since the last scan, then rewrites the baselines."""
import json, re, sys, urllib.request, datetime, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BASELINE = "2026-07-01"
MIN_DL = 10000
ORGS = ["deepseek-ai","Qwen","zai-org","mistralai","meta-llama","google","moonshotai",
        "MiniMaxAI","xai-org","openbmb","nvidia","tencent","XiaomiMiMo","Meituan",
        "stepfun-ai","microsoft","internlm","recursivesi","Amazon-FMR","amazon","ibm-granite"]

def fetch(org):
    # Dec 9 fix: post-K3 flagships (Qwen4, Kimi K3.1-Pro, DS V4.1, MiniMax M3.1)
    # are tagged image-text-to-text; a text-generation-only filter misses them.
    out = []
    for tag in ("text-generation", "image-text-to-text"):
        url = (f"https://huggingface.co/api/models?author={org}"
               f"&pipeline_tag={tag}&sort=createdAt&direction=-1&limit=50")
        req = urllib.request.Request(url, headers={"User-Agent": "openos-bench-roster/1"})
        try:
            out += json.load(urllib.request.urlopen(req, timeout=20))
        except Exception:
            pass
    return out

def base_name(n):
    return re.sub(r"-(AWQ|GPTQ|GGUF|gguf|FP8|fp8|NVFP4|IQ\d\S*|BNB|bnb|MLX|Base|DFlash|DSpark|DFlash)$", "", n)

rows = {}
for org in ORGS:
    for m in fetch(org):
        ca = (m.get("createdAt") or "")[:10]
        if ca >= BASELINE and m.get("downloads", 0) >= MIN_DL:
            b = base_name(m["id"])
            if b not in rows or m["downloads"] > rows[b]["dl"]:
                rows[b] = {"id": m["id"], "ca": ca, "dl": m["downloads"]}

def diff_listing(name, get_ids, baseline_path):
    """Return (new_ids, total_now) and persist the new baseline."""
    try:
        now = sorted(get_ids())
    except Exception as e:
        return (["<fetch failed: %s>" % e], None)
    old = set()
    if os.path.exists(baseline_path):
        old = set(l.strip() for l in open(baseline_path) if l.strip())
    new = [i for i in now if i not in old] if old else []
    with open(baseline_path, "w") as f:
        f.write("\n".join(now) + "\n")
    return (new, len(now))

def gateway_ids():
    req = urllib.request.Request("https://ai-gateway.vercel.sh/v1/models",
                                 headers={"User-Agent": "openos-bench-roster/1"})
    d = json.load(urllib.request.urlopen(req, timeout=30))
    return [m["id"] for m in d["data"]]

def opencode_ids():
    p = os.path.expanduser("~/.cache/opencode/models.json")
    if not os.path.exists(p):
        return []
    return sorted(json.load(open(p)).keys())

gn, gt = diff_listing("gateway", gateway_ids, os.path.join(ROOT, "eval", "gateway-models.txt"))
on, ot = diff_listing("opencode", opencode_ids, os.path.join(ROOT, "eval", "opencode-models.txt"))

today = datetime.date.today().isoformat()
out = os.path.join(ROOT, "docs", "roster-scans", today + ".md")
os.makedirs(os.path.dirname(out), exist_ok=True)
with open(out, "w") as f:
    f.write(f"# Roster scan {today}\n\nCriterion: text-generation weights created on/after {BASELINE} (the K3 baseline month), >= {MIN_DL} downloads.\n\n")
    f.write("| Model | Released | Downloads |\n|---|---|---|\n")
    for r in sorted(rows.values(), key=lambda r: -r["dl"]):
        f.write(f"| {r['id']} | {r['ca']} | {r['dl']:,} |\n")
    f.write(f"\n## Vercel AI Gateway diff ({gt} ids total)\n\nNew since last scan:\n\n")
    for i in gn[:60]:
        f.write(f"- `{i}`\n")
    if not gn:
        f.write("- (none)\n")
    f.write(f"\n## OpenCode Go cache diff ({ot} ids total)\n\nNew since last scan:\n\n")
    for i in on[:60]:
        f.write(f"- `{i}`\n")
    if not on:
        f.write("- (none)\n")
    f.write("\nNew entries here are candidates for the next free wildcard slot; see the roster for tiering.\n")
print(f"wrote {out} ({len(rows)} models; gateway new={len(gn)}; opencode new={len(on)})")
