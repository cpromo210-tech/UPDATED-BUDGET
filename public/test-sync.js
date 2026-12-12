// Accounts and sync, tested as real devices: each one boots the built Getby with its own storage, against the real server code.
// Run: node public/test-sync.js <built index.html> <path to BUDGET-APP/worker/index.js>
const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url');
const html=fs.readFileSync(process.argv[2],'utf8');
const src=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n');
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const tick=ms=>new Promise(r=>setTimeout(r,ms||60));
const IOS='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Version/26.0 Safari',OLD='Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Version/17.5 Safari',AND='Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile',PC='Mozilla/5.0 (Windows NT 10.0) Chrome/140';
(async()=>{
const {DatabaseSync}=require('node:sqlite'); const {api}=await import(pathToFileURL(path.resolve(process.argv[3])).href);
const CID='929282963557-g4vne9gr0i9kpa0r1q2lueojjcfuth0c.apps.googleusercontent.com';
let raw; const stmt=sql=>({sql,args:[],bind(...a){this.args=a;return this;},async first(){return raw.prepare(this.sql).get(...this.args)||null;},async all(){return{results:raw.prepare(this.sql).all(...this.args)};},async run(){raw.prepare(this.sql).run(...this.args);return{};}});
const DB={prepare:stmt,async batch(l){for(const s of l)raw.prepare(s.sql).run(...s.args);}};
raw=new DatabaseSync(':memory:');
const google=async u=>{const t=decodeURIComponent(u.split('id_token=')[1]);return{ok:true,json:async()=>({aud:CID,iss:'https://accounts.google.com',exp:String(Date.now()/1000+600),sub:t,email:t+'@x.y',given_name:'Pat'})};};
const cloud=who=>{const r=raw.prepare('SELECT data, ver FROM plans WHERE user_id = ?').get('g:'+who);return r?{bal:JSON.parse(r.data).junEnd,ver:r.ver}:null;};
// A device keeps its storage when the app is closed and opened again.
function device(ua,icon){ return {ua,icon,store:{},idb:{},online:true,dropReply:false}; }
function open(d){
  d.gen=(d.gen||0)+1; const gen=d.gen, els={}, L=[], W={};
  const mk=()=>({style:{setProperty(){}},classList:{contains:()=>false,toggle(){},add(){},remove(){}},addEventListener(){},getAttribute:()=>null,setAttribute(){},removeAttribute(){},appendChild(){},textContent:'',innerHTML:'',value:'',className:'',dataset:{}});
  const win={addEventListener(n,f){(W[n]=W[n]||[]).push(f);},matchMedia:()=>({matches:false}),scrollTo(){},requestAnimationFrame(){},innerWidth:390,innerHeight:844,navigator:{userAgent:d.ua,maxTouchPoints:/Windows/.test(d.ua)?0:5,standalone:!!d.icon}};
  const doc={getElementById:k=>els[k]=els[k]||mk(),querySelectorAll:()=>[],querySelector:()=>null,addEventListener(n,f){if(n==='visibilitychange')L.push(f);},body:mk(),documentElement:mk(),hidden:false};
  const ls={getItem:k=>d.store[k]??null,setItem:(k,v)=>{if(gen===d.gen||d.tabs)d.store[k]=String(v);},removeItem:k=>{delete d.store[k];}};
  const idb={open(){const r={result:{createObjectStore(){},transaction(){return{objectStore(){return{put(v,k){d.idb[k]=v;},get(k){const q={};setTimeout(()=>{q.result=d.idb[k];q.onsuccess&&q.onsuccess();},0);return q;}};}};}}};setTimeout(()=>r.onsuccess&&r.onsuccess(),0);return r;}};
  const f=async(p,o)=>{ if(!d.online) throw new Error('offline'); const req=new Request('https://getbymoney.com'+p,{method:o.method,headers:o.headers,body:o.body}); req.headers.set('cf-connecting-ip',d.ip||'9.9.9.9'); const r=await api(req,{DB},new URL(req.url),google); const j=await r.json(); if(d.dropReply&&o.method==='PUT'){d.dropReply=false;throw new Error('reply lost');} return{status:r.status,json:async()=>j}; };
  const st=(fn,ms)=>setTimeout(()=>{ if(gen===d.gen||d.tabs) fn(); },ms>1000?12:Math.min(ms||0,3)); // a closed app stops running
  const mod={exports:{}}; new Function('module','window','document','localStorage','location','fetch','indexedDB','setTimeout',src)(mod,win,doc,ls,{hostname:'getbymoney.com'},f,idb,st);
  const A=mod.exports;
  A.vis=h=>{doc.hidden=h;L.forEach(x=>x());}; A.fire=(n,e)=>(W[n]||[]).forEach(x=>x(e)); A.page=()=>els.app?els.app.innerHTML:'';
  A.bal=()=>A.getS().junEnd; A.edit=v=>{A.getS().junEnd=v;A.save();};
  A.ak=k=>A.onClick({target:{disabled:false,getAttribute:n=>n==='data-act'?'ak':n==='data-key'?k:null}});
  A.act=(a,k)=>A.onClick({target:{disabled:false,getAttribute:n=>n==='data-act'?a:n==='data-key'?k:null}});
  A.sc=(a,k)=>A.pubClick({target:{disabled:false,getAttribute:n=>n==='data-sa'?a:n==='data-sk'?(k==null?'':String(k)):null}});
  A.ty=(a,v)=>A.pubInput({target:{value:v,getAttribute:n=>n==='data-sf'?a:null}});
  d.app=A; return A;
}
const close=d=>{ d.app.vis(true); d.gen++; };
const iso=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
function setup(A,bal){ Object.assign(A.ui.w,{step:'s4',goal:{t:'pay',a:100},bal:String(bal),pay:{how:'2w',amt:'900',next:iso(8),usual:'',more:''},every:'100',bills:[{n:'Rent',a:'400',d:iso(17),rep:'m',debt:false,left:'',apr:''}]}); A.sc('finish'); }
const signIn=async(A,who)=>{ A.akCred({credential:who+'_aaaaaaaaaaaaaaaaaaaaaa'}); for(let n=0;n<200&&(A.akUi().busy||(A.akUi().step===1&&!A.akUi().err));n++) await tick(15); await tick(30); };
const id=who=>who+'_aaaaaaaaaaaaaaaaaaaaaa';

// ---- 1. the whole path for a new person, on every phone ----
for(const [n,ua] of [['iOS 26',IOS],['older iPhone',OLD],['Android',AND]]){
  const b=device(ua,false); let A=open(b); await tick(); ok(/I have an account\. Sign in/.test(A.page())&&/I have a backup code/.test(A.page()),n+': first screen has Start, Sign in and backup code');
  A.sc('go','home'); let g=A.page(); A.sc('hsnow','1'); g+=A.page(); ok(/Add Getby to your Home Screen/.test(g)&&!/Sign in with Google/.test(g)&&!/data-sk="q0"/.test(g),n+' browser: add the icon, nothing else');
  const i=device(ua,true); if(/Android/.test(ua)){ i.store=b.store; i.idb=b.idb; } A=open(i); await tick(); if(A.ui.w.step==='hi') A.sc('go','q0'); ok(A.ui.w.step==='q0',n+' icon: goes to the questions');
  A.ui.w.bal='321'; A.gsSave&&A.gsSave(); setup(A,321); ok(/Your plan is saved on this phone/.test(A.page())&&/deleting the icon or losing the phone can erase/.test(A.page())&&/Not now/.test(A.page()),n+' icon: numbers first, then the Google offer with the plain warning');
  A.ak('close'); ok(A.bal()===321&&A.akUi().step===0,n+' icon: Not now goes to the money'); close(i); A=open(i); await tick(); ok(A.getS().setupDone&&A.bal()===321,n+' icon: closed and reopened, numbers are there');
  i.store={}; A=open(i); await tick(); ok(A.getS().setupDone&&A.bal()===321,n+' icon: even if the phone clears the main storage, they come back');
}
// ---- 2. accounts: first phone, then a second device ----
const p1=device(IOS,true); let A=open(p1); await tick(); A.sc('go','q0'); setup(A,100); await signIn(A,'nat'); ok(A.akUi().step===3&&!cloud(id('nat')),'signed in: nothing is sent before they say yes');
A.ak('skipname'); A.ak('move'); await tick(120); ok(cloud(id('nat')).bal===100,'Yes, bring them: the account has the numbers');
A.ak('close'); A.edit(150); await tick(); ok(cloud(id('nat')).bal===150,'a change backs up by itself');
const p2=device(IOS,false); let B=open(p2); await tick(); B.sc('akback'); ok(/Add Getby to your Home Screen/.test(B.page()),'second phone, browser: Sign in still puts the icon first'); B.sc('hsnow','1'); ok(/Tap I have an account there/.test(B.page()),'and says to sign in there');
p2.icon=true; p2.store={}; p2.idb={}; B=open(p2); await tick(); B.sc('akback'); ok(/Welcome back/.test(B.page()),'second phone, icon: a sign-in page'); await signIn(B,'nat'); ok(B.getS().setupDone&&B.bal()===150&&/You are signed in/.test(B.page()),'the numbers are there'); B.ak('close');
const pc=device(PC,false); let C=open(pc); await tick(); C.sc('akback'); await signIn(C,'nat'); ok(C.bal()===150,'a computer gets them too'); close(pc);
{ const x=device(AND,true),X=open(x); await tick(); X.sc('akback'); await signIn(X,'nobody'); X.ak('skipname'); ok(/no saved numbers on/.test(X.page())&&/Try another account/.test(X.page()),'wrong Google account: it says so'); X.ak('swap'); await signIn(X,'nat'); ok(X.bal()===150,'and the right one works'); close(x); }
// ---- 3. never lose the newer numbers ----
close(p1); B.edit(555); await tick(); ok(cloud(id('nat')).bal===555,'phone 2 changes a number'); A=open(p1); await tick(); ok(A.bal()===555&&cloud(id('nat')).bal===555,'phone 1, closed earlier with no change, opens with the newer numbers (the bug that was live)');
A.vis(true); B.edit(560); await tick(); A.vis(false); await tick(); ok(A.bal()===560,'phone 1, only put away, catches up when it comes back'); A.edit(570); await tick(); ok(cloud(id('nat')).bal===570,'and its next change builds on that');
B.vis(false); await tick(); p1.online=false; A.edit(600); await tick(); close(p1); ok(cloud(id('nat')).bal===570,'phone 1 changes while offline'); p1.online=true; A=open(p1); await tick(); ok(cloud(id('nat')).bal===600,'it is sent when back online');
B.vis(false); await tick(); A.edit(610); close(p1); await tick(); ok(cloud(id('nat')).bal===610,'a change made right before closing still goes out');
A=open(p1); await tick(); p1.dropReply=true; A.edit(620); await tick(); A.edit(630); await tick(80); ok(cloud(id('nat')).bal===630&&A.akUi().step!==6,'a lost reply does not raise a false alarm');
// both changed
B.vis(false); await tick(); ok(B.bal()===630,'both phones are equal'); p1.online=false; A.edit(700); await tick(); B.edit(800); await tick(); p1.online=true; A.fire('online'); await tick();
ok(A.akUi().step===6&&/two sets of numbers/.test(A.page())&&A.bal()===700&&cloud(id('nat')).bal===800,'both changed: it asks, and neither copy is touched'); close(p1); A=open(p1); await tick(); ok(A.akUi().step===6,'closing the app does not skip the question');
A.ak('usehere'); await tick(); ok(cloud(id('nat')).bal===700&&A.bal()===700,'this device: its numbers win'); ok(A.akOthers().some(o=>JSON.parse(o.data).junEnd===800),'and the other copy is kept'); A.ak('close'); A.ak('other:0'); await tick(); ok(A.bal()===800&&cloud(id('nat')).bal===800&&A.akOthers().some(o=>JSON.parse(o.data).junEnd===700),'switching back works, and keeps this one');
B.vis(false); await tick(); B.vis(true); p2.online=false; B.edit(1); await tick(); A.edit(2); await tick(); p2.online=true; B.vis(false); await tick(); B.ak('usecloud'); await tick(); ok(B.bal()===2&&B.akOthers().some(o=>JSON.parse(o.data).junEnd===1),'account copy: it wins and the other is kept');
// signing in on a phone that already has different numbers
{ const d=device(OLD,true); let D=open(d); await tick(); D.sc('go','q0'); setup(D,77); const before=cloud(id('nat')).bal; await signIn(D,'nat'); ok(D.akUi().step===6&&D.bal()===77&&cloud(id('nat')).bal===before,'signing in on a phone with other numbers asks first'); close(d); D=open(d); await tick(); ok((D.akUi().step===6||D.akUi().step===4)&&cloud(id('nat')).bal===before,'still nothing sent after a restart'); if(D.akUi().step===4){ D.ak('move'); await tick(120); ok(D.akUi().step===6&&cloud(id('nat')).bal===before,'and bringing them over still asks'); } close(d); }
// no connection while loading the plan
{ const d=device(IOS,true); const D=open(d); await tick(); D.sc('akback'); d.online=false; await signIn(D,'nat'); ok(!D.akGet()&&/No connection|did not load/.test(D.page()),'no signal while signing in: says so, stays signed out'); d.online=true; await signIn(D,'nat'); ok(D.getS().setupDone,'trying again works'); D.ak('out'); ok(D.getS().setupDone,'sign out keeps the numbers'); close(d); }
// two tabs on one computer
{ pc.tabs=true; const t1=open(pc); await tick(); const g1=pc.gen; const t2=open(pc); await tick(); t2.edit(4321); t1.fire('storage',{key:'getby_data_v1'}); ok(t1.bal()===4321,'two tabs: the other tab updates'); t2.edit(4322); t1.vis(true); ok(JSON.parse(pc.store.getby_data_v1).junEnd===4322,'an old tab never saves over a newer one'); await tick(); pc.tabs=false; pc.gen++; }
// closed the moment setup finishes, before the first backup is confirmed
{ for(const gap of [0,3,20]){ const d=device(PC,false); let D=open(d); await tick(); D.sc('akback'); await signIn(D,'quick'+gap); D.ak('skipname'); D.ak('close'); setup(D,5); if(gap) await tick(gap); close(d); await tick(80); D=open(d); await tick(120); ok(D.akUi().step===0&&D.bal()===5&&cloud(id('quick'+gap)).bal===5,'closed '+gap+' ms after setup: no false "two sets" question'); close(d); } }
// start over
{ const d=device(IOS,true); let D=open(d); await tick(); D.sc('go','q0'); setup(D,9); D.ak('close'); D.act('arm','reset'); D.act('go','reset'); await tick(); close(d); D=open(d); await tick(); ok(!D.getS().setupDone,'Start over stays started over'); close(d); }
// delete on one device
A.vis(false); B.vis(false); await tick(); A.ak('delarm'); A.ak('del'); await tick(); ok(!cloud(id('nat'))&&A.getS().setupDone,'delete removes the account copy and keeps the phone'); B.edit(5); await tick(); ok(!B.akGet()&&B.bal()===5,'the other phone is signed out and keeps its numbers'); close(p1); close(p2);
// ---- 3b. reports: from a person, to the owner, and the answer back ----
{ const row=()=>raw.prepare('SELECT * FROM reports ORDER BY created DESC, rowid DESC').get(), count=()=>{try{return raw.prepare('SELECT COUNT(*) n FROM reports').get().n;}catch(e){return 0;}};
  const d=device(AND,true); d.ip='5.5.5.5'; let D=open(d); await tick(); D.sc('go','q0'); ok(/Need help\?/.test(D.page()),'stuck in setup: there is a Need help link');
  D.act('rp','full'); ok(/Need help\?/.test(D.page())&&!/Include my numbers/.test(D.page()),'it opens a full page, with no numbers box before there are numbers'); D.act('rp','back'); ok(D.ui.w.step==='q0','Back returns to the same step');
  setup(D,4242); D.ak('close'); D.act('drwgo','more:help'); ok(/Report a problem/.test(D.page())&&!/backup code/i.test(D.page()),'the page is Report a problem, with no backup code');
  D.act('rp','send'); ok(/Pick what it is about/.test(D.page())&&count()===0,'nothing is sent until it is filled in');
  D.act('rp','kind:numbers'); D.rpUi().msg='Rent shows <img src=x onerror=1> twice'; D.act('rp','send'); await tick(); ok(/Got it\. Thank you/.test(D.page())&&count()===1,'one tap sends it');
  ok(row().plan===null&&!/4242/.test(JSON.stringify(row())),'their numbers are not sent unless they tick the box'); const inf=JSON.parse(row().info); ok(inf.phone==='Android 15'&&/^Getby B/.test(inf.v)&&inf.icon===true&&inf.screen==='home','it says which phone, version and screen');
  D.act('rp','again'); D.act('rp','kind:broken'); D.rpUi().msg='With numbers'; D.act('rp','incl'); D.act('rp','send'); await tick(); ok(JSON.parse(row().plan).junEnd===4242,'ticked: the numbers come with it');
  d.online=false; D.act('rp','again'); D.act('rp','kind:idea'); D.rpUi().msg='Written on a plane'; D.act('rp','send'); await tick(); ok(/Saved\. It will send by itself/.test(D.page())&&count()===2,'no signal: kept on the phone'); close(d); d.online=true; D=open(d); await tick(); ok(count()===3&&D.rpStore().out.length===0,'and sent the next time it opens');
  const o=device(PC,false); o.ip='6.6.6.6'; let O=open(o); await tick(); O.sc('akback'); await signIn(O,'boss'); O.ak('skipname'); setup(O,1); O.ak('close'); ok(!/Their|Reports</.test(O.page())&&!O.drwItems().some(x=>x[0]==='more:inbox'),'a normal account has no inbox');
  O.ui.tab='more'; O.ui.more='inbox'; O.render(); ok(!/Rent shows/.test(O.page()),'and cannot open it by hand');
  raw.prepare("INSERT INTO admins VALUES ('g:"+id('boss')+"')").run(); close(o); O=open(o); await tick(); ok(O.drwItems().some(x=>x[0]==='more:inbox'&&/3 new/.test(x[2])),'the owner sees 3 new in the menu');
  O.act('drwgo','more:inbox'); await tick(); ok(/Rent shows &lt;img/.test(O.page())&&!/<img src=x/.test(O.page()),'the owner reads them, and typed code is shown as plain text');
  const first=raw.prepare("SELECT id FROM reports WHERE msg LIKE 'Rent%'").get().id; O.act('ib','open:'+first); O.ui.ib.reply[first]='Fixed. Open Getby again.'; O.act('ib','fixed:'+first); await tick(); ok(raw.prepare('SELECT status FROM reports WHERE id = ?').get(first).status==='fixed','the owner replies and marks it fixed');
  close(d); D=open(d); await tick(); { const s=JSON.parse(d.store.getby_reports_v1); s.at=0; d.store.getby_reports_v1=JSON.stringify(s); } close(d); D=open(d); await tick(); ok(/You got an answer/.test(D.page())&&/Open Getby again/.test(D.page()),'the person sees the answer on Home'); D.act('rp','seen'); ok(/Your reports/.test(D.page())&&/Fixed/.test(D.page()),'and in their reports'); D.ui.tab='home'; D.render(); ok(!/You got an answer/.test(D.page()),'and it goes away once read');
  const keep=D.bal(),due=D.getS().due; D.getS().due=null; D.ui.tab='due'; let threw=false; try{D.render();}catch(e){threw=true;} ok(!threw&&/That screen did not load/.test(D.page())&&/Your numbers are safe/.test(D.page())&&D.rpErrs().length>0,'a screen that breaks says so instead of going blank, and the error is noted for a report'); D.getS().due=due; close(d); D=open(d); await tick(); ok(D.bal()===keep&&D.getS().setupDone,'and the numbers are still there');
  close(d); close(o); }
// ---- 4. stress: random phones, signal, closing and edits. Every change must still exist somewhere a person can reach. ----
let seed=7; const rnd=n=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed%n;}; let bad=0,asks=0,rounds=40;
for(let r=0;r<rounds;r++){
  const who='u'+r, ds=[device(IOS,true),device(AND,true),device(PC,false)]; let v=1000;
  for(const d of ds){ const D=open(d); await tick(15); if(d===ds[0]){ D.sc('go','q0'); setup(D,v); await signIn(D,who); D.ak('skipname'); D.ak('move'); await tick(60); D.ak('close'); } else { D.sc('akback'); await signIn(D,who); D.ak('close'); } }
  const last=ds.map(()=>0);
  for(let k=0;k<14;k++){ const x=rnd(3),d=ds[x],op=rnd(6); if(d.shut){ open(d); d.shut=false; await tick(15); }
    if(d.app.akUi().step===6){ asks++; d.app.ak(rnd(2)?'usehere':'usecloud'); await tick(15); if(d.app.akUi().step===5) d.app.ak('close'); continue; }
    if(op<3){ d.app.edit(++v); last[x]=v; } else if(op===3){ d.online=!d.online; if(d.online) d.app.fire('online'); } else if(op===4){ close(d); d.shut=true; } else { d.app.vis(true); d.app.vis(false); }
    await tick(rnd(2)?20:1); }
  for(let z=0;z<4;z++) for(const d of ds){ d.online=true; if(d.shut){ open(d); d.shut=false; } else d.app.vis(false); await tick(25); if(d.app.akUi().step===6){ asks++; d.app.ak('usecloud'); await tick(25); } if(d.app.akUi().step===5) d.app.ak('close'); }
  const c=cloud(id(who)).bal, same=ds.every(d=>d.app.bal()===c), newest=Math.max(...last);
  const reach=ds.some(d=>d.app.bal()===newest||d.app.akOthers().some(o=>JSON.parse(o.data).junEnd===newest));
  if(!same||(newest&&!reach)){ bad++; console.log('  round',r,'cloud',c,'devices',ds.map(d=>d.app.bal()),'newest',newest,'reach',reach); }
  ds.forEach(d=>d.gen++);
}
ok(bad===0,rounds+' random rounds on 3 devices: all end up equal and the newest change is never lost ('+asks+' questions asked)');
console.log(fails?'\n'+fails+' FAILED':'\nALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
