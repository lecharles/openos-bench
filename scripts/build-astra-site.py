#!/usr/bin/env python3
"""Build gh-pages site for the Astra 6.3 X campaign + walltime chart."""
import os, shutil
from PIL import Image, ImageDraw, ImageFont

ROOT='/home/hermes/openos-work'
SHOTS=os.path.join(ROOT,'docs/runs/special-gpt63-astra/shots')
CH=os.path.join(ROOT,'charts')
SITE='/home/hermes/astra-site'
IMG=os.path.join(SITE,'astra/img')
os.makedirs(IMG,exist_ok=True)

def font(s,b=False):
    p='/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if b else '')+'.ttf'
    for e in ['.ttf','.ttc']:
        try: return ImageFont.truetype(p+e,s)
        except: pass
    return ImageFont.load_default()

# --- walltime bar chart ---
W,H=1160,640
img=Image.new('RGB',(W,H),(8,10,12)); d=ImageDraw.Draw(img)
d.text((30,20),'Time to a served OpenOS desktop, same task',fill=(235,235,235),font=font(30,True))
d.text((30,62),'GPT-6.3 Astra (closed, API-only) vs the open OSS LLM band on the board',fill=(150,160,170),font=font(19))
x0,x1,y0,bh=300,1080,140,88
def bar(label,val,sub,y,fillc,vlabel):
    d.text((30,y+28),label,fill=(235,235,235),font=font(22,True))
    bw=int((x1-x0)*val/105)
    d.rounded_rectangle([x0,y+bh//2-24,x0+bw,y+bh//2+24],10,fill=fillc)
    d.text((x0+bw+14,y+bh//2-14),vlabel,fill=(235,235,235),font=font(24,True))
    if sub: d.text((x0,y+bh//2+30),sub,fill=(140,150,160),font=font(15))
bar('GPT-6.3 Astra',7.1,'7m08s build, served at the end',y0,(10,125,100),'7m08s')
bar('Open board, low end',50,'MiMo v2.6-Pro ~50m, MiniMax M3.1-Flash ~51m',y0+bh+34,(90,120,220),'50 min')
bar('Open board, high end',105,'Kimi K3.1 ~70m up to the 105m ceiling',y0+2*(bh+34),(160,110,220),'105 min')
d.text((30,H-66),'~10x faster. Same instrument for every entry: 8 harness gates plus a scripted clickpath.',fill=(120,130,140),font=font(15))
WALL=os.path.join(IMG,'walltime.png'); img.save(WALL,optimize=True)

# --- copy images into site ---
copies={
 'boots.png':'/home/hermes/signal-ops/site/shots/astra-boots-2x2.png',
 'spotlight.png':'/home/hermes/signal-ops/site/shots/astra-spotlight-compare.png',
 'reload.png':'/home/hermes/signal-ops/site/shots/astra-reload-compare.png',
 'grid.png':'/home/hermes/signal-ops/site/shots/astra-gallery-grid.png',
 'card.png':os.path.join(CH,'cards/run-30-gpt-6.3-astra.png'),
 'board.png':os.path.join(CH,'board.png'),
 'bycat.png':os.path.join(CH,'by-category.png'),
 'struct.png':os.path.join(CH,'struct-index.png'),
 'leader.png':os.path.join(CH,'leaderboard.png'),
 'astra-boot.jpg':os.path.join(SHOTS,'astra-boot.jpg'),
 'astra-spotlight.jpg':os.path.join(SHOTS,'astra-spotlight.jpg'),
 'astra-reload.jpg':os.path.join(SHOTS,'astra-reload.jpg'),
}
for name,src in copies.items():
    shutil.copy(src,os.path.join(IMG,name))

TPL='''<!doctype html><html><head><meta charset="utf-8">
<title>{title}</title>
<meta property="og:image" content="https://lecharles.github.io/openos-bench/astra/img/{img}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://lecharles.github.io/openos-bench/astra/img/{img}">
<meta name="twitter:title" content="{title}">
<style>body{{background:#000;color:#eee;font-family:system-ui;margin:0;padding:2rem;max-width:1100px}}
img{{max-width:100%;border-radius:12px;margin:1rem 0}}a{{color:#8ab4f8}}
p.lead{{font-size:1.05rem;color:#bbb;line-height:1.55}}</style></head><body>
<h1>{title}</h1><p class="lead">{body}</p><img src="img/{img}" alt="{alt}">
{extra}
<p><a href="index.html">Full Astra story</a> &middot; <a href="https://github.com/lecharles/openos-bench">OpenOS Bench repo</a> &middot; <a href="https://github.com/lecharles/openos-bench/blob/main/docs/runs/special-gpt63-astra/README.md">Run report</a> &middot; <a href="https://github.com/lecharles/openos-bench/blob/main/docs/runs/special-gpt63-astra/COMPARE.md">Section-by-section compare</a></p>
</body></html>'''

pages={
 'index.html':dict(title='GPT-6.3 Astra on OpenOS Bench: 72/100, the closed reference',
   img='grid.png', desc='First closed API flagship through the identical frozen task and instruments as the open OSS LLM board. Every probe photographed.',
   body='GPT-6.3 Astra is the first closed API flagship run through the identical task and instruments as the OpenOS Bench open board. Struct 72/100, mid-board, behind four open OSS LLMs. This page collects the charts and the visual evidence: same probe motions on Astra and on the open runs, photographed frame by frame.',
   alt='Astra vs open board full gallery grid',
   extra='<h2>Charts</h2><p><a href="struct.html">Struct index</a> &middot; <a href="bycat.html">By category</a> &middot; <a href="board.html">Board small-multiples</a> &middot; <a href="leader.html">Leaderboard</a> &middot; <a href="card.html">Astra card</a></p><h2>Visual probes</h2><p><a href="boots.html">Boots</a> &middot; <a href="spotlight.html">Spotlight</a> &middot; <a href="reload.html">Reload</a></p>'),
 'announce.html':dict(title='GPT-6.3 Astra: 72/100 vs the open board',img='boots.png',
   desc='Boots side by side: Astra 72 vs Kimi K3.1 88, MiMo v2.6-Pro 88, MiniMax M3.1-Flash 86.',
   body='The open OSS LLMs still lead the board the closed flagship just ran. Same instrument, same tasks.',alt='boots grid',extra=''),
 'why.html':dict(title='Why GPT-6.3 Astra got 72: what it missed from kernel to GUI',img='spotlight.png',
   desc='Spotlight dead three straight boots, drag missed, launchpad dead, typed notes lost. The probe frames.',
   body='Every red on the Astra report lives inside its own admitted gap: its STATUS.md says the backend passed its own smoke suite but visual fidelity, browser event routing, keyboard shortcuts and full reload behavior were not verified in a real browser. The bench graded exactly that surface.',alt='spotlight compare',extra=''),
 'dev.html':dict(title='How GPT-6.3 Astra worked as an end-to-end developer',img='astra-boot.jpg',
   desc='Planned in todos, wrote server.js, ran npm start, wrote and ran its own smoke.cjs verification suite, wrote STATUS.md, served the desktop in 7m08s.',
   body='An autonomous build session: todo plan (shell, dock/spotlight/finder, apps with server-backed persistence, verification), real files, express plus socket.io scaffold only, npm start, node smoke.cjs run repeatedly against its own suite, honest limits written into STATUS.md, and a served desktop at 7m08s. It even probed its own filesystem allow-list: /etc/shadow returned 403.',alt='astra desktop',extra=''),
 'held.html':dict(title='What held in the Astra 72: the category card',img='card.png',
   desc='Category grades for GPT-6.3 Astra on OpenOS Bench.',
   body='Visual fidelity 4/5, app functionality 3/5, performance and persistence 4/5 over the measurable axes. Backend hygiene strong, live interaction weak.',alt='astra card',extra=''),
 'speed.html':dict(title='GPT-6.3 Astra served a desktop in 7m08s, the open band takes 50 to 105 minutes',img='walltime.png',
   desc='Build wall time, closed reference vs the open board.',
   body='Roughly 10x faster than the open board, at about 90 percent of the mid-board shape.',alt='walltime bars',extra=''),
 'struct.html':dict(title='OpenOS Bench Struct Index with the closed reference',img='struct.png',
   desc='Struct score per model across the board, Astra as the first closed row.',
   body='The AA-style index: every scored run on the same task spec, colored by lab, dashed marker for the closed reference.',alt='struct index',extra=''),
 'bycat.html':dict(title='Task category grades across the OpenOS board',img='bycat.png',
   desc='One line per model across task categories. Where Astra falls behind and where it keeps pace.',
   body='Category by category, the open leaders and the closed reference in one view.',alt='by category lines',extra=''),
 'board.html':dict(title='The full OpenOS board, one panel per run',img='board.png',
   desc='Small multiples, every scored run sorted by struct, with the closed Astra row labeled.',
   body='Twelve-plus open OSS LLMs plus the first closed reference, same 8 gates, same clickpath.',alt='board small multiples',extra=''),
 'leader.html':dict(title='OpenOS leaderboard, struct /100',img='leader.png',
   desc='Bar view of every scored run.',
   body='Where the closed reference sits against the open ranking.',alt='leaderboard',extra=''),
 'card.html':dict(title='GPT-6.3 Astra, per-category histogram',img='card.png',
   desc='Astra run card: grades per category.',body='The single-run view the board keeps for every entry.',alt='astra card',extra=''),
 'boots.html':dict(title='Boots, same task: Astra vs the open leaders',img='boots.png',
   desc='First-boot desktops photographed under identical probes.',
   body='Look like macOS is the easy half. The bench then presses the keys.',alt='boots grid',extra=''),
 'spotlight.html':dict(title='Spotlight gate: closed pair miss, open pair hit',img='spotlight.png',
   desc='The hardest gate on the board, frame evidence for Astra, Muse Ember, Kimi K3.1 and MiniMax M3.1-Flash.',
   body='Press Cmd+Space, require frame change, real overlay in the DOM, focused search input. Astra failed three consecutive boots. Muse Ember, the other closed API reference, failed the same gate.',alt='spotlight frames',extra=''),
 'reload.html':dict(title='Reload check: what survives the refresh',img='reload.png',
   desc='Full reload after use, photographed on Astra and the open board.',
   body='Layout and state that survive a reload are a scored gate. This is what the instrument sees.',alt='reload frames',extra=''),
}
for name,meta in pages.items():
    meta.setdefault('extra','')
    open(os.path.join(SITE,'astra',name),'w').write(TPL.format(**meta))
# root redirect
open(os.path.join(SITE,'index.html'),'w').write('<meta http-equiv="refresh" content="0; url=astra/index.html">')
print('pages:',len(pages),'-> ',SITE)
print(sorted(os.listdir(os.path.join(SITE,'astra'))))
print('img files:',len(os.listdir(IMG)), 'total KB:', sum(os.path.getsize(os.path.join(IMG,x)) for x in os.listdir(IMG))//1024)
