// Tests for the public Getby build. Run: node public/test.js <built index.html>
const fs=require('fs');
const file=process.argv[2]||'/tmp/getby.html';
const html=fs.readFileSync(file,'utf8');
const src=[...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n').replace(/\nboot\(\);\n/,'\n');
const mk=()=>({style:{setProperty(){}},classList:{contains:()=>false,toggle(){}},addEventListener(){},getAttribute:()=>null,setAttribute(){},removeAttribute(){},textContent:'',innerHTML:'',value:'',className:'',dataset:{}});
let fails=0; const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
function fresh(seed){
  const store=Object.assign({},seed||{});
  global.window={addEventListener(){},matchMedia:()=>({matches:false}),devicePixelRatio:1,innerWidth:390,innerHeight:844,scrollTo(){},requestAnimationFrame(){}};
  global.document={getElementById:()=>mk(),querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){},body:mk(),documentElement:mk(),hidden:false,activeElement:null};
  global.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
  global.btoa=s=>Buffer.from(s,'binary').toString('base64'); global.atob=s=>Buffer.from(s,'base64').toString('binary');
  const mod={exports:{}}; new Function('module',src)(mod); const A=mod.exports; A.store=store;
  A.ui.now='2026-12-08T10:00:00';
  A.click=(act,key)=>A.onClick({target:{disabled:false,getAttribute:n=>n==='data-act'?act:n==='data-key'?key:null}});
  A.type=(f,val)=>A.onInput({target:{value:val,getAttribute:n=>n==='data-f'?f:null}});
  A.sclick=(a,k)=>A.pubClick({target:{disabled:false,getAttribute:n=>n==='data-sa'?a:n==='data-sk'?(k==null?'':String(k)):null}});
  A.stype=(f,v)=>A.pubInput({target:{value:v,getAttribute:n=>n==='data-sf'?f:null}});
  A.live=()=>{const S=A.getS();return A.liveBalance(S,A.calc(S));};
  return A;
}
const names=a=>a.map(x=>x.n+':'+x.a).join(', ');

