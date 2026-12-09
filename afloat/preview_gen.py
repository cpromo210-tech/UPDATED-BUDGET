import re
s=open('/home/claude/updated-budget/afloat/index.html').read()
ff=re.search(r'@font-face\{.*?\}',s,re.S).group(0)
T={'Noir':('217,196,155','#090909'),'Platinum':('182,200,209','#090b0e'),'Oxidized':('142,181,165','#080c0b'),'Blue':('122,162,255','#050a1c'),
'Bordeaux':('189,135,144','#0b090a'),'Aubergine':('185,155,203','#0b090e'),'Teal':('150,214,226','#06262f'),'Coral':('250,176,160','#2a0f12')}
G={'Teal':'linear-gradient(135deg,#0c5670 0,#2a8aa3 32%,#5aa9bb 58%,#3f93ad 78%,#125f7c 100%)',
'Coral':'radial-gradient(70% 50% at 10% 2%,#f0625f,rgba(240,98,95,0) 70%),radial-gradient(60% 56% at 98% 28%,#e08a6a,rgba(224,138,106,0) 70%),#5a1f24'}
css='''
*{box-sizing:border-box;margin:0;padding:0}
body{background:#000;font-family:"NIW Sans",system-ui,sans-serif;color:#fff;-webkit-font-smoothing:antialiased;width:max-content}
.rowx{display:flex;gap:28px;padding:28px}
.ph{width:390px;height:844px;border-radius:54px;position:relative;overflow:hidden;background:var(--bg);flex:none;box-shadow:0 0 0 1px #262626}
.sb{position:absolute;top:18px;left:38px;right:34px;display:flex;justify-content:space-between;font-size:15px;font-weight:600;z-index:5}
.sb i{display:inline-block;width:24px;height:11px;border-radius:3px;background:currentColor}
.haze{position:absolute;inset:0;background:radial-gradient(120% 60% at 50% 108%,rgba(var(--acc),.10) 0,transparent 60%)}
/* the float: our mark. A light sitting on the waterline. */
.fl{position:absolute;left:50%;transform:translateX(-50%);width:var(--s);height:calc(var(--s)*1.5)}
.fl .glow{position:absolute;left:-60%;right:-60%;top:-20%;height:var(--s);border-radius:50%;background:radial-gradient(closest-side,rgba(var(--acc),.38),transparent);filter:blur(18px);transform:scale(1.5)}
.fl .top{position:absolute;left:0;top:0;width:var(--s);height:calc(var(--s)*.62);overflow:hidden}
.fl .top b{position:absolute;left:0;top:0;width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(70% 70% at 38% 30%,#fff 0,rgb(var(--acc)) 45%,rgba(var(--acc),.55) 100%)}
.fl .line{position:absolute;left:-70%;right:-70%;top:calc(var(--s)*.62);height:2px;background:linear-gradient(90deg,transparent,rgba(var(--acc),.9),#fff,rgba(var(--acc),.9),transparent)}
.fl .ref{position:absolute;left:0;top:calc(var(--s)*.62 + 2px);width:var(--s);height:calc(var(--s)*.62);overflow:hidden;transform:scaleY(-1);opacity:.55;filter:blur(3px);
 -webkit-mask-image:repeating-linear-gradient(0deg,#000 0 5px,transparent 5px 9px),linear-gradient(0deg,transparent 30%,#000);-webkit-mask-composite:source-in;mask-composite:intersect}
.fl .ref b{position:absolute;left:0;top:0;width:var(--s);height:var(--s);border-radius:50%;background:radial-gradient(70% 70% at 38% 30%,#fff 0,rgb(var(--acc)) 45%,rgba(var(--acc),.4) 100%)}
.c{position:absolute;left:0;right:0;text-align:center;padding:0 40px}
.quiet{color:#a1a1a6;font-size:16px;line-height:1.5}
.lead{font-size:20px;line-height:1.4;font-weight:500;letter-spacing:-.01em}
.tap{position:absolute;bottom:46px;left:0;right:0;text-align:center;color:rgb(var(--acc));font-size:14px;font-weight:600;letter-spacing:.02em}
.glass{background:linear-gradient(180deg,#ffffff1f,#ffffff0d);border:1px solid #ffffff24;box-shadow:inset 0 1px 0 #ffffff26,0 10px 30px #0008}
.big{font-weight:700;letter-spacing:-.05em;line-height:.9;font-size:118px;font-variant-numeric:tabular-nums}
.big sup{font-size:.42em;vertical-align:.95em;font-weight:600;margin-right:2px;letter-spacing:0}
.card{border-radius:28px;margin:0 16px;padding:6px 20px}
.row{display:flex;justify-content:space-between;align-items:center;padding:15px 0;font-size:16px;border-bottom:1px solid #ffffff14}
.row:last-child{border:0}.row small{display:block;color:#a1a1a6;font-size:13px;margin-top:2px}
.row b{font-weight:600}
.nav{position:absolute;left:16px;bottom:28px;display:flex;gap:6px;padding:6px;border-radius:999px}
.nav span{padding:12px 22px;border-radius:999px;font-size:15px;font-weight:600;color:#c7c7cc}
.nav span.on{background:#fff;color:#000}
.fab{position:absolute;right:18px;bottom:29px;width:62px;height:62px;border-radius:50%;background:rgb(var(--acc));color:var(--bg);font-size:34px;display:grid;place-items:center;box-shadow:0 10px 40px rgba(var(--acc),.4)}
.hglow{position:absolute;left:50%;top:70px;width:340px;height:300px;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(var(--acc),.42),transparent);filter:blur(30px)}
.k{background:var(--kb);color:var(--ink)}
.keys{position:absolute;left:28px;right:28px;top:400px;display:grid;grid-template-columns:repeat(3,1fr);row-gap:26px;text-align:center;font-size:30px;font-weight:600}
.kb{position:absolute;left:20px;right:20px;bottom:40px}
.kbtn{display:block;border-radius:999px;background:var(--ink);color:var(--kt);text-align:center;padding:20px;font-size:18px;font-weight:600}
.chips{display:flex;gap:8px;justify-content:center;margin-bottom:14px}
.chips span{background:var(--chip);border-radius:999px;padding:10px 16px;font-size:15px;font-weight:600}
.chips span.on{background:var(--ink);color:var(--kt)}
.tag{position:absolute;top:50px;left:0;right:0;text-align:center;font-size:15px;font-weight:700;opacity:.75}
'''
def v(n): a,b=T[n]; return f'--acc:{a};--bg:{b}'
def welcome(n): return f'''<div class="ph" style="{v(n)}"><div class="haze"></div><div class="sb"><span>9:41</span><i></i></div>
<div class="c lead" style="top:190px">Know if you will make it to payday.</div>
<div class="fl" style="--s:150px;top:330px"><div class="glow"></div><div class="top"><b></b></div><div class="line"></div><div class="ref"><b></b></div></div>
<div class="c quiet" style="top:590px">I built this when I had nothing and could not see where my money went. It showed me. Now it is yours.</div>
<div class="tap">Tap to start</div></div>'''
def home(n): return f'''<div class="ph" style="{v(n)}"><div class="haze"></div><div class="hglow"></div><div class="sb"><span>9:41</span><i></i></div>
<div class="c quiet" style="top:96px;font-size:15px;color:#d5d5da">Left until payday</div>
<div class="c big" style="top:138px"><sup>$</sup>212</div>
<div class="c" style="top:262px;font-size:17px;font-weight:500">$35 a day for 6 days</div>
<div class="c" style="top:306px"><span class="glass" style="display:inline-block;border-radius:999px;padding:9px 16px;font-size:14px;font-weight:600;color:rgb(var(--acc))">You make it. Payday is Friday.</span></div>
<div class="c" style="top:384px;text-align:left;padding:0 36px;font-size:15px;color:#a1a1a6">Before payday</div>
<div class="card glass" style="position:absolute;top:414px;left:0;right:0">
<div class="row"><div>Phone<small>Tomorrow</small></div><b>$45</b></div><div class="row"><div>Car insurance<small>Thursday</small></div><b>$138</b></div>
<div class="row"><div>Gas<small>This week</small></div><b>$50</b></div><div class="row" style="color:#a1a1a6"><div>Rent<small>After payday, the 1st</small></div><b>$500</b></div></div>
<div class="fab">+</div><div class="nav glass"><span class="on">Home</span><span>Bills</span><span>More</span></div></div>'''
def spend(n):
    a,b=T[n]
    if n in G: st=f'--kb:{G[n]};--ink:#fff;--kt:{b};--chip:#ffffff2e'
    else: st=f'--kb:rgb({a});--ink:{b};--kt:#fff;--chip:#0000001f'
    return f'''<div class="ph k" style="{st}"><div class="sb"><span>9:41</span><i></i></div><div class="tag">{n}</div>
<div class="c" style="top:96px;font-size:16px;font-weight:600;opacity:.7">I spent</div>
<div class="c big" style="top:150px;font-size:132px"><sup>$</sup>18</div>
<div class="c" style="top:300px;font-size:17px;font-weight:600">Leaves $194. Still $32 a day.</div>
<div class="keys"><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span><span>6</span><span>7</span><span>8</span><span>9</span><span>.</span><span>0</span><span>&lsaquo;</span></div>
<div class="kb"><div class="chips"><span class="on">Food</span><span>Gas</span><span>Fun</span><span>Other</span></div><span class="kbtn">Take it off</span></div></div>'''
N=list(T)
h='<!doctype html><meta charset=utf-8><style>'+ff+css+'</style>'
h+='<div class="rowx" id="r1">'+welcome('Noir')+home('Noir')+'</div>'
h+='<div class="rowx" id="r2">'+welcome('Blue')+home('Aubergine')+'</div>'
h+='<div class="rowx" id="r3">'+''.join(spend(n) for n in N[:4])+'</div>'
h+='<div class="rowx" id="r4" style="padding-top:0">'+''.join(spend(n) for n in N[4:])+'</div>'
open('p2.html','w').write(h)