// ---- privacy and safety of the file itself ----
const body=html.replace(/base64,[A-Za-z0-9+/=]+/g,'base64,X');
ok(!/niw_tracker/.test(html)&&/getby_data_v1/.test(html)&&/getby_prefs_v1/.test(html)&&/getby_history_v1/.test(html),'storage keys are getby_*, the private keys are not in the file');
ok(!/mariah|fidelity|woodard|child support|student loan/i.test(body),'no personal names or bills in the file');
ok(!/\b(confirm|alert|prompt)\(/.test(body.replace(/twoTap|msgHTML/g,'')),'no browser dialogs');
ok(!/https?:\/\/(?!www\.w3\.org|getbymoney\.com\/|accounts\.google\.com\/gsi\/client')/.test(body)&&!/XMLHttpRequest|sendBeacon|WebSocket/.test(body)&&(body.match(/fetch\(/g)||[]).length===1&&/return fetch\(path,/.test(body),'no network calls except the optional account (one fetch, to its own /api/)');
ok(/<title>Getby<\/title>/.test(html),'title is Getby');

// ---- first run: questions, not an app ----
let A=fresh();
ok(A.getS().setupDone===false&&A.getS().months.length===1&&A.live()===0,'fresh phone starts blank with the questions');
A.ui.w=A.gsLoad();
ok(/Get by\. Then get ahead\./.test(A.gsHTML())&&/I have a backup code/.test(A.gsHTML()),'welcome screen shows the line and the backup code link');
A.sclick('go','q0'); ok(/where does payday find you/.test(A.gsHTML()),'question 1');
A.sclick('ans','0:0'); A.sclick('go','q1'); A.sclick('ans','1:1'); A.sclick('go','q2'); A.sclick('ans','2:0'); A.sclick('go','res');
ok(A.ui.w.level===0&&/Stay afloat/.test(A.gsHTML()),'answers place a tight month in Stay afloat');
A.sclick('go','s1'); A.stype('bal','280.57'); A.sclick('go','s2');
ok(A.ui.w.pay.how==='2w','pay frequency is taken from the earlier answer');
A.stype('pay.amt','903'); A.stype('pay.next','2026-12-11'); A.sclick('go','s3');
const bill=(n,a,d,rep,left,apr)=>{A.stype('d.n',n);A.stype('d.a',a);A.stype('d.d',d||'');A.sclick('rep',rep);if(left){A.sclick('debt');A.stype('d.left',left);A.stype('d.apr',apr||'');}A.sclick('badd');};
bill('Rent','600','2027-01-01','m'); bill('Phone','134','2026-12-30','m'); bill('Car loan','605','2026-12-20','m','21800','23.5'); bill('Gas','50','','w'); bill('Tire','150','2027-02-10','1');
ok(A.ui.w.bills.length===5&&/21,800 left/.test(A.gsHTML()),'five bills added, the debt shows what is left');
A.sclick('badd'); ok(/Type a name and an amount/.test(A.gsHTML()),'empty bill is refused with a plain message');
ok(JSON.parse(A.store.getby_setup_v1).bills.length===5,'answers are kept if the app is closed halfway');
A.stype('d.n','<img src=x onerror=1>'); A.stype('d.a','5'); A.stype('d.d','2026-12-10'); A.sclick('go','s4');
ok(A.ui.w.bills.length===6&&A.ui.w.step==='s4','a typed bill is added when Next is tapped');
A.sclick('go','s3'); ok(!/<img/.test(A.gsHTML()),'bill names are escaped on the questions screen');
A.sclick('go','s4'); A.stype('every','310'); A.sclick('finish');
let S=A.getS();
ok(S.setupDone&&S.level===0&&S.sy===2026&&S.sm===11&&A.meta(0).label==='December 2026','plan starts the month they start: December 2026');
ok(A.live()===280.57&&S.junEnd===280.57,'balance is exactly what they typed: '+A.live());
console.log('  Dec in :',names(S.months[0].income)); console.log('  Dec out:',names(S.months[0].bills));
ok(S.months[0].income.length===2&&S.months[0].income[0].a===903,'December has the 2 paydays left (Dec 11, Dec 25)');
ok(!S.months[0].bills.some(b=>b.n==='Rent')&&S.months[0].bills.some(b=>b.n==='Phone')&&S.months[0].bills.some(b=>b.n==='Car loan'),'December only has bills still due this month');
const gas=S.months[0].bills.find(b=>b.n==='Gas'); ok(gas&&gas.a===200,'weekly bill counts the weeks left this month: '+(gas&&gas.a));
const evd=S.months[0].bills.find(b=>b.n===A.EVERY); ok(evd&&evd.a===240,'everyday spending is prorated for the days left: '+(evd&&evd.a));
ok(S.months.length===6,'Stay afloat plans 6 months: '+S.months.length);
ok(S.months[1].income.length===2&&S.months[4].income.length===3&&S.months[4].income[2].n==='Paycheck 3','a month with 3 paydays gets 3 paychecks (April 2027)');
ok(S.months[2].bills.some(b=>b.n==='Tire'&&b.on==='2027-02-10')&&!S.months[1].bills.some(b=>b.n==='Tire'),'one-time bill lands in its month');
ok(S.months[1].bills.find(b=>b.n==='Rent').a===600&&S.months[1].bills.find(b=>b.n==='Gas').a===200&&S.months[1].bills.find(b=>b.n===A.EVERY).a===310,'months ahead are filled from the usual month');
ok(S.due.rent.d===1&&S.due.phone.d===30&&S.due['car loan'].d===20&&S.due['+paycheck'].w===2&&S.due.gas.t==='w'&&S.due.gas.a===50,'due dates are set from the calendar picks');
ok(S.debts.length===1&&S.debts[0].bal===21800&&S.debts[0].apr===23.5&&S.debts[0].pay===605,'the bill flagged as debt is listed as a debt');
ok(A.tabsAvailable().map(t=>t.label).join('|')==='Home|Dec|Plan|Bills|Debt|Settings','Stay afloat tabs: '+A.tabsAvailable().map(t=>t.label).join('|'));
let M=A.dueModel();
ok(M.nextPay&&A.isoOf(M.nextPay.dn)==='2026-12-11'&&M.nextPay.a===903,'next money in is Dec 11, $903');
ok(M.safe===275.57,'safe to spend holds back the $5 bill due before payday but not the everyday budget: '+M.safe);
const rows=A.calc(S); console.log('  chain:',rows.map(r=>r.total).join(' '));
ok(rows.every(r=>Number.isFinite(r.total)),'no NaN in any month');
for(const t of ['home','month','plan','due','grow','more']){A.ui.tab=t;const h=A.buildHTML();ok(h.length>200&&!/<img|undefined|NaN/.test(h),'tab '+t+' builds clean');}
A.ui.tab='plan';A.ui.year='life';ok(/<h3>Every month<\/h3>/.test(A.buildHTML())&&/<h3>Plan ahead<\/h3>/.test(A.buildHTML())&&/>Every month</.test(A.buildHTML()),'Plan has Every month with the usual month');
A.ui.tab='grow';ok(/Debt to income/.test(A.buildHTML())&&!/What you have/.test(A.buildHTML()),'Stay afloat sees Debt, not Wealth');
const d=A.dtiInfo(); ok(d.pct===Math.round(605/1806*100),'debt to income is payments over usual income: '+d.pct+'%');
A.ui.tab='more';ok(/My level/.test(A.buildHTML())&&/Appearance/.test(A.buildHTML()),'Settings lists My level and Appearance');

// ---- logging ----
A.ui.quick='40';A.ui.cat='Food';A.click('quick','spend');S=A.getS();
ok(A.live()===240.57&&S.months[0].bills.find(b=>b.n===A.EVERY).a===200&&S.spend[0].Food===40,'I spent $40: balance down, everyday budget shrinks, category kept');
A.ui.quick='25';A.ui.kdir='in';A.click('quick','got');S=A.getS();
ok(A.live()===265.57&&S.months[0].income.some(l=>l.n==='Extra money'&&l.done),'I got $25: balance up');
ok(A.getHist().length>=2,'both changes are in Activity with undo');

// ---- usual month drives the months ahead; hand changes stay ----
A.type('m.3.bills.0.a','999'); S=A.getS(); const handSig=JSON.stringify(S.months[3]);
const ri=S.life.bills.findIndex(b=>b.n==='Rent'); A.type('l.bills.'+ri+'.a','650'); S=A.getS();
ok(S.months[1].bills.find(b=>b.n==='Rent').a===650&&S.months[5].bills.find(b=>b.n==='Rent').a===650,'change rent in the usual month and the months ahead change');
ok(JSON.stringify(S.months[3])===handSig&&S.autoM[3]===false,'a month changed by hand keeps the change');
ok(S.months[0].bills.every(b=>b.n!=='Rent'),'the current month is never rewritten');

// ---- dates and start/end months from the usual month ----
A.ui.tab='plan';A.ui.year='life';let uh=A.buildHTML();
ok(/data-act="uopen"/.test(uh)&&/Every 2 weeks/.test(uh)&&/Day 1 every month/.test(uh),'Usual shows each line\'s date under it');
const ci=S.life.bills.findIndex(b=>b.n==='Car loan'); A.click('uopen','bills.'+ci); uh=A.buildHTML();
ok(/Same day every month/.test(uh)&&/Starts later or ends/.test(uh)&&!/>Starts</.test(uh),'tap it: date choices, Starts and Ends wait behind a toggle');
A.click('uwin','bills.'+ci); uh=A.buildHTML();
ok(/>Starts</.test(uh)&&/>Ends</.test(uh)&&/type="month"/.test(uh),'open the toggle: Starts and Ends month pickers');
A.type('l.bills.'+ci+'.to','2027-02'); S=A.getS();
ok(S.months[2].bills.some(b=>b.n==='Car loan')&&!S.months[4].bills.some(b=>b.n==='Car loan')&&!S.months[5].bills.some(b=>b.n==='Car loan'),'Ends Feb 2027: the car loan is in February and gone from April on');
ok(JSON.stringify(S.months[3])===handSig,'the hand-changed month is still left alone');
A.click('uopen','');ok(/ends Feb 2027/.test(A.buildHTML()),'the line says when it ends');
A.type('l.bills.'+ci+'.to',''); S=A.getS(); ok(S.months[5].bills.some(b=>b.n==='Car loan'),'clear the end month and it comes back');
const p1=S.life.income.findIndex(b=>b.n==='Paycheck 1'); A.type('l.income.'+p1+'.from','2027-02'); A.type('l.income.'+(p1+1)+'.from','2027-02'); S=A.getS();
ok(S.months[1].income.length===0&&S.months[2].income.length===2,'income that starts in February is not counted in January');
A.type('l.income.'+p1+'.from',''); A.type('l.income.'+(p1+1)+'.from',''); S=A.getS(); ok(S.months[1].income.length===2,'cleared: January has its paychecks again');
A.ui.tab='due';A.ui.dseg='set';A.ui.rlater=false;let sh=A.buildHTML();
ok(/Bills due this month/.test(sh)&&/Starts later/.test(sh)&&!/<b>Rent<\/b>/.test(sh)&&/<b>Phone<\/b>/.test(sh),'Set dates lists this month only; Rent (next due Jan 1) is folded under Starts later');
A.click('rlater');sh=A.buildHTML();ok(/<b>Rent<\/b>/.test(sh)&&/Comes up in Jan 2027/.test(sh),'open it: Rent, comes up in Jan 2027');
A.click('rlater');A.ui.tab='home';

// ---- month close keeps 6 months ahead ----
A.ui.close='500';A.ui.armed='close:0';A.click('go','close:0');S=A.getS();
ok(S.currentMonthIdx===1&&S.months.length===7&&A.tabsAvailable()[1].label==='Jan','sealing December moves to Jan and adds a month: '+S.months.length);
ok(A.live()===500,'new month starts from the sealed balance');

// ---- the app follows the calendar ----
A.ui.now='2027-02-02T09:00:00'; const janLive=A.live();
ok(A.autoRoll()===true&&A.getS().currentMonthIdx===2&&A.tabsAvailable()[1].label==='Feb'&&A.live()===janLive,'February comes by itself: January sealed at the live balance, tab says Feb');
S=A.getS(); ok(S.months.length===8,'and the plan still reaches 6 months ahead: '+S.months.length);
A.ui.tab='home'; ok(/It is February/.test(A.buildHTML()),'Home says it is February and asks about the balance');
A.click('rollok'); ok(!/It is February/.test(A.buildHTML()),'Continue clears the card');
A.ui.now='2027-01-15T09:00:00';
// ---- backup code ----
const code=A.exportCode(S); const back=A.decodeCode(code);
ok(back.sy===2026&&back.sm===11&&back.months.length===8&&back.setupDone&&back.debts.length===1,'backup code restores the same plan');
let threw='';try{A.decodeCode(Buffer.from(JSON.stringify({months:[{income:[],bills:[]}]})).toString('base64'))}catch(e){threw=e.message}
ok(/different app/.test(threw),'a code from another app is refused');
const saved=JSON.parse(A.store.getby_data_v1); ok(saved.setupDone&&saved.months.length===8&&!A.store.niw_tracker_autosave_v1,'saved under getby_data_v1 only');

// ---- level change ----
A.click('level','1');S=A.getS();
ok(S.level===1&&A.tabsAvailable()[4].label==='Wealth'&&A.meta(S.months.length-1).label==='December 2029','Get ahead: Wealth tab, plan runs at least 2 years, to a December ('+S.months.length+' months)');
A.click('level','2');S=A.getS();const n0=S.months.length;
for(let k=0;k<4;k++){A.ui.armed='addyear';A.click('go','addyear');}
S=A.getS();ok(S.months.length>n0&&S.months.length===A.maxMonths()&&A.meta(S.months.length-1).y===2032,'Build: add years up to 5 years out, ends '+A.meta(S.months.length-1).label);
ok(A.calc(S).every(r=>Number.isFinite(r.total)),'5 years, no NaN');

// ---- start over ----
A.ui.armed='reset';A.click('go','reset');
ok(A.getS().setupDone===false,'Start over goes back to the questions');

// ---- Get ahead path: weekly pay ----
A=fresh();A.ui.w=A.gsBlank();Object.assign(A.ui.w,{level:1,bal:'1200',pay:{how:'w',amt:'500',next:'2026-12-11',usual:'',more:''},every:'0',bills:[{n:'Rent',a:'900',d:'2026-12-28',rep:'m',debt:false,left:'',apr:''},{n:'Card',a:'60',d:'2026-12-15',rep:'m',debt:true,left:'1800',apr:'27'}]});
A.sclick('finish');S=A.getS();
ok(S.months.length===25&&A.meta(24).label==='December 2028'&&S.months[0].income.length===3,'Get ahead: 25 months to December 2028, 3 weekly paydays left in December');
ok(S.months[1].income.length===5&&S.months[2].income.length===4,'weekly pay: January has 5 Fridays, February 4');
ok(A.tabsAvailable()[4].label==='Wealth'&&S.debts[0].n==='Card','Get ahead has Wealth and keeps the debt');
A.ui.tab='grow';const gh=A.buildHTML();ok(/What you have/.test(gh)&&/Debt to income/.test(gh)&&!/Fidelity|Roth/.test(gh),'Wealth page builds with generic account names');

// ---- Build path: income changes ----
A=fresh();A.ui.w=A.gsBlank();Object.assign(A.ui.w,{level:2,bal:'5000',pay:{how:'x',amt:'',next:'',usual:'3200',more:'1400'},every:'600',bills:[{n:'Rent',a:'1100',d:'2027-01-01',rep:'m',debt:false,left:'',apr:''}]});
A.sclick('finish');S=A.getS();
ok(S.months[0].income[0].n===A.GUESS&&S.months[0].income[0].a===1400&&S.months[1].income[0].a===3200,'changing income: a guess for this month and for a usual month');
A.ui.quick='300';A.ui.kdir='in';A.click('quick','got');S=A.getS();
ok(A.live()===5300&&S.months[0].income[0].a===1100,'I got $300: balance up, the guess shrinks so nothing is counted twice');
ok(A.tabsAvailable()[4].label==='Wealth'&&S.months.length===25,'Build starts with 2 years and can add more');

// ---- twice a month and once a month ----
A=fresh();A.ui.w=A.gsBlank();Object.assign(A.ui.w,{level:0,bal:'50',pay:{how:'2m',amt:'800',next:'2026-12-15',usual:'',more:''},every:'0',bills:[]});A.sclick('finish');S=A.getS();
ok(S.months[0].income.length===2&&S.months[1].income.length===2&&S.due['+paycheck (15th)'].d===15&&S.due['+paycheck (30th)'].d===30,'twice a month: the 15th and the 30th');
M=A.dueModel();ok(M.nextPay&&A.isoOf(M.nextPay.dn)==='2026-12-15','next payday Dec 15');
A=fresh();A.ui.w=A.gsBlank();Object.assign(A.ui.w,{level:0,bal:'5',pay:{how:'m',amt:'2000',next:'2027-01-01',usual:'',more:''},every:'0',bills:[]});A.sclick('finish');S=A.getS();
ok(S.months[0].income.length===0&&S.months[1].income.length===1&&A.live()===5,'paid monthly on the 1st: nothing more this month, even with $5');
for(const t of ['home','month','plan','due','grow','more']){A.ui.tab=t;ok(!/undefined|NaN/.test(A.buildHTML()),'$5 start, tab '+t+' builds clean');}

// ---- someone who used the first test version ----
A=fresh({afloat_test_v1:JSON.stringify({step:'app',stage:1,ans:[2,1,2],bal:412.5,pay:{amt:700,every:'2w',next:'2026-12-18'},daily:10,bills:[{id:1,n:'Phone',a:80,d:'2026-12-20',rep:'m'},{id:2,n:'Old',a:5,d:'2026-12-01',rep:'',paid:true}]})});
A.ui.w=A.gsLoad();
ok(A.ui.w.kept&&A.ui.w.step==='res'&&A.ui.w.bal==='412.5'&&A.ui.w.bills.length===1&&A.ui.w.pay.amt==='700'&&A.ui.w.level===1,'answers from the first test version are filled in');
ok(/We kept your numbers/.test(A.gsHTML())&&!!A.store.afloat_test_v1,'they are told, and the old data is not deleted');

// ---- welcome tour ----
A=fresh();A.ui.w=A.gsBlank();Object.assign(A.ui.w,{level:1,bal:'800',pay:{how:'2w',amt:'900',next:'2026-12-11',usual:'',more:''},every:'0',bills:[{n:'Rent',a:'700',d:'2026-12-28',rep:'m',debt:false,left:'',apr:''}]});
A.sclick('finish');S=A.getS();
let th=A.tourHTML();
ok(S.tourOff===false&&S.tipOff===true&&/1 of 10/.test(th)&&/<h3>Your money<\/h3>/.test(th)&&/>Skip</.test(th)&&/>Next</.test(th),'after the questions the tour opens on Home with Skip and Next');
ok(!/You are set/.test(A.buildHTML()),'the old tip card is gone when the tour runs');
const want=[['plus','home','The plus button'],['month','month','This month'],['up','due','Bills'],['cal','due','Calendar'],['set','due','Set dates'],['split','due','Split a bill'],['life','plan','Every month'],['plan','plan','Plan ahead'],['menu',null,'More']];
for(let q=0;q<want.length;q++){A.click('tour','next');th=A.tourHTML();ok(new RegExp('<h3>'+want[q][2].replace('+','\\+')+'</h3>').test(th)&&(want[q][1]===null||A.ui.tab===want[q][1])&&new RegExp((q+2)+' of 10').test(th),'step '+(q+2)+': '+want[q][2]);}
ok(A.ui.drw===true&&/>Done</.test(th)&&!/>Skip</.test(th),'last step opens the More menu, with Done');
A.click('tour','next');S=A.getS();ok(S.tourOff===true&&A.tourHTML()===''&&A.ui.tab==='home'&&!A.ui.drw,'Done closes it and lands on Home');
ok(JSON.parse(A.store.getby_data_v1).tourOff===true,'closed tour is saved');
A.ui.tab='more';ok(/Show the tour again/.test(A.buildHTML()),'Settings can show the tour again');
ok(A.drwItems().some(x=>x[1]==='Show the tour again'),'the More menu can show the tour again');
A.click('more','tour');ok(/1 of 10/.test(A.tourHTML())&&A.ui.tab==='home','and it starts from Home');
A.click('tour','skip');ok(A.getS().tourOff===true&&A.tourHTML()==='','Skip closes it');
{ const o=JSON.parse(A.store.getby_data_v1); delete o.tour1; delete o.tourOff;
  const B=fresh({getby_data_v1:JSON.stringify(o)}); ok(B.getS().setupDone&&B.getS().tourOff===true&&B.tourHTML()==='','people already using Getby do not get the tour'); }
// ---- what if in Getby: keeping it lands exactly where the preview said ----
{ A.ui.tab='home'; let T=A.getS(); const c0=T.currentMonthIdx, before=A.calc(T).map(r=>r.total);
  A.ui.wi=null; const W=A.wiState(); W.pay='250'; W.add='40'; W.addn='Gym'; W.one='300'; W.odir='in';
  const d=A.wiDelta(); let cum=0; const proj=before.map((v,k)=>{ if(k<c0) return v; cum+=d[k]; return Math.round((v+cum)*100)/100; });
  A.click('wikeep'); T=A.getS(); const after=A.calc(T).map(r=>Math.round(r.total*100)/100);
  ok(after.slice(c0).join()===proj.slice(c0).join(),'Getby what if: kept plan matches the preview month for month');
  ok(T.life.income.some(l=>l.n==='Raise'&&l.a===250)&&T.life.bills.some(l=>l.n==='Gym'&&l.a===40)&&T.life.income.some(l=>l.n==='One time money'&&l.from===l.to),'raise, new bill and one-time money are in Every month');
  A.ui.tab='more'; A.ui.more='help'; ok(/shared Getby with you/.test(A.buildHTML())&&!/Claude/.test(A.buildHTML()),'help page points to the person who shared Getby');
  ok(A.drwItems()[0][1]===(T.level===0?'Debt':'Wealth'),'the menu names Debt or Wealth by level'); A.ui.more=''; A.ui.tab='home'; }
// ---- months ahead count weekly bills and split parts on the real calendar ----
{ let T=A.getS(); const c0=T.currentMonthIdx; const gi=T.life.bills.findIndex(b=>b.n==='Gas');
  if(gi<0){T.life.bills.push({n:'Gas',a:200});}
  T.due.gas={t:'w',w:1,lp:'2026-12-04',a:50}; A.save(); T=A.getS();
  let good=true, rows=[];
  for(let i=c0+1;i<T.months.length;i++){ const mt=A.meta(i), g=T.months[i].bills.find(b=>b.n==='Gas'); if(!g) continue;
    let fr=0; for(let d=1;d<=A.dimOf(mt.y,mt.m);d++) if(A.dparts(A.dnum(mt.y,mt.m,d)).w===5) fr++;
    if(g.a!==50*fr) good=false; if(rows.length<6) rows.push(mt.name.slice(0,3)+' $'+g.a); }
  console.log('  gas ahead: '+rows.join(', '));
  ok(good,'Getby: $50 gas every Friday costs $50 times the Fridays in each month ahead');
  T.due.rent={t:'p',parts:[{n:'Rent',a:600,o:false,d:1,on:''},{n:'Parking',a:40,o:false,d:15,on:''}],pd:{}}; A.save(); T=A.getS();
  ok(T.months[c0+1].bills.find(b=>b.n==='Rent').a===640,'Getby: Rent split into $600 and $40 is $640 in the months ahead');
  T.due.rent.parts.push({n:'Storage',a:25,o:false,d:20,on:''}); A.save(); T=A.getS();
  ok(T.months[c0+1].bills.find(b=>b.n==='Rent').a===665&&T.autoM[c0+1]===true,'Getby: add a $25 part and the months ahead go to $665, still following Every month');
  delete T.due.rent; delete T.due.gas; A.save(); T=A.getS();
  ok(T.months[c0+1].bills.find(b=>b.n==='Rent').a===700,'Getby: take the split away and Rent is back to $700'); }

// ---- leftover money in Getby ----
A.ui.tab='plan';A.ui.year='life';ok(/Move leftover money each month/.test(A.buildHTML()),'Getby has the leftover money switch');
// ---- a private tracker save sitting on the same web address is never read ----
A=fresh({niw_tracker_autosave_v1:JSON.stringify({junEnd:999,months:[{income:[{n:'X',a:1}],bills:[]}]})});
ok(A.getS().setupDone===false&&A.getS().junEnd===0&&A.store.niw_tracker_autosave_v1.includes('999'),'private tracker data on the same address is not read or changed');


// ---- B14: a reaction to every answer, one goal, the payoff up front ----
{ const B=fresh(); B.ui.w=B.gsLoad(); B.sclick('go','q0');
  ok(!/class="react"/.test(B.gsHTML()),'no reaction before an answer');
  B.sclick('ans','0:0'); ok(/class="react"[^>]*>Then Home opens on what is safe to spend until payday\./.test(B.gsHTML()),'answering gets a reaction right away');
  B.sclick('ans','0:3'); ok(/watch your savings grow/.test(B.gsHTML()),'changing the answer changes the reaction');
  B.sclick('go','q1'); B.sclick('ans','1:1'); ok(/3 paychecks/.test(B.gsHTML()),'every 2 weeks reaction');
  B.sclick('go','q2'); B.sclick('ans','2:3'); B.sclick('go','res'); B.sclick('go','goal');
  let h=B.gsHTML(); ok(B.ui.w.step==='goal'&&/What do you want most this month\?/.test(h)&&/class="lv on" data-sa="goal" data-sk="save"/.test(h),'goal screen comes after the level, and a saver who wants to save starts on Save');
  B.sclick('goal','save'); B.sclick('gamt','250'); ok(/data-sk="250"/.test(B.gsHTML())&&B.ui.w.goal.a===250,'pick $250');
  B.sclick('go','s1'); ok(B.ui.w.step==='s1'&&/data-sk="goal">Back/.test(B.gsHTML()),'Set my goal goes to the money questions, Back returns to the goal');
  B.ui.w.step='s2'; ok(/class="gpeek off"/.test(B.gsHTML()),'no payoff number before any money is typed');
  B.sclick('go','s1'); B.stype('bal','1000'); B.sclick('go','s2'); B.stype('pay.amt','800'); B.stype('pay.next','2026-12-18');
  h=B.gsHTML(); ok(/Safe to spend until Dec 18<\/span><b class="">\$1,000/.test(h),'the payoff shows as soon as pay is in: safe to spend until Dec 18 $1,000');
  B.sclick('go','s3'); B.sclick('sug','Rent'); B.stype('d.a','700'); B.stype('d.d','2026-12-15');
  h=B.gsHTML(); ok(/\$300<\/b>/.test(h),'typing a bill moves it right away, before Add: $300 left');
  B.sclick('badd'); B.sclick('go','s4'); B.stype('every','400');
  h=B.gsHTML(); const m=h.match(/Safe to spend until Dec 18<\/span><b class="(out)?">([^<]+)</); ok(!!m,'with everyday spending in: '+(m&&m[2]));
  ok(B.getS().setupDone===false&&!B.getS().goal,'nothing saved to the plan yet while answering');
  const w=JSON.parse(B.store['getby_setup_v1']); ok(w.goal.t==='save'&&w.goal.a===250,'the goal answer is kept if they stop halfway');
  B.sclick('finish'); const S=B.getS(); ok(S.setupDone&&S.goal&&S.goal.t==='save'&&S.goal.a===250,'finishing keeps the goal: save $250');
  ok(m&&Math.abs(Math.round(B.dueModel().safe))===Number(m[2].replace(/[^0-9.]/g,'')),'the number shown while answering is the same one Home shows: '+B.dueModel().safe);
  B.ui.tab='home'; B.ui.tour=null; S.tourOff=true; h=B.buildHTML();
  ok(/class="pn card goalc"/.test(h)&&/Save \$250 this month/.test(h)&&/role="progressbar"/.test(h)&&!/NaN|undefined/.test(h),'Home shows the goal with a progress bar');
  B.click('goaled',''); h=B.buildHTML(); ok(/Pick one goal/.test(h)&&/data-act="goalset" data-key="pay"/.test(h),'Change opens the goal picker');
  B.click('goalset','pay'); B.click('goaled',''); h=B.buildHTML(); ok(B.getS().goal.t==='pay'&&/Make it to every payday/.test(h)&&/(On track|Short)/.test(h),'switch to Make it to every payday');
  B.click('goalset','debt'); h=B.buildHTML(); ok(/Pay down my debt/.test(h)&&/Add your debts to track this/.test(h),'debt goal with no debts asks to add one');
  const code=B.exportCode(B.getS()); const C=fresh(); const back=C.decodeCode(code); ok(back.goal&&back.goal.t==='debt','the goal rides along in the backup code');
  B.click('goaled',''); B.click('goaloff',''); ok(!B.getS().goal&&!/goalc/.test(B.buildHTML()),'No goal removes the card');
}
{ const B=fresh(); B.ui.w=B.gsLoad(); B.sclick('go','q0'); B.sclick('ans','0:0'); B.sclick('go','q1'); B.sclick('ans','1:1'); B.sclick('go','q2'); B.sclick('ans','2:0'); B.sclick('go','res'); B.sclick('go','goal');
  ok(B.ui.w.goal.t==='pay','someone short before payday starts on Make it to every payday');
  ok(!/Skip for now/.test(B.gsHTML()),'the goal screen has no Skip: everyone picks a goal');
}

// ---- B16: Home Screen first, and no skipping setup questions ----
{ const B=fresh(); B.ui.w=B.gsLoad();
  ok(/data-sk="home"/.test(B.gsHTML()),'in a browser tab, Tap to start goes to the Home Screen page first');
  B.sclick('go','home'); let h=B.gsHTML();
  ok(/Add Getby to your Home Screen|Keep Getby in this browser/.test(h)&&/Keep your numbers safe/.test(h)&&/backup code/.test(h),'the Home Screen page shows steps and the backup habit');
  B.sclick('hsdev','ios26'); h=B.gsHTML();
  ok(/Getby becomes its own app/.test(h)&&/three lines or three dots/.test(h)&&/Open as Web App/.test(h)&&/apart from this tab/.test(h)&&/I added it/.test(h)&&!/Not now, keep going here/.test(h),'iOS 26: its own app, Open as Web App on, start in the new app, no skipping');
  B.sclick('hsdev','ios'); h=B.gsHTML(); ok(/Use Getby in Safari/.test(h)&&/even after you close the tab/.test(h)&&/Tap Share in Safari/.test(h),'older iPhone: keep it in Safari with a Home Screen icon');
  B.sclick('hsdev','and'); h=B.gsHTML(); ok(/Use Getby in Chrome/.test(h)&&/Add to Home screen/.test(h),'Android: Chrome steps');
  B.sclick('hsdev','pc'); h=B.gsHTML(); ok(/Keep Getby in this browser/.test(h)&&/Bookmark this page/.test(h)&&/data-sk="q0">Done, keep going/.test(h),'computer: bookmark it, Done moves on');
  ok(JSON.parse(B.store['getby_setup_v1']).dev==='pc','the device choice is kept if they stop');
  B.sclick('hsdev','ios26'); B.sclick('hsnow','1'); h=B.gsHTML(); ok(/Now open Getby from your Home Screen/.test(h)&&!/data-sk="q0"/.test(h),'I added it: open the new icon, no keep-going-here');
  B.sclick('hsnow','0'); B.sclick('go','q0'); ok(B.ui.w.step==='q0','Not now moves on to the questions');
  ok(/class="gb" id="gnext" disabled/.test(B.gsHTML()),'questions cannot be skipped: Next is off until answered');
  B.ui.w.step='s1'; ok(/id="gnext" disabled/.test(B.gsHTML()),'money now: Next is off while empty');
  B.sclick('go','s2'); ok(B.ui.w.step==='s1','and tapping it anyway does not move on');
  B.stype('bal','0'); ok(!/id="gnext" disabled/.test(B.gsHTML()),'a typed 0 counts as an answer');
  B.sclick('go','s2'); ok(B.ui.w.step==='s2','then Next works');
  B.sclick('go','s3'); ok(B.ui.w.step==='s2','pay: no amount, no moving on');
  B.stype('pay.amt','900'); B.sclick('go','s3'); ok(B.ui.w.step==='s3','pay typed: moves on');
  ok(!/Skip for now/.test(B.gsHTML()),'bills: no Skip for now');
  B.sclick('go','s4'); ok(B.ui.w.step==='s3','bills: at least one is needed');
  B.sclick('sug','Rent'); B.stype('d.a','700'); B.sclick('go','s4'); ok(B.ui.w.step==='s3'&&/Pick the day it is due/.test(B.gsHTML()),'a monthly bill needs its day'); B.stype('d.d','2026-12-28'); B.sclick('go','s4'); ok(B.ui.w.step==='s4'&&B.ui.w.bills.length===1,'a typed bill is added and moves on');
  B.sclick('finish'); ok(!B.getS().setupDone,'everyday spending must be answered before finishing');
  B.stype('every','300'); B.sclick('finish'); ok(B.getS().setupDone,'all answered: setup finishes');
  B.getS().tourOff=true; B.ui.tab='home'; h=B.buildHTML(); ok(/class="golk" data-act="hsoff"|^((?!hsc).)*$/s.test(h)&&!/NaN|undefined/.test(h),'Home builds clean with or without the Home Screen card');
  B.ui.hsDev='ios26'; h=B.buildHTML(); ok(/Move Getby to your Home Screen/.test(h)&&/Show me how/.test(h),'set up in Safari on iOS 26: Home offers to move the numbers over');
  B.click('hsopen',''); h=B.buildHTML(); ok(/data-act="copycode">Copy my backup code/.test(h)&&/I have a backup code, paste it/.test(h),'Show me how: copy the code, add the icon, paste it there');
  B.click('hsoff',''); ok(!/hsc/.test(B.buildHTML())&&JSON.parse(B.store.getby_data_v1).hsOff===true,'Not now hides the card for good');
}
// ---- Getby moved: the old github.io copy sends people to getbymoney.com ----
{ global.location={hostname:'cpromo210-tech.github.io'}; const B=fresh(); B.ui.w=B.gsLoad(); global.location={hostname:'cpromo210-tech.github.io'};
  let h=B.gsHTML(); ok(/Getby has a new home/.test(h)&&/href="https:\/\/getbymoney\.com\/"/.test(h)&&/I have a backup code/.test(h),'old address, first run: one screen pointing to getbymoney.com, backup code still works');
  B.ui.w.step='q0'; ok(/where does payday find you/.test(B.gsHTML()),'someone already mid-questions can finish');
  B.setS(B.normalize(B.gsBuild(Object.assign(B.gsBlank(),{bal:'100',pay:{how:'m',amt:'1000',next:'2027-01-01',usual:'',more:''},every:'0',bills:[{n:'Rent',a:'500',d:'2026-12-20',rep:'m',debt:false,left:'',apr:''}]}),B.todayDn())));
  B.getS().tourOff=true; B.ui.w=null; B.ui.tab='home'; h=B.buildHTML();
  ok(/Getby now lives at getbymoney\.com/.test(h)&&/data-act="copycode">Copy my backup code/.test(h)&&/Tap I have a backup code, paste it/.test(h)&&!/Put Getby on your Home Screen/.test(h)&&!/NaN|undefined/.test(h),'old address with numbers: Home shows how to move them');
  global.location={hostname:'getbymoney.com'}; h=B.buildHTML(); ok(!/Getby now lives at/.test(h),'the new address shows no moved card');
  B.ui.w=B.gsBlank(); ok(/Get by\. Then get ahead\./.test(B.gsHTML()),'the new address shows the normal welcome');
  delete global.location;
}
// ---- B18: no scary first number. A bill dated earlier this month counts as paid. ----
{ const B=fresh(); B.ui.w=B.gsBlank();
  const mk=d=>B.normalize(B.gsBuild(Object.assign(B.gsBlank(),{bal:'1000',pay:{how:'2w',amt:'900',next:'2026-12-19',usual:'',more:''},every:'0',bills:[{n:'Rent',a:'700',d:d,rep:'m',debt:false,left:'',apr:''},{n:'Fee',a:'50',d:d,rep:'1',debt:false,left:'',apr:''}]}),B.todayDn()));
  B.setS(mk('2026-12-02')); let S=B.getS(), r=S.months[0].bills.find(b=>b.n==='Rent'), f=S.months[0].bills.find(b=>b.n==='Fee');
  ok(r&&r.done&&f&&f.done&&B.live()===1000,'bill dated earlier this month is paid, balance stays what they typed: '+B.live());
  const M=B.calc(S); ok(!(M.safe<0),'no negative first number when rent was already paid');
  B.setS(mk('2026-12-20')); S=B.getS(); r=S.months[0].bills.find(b=>b.n==='Rent'); ok(r&&!r.done&&B.live()===1000,'bill due later this month stays to pay');
  B.setS(mk('2026-11-20')); S=B.getS(); ok(!S.months[0].bills.some(b=>b.n==='Fee')&&S.months[0].bills.some(b=>b.n==='Rent'&&!b.done)&&B.live()===1000,'a date last month: one-time is dropped, monthly falls on this month (Dec 20, still to pay)');
  B.ui.w.step='s2'; ok(/About your pay/.test(B.gsHTML())&&!/<h1>How do you get paid\?/.test(B.gsHTML()),'pay screen does not repeat the earlier question');
  B.ui.w.step='s3'; ok(/Paid it already this month\? Pick the day you paid/.test(B.gsHTML()),'bill date says how to mark one already paid');
  B.ui.w.step='code'; ok(/More, then Backup/.test(B.gsHTML()),'backup screen says where the code is');
}
// ---- B18: backup safety card ----
{ const B=fresh(); B.setS(B.normalize(B.gsBuild(Object.assign(B.gsBlank(),{bal:'500',pay:{how:'2w',amt:'900',next:'2026-12-19',usual:'',more:''},every:'100',bills:[{n:'Rent',a:'400',d:'2026-12-28',rep:'m',debt:false,left:'',apr:''}]}),B.todayDn())));
  let S=B.getS(); S.tourOff=true; S.hsOff=true; S.startAt='2026-12-07'; B.ui.w=null; B.ui.tab='home';
  ok(!/Copy your backup code<\/h3>/.test(B.buildHTML()),'no backup nudge in the first days');
  S.startAt='2026-12-01'; let h=B.buildHTML(); ok(/Copy your backup code<\/h3>/.test(h)&&/have not copied a backup yet/.test(h),'after a few days with no backup: Home asks for one');
  B.click('copycode'); S=B.getS(); ok(S.bkAt==='2026-12-08'&&!/Copy your backup code<\/h3>/.test(B.buildHTML()),'copying the code records it and the card goes away');
  S.bkAt='2026-11-20'; ok(/Last backup: 18 days ago/.test(B.buildHTML()),'two weeks later it asks again, with the age');
  B.click('bklater'); ok(!/Copy your backup code<\/h3>/.test(B.buildHTML())&&B.getS().bkLater==='2026-12-08','Remind me later hides it for a few days');
  const N=B.normalize(JSON.parse(JSON.stringify(B.getS()))); ok(N.bkAt==='2026-11-20'&&N.bkLater==='2026-12-08'&&N.startAt==='2026-12-01','backup dates survive save and restore');
  S=B.getS(); S.bkLater=''; S.hsOff=false; ok(!/Copy your backup code<\/h3>/.test(B.buildHTML())||!/Put Getby on your Home Screen|Move Getby/.test(B.buildHTML()),'never two setup cards stacked');
}
// ---- B18.1: the Home Screen icon always opens getbymoney.com itself ----
ok(/<link rel="manifest" href="\/manifest\.webmanifest">/.test(html),'page points to the app manifest');
// ---- B20: a saved plan with a goal must load on the next open (this was the "it keeps restarting me" bug) ----
for(const g of ['pay','save','debt']){ const B=fresh(); B.ui.w=B.gsLoad(); Object.assign(B.ui.w,{step:'s4',goal:{t:g,a:100},bal:'321',pay:{how:'2w',amt:'900',next:'2026-12-19',usual:'',more:''},every:'100',bills:[]}); B.gsFinish();
  const raw=B.store['getby_data_v1'], C=fresh({getby_data_v1:raw}); ok(C.getS().setupDone&&C.live()===321&&C.getS().goal.t===g,'closed and reopened with the goal "'+g+'": the numbers load'); }
{ const B=fresh(); B.ui.w=B.gsLoad(); Object.assign(B.ui.w,{step:'s4',goal:{t:'pay',a:100},bal:'321',pay:{how:'2w',amt:'900',next:'2026-12-19',usual:'',more:''},every:'100',bills:[]}); B.gsFinish(); B.getS().tourOff=true; B.ui.tab='home';
  ok(!/did not save/.test(B.buildHTML()),'no save warning when saving works'); const keep=global.localStorage.setItem; global.localStorage.setItem=()=>{throw new Error('full');}; B.save(); ok(/Your last change did not save/.test(B.buildHTML())&&/Copy my backup code/.test(B.buildHTML()),'storage full: Home says so and offers the backup code'); global.localStorage.setItem=keep; B.save(); ok(!/did not save/.test(B.buildHTML()),'and the warning goes away once it saves'); }
{ const bad='{"setupDone":true,"months":"broken","bal":321}', B=fresh({getby_data_v1:bad}); ok(!B.getS().setupDone&&B.store['getby_rescue_v1']===bad,'a save that cannot be read is set aside, never written over'); }
{ const B=fresh(); ok(!B.store['getby_rescue_v1'],'nothing is set aside for a new person'); }
ok(!/var S = load\(\)/.test(html)||!/gsGoalClean\(g\)\{[^}]*GOALS/.test(html),'reading a save never depends on a list that loads later');
// ---- B19: the Home Screen step holds on every phone, and never traps the icon ----
for(const [n,ua] of [['iPhone iOS 26','Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Version/26.0 Safari'],['older iPhone','Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Version/17.5 Safari'],['Android','Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile']]){
  const B=fresh(); global.window.navigator={userAgent:ua,maxTouchPoints:5}; B.ui.w=B.gsLoad(); B.sclick('go','home'); let h=B.gsHTML();
  const held=!/data-sk="q0"/.test(h)&&!/data-sk="pc"/.test(h)&&/Add Getby to your Home Screen/.test(h);
  B.sclick('hsdev','pc'); const loop=/data-sk="q0"/.test(B.gsHTML());
  B.sclick('hsnow','1'); h=B.gsHTML(); ok(held&&!loop&&/Now open Getby from your Home Screen/.test(h)&&!/data-sk="q0"/.test(h),n+': no way past the Home Screen step in the browser');
  global.window.navigator.standalone=true; B.ui.w=B.gsLoad(); B.gsHTML(); ok(B.ui.w.step==='q0',n+': opened from the icon, setup carries on');
  const C=fresh(); global.window.navigator={userAgent:ua,maxTouchPoints:5}; C.ui.w=C.gsLoad(); C.sclick('go','code'); h=C.gsHTML();
  ok(!/data-sf="code"/.test(h)&&/Add Getby to your Home Screen/.test(h),n+': a backup code cannot skip the Home Screen step');
  C.sclick('hsnow','1'); ok(/Paste your backup code there/.test(C.gsHTML()),n+': it says to paste the code in the new icon');
  global.window.navigator.standalone=true; C.ui.w=C.gsLoad(); ok(/data-sf="code"/.test(C.gsHTML()),n+': from the icon, the backup code screen is waiting');
  C.sclick('go','hi'); C.sclick('go','code'); ok(/data-sf="code"/.test(C.gsHTML()),n+': a fresh icon can paste a code too');
}
// ---- B19: optional Google account ----
ok(!/AK_GSI, akTimer[^\n]*\n[^\n]*document\.createElement\('script'\)[^\n]*\n/.test(body)&&/function akLoadGsi/.test(body),'Google sign-in script is only loaded on tap, never on open');
{ const B=fresh(); B.ui.w=B.gsLoad(); B.sclick('go','home'); const h=B.gsHTML();
  ok(!/Sign in with Google/.test(h)&&/Add Getby to your Home Screen|Keep Getby in this browser/.test(h),'off getbymoney.com (old link, tests) no sign-in is offered'); }
const accts=(async()=>{
  global.location={hostname:'getbymoney.com'};
  const calls=[]; let server={plan:null,ver:0};
  global.fetch=async(path,o)=>{ calls.push(o.method+' '+path); const body=o.body?JSON.parse(o.body):{}; let st=200,j={};
    if(path==='/api/signin'){ j=body.credential==='good'?{token:'a'.repeat(64),name:'Pat',email:'p@x.y',plan:server.plan?{ver:server.ver}:null}:{error:'google'}; st=body.credential==='good'?200:401; }
    else if(path==='/api/plan'&&o.method==='PUT'&&server.plan&&!body.force&&body.base!==server.ver){ st=409; j={ver:server.ver}; }
    else if(path==='/api/plan'&&o.method==='PUT'){ server.plan=body.data; server.ver++; j={ver:server.ver,updated:Date.now()}; }
    else if(path==='/api/plan'){ if(server.plan) j={data:server.plan,ver:server.ver,updated:1}; else st=404; }
    else if(path==='/api/account'){ server={plan:null,ver:0}; j={ok:true}; }
    return {status:st,json:async()=>j}; };
  const tick=()=>new Promise(r=>setTimeout(r,5));
  // 0. phones: Home Screen first, the account is offered inside the icon
  for(const ua of ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) Version/26.0 Safari','Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Version/17.5 Safari','Mozilla/5.0 (Linux; Android 15) Chrome/140 Mobile']){
    const n=/Android/.test(ua)?'Android':/26/.test(ua)?'iOS 26':'older iPhone', P=fresh(); global.window.navigator={userAgent:ua,maxTouchPoints:5}; P.ui.w=P.gsLoad(); P.sclick('go','home');
    let g=P.gsHTML(); P.sclick('hsnow','1'); g+=P.gsHTML(); ok(/Add Getby to your Home Screen/.test(g)&&!/Sign in with Google/.test(g)&&!/data-sk="q0"/.test(g),n+' browser: Home Screen only, no Google yet');
    const F=fresh(); global.window.navigator={userAgent:ua,maxTouchPoints:5,standalone:true}; F.ui.w=F.gsLoad(); ok(/data-sk="q0"/.test(F.gsHTML())&&/data-sa="akback"/.test(F.gsHTML()),n+' icon: start, or sign in');
    F.sclick('go','code'); ok(/data-sf="code"/.test(F.gsHTML()),n+' icon: a backup code still works');
  }
  { const keep=server; const M=fresh(); M.setS(M.normalize(M.gsBuild(Object.assign(M.gsBlank(),{bal:'222',pay:{how:'2w',amt:'900',next:'2026-12-19',usual:'',more:''},every:'100',bills:[{n:'Rent',a:'400',d:'2026-12-28',rep:'m'}]})))); M.getS().setupDone=true;
    server={plan:JSON.stringify(M.getS()),ver:3}; const I=fresh(); global.window.navigator={userAgent:'iPhone OS 18_6 Version/26.0',maxTouchPoints:5,standalone:true}; I.ui.w=I.gsLoad(); I.sclick('go','home'); I.sclick('akstart'); I.akCred({credential:'good'}); await tick(); await tick();
    ok(I.getS().setupDone&&I.live()===222,'signed in on Safari, then in the new icon: the numbers come back'); server=keep; calls.length=0; }
  // 1. on a computer: make an account or bookmark it
  let B=fresh(); B.ui.w=B.gsLoad(); B.sclick('go','home'); let h=B.gsHTML();
  ok(/Make a free account/.test(h)&&/Sign in with Google/.test(h)&&/Add Getby to your Home Screen|Keep Getby in this browser/.test(h)&&!/Not now, keep going here/.test(h),'before the numbers: make an account or add to Home Screen, no skip');
  ok(calls.length===0,'signed out, Getby made no network call at all');
  B.sclick('akstart'); ok(B.akUi().step===1,'Sign in with Google opens the account screens');
  B.akCred({credential:'bad'}); await tick(); ok(!B.akGet()&&/did not work/.test(B.akUi().err),'a failed sign-in says so and keeps them signed out');
  B.akCred({credential:'good'}); await tick(); ok(B.akGet()&&B.akUi().step===3,'Google sign-in works, then asks their name');
  B.click('ak','skipname'); ok(B.akUi().step===5,'during setup there are no numbers to bring yet, so it goes to done');
  B.click('ak','close'); ok(B.ui.w.step==='q0'&&B.akUi().step===0,'Set up my plan goes straight to the questions');
  B.setS(B.normalize(B.gsBuild(Object.assign(B.gsBlank(),{bal:'444',pay:{how:'2w',amt:'900',next:'2026-12-19',usual:'',more:''},every:'100',bills:[{n:'Rent',a:'400',d:'2026-12-28',rep:'m'}]}))));
  B.getS().setupDone=true; B.ui.w=null; B.save(); await new Promise(r=>setTimeout(r,2700));
  ok(server.ver===1&&JSON.parse(server.plan).setupDone,'after setup the plan backs up by itself');
  B.click('ak','out'); ok(!B.akGet()&&B.getS().setupDone&&calls.indexOf('POST /api/signout')>=0,'sign out keeps the numbers');
  // 2. a second phone: signing in brings the plan in
  const C=fresh(); ok(!C.getS().setupDone,'second phone starts empty');
  C.akCred({credential:'good'}); await tick(); await tick();
  ok(C.getS().setupDone&&C.live()===444&&C.akUi().step===5,'signing in on a second phone brings the numbers: '+C.live());
  // Two devices and conflicts: public/test-sync.js runs those against the real server code.
  // 3. Account page, sign out, delete
  C.ui.tab='more'; C.ui.more=''; h=C.buildHTML(); ok(/data-key="acct"><span><b>Account<\/b><i>Signed in, backs up by itself/.test(h),'the More menu has an Account button');
  C.ui.tab='home'; ok(C.drwItems()[0][0]==='more:acct','Account is first in the side menu'); C.click('drwgo','more:acct'); h=C.buildHTML();
  ok(/Signed in as Pat/.test(h)&&/Back up now/.test(h)&&/Delete my account and data/.test(h),'More has an Account page with backup, sign out and delete');
  C.click('ak','delarm'); ok(/Tap again to delete/.test(C.buildHTML()),'delete needs a second tap');
  C.click('ak','del'); await tick(); ok(!C.akGet()&&server.plan===null&&C.getS().setupDone&&C.live()===444,'delete removes the account copy, numbers stay on the phone');
  // 4. the soft card on Home after a week, Not now twice waits a month
  const D=fresh(); D.setS(D.normalize(D.gsBuild(Object.assign(D.gsBlank(),{bal:'500',pay:{how:'2w',amt:'900',next:'2026-12-19',usual:'',more:''},every:'100',bills:[{n:'Rent',a:'400',d:'2026-12-28',rep:'m'}]}))));
  let S=D.getS(); S.tourOff=true; S.hsOff=true; S.bkAt='2026-12-08'; S.startAt='2026-12-07'; D.ui.w=null; D.ui.tab='home';
  ok(!/Keep this plan safe/.test(D.buildHTML()),'no account card in the first week');
  S.startAt='2026-11-20'; ok(/Keep this plan safe/.test(D.buildHTML()),'after a week Home offers an account, once');
  D.click('ak','no'); ok(!/Keep this plan safe/.test(D.buildHTML())&&D.getS().akNo===1,'Not now hides it');
  const N=D.normalize(JSON.parse(JSON.stringify(D.getS()))); ok(N.akNo===1&&N.akNoAt==='2026-12-08','Not now survives save');
  delete global.location; delete global.fetch;
})();
// ---- B18.2: a second copy in IndexedDB brings the numbers back if localStorage is wiped ----
accts.then(()=>{ const db={}; const fakeIDB={open(){ const r={result:{createObjectStore(){},transaction(){return {objectStore(){return {put(v,k){db[k]=v;},get(k){const q={};setTimeout(()=>{q.result=db[k];q.onsuccess&&q.onsuccess();},0);return q;}};}};}}}; setTimeout(()=>{r.onsuccess&&r.onsuccess();},0); return r; }};
  global.indexedDB=fakeIDB;
  const B=fresh(); B.setS(B.normalize(B.gsBuild(Object.assign(B.gsBlank(),{bal:'321',pay:{how:'2w',amt:'900',next:'2026-12-19',usual:'',more:''},every:'100',bills:[{n:'Rent',a:'400',d:'2026-12-28',rep:'m',debt:false,left:'',apr:''}]}),B.todayDn())));
  B.getS().tourOff=true; B.save();
  setTimeout(()=>{
    ok(db.data&&JSON.parse(db.data).setupDone,'every save is copied to IndexedDB');
    const C=fresh(); ok(!C.getS().setupDone,'fresh start with localStorage empty');
    C.pubRestore(); setTimeout(()=>{ ok(C.getS().setupDone&&C.live()===321&&/getby_data_v1/.test(Object.keys(C.store).join()),'numbers come back from IndexedDB and are saved again: '+C.live());
      delete global.indexedDB; Promise.resolve().then(()=>{ console.log(fails?('\n'+fails+' FAILED'):'\nALL PASS'); process.exit(fails?1:0); }); },20);
  },20);
});
