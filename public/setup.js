
/* ---------- Getby: public-only code. First-run questions, levels, usual-month fill. ---------- */
var SETUP_KEY = 'getby_setup_v1', OLD_KEY = 'afloat_test_v1', EVERY = 'Everyday spending', GUESS = 'Income, my guess';
var LEVELS = [
  ['Stay afloat', 'See what you have, what is due and what is left. Plan 6 months out.'],
  ['Get ahead', 'Plan 2 years out. Pay down debt and build a cushion.'],
  ['Build', 'Plan up to 5 years out. Savings and investing too.']
];
var GQ = [
  ['Most months, where does payday find you?', 'No wrong answer. This picks your starting screen.', ['Out of money before it comes', 'Just making it', 'A little left over', 'Saving most months']],
  ['How do you get paid?', '', ['Every week', 'Every 2 weeks', 'Once a month', 'It changes: tips, gigs, cash']],
  ['What would help most right now?', '', ['Knowing if I will make it to payday', 'Seeing where my money goes', 'Planning the next few months', 'Paying off debt or saving']]
];
var PAYHOW = [['w', 'Every week'], ['2w', 'Every 2 weeks'], ['2m', 'Twice a month'], ['m', 'Once a month'], ['x', 'It changes']];
var BREP = [['m', 'Every month'], ['2w', 'Every 2 weeks'], ['w', 'Every week'], ['1', 'One time']];
var BSUG = ['Rent', 'Phone', 'Car', 'Insurance', 'Lights', 'Internet', 'Card', 'Loan'];
var GSTEPS = ['hi', 'home', 'code', 'q0', 'q1', 'q2', 'res', 'goal', 's1', 's2', 's3', 's4'];
/* One line back for every answer, so each tap gets a reaction. */
var GREACT = [
  ['Then Home opens on what is safe to spend until payday.', 'Then you will see every bill before it hits, so nothing sneaks up.', 'Good. Getby shows you where that extra can go.', 'Nice. You will plan years ahead and watch your savings grow.'],
  ['Weekly pay. Getby counts your bills between each payday.', 'Some months bring 3 paychecks. Getby counts them on the real calendar.', 'One check has to last the month. Getby shows how far it goes.', 'Pay that changes is fine. Guess low and log each payment as it comes.'],
  ['That is the first number you will see.', 'Log spending in two taps and see where it went.', 'You will see every month ahead and how each one ends.', 'You will see when each debt is gone, and how extra payments speed it up.']
];
var GOALS = [
  ['pay', 'Make it to every payday', 'Never run out before the money comes in'],
  ['save', 'Save money this month', 'End the month with more than you started'],
  ['debt', 'Pay down my debt', 'Watch what is left go down']
];
var GSAVE = [50, 100, 250, 500];
/* Runs inside load(), before the lists in this file exist, so the goal names are spelled out here. */
function gsGoalClean(g){
  if (!g || typeof g !== 'object') return null;
  var t = gsPick([['pay'], ['save'], ['debt']], g.t, '');
  if (!t) return null;
  return { t: t, a: t === 'save' ? Math.min(1000000, Math.max(1, Math.round(Math.abs(num(g.a))) || 100)) : 0, b: t === 'debt' ? Math.max(0, cents(Math.abs(num(g.b)))) : 0 };
}
function gsGoalGuess(w){
  if (w.ans[2] === 2) return 'save';
  if (w.ans[2] === 3) return w.ans[0] >= 2 ? 'save' : 'debt';
  return 'pay';
}

/* Every setup answer is needed: Next stays off until the screen is answered. A typed 0 counts. */
function gsTyped(v){ return String(v == null ? '' : v).trim() !== '' && isFinite(num(v)); }
function gsReady(w, st){
  if (st === 's1') return gsTyped(w.bal);
  if (st === 's2') return w.pay.how === 'x' ? gsTyped(w.pay.usual) : Math.abs(num(w.pay.amt)) > 0;
  if (st === 's3') return w.bills.length > 0 || (String(w.d.n).trim() !== '' && Math.abs(num(w.d.a)) > 0);
  if (st === 's4') return gsTyped(w.every);
  return true;
}
function gsDraft(){ return { n: '', a: '', d: '', rep: 'm', debt: false, left: '', apr: '' }; }
function gsBlank(){ return { step: 'hi', goal: { t: '', a: 100 }, ans: [-1, -1, -1], level: 0, bal: '', pay: { how: '2w', amt: '', next: '', usual: '', more: '' }, every: '', bills: [], d: gsDraft(), code: '', err: '', kept: false, dev: '', hsNow: false, want: '' }; }
function gsStr(v, max){ return String(v == null ? '' : v).slice(0, max || 40); }
function gsIso(v){ return dnOfIso(v) != null ? String(v) : ''; }
function gsPick(list, v, dflt){ for (var i = 0; i < list.length; i++) if (list[i][0] === v) return v; return dflt; }
function gsBill(x){
  if (!x || typeof x !== 'object') return null;
  return { n: gsStr(x.n), a: gsStr(x.a, 12), d: gsIso(x.d), rep: gsPick(BREP, x.rep, 'm'), debt: !!x.debt, left: gsStr(x.left, 12), apr: gsStr(x.apr, 6) };
}
function gsClean(o){
  var b = gsBlank(), k;
  if (!o || typeof o !== 'object') return b;
  b.step = GSTEPS.indexOf(o.step) >= 0 ? o.step : 'hi';
  if (Array.isArray(o.ans)) for (k = 0; k < 3; k++) b.ans[k] = clampInt(o.ans[k], 0, 3, -1);
  b.level = clampInt(o.level, 0, 2, 0);
  b.bal = gsStr(o.bal, 14);
  if (o.pay && typeof o.pay === 'object'){
    b.pay.how = gsPick(PAYHOW, o.pay.how, '2w'); b.pay.amt = gsStr(o.pay.amt, 12); b.pay.next = gsIso(o.pay.next);
    b.pay.usual = gsStr(o.pay.usual, 12); b.pay.more = gsStr(o.pay.more, 12);
  }
  b.every = gsStr(o.every, 12);
  if (Array.isArray(o.bills)) for (k = 0; k < o.bills.length && k < 100; k++){ var x = gsBill(o.bills[k]); if (x) b.bills.push(x); }
  b.d = gsBill(o.d) || gsDraft();
  b.kept = !!o.kept;
  b.dev = gsPick(HSDEV, o.dev, ''); b.hsNow = !!o.hsNow; b.want = gsPick([['code'], ['acct']], o.want, '');
  var gg = gsGoalClean(o.goal); if (gg) b.goal = { t: gg.t, a: gg.a || 100 }; else if (o.goal && o.goal.t === 'none') b.goal = { t: 'none', a: 100 };
  return b;
}
/* Someone who used the first test version keeps their answers: they show up filled in. The old data is never deleted. */
function gsFromOld(){
  try {
    var o = JSON.parse(localStorage.getItem(OLD_KEY) || 'null');
    if (!o || typeof o !== 'object' || o.step !== 'app') return null;
    var b = gsBlank(), map = { w: 'w', '2w': '2w', m: 'm', x: 'x' }, reps = { '': '1', w: 'w', '2w': '2w', m: 'm' }, k;
    b.level = clampInt(o.stage, 0, 2, 0);
    if (Array.isArray(o.ans)) for (k = 0; k < 3; k++) b.ans[k] = clampInt(o.ans[k], 0, 3, -1);
    b.bal = num(o.bal) ? String(cents(num(o.bal))) : '';
    if (o.pay && typeof o.pay === 'object'){
      b.pay.how = map[o.pay.every] || '2w';
      if (b.pay.how === 'x') b.pay.usual = num(o.pay.amt) ? String(Math.abs(cents(num(o.pay.amt)))) : '';
      else b.pay.amt = num(o.pay.amt) ? String(Math.abs(cents(num(o.pay.amt)))) : '';
      var pn = dnOfIso(o.pay.next); b.pay.next = (pn != null && pn >= todayDn()) ? String(o.pay.next) : '';
    }
    b.every = num(o.daily) ? String(Math.round(num(o.daily) * 30)) : '';
    if (Array.isArray(o.bills)) for (k = 0; k < o.bills.length && k < 100; k++){
      var x = o.bills[k]; if (!x || x.paid) continue;
      b.bills.push({ n: gsStr(x.n), a: String(Math.abs(cents(num(x.a)))), d: gsIso(x.d), rep: reps[x.rep] || '1', debt: false, left: '', apr: '' });
    }
    b.step = 'res'; b.kept = true;
    return b;
  } catch (e) { return null; }
}
function gsLoad(){
  try {
    var raw = localStorage.getItem(SETUP_KEY);
    if (raw) return gsClean(JSON.parse(raw));
  } catch (e) {}
  return gsFromOld() || gsBlank();
}
function gsSave(){ try { localStorage.setItem(SETUP_KEY, JSON.stringify(ui.w)); } catch (e) {} idbPut('setup', JSON.stringify(ui.w)); }
/* A second copy in IndexedDB. Phones keep it more reliably than localStorage, so if localStorage comes back empty, Getby restores from here. */
function idbOpen(cb){
  try {
    if (typeof indexedDB === 'undefined' || !indexedDB) return cb(null);
    var r = indexedDB.open('getby', 1);
    r.onupgradeneeded = function(){ try { r.result.createObjectStore('kv'); } catch (e) {} };
    r.onsuccess = function(){ cb(r.result); };
    r.onerror = function(){ cb(null); };
  } catch (e) { cb(null); }
}
function idbPut(k, v){ idbOpen(function(db){ if (!db) return; try { db.transaction('kv', 'readwrite').objectStore('kv').put(v, k); } catch (e) {} }); }
function idbGet(k, cb){ idbOpen(function(db){ if (!db) return cb(null); try { var q = db.transaction('kv', 'readonly').objectStore('kv').get(k); q.onsuccess = function(){ cb(q.result || null); }; q.onerror = function(){ cb(null); }; } catch (e) { cb(null); } }); }
var pubLast = null;
function pubStored(){ try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; } }
function pubMirror(){ if (saveOk) pubLast = pubStored(); if (S && S.setupDone) idbPut('data', JSON.stringify(S)); }
/* Another tab saved since this one last did: take its numbers, so an old tab can never save over them. */
function pubSync(){
  var cur = pubStored(); if (!cur || cur === pubLast) return false;
  if (pubLast == null){ pubLast = cur; return false; }
  try { var g = JSON.parse(cur); if (!g || !Array.isArray(g.months)) return false; S = normalize(g); } catch (e) { return false; }
  pubLast = cur; ui.w = null; render(); return true;
}
/* Start over: the old plan must not come back by itself, but signed-in people can still switch back to it. */
function pubReset(){ if (S && S.setupDone && typeof akStash === 'function') akStash(JSON.stringify(S)); idbPut('data', ''); idbPut('setup', ''); }
function pubRestore(){
  if (S && S.setupDone) return;
  idbGet('data', function(raw){
    if (S && S.setupDone) return;
    try {
      var got = raw ? JSON.parse(raw) : null;
      if (got && got.setupDone && Array.isArray(got.months) && got.months.length){ S = normalize(got); ui.w = null; ui.tab = 'home'; save(); render(); return; }
    } catch (e) {}
    var had = null; try { had = localStorage.getItem(SETUP_KEY); } catch (e) {}
    if (had) return;
    idbGet('setup', function(sraw){
      if (S && S.setupDone || !sraw) return;
      try { var w = gsClean(JSON.parse(sraw)); if (w.step !== 'hi' && (!ui.w || ui.w.step === 'hi')){ ui.w = w; gsSave(); render(); } } catch (e) {}
    });
  });
}
function gsPlace(a){
  var s = Math.max(a[0], 0), w = Math.max(a[2], 0);
  if (s <= 1 || w === 0) return 0;
  if (s === 3 && w === 3) return 2;
  return s >= 2 && w >= 2 ? (s === 3 ? 2 : 1) : (s === 3 ? 1 : (w >= 2 ? 1 : 0));
}
function gsOrb(px, bob){ return '<div class="gorb' + (bob ? ' bob' : '') + '" style="--s:' + px + 'px"><i class="au"></i><i class="co"></i><i class="sh"></i></div>'; }
function gsDots(n, of){ var h = '<div class="dots">'; for (var i = 0; i < of; i++) h += '<u' + (i < n ? ' class="on"' : '') + '></u>'; return h + '</div>'; }
function gsNextFri(){ var t = todayDn(), n = (5 - dparts(t).w + 7) % 7; return isoOf(t + (n === 0 ? 7 : n)); }
function gsOrd(d){ var s = (d % 10 === 1 && d !== 11) ? 'st' : (d % 10 === 2 && d !== 12) ? 'nd' : (d % 10 === 3 && d !== 13) ? 'rd' : 'th'; return d + s; }
function gsWhen(b){
  var dn = dnOfIso(b.d), rep = '';
  for (var i = 0; i < BREP.length; i++) if (BREP[i][0] === b.rep) rep = BREP[i][1];
  return (dn != null ? shortDate(dn) + ' · ' : '') + rep + (b.debt ? ' · debt' + (num(b.left) ? ', ' + money(Math.abs(num(b.left))) + ' left' : '') : '');
}
function gsNav(next, label, back, off){
  return '<div class="sp"></div><button class="gb" id="gnext"' + (off ? ' disabled' : '') + ' data-sa="go" data-sk="' + next + '">' + label + '</button>' +
    (back ? '<button class="gb gh" data-sa="go" data-sk="' + back + '">Back</button>' : '');
}
/* On phones everything waits until Getby is open from its Home Screen icon. The icon keeps its own storage on iPhones, so signing in happens there too. */
function gsHeld(){ return !gbOld() && !hsApp() && hsGuess() !== 'pc' && !(typeof akGet === 'function' && akGet()); }
function gsHTML(){
  if (ui.w.step === 'code' && gsHeld()){ ui.w.step = 'home'; ui.w.want = 'code'; gsSave(); }
  if (ui.w.step === 'home' && (hsApp() || (typeof akGet === 'function' && akGet()))){ ui.w.step = ui.w.want === 'code' ? 'code' : ui.w.want === 'acct' ? 'hi' : 'q0'; ui.w.want = ''; gsSave(); }
  var w = ui.w, st = w.step, h = '<div class="gs">', i;
  if (st === 'hi' && gbOld()){
    return h + '<div class="sp"></div>' + gsOrb(120, true) + '<h1 class="ctr" style="margin-top:40px">Getby has a new home</h1>' +
      '<p class="lead ctr">Same app, its own address: getbymoney.com. Start there so your numbers live in the right place.</p>' +
      '<div class="sp"></div><a class="gb" href="' + NEW_HOME + '">Open getbymoney.com</a>' +
      '<button class="lk" data-sa="go" data-sk="code">I have a backup code</button></div>';
  }
  if (st === 'hi'){
    return h + '<button class="hi" data-sa="go" data-sk="' + (hsApp() ? 'q0' : 'home') + '"><span class="sp"></span><span class="wm">Getby</span><span class="t">Get by. Then get ahead.</span>' +
      '<span style="display:block;margin-top:52px">' + gsOrb(150, true) + '</span><span class="floor" style="display:block"></span>' +
      '<span class="lead" style="display:block;margin-top:30px">I built this when I had nothing and could not see where my money was going. It showed me. Now it is yours.</span>' +
      '<span class="xs" style="display:block;margin-top:14px">Free. No sign-up. No loans. No bank login. Your numbers stay on this phone.</span><span class="sp"></span><span class="go">Tap to start</span></button>' +
      (typeof akOn === 'function' && akOn() && !akGet() ? '<button class="lk" data-sa="akback">I have an account. Sign in</button>' : '') +
      '<button class="lk" data-sa="go" data-sk="code">I have a backup code</button></div>';
  }
  if (st === 'home') return h + hsPageHTML(w) + '</div>';
  if (st === 'code'){
    return h + '<h1>Bring your numbers back</h1><p class="lead">Paste your backup code. It is in More, then Backup, on your other phone or your old Getby link.</p>' +
      '<textarea class="gin" data-sf="code" placeholder="Paste backup code here" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">' + esc(w.code) + '</textarea>' +
      (w.err ? '<p class="err">' + esc(w.err) + '</p>' : '') + '<div class="sp"></div><button class="gb" data-sa="restore">Restore</button><button class="gb gh" data-sa="go" data-sk="hi">Back</button></div>';
  }
  if (/^q\d$/.test(st)){
    var qi = +st.slice(1), q = GQ[qi];
    h += gsDots(qi + 1, 3) + '<div style="margin-top:34px">' + gsOrb(64) + '</div><h1 class="ctr" style="margin-top:34px">' + q[0] + '</h1>' + (q[1] ? '<p class="lead ctr">' + q[1] + '</p>' : '') + '<div style="margin-top:18px">';
    for (i = 0; i < 4; i++) h += '<button class="opt' + (w.ans[qi] === i ? ' on' : '') + '" data-sa="ans" data-sk="' + qi + ':' + i + '">' + q[2][i] + '</button>';
    if (w.ans[qi] >= 0) h += '<p class="react" role="status">' + GREACT[qi][w.ans[qi]] + '</p>';
    return h + '</div>' + gsNav(qi < 2 ? 'q' + (qi + 1) : 'res', qi < 2 ? 'Next' : 'See my setup', qi > 0 ? 'q' + (qi - 1) : 'hi', w.ans[qi] < 0) + '</div>';
  }
  if (st === 'res'){
    h += '<p class="xs" style="margin-top:22px">' + (w.kept ? 'We kept your numbers. Check them and go.' : 'Where you are starting') + '</p><h1 style="margin-top:6px">' + LEVELS[w.level][0] + '</h1><p class="lead">' + LEVELS[w.level][1] + '</p>';
    for (i = 0; i < 3; i++) h += '<button class="lv' + (w.level === i ? ' on' : '') + '" data-sa="level" data-sk="' + i + '"><span class="no"></span><span><b>' + LEVELS[i][0] + '</b><span>' + LEVELS[i][1] + '</span></span></button>';
    return h + '<p class="xs" style="margin-top:14px">Nobody is behind. This only decides what shows up first. Change it any time in Settings.</p>' + gsNav('goal', 'Next', 'q2') + '</div>';
  }
  if (st === 'goal'){
    if (!w.goal.t) w.goal.t = gsGoalGuess(w);
    h += '<p class="xs" style="margin-top:22px">One goal to start</p><h1 style="margin-top:6px">What do you want most this month?</h1><p class="lead">It stays on Home so you can see how close you are. Change it any time.</p>';
    for (i = 0; i < GOALS.length; i++) h += '<button class="lv' + (w.goal.t === GOALS[i][0] ? ' on' : '') + '" data-sa="goal" data-sk="' + GOALS[i][0] + '"><span class="no"></span><span><b>' + GOALS[i][1] + '</b><span>' + GOALS[i][2] + '</span></span></button>';
    if (w.goal.t === 'save'){
      h += '<label class="gl">How much?</label><div class="gchips">';
      for (i = 0; i < GSAVE.length; i++) h += '<button class="gch' + (w.goal.a === GSAVE[i] ? ' on' : '') + '" data-sa="gamt" data-sk="' + GSAVE[i] + '">$' + GSAVE[i] + '</button>';
      h += '</div>';
    }
    return h + '<div class="sp"></div><button class="gb" data-sa="go" data-sk="s1">Set my goal</button><button class="gb gh" data-sa="go" data-sk="res">Back</button>' +
      '</div>';
  }
  if (st === 's1'){
    return h + gsDots(1, 4) + '<h1>How much do you have right now?</h1><p class="lead">What is in your account today. A guess is fine. You can fix it later.</p>' +
      '<input class="gin" inputmode="decimal" autocomplete="off" placeholder="$0" aria-label="How much you have right now" value="' + esc(w.bal) + '" data-sf="bal">' +
      gsNav('s2', 'Next', 'goal', !gsReady(w, 's1')) + '</div>';
  }
  if (st === 's2'){
    h += gsDots(2, 4) + gsPeekHTML(w) + '<h1>About your pay</h1><p class="lead">From what you said. Change it if it is off.</p><div class="gchips">';
    for (i = 0; i < PAYHOW.length; i++) h += '<button class="gch' + (w.pay.how === PAYHOW[i][0] ? ' on' : '') + '" data-sa="how" data-sk="' + PAYHOW[i][0] + '">' + PAYHOW[i][1] + '</button>';
    h += '</div>';
    if (w.pay.how === 'x'){
      h += '<label class="gl">About how much comes in during a usual month?</label><input class="gin" inputmode="decimal" autocomplete="off" placeholder="$0" value="' + esc(w.pay.usual) + '" data-sf="pay.usual">' +
        '<label class="gl">How much more do you expect this month?</label><input class="gin" inputmode="decimal" autocomplete="off" placeholder="$0" value="' + esc(w.pay.more) + '" data-sf="pay.more">' +
        '<p class="xs" style="margin-top:12px">Guess low. Each time money comes in, tap the plus button and I got. Your guess shrinks by itself.</p>';
    } else {
      h += '<label class="gl">How much is one paycheck?</label><input class="gin" inputmode="decimal" autocomplete="off" placeholder="$0" value="' + esc(w.pay.amt) + '" data-sf="pay.amt">' +
        '<label class="gl">When is your next payday?</label><input class="gin t" type="date" value="' + esc(w.pay.next || gsNextFri()) + '" data-sf="pay.next">';
    }
    return h + gsNav('s3', 'Next', 's1', !gsReady(w, 's2')) + '</div>';
  }
  if (st === 's3'){
    var d = w.d;
    h += gsDots(3, 4) + gsPeekHTML(w) + '<h1>What do you have to pay?</h1><p class="lead">Rent, phone, car, cards, loans. Add at least one. You can add the rest later.</p>';
    if (w.bills.length){
      h += '<div class="gpn">';
      for (i = 0; i < w.bills.length; i++) h += '<div class="br"><span><b>' + esc(w.bills[i].n || 'Bill') + '</b><i>' + esc(gsWhen(w.bills[i])) + '</i></span><em>' + money(Math.abs(num(w.bills[i].a))) + '</em>' +
        '<button data-sa="bdel" data-sk="' + i + '" aria-label="Remove ' + esc(w.bills[i].n || 'bill') + '">&times;</button></div>';
      h += '</div>';
    }
    h += '<div class="gpn pad"><label class="gl" style="margin-top:0">Name</label><input class="gin t" type="text" autocomplete="off" placeholder="Like Rent" value="' + esc(d.n) + '" data-sf="d.n"><div class="gchips">';
    for (i = 0; i < BSUG.length; i++) h += '<button class="gch sg" data-sa="sug" data-sk="' + BSUG[i] + '">' + BSUG[i] + '</button>';
    h += '</div><label class="gl">How much each time?</label><input class="gin t" inputmode="decimal" autocomplete="off" placeholder="$0" value="' + esc(d.a) + '" data-sf="d.a">' +
      '<label class="gl">When is it due?</label><p class="xs gq">Paid it already this month? Pick the day you paid. Getby counts it as done.</p><input class="gin t" type="date" value="' + esc(d.d) + '" data-sf="d.d">' +
      '<label class="gl">How often?</label><div class="gchips">';
    for (i = 0; i < BREP.length; i++) h += '<button class="gch' + (d.rep === BREP[i][0] ? ' on' : '') + '" data-sa="rep" data-sk="' + BREP[i][0] + '">' + BREP[i][1] + '</button>';
    h += '</div><button class="tg' + (d.debt ? ' on' : '') + '" data-sa="debt" aria-pressed="' + (d.debt ? 'true' : 'false') + '"><u>' + (d.debt ? '&#10003;' : '') + '</u>This is a debt: a loan, a card or pay-later</button>';
    if (d.debt) h += '<label class="gl">How much is left to pay off?</label><input class="gin t" inputmode="decimal" autocomplete="off" placeholder="$0" value="' + esc(d.left) + '" data-sf="d.left">' +
      '<label class="gl">Interest rate, % a year. Skip it if you do not know.</label><input class="gin t" inputmode="decimal" autocomplete="off" placeholder="0" value="' + esc(d.apr) + '" data-sf="d.apr">';
    h += (w.err ? '<p class="err">' + esc(w.err) + '</p>' : '') + '<button class="gb gh sm" style="margin-top:16px" data-sa="badd">Add this bill</button></div>';
    return h + gsNav('s4', 'Next', 's2', !gsReady(w, 's3')) + '</div>';
  }
  if (st === 's4'){
    return h + gsDots(4, 4) + gsPeekHTML(w) + '<h1>What about everything else?</h1><p class="lead">Food, gas, fun. About how much do you spend on those in a month? This keeps your plan honest.</p>' +
      '<input class="gin" inputmode="decimal" autocomplete="off" placeholder="$0" aria-label="Everyday spending in a month" value="' + esc(w.every) + '" data-sf="every">' +
      '<p class="xs" style="margin-top:12px">Not sure? A guess is fine. Getby learns it as you log what you spend.</p>' +
      '<div class="sp"></div><button class="gb" id="gnext"' + (gsReady(w, 's4') ? '' : ' disabled') + ' data-sa="finish">Show me my money</button><button class="gb gh" data-sa="go" data-sk="s3">Back</button></div>';
  }
  w.step = 'hi';
  return gsHTML();
}
/* ---------- Home Screen first: one page before any numbers, plus a Home card for people who set up in the browser ---------- */
/* iOS 26: a Home Screen icon opens its own web app with its own saved numbers, apart from the Safari tab. Older icons share Safari's. */
var HSDEV = [['ios26', 'iOS 26+'], ['ios', 'Older iPhone'], ['and', 'Android'], ['pc', 'Computer']];
var HSICON = {
  menu: '<path d="M5 7.5h14M5 12h14M5 16.5h14"/>',
  dots: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="12" r=".9" fill="currentColor"/><circle cx="12" cy="12" r=".9" fill="currentColor"/><circle cx="16" cy="12" r=".9" fill="currentColor"/>',
  share: '<path d="M8.5 9.5H7a1 1 0 0 0-1 1V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-8.5a1 1 0 0 0-1-1h-1.5M12 3.5v11M8.5 7 12 3.5 15.5 7"/>',
  plus: '<rect x="4" y="4" width="16" height="16" rx="4.5"/><path d="M12 8.5v7M8.5 12h7"/>',
  tog: '<rect x="2.5" y="7" width="19" height="10" rx="5"/><circle cx="16.5" cy="12" r="3.2" fill="currentColor"/>',
  vdots: '<circle cx="12" cy="6" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="18" r="1.3" fill="currentColor"/>',
  dl: '<path d="M12 4v10M8 10.5l4 4 4-4M5 19.5h14"/>',
  star: '<path d="M7 4h10v16l-5-3.6L7 20z"/>',
  same: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M9 20h6M12 17v3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  paste: '<path d="M9 4h6v3H9zM9 5.5H7a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1h-2"/>'
};
var HSSTEPS = {
  ios26: [['menu', 'Tap the menu button in Safari (three lines or three dots), then Share.'], ['plus', 'Tap Add to Home Screen.'], ['tog', 'Keep Open as Web App on. Tap Add.'], ['app', 'Open Getby from the new icon.']],
  ios: [['share', 'Tap Share in Safari.'], ['plus', 'Tap Add to Home Screen, then Add.'], ['app', 'Open Getby from the new icon.']],
  and: [['vdots', 'Tap the three dots in Chrome.'], ['plus', 'Tap Add to Home screen.'], ['app', 'Open Getby from the new icon.']],
  pc: [['star', 'Bookmark this page.'], ['same', 'Always open Getby in this browser.']]
};
var HSLEAD = {
  ios26: 'On iOS 26, Getby becomes its own app.',
  ios: 'Use Getby in Safari. The icon opens it, even after you close the tab.',
  and: 'Use Getby in Chrome. The icon opens it, even after you close the tab.',
  pc: 'Bookmark it and always open it here.'
};
var HSNOTE = { ios26: 'Set up in the new app. It keeps its own numbers, apart from this tab.' };
/* Getby moved to its own address in December 2026. The old github.io copy points people there. */
var NEW_HOME = 'https://getbymoney.com/';
function gbOld(){ try { return typeof location !== 'undefined' && /(^|\.)github\.io$/.test(String(location.hostname || '')); } catch (e) { return false; } }
function movedHTML(){
  if (!S || !S.setupDone) return '';
  return '<div class="pn card goalc hsc mvc"><div class="goh"><span>Getby has moved</span></div><h3>Getby now lives at getbymoney.com</h3>' +
    '<p>Bring your numbers with you. It takes a minute.</p>' +
    '<ol class="hss"><li>' + hsIcon('copy') + '<span>Copy your backup code.</span></li></ol>' +
    '<button class="btn pri" data-act="copycode">Copy my backup code</button>' + msgHTML('copycode') + codeBoxHTML() +
    hsStepsHTML([['same', 'Open getbymoney.com.'], ['paste', 'Tap I have a backup code, paste it and tap Restore.'], ['plus', 'Add the new Getby to your Home Screen. You can delete the old icon after.']]) +
    '<a class="btn ghost" href="' + NEW_HOME + '">Open getbymoney.com</a></div>';
}
function hsApp(){
  try { return !!((window.navigator && window.navigator.standalone) || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)); } catch (e) { return false; }
}
/* Safari 26 says Version/26 even where the iOS number in the user agent is frozen at 18. */
function hsGuess(){
  var ua = '', tp = 0;
  try { ua = String(window.navigator && window.navigator.userAgent || ''); tp = +(window.navigator && window.navigator.maxTouchPoints) || 0; } catch (e) {}
  var apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && tp > 1);
  if (apple){
    var v = /Version\/(\d+)/.exec(ua), os = /OS (\d+)_/.exec(ua);
    if ((v && +v[1] >= 26) || (os && +os[1] >= 19)) return 'ios26';
    if (os && +os[1] === 18 && !v) return 'ios26';
    return 'ios';
  }
  return /Android/.test(ua) ? 'and' : 'pc';
}
function hsIcon(k){
  if (k === 'app') return '<span class="hsi app" aria-hidden="true"><i></i></span>';
  return '<span class="hsi" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + HSICON[k] + '</svg></span>';
}
function hsStepsHTML(steps){
  var h = '<ol class="hss">';
  for (var i = 0; i < steps.length; i++) h += '<li>' + hsIcon(steps[i][0]) + '<span>' + steps[i][1] + '</span></li>';
  return h + '</ol>';
}
function hsChipsHTML(dev, attr){
  var h = '<div class="hsdev" role="radiogroup" aria-label="Your device">';
  for (var i = 0; i < HSDEV.length; i++){ if (HSDEV[i][0] === 'pc' && attr === 'data-sa' && hsGuess() !== 'pc') continue; var on = dev === HSDEV[i][0]; h += '<button class="' + (on ? 'on' : '') + '" role="radio" aria-checked="' + on + '" ' + attr + '="hsdev" ' + (attr === 'data-sa' ? 'data-sk' : 'data-key') + '="' + HSDEV[i][0] + '">' + HSDEV[i][1] + '</button>'; }
  return h + '</div>';
}
var HSSAFE = 'They stay on this device only. Now and then, copy your backup code: More, then Backup. One tap.';
function hsPageHTML(w){
  var guess = hsGuess(), dev = w.dev && !(w.dev === 'pc' && guess !== 'pc') ? w.dev : guess, pc = dev === 'pc', acct = pc && typeof akOn === 'function' && akOn();
  var gBtn = acct ? '<button class="acb gg" data-sa="akstart">Sign in with Google</button>' : '';
  if (w.hsNow && !pc){
    return '<div class="sp"></div>' + gsOrb(96, true) + '<h1 class="ctr" style="margin-top:34px">Now open Getby from your Home Screen</h1>' +
      '<p class="lead ctr">' + (w.want === 'code' ? 'Paste your backup code there.' : w.want === 'acct' ? 'Tap I have an account there and sign in. Your numbers come right back.' : (dev === 'ios26' ? 'Set up there. You can close this tab.' : 'Pick up where you left off.')) + '</p>' +
      '<div class="sp"></div><button class="gb gh" data-sa="hsnow" data-sk="0">Show the steps again</button>' +
      (acct ? '<p class="xs ctr" style="margin-top:14px">Rather use an account?</p>' + gBtn : '');
  }
  var h = '<p class="xs" style="margin-top:22px">Before your numbers</p><h1 style="margin-top:6px">Keep your numbers safe</h1>' +
    '<p class="lead">' + (acct ? 'Pick one to start. You can do both later.' : (pc ? 'Bookmark it and always open it here.' : 'Put Getby on your Home Screen first. Your numbers save there by themselves.')) + '</p>';
  if (acct) h += '<div class="gpn pad hsopt"><b class="hsoh">Make a free account</b><p class="xs">Backs up by itself and works on any device. Optional. Delete it any time.</p>' + gBtn + '</div>' +
    '<p class="hsor" aria-hidden="true"><span>or</span></p>';
  h += '<div class="gpn pad hsopt"><b class="hsoh">' + (pc ? 'Keep Getby in this browser' : 'Add Getby to your Home Screen') + '</b>' +
    '<p class="xs">' + (acct ? 'No account. Your numbers stay on this ' + (pc ? 'computer.' : 'phone.') + ' ' : '') + HSLEAD[dev] + '</p>' + hsChipsHTML(dev, 'data-sa') +
    (dev === 'ios26' || dev === 'ios' ? '<p class="xs hsnot">Not sure? Settings, General, About shows your iOS version.</p>' : '') +
    hsStepsHTML(HSSTEPS[dev]) + (HSNOTE[dev] ? '<p class="xs" style="margin-top:12px">' + HSNOTE[dev] + '</p>' : '') +
    (pc ? '<button class="gb gh sm" style="margin-top:14px" data-sa="go" data-sk="q0">Done, keep going</button>' : '<button class="gb gh sm" style="margin-top:14px" data-sa="hsnow" data-sk="1">I added it</button>') + '</div>' +
    '<div class="hssafe"><b>Your backup code</b><p>' + HSSAFE + '</p></div>';
  return h + '<div class="sp"></div><button class="gb gh" data-sa="go" data-sk="hi">Back</button>';
}
/* Set up in the browser on a phone? A quiet card on Home offers the Home Screen, after the tour. On iOS 26 it shows how to move the numbers over. */
function hsCardHTML(){
  if (!S || !S.setupDone || S.lifeActive || S.hsOff || !S.tourOff || hsApp()) return '';
  var guess = hsGuess(), dev = ui.hsDev || guess;
  if (guess === 'pc' && !ui.hsDev) return '';
  var move = dev === 'ios26';
  var h = '<div class="pn card goalc hsc"><div class="goh"><span>Tip</span><button class="golk" data-act="hsoff">Not now</button></div><h3>' + (move ? 'Move Getby to your Home Screen' : 'Put Getby on your Home Screen') + '</h3>' +
    '<p>' + (move ? 'It opens like a real app. The Home Screen app keeps its own numbers, so bring yours over with your backup code.' : 'One tap to open, full screen. Your numbers come with it.') + '</p>';
  if (!ui.hsOpen) return h + '<button class="btn ghost" data-act="hsopen">Show me how</button></div>';
  h += hsChipsHTML(dev, 'data-act');
  if (move){
    var st = HSSTEPS.ios26;
    h += '<ol class="hss">' + '<li>' + hsIcon('copy') + '<span>Copy your backup code first.</span></li></ol>' +
      '<button class="btn pri" data-act="copycode">Copy my backup code</button>' + msgHTML('copycode') + codeBoxHTML() +
      hsStepsHTML(st.slice(0, 3).concat([['app', 'Open Getby from the new icon.'], ['paste', 'Tap I have a backup code, paste it and tap Restore. Your numbers are there.']]));
  } else h += hsStepsHTML(HSSTEPS[dev]);
  return h + '<button class="btn ghost" data-act="hsopen">Hide the steps</button></div>';
}

/* The payoff up front: safe to spend, worked out live from the answers so far. */
function gsPeek(w){
  var keep = S, sy = START_YEAR, sm = START_MONTH, M = null;
  try {
    var w2 = clone(w);
    if (String(w2.d.n).trim() && num(w2.d.a)) w2.bills = w2.bills.concat([w2.d]);
    S = normalize(gsBuild(w2, todayDn())); ensureHorizon(); M = dueModel();
  } catch (e) { M = null; }
  S = keep; START_YEAR = sy; START_MONTH = sm;
  return M;
}
function gsPeekInner(w){
  if (!num(w.bal) && !num(w.pay.amt) && !num(w.pay.usual) && !num(w.pay.more)) return '';
  var M = gsPeek(w);
  if (!M || !isFinite(M.safe)) return '';
  return '<span>Safe to spend ' + (M.nextPay ? 'until ' + shortDate(M.nextPay.dn) : 'this month') + '</span><b class="' + (M.safe < 0 ? 'out' : '') + '">' + money(M.safe) + '</b>';
}
function gsPeekHTML(w){ var x = gsPeekInner(w); return '<div class="gpeek' + (x ? '' : ' off') + '" id="gpeek" role="status" aria-live="polite">' + x + '</div>'; }
function gsAddBill(){
  var w = ui.w, d = w.d, name = String(d.n).trim(), amt = Math.abs(num(d.a));
  if (!name && !amt) return true;
  if (!name || !amt){ w.err = 'Type a name and an amount.'; return false; }
  if (!gsIso(d.d) && (d.rep === 'm' || d.rep === '1')){ w.err = 'Pick the day it is due.'; return false; }
  w.bills.push({ n: name.slice(0, 40), a: String(cents(amt)), d: gsIso(d.d), rep: d.rep, debt: !!d.debt, left: d.debt ? String(d.left) : '', apr: d.debt ? String(d.apr) : '' });
  w.d = gsDraft(); w.err = '';
  return true;
}
function gsUnique(name, used, inc){
  var base = name, n = 2;
  while (!ruleKey(name, inc) || used[ruleKey(name, inc)]){ name = (ruleKey(base, inc) ? base : 'Bill') + ' ' + (inc ? '(' + n + ')' : n); n++; if (n > 99) break; }
  used[ruleKey(name, inc)] = 1;
  return name;
}
/* Turns the answers into the same kind of plan the tracker has always used. */
function gsBuild(w, t){
  var p = dparts(t), dim = dimOf(p.y, p.m), mEnd = dnum(p.y, p.m, dim), k, d;
  var src = clone(RAW_DEFAULTS), cur = { income: [], bills: [] }, life = { income: [], bills: [] }, due = {}, debts = [], once = [], used = {};
  var amt = Math.abs(cents(num(w.pay.amt))), how = w.pay.how, next = dnOfIso(w.pay.next), paid = 0, mStart = dnum(p.y, p.m, 1);
  if (next == null) next = dnOfIso(gsNextFri());
  if (next < t) next = t;
  if (how === 'x'){
    if (num(w.pay.usual)) life.income.push({ n: GUESS, a: Math.abs(cents(num(w.pay.usual))) });
    if (num(w.pay.more)) cur.income.push({ n: GUESS, a: Math.abs(cents(num(w.pay.more))), done: false });
  } else if (amt){
    if (how === 'w' || how === '2w'){
      var per = how === 'w' ? WEEK : 2 * WEEK, typ = how === 'w' ? 4 : 2, n = 0;
      due['+paycheck'] = { t: 'w', w: per / WEEK, lp: isoOf(next), a: 0 };
      for (k = 1; k <= typ; k++) life.income.push({ n: 'Paycheck ' + k, a: amt });
      for (d = next; d <= mEnd; d += per) cur.income.push({ n: 'Paycheck ' + (++n), a: amt, done: false });
    } else {
      var days = [dparts(next).d];
      if (how === '2m') days.push(days[0] <= 15 ? days[0] + 15 : days[0] - 15);
      days.sort(function(a, b){ return a - b; });
      for (k = 0; k < days.length; k++){
        var pn = days.length > 1 ? 'Paycheck (' + gsOrd(days[k]) + ')' : 'Paycheck';
        due[ruleKey(pn, true)] = { t: 'd', d: days[k] };
        life.income.push({ n: pn, a: amt });
        if (dnum(p.y, p.m, Math.min(days[k], dim)) >= t) cur.income.push({ n: pn, a: amt, done: false });
      }
    }
  }
  for (k = 0; k < w.bills.length; k++){
    var b = w.bills[k], a = Math.abs(cents(num(b.a))), dn = dnOfIso(b.d), name = gsUnique(String(b.n).trim() || 'Bill', used, false), key = ruleKey(name, false), monthly = a;
    if (!a) continue;
    if (b.rep === '1'){
      if (dn != null && dn < t){ if (dn >= mStart){ cur.bills.push({ n: name, a: a, done: true, on: isoOf(dn) }); paid += a; } }
      else if (dn == null || dn <= mEnd){ var one = { n: name, a: a, done: false }; if (dn != null && dn >= mStart) one.on = isoOf(dn); cur.bills.push(one); }
      else once.push({ n: name, a: a, on: isoOf(dn) });
    } else if (b.rep === 'm'){
      life.bills.push({ n: name, a: a });
      if (dn != null) due[key] = { t: 'd', d: dparts(dn).d };
      var dm = dn == null ? null : dnum(p.y, p.m, Math.min(dparts(dn).d, dim));
      if (dn != null && dn <= mEnd && dm < t){ cur.bills.push({ n: name, a: a, done: true }); paid += a; }
      else if (dn == null || dn <= mEnd) cur.bills.push({ n: name, a: a, done: false });
    } else {
      var bw = b.rep === 'w' ? 1 : 2, left = 0;
      monthly = cents(a * (bw === 1 ? 4 : 2));
      life.bills.push({ n: name, a: monthly });
      due[key] = { t: 'w', w: bw, lp: '', a: a };
      for (d = (dn != null && dn >= t) ? dn : t; d <= mEnd; d += bw * WEEK) left++;
      if (left) cur.bills.push({ n: name, a: cents(a * left), done: false });
    }
    if (b.debt) debts.push({ n: name, bal: Math.abs(cents(num(b.left))), apr: Math.min(Math.abs(num(b.apr)), 99), pay: b.rep === '1' ? 0 : monthly, start: '', lumps: [] });
  }
  var ev = Math.abs(cents(num(w.every)));
  if (ev){
    life.bills.push({ n: EVERY, a: ev });
    cur.bills.push({ n: EVERY, a: Math.round(ev * (mEnd - t + 1) / dim), done: false });
  }
  src.sy = p.y; src.sm = p.m; src.setupDone = true; src.level = clampInt(w.level, 0, 2, 0);
  src.junEnd = cents(cents(num(w.bal)) + paid);
  src.months = [cur]; src.currentMonthIdx = 0; src.openMonth = -1;
  src.life = { checking: 0, savings: 0, investments: 0, income: life.income, bills: life.bills, disc: 0, history: [], efGoal: 0 };
  src.due = due; src.debts = debts; src.once = once; src.autoM = [false]; src.autoSig = [];
  return src;
}
function gsFinish(){
  var t = todayDn();
  S = normalize(gsBuild(ui.w, t));
  ensureHorizon();
  S.goal = gsGoalClean(ui.w.goal);
  if (S.goal && S.goal.t === 'debt') S.goal.b = goalDebtLeft();
  hist = [];
  try { localStorage.removeItem(HIST_KEY); localStorage.removeItem(SETUP_KEY); } catch (e) {}
  ui.w = null; ui.tab = 'home'; ui.year = null; ui.more = ''; ui.msg = null;
  S.tipOff = true; S.tourOff = false; ui.tour = 0; S.startAt = isoOf(t);
  save();
  /* Numbers are in: now offer the account, once. */
  if (typeof akOn === 'function' && akOn() && !akGet()){ var af = akUi(); af.from = 'after'; af.err = ''; af.step = 1; }
}
function pubSetup(app){
  var de = document.documentElement;
  if (S.setupDone){ if (de && de.removeAttribute) de.removeAttribute('data-setup'); return false; }
  if (!ui.w) ui.w = gsLoad();
  if (de && de.setAttribute) de.setAttribute('data-setup', '1');
  app.innerHTML = gsHTML();
  var kpEl = document.getElementById('kp'); if (kpEl) kpEl.innerHTML = '';
  var nv = document.getElementById('nav'); if (nv) nv.innerHTML = '';
  return true;
}
function pubClick(e){
  if (S.setupDone || !ui.w) return;
  var el = e.target;
  while (el && el !== document.body && !(el.getAttribute && el.getAttribute('data-sa'))) el = el.parentNode;
  if (!el || el === document.body || el.disabled) return;
  var a = el.getAttribute('data-sa'), k = el.getAttribute('data-sk') || '', w = ui.w, p = k.split(':'), top = false;
  if (a === 'go'){
    if (/^s[1-4]$/.test(w.step) && GSTEPS.indexOf(k) > GSTEPS.indexOf(w.step) && !gsReady(w, w.step)){ render(); return; }
    if (w.step === 's3' && k === 's4' && !gsAddBill()){ render(); return; }
    if (GSTEPS.indexOf(k) >= 0){ w.step = k; w.want = ''; w.err = ''; top = true; }
    if (k === 'res' && !w.kept) w.level = gsPlace(w.ans);
    if (k === 's2' && w.ans[1] >= 0 && !w.pay.amt && !w.pay.usual) w.pay.how = ['w', '2w', 'm', 'x'][w.ans[1]];
  }
  else if (a === 'ans'){ w.ans[clampInt(p[0], 0, 2, 0)] = clampInt(p[1], 0, 3, 0); }
  else if (a === 'hsdev'){ w.dev = gsPick(HSDEV, k, ''); }
  else if (a === 'hsnow'){ w.hsNow = k === '1'; top = true; }
  else if (a === 'akback' && typeof akUi === 'function'){
    if (gsHeld()){ w.step = 'home'; w.want = 'acct'; w.hsNow = false; top = true; }
    else { var ab = akUi(); ab.from = 'back'; ab.msg = ''; ab.err = ''; ab.step = 1; render(); window.scrollTo(0, 0); return; }
  }
  else if (a === 'akstart' && typeof akUi === 'function'){ var au = akUi(); au.from = 'setup'; au.msg = ''; au.err = ''; au.step = 1; render(); window.scrollTo(0, 0); return; }
  else if (a === 'level'){ w.level = clampInt(k, 0, 2, 0); }
  else if (a === 'goal'){ w.goal.t = gsPick(GOALS, k, 'pay'); }
  else if (a === 'gamt'){ w.goal.a = clampInt(k, 1, 1000000, 100); }
  else if (a === 'nogoal'){ w.goal.t = 'none'; w.step = 's1'; w.err = ''; top = true; }
  else if (a === 'how'){ w.pay.how = gsPick(PAYHOW, k, '2w'); }
  else if (a === 'rep'){ w.d.rep = gsPick(BREP, k, 'm'); }
  else if (a === 'sug'){ w.d.n = k; }
  else if (a === 'debt'){ w.d.debt = !w.d.debt; }
  else if (a === 'badd'){ if (!String(w.d.n).trim() && !num(w.d.a)) w.err = 'Type a name and an amount.'; else gsAddBill(); }
  else if (a === 'bdel'){ w.bills.splice(+k, 1); }
  else if (a === 'restore'){
    try { var got = decodeCode(w.code); if (!got.setupDone) throw new Error('That code has no plan in it yet.'); S = got; ui.w = null; ui.tab = 'home'; try { localStorage.removeItem(SETUP_KEY); } catch (e2) {} save(); render(); window.scrollTo(0, 0); return; }
    catch (err) { w.err = err.message; }
  }
  else if (a === 'finish'){ if (!gsReady(w, 's4')){ render(); return; } gsFinish(); render(); window.scrollTo(0, 0); return; }
  gsSave();
  render();
  if (top) window.scrollTo(0, 0);
}
function pubInput(e){
  if (S.setupDone || !ui.w) return;
  var el = e.target, f = el && el.getAttribute && el.getAttribute('data-sf');
  if (!f) return;
  var w = ui.w, v = String(el.value == null ? '' : el.value).slice(0, f === 'code' ? 400000 : 40), p = f.split('.');
  if (p.length === 1) w[f] = v;
  else if (p[0] === 'pay' && Object.prototype.hasOwnProperty.call(w.pay, p[1])) w.pay[p[1]] = v;
  else if (p[0] === 'd' && Object.prototype.hasOwnProperty.call(w.d, p[1]) && p[1] !== 'debt') w.d[p[1]] = v;
  if (f !== 'code') gsSave();
  var pk = document.getElementById('gpeek');
  var nx = document.getElementById('gnext');
  if (nx && f !== 'code' && /^s[1-4]$/.test(w.step)) nx.disabled = !gsReady(w, w.step);
  if (pk && f !== 'code'){ var x = gsPeekInner(w); pk.innerHTML = x; pk.className = 'gpeek' + (x ? '' : ' off'); }
}

/* ---------- usual month fills every month ahead ---------- */
function occIn(i, base, per){
  var mt = meta(i), first = dnum(mt.y, mt.m, 1), end = first + dimOf(mt.y, mt.m) - 1, n = 0;
  for (var d = base + Math.ceil((first - base) / per) * per; d <= end; d += per) n++;
  return n;
}
function mSig(m){ var f = function(a){ var o = []; for (var i = 0; i < a.length; i++) o.push([a[i].n, num(a[i].a)]); return o; }; return JSON.stringify([f(m.income || []), f(m.bills || [])]); }
function lifeMonth(i){
  var L = S.life, out = { income: [], bills: [] }, seen = {}, j, q, key, r;
  if (typeof i !== 'number') i = S.months.length;
  for (j = 0; j < L.income.length; j++){
    if (!lifeOn(L.income[j], i)) continue;
    key = ruleKey(L.income[j].n, true); r = key ? S.due[key] : null;
    if (r && r.t === 'w' && dnOfIso(r.lp) != null){
      if (seen[key]) continue;
      seen[key] = 1;
      var grp = [];
      for (q = j; q < L.income.length; q++) if (ruleKey(L.income[q].n, true) === key && lifeOn(L.income[q], i)) grp.push(L.income[q]);
      var cnt = occIn(i, dnOfIso(r.lp), r.w * WEEK), base = String(grp[0].n).trim().replace(/\s+\d+$/, '');
      for (q = 0; q < cnt; q++) out.income.push({ n: base + ' ' + (q + 1), a: num(grp[Math.min(q, grp.length - 1)].a) });
      continue;
    }
    out.income.push({ n: L.income[j].n, a: num(L.income[j].a) });
  }
  var dseen = {};
  for (j = 0; j < L.bills.length; j++) if (lifeOn(L.bills[j], i)){ var dk = ruleKey(L.bills[j].n, false), da = dk && !dseen[dk] ? ruleMonthAmt(dk, i) : null; if (dk) dseen[dk] = 1; out.bills.push({ n: L.bills[j].n, a: da != null ? da : num(L.bills[j].a) }); }
  var mt = meta(i), on = Array.isArray(S.once) ? S.once : [];
  for (j = 0; j < on.length; j++){
    var dn = on[j] ? dnOfIso(on[j].on) : null, dp = dn == null ? null : dparts(dn);
    if (dp && dp.y === mt.y && dp.m === mt.m) out.bills.push({ n: String(on[j].n), a: num(on[j].a), on: on[j].on });
  }
  return out;
}
function syncLife(){
  if (!S || !S.months || !S.life || !S.setupDone) return;
  if (!Array.isArray(S.autoM)) S.autoM = [];
  if (!Array.isArray(S.autoSig)) S.autoSig = [];
  for (var i = 0; i < S.months.length; i++){
    if (!S.autoM[i]) continue;
    if (i <= S.currentMonthIdx || S.closedMonths[i]){ S.autoM[i] = false; continue; }
    var sig = mSig(S.months[i]), want = lifeMonth(i), ws = mSig(want);
    if (sig !== ws){
      if (S.autoSig[i] && sig !== S.autoSig[i]){ S.autoM[i] = false; continue; }
      S.months[i] = want;
    }
    S.autoSig[i] = ws;
  }
  S.lifeSig = mSig(S.life);
}
function toDec(n){ var g = 0; while (meta(n - 1).m !== MONTH_NAMES.length - 1 && g++ < 12) n++; return n; }
function syncFrom(){ return S.currentMonthIdx + 1; }
function maxMonths(){ var c = S.currentMonthIdx; return S.level === 0 ? c + 6 : toDec(c + (S.level === 1 ? 24 : 60)); }
function horizonMin(){ var c = S.currentMonthIdx; return S.level === 0 ? c + 6 : toDec(c + 24); }
/* The plan never runs out: as months pass, new ones are added from the usual month. */
function ensureHorizon(){
  if (!S || !S.setupDone || S.lifeActive) return;
  var need = horizonMin();
  if (!Array.isArray(S.autoM)) S.autoM = [];
  while (S.months.length < need){
    S.months.push(lifeMonth(S.months.length));
    S.autoM[S.months.length - 1] = true;
    S.discretionary.push(0); S.monthOverrides.push(null); S.closedMonths.push(false); S.spend.push({});
  }
  var ys = yearList(S.months.length).length;
  while (S.hiddenTabs.length < ys) S.hiddenTabs.push(false);
  S.lifeMonthLabel = meta(S.months.length).label;
}
function pubEat(c, kind, amt){
  var arr = S.months[c][kind], name = kind === 'bills' ? EVERY : GUESS;
  for (var i = 0; i < arr.length; i++) if (!arr[i].done && String(arr[i].n).trim() === name){ arr[i].a = cents(Math.max(0, num(arr[i].a) - amt)); return; }
}
function pubLoose(l){ return String(l.n).trim() === EVERY; }

/* ---------- levels, debt page, tips ---------- */
function planAheadHTML(){
  var n = S.months.length, can = S.level === 2 && n < maxMonths();
  var h = '<div class="pn card"><h3>Plan ahead</h3><p>You are planned through ' + meta(n - 1).label + '.</p>';
  if (can) h += twoTap('addyear', 'Add ' + meta(n).y, 'pri') + '<div class="gap"></div>';
  else if (S.level < 2) h += '<p class="xnote">' + (S.level === 0 ? 'Get ahead plans 2 years out. Build plans 5.' : 'Build plans 5 years out.') + ' Change in Settings.</p>';
  return h + twoTap('refill', 'Reset to my usual month', 'ghost') + '<p class="xnote">Replaces hand changes in these months.</p>' + msgHTML('addyear') + '</div>';
}
function dtiInfo(){
  var pay = 0, inc = sum(S.life.income);
  for (var k = 0; k < S.debts.length; k++) if (S.debts[k].bal > 0) pay += num(S.debts[k].pay);
  var pct = inc > 0 ? Math.round(pay / inc * 100) : null;
  return { pay: pay, inc: inc, pct: pct };
}
function dtiHTML(){
  if (!S.debts.length) return '<div class="pn card"><h3>No debt listed</h3><p style="margin:0">If you owe on a loan, a card or pay-later, add it below. You will see when it ends and what it costs.</p></div>';
  return '<div class="pn card"><h3>Debt to income</h3><div class="kv"><span>Debt payments each month</span><b class="out" data-k="dti.pay"></b></div>' +
    '<div class="kv"><span>Usual income each month</span><b class="in" data-k="dti.inc"></b></div><div class="kv"><span>Share of your income</span><b data-k="dti.pct"></b></div>' +
    '<p class="xnote" data-k="dti.note"></p></div>';
}
function dtiVals(v){
  var d = dtiInfo();
  v['dti.pay'] = money(d.pay); v['dti.inc'] = money(d.inc); v['dti.pct'] = d.pct == null ? 'Add your income in Plan, Every month' : d.pct + '%';
  v['dti.note'] = d.pct == null ? '' : (d.pct <= 36 ? 'Many lenders like to see 36% or less. You are there.' : 'Many lenders like to see 36% or less. Every extra dollar toward debt moves this down.');
}
function debtTabHTML(){ return '<div class="yhead"><span class="yy">Debt</span></div>' + debtSecHTML(); }
function levelHTML(){
  var h = subHead('My level') + '<div class="pn card"><h3>Where you are</h3><p>This decides how far your plan goes and what shows up. Nothing is deleted when you switch.</p><div class="stl lvl">';
  for (var k = 0; k < LEVELS.length; k++) h += '<button class="' + (S.level === k ? 'on' : '') + '" data-act="level" data-key="' + k + '"><b>' + LEVELS[k][0] + '</b><i>' + LEVELS[k][1] + '</i></button>';
  return h + '</div></div>';
}
/* The old tip card is replaced by the tour. */
/* Backup safety: numbers live only on this phone. Ask the browser to keep them, and nudge a backup every week or so. */
function bkAge(){ var a = dnOfIso(S && S.bkAt); return a == null ? -1 : Math.max(0, todayDn() - a); }
function bkDue(){
  if (!S || !S.setupDone || !S.tourOff || gbOld()) return false;
  var later = dnOfIso(S.bkLater); if (later != null && todayDn() - later < 3) return false;
  var age = bkAge(); if (age >= 0) return age >= 14;
  var st = dnOfIso(S.startAt); return st == null || todayDn() - st >= 3;
}
function bkCardHTML(){
  if (!bkDue()) return '';
  var age = bkAge(), when = age < 0 ? 'You have not copied a backup yet.' : 'Last backup: ' + age + ' days ago.';
  return '<div class="pn card goalc hsc bkc"><div class="goh"><span>Keep your numbers safe</span></div><h3>Copy your backup code</h3>' +
    '<p>Your numbers live only on this phone. ' + when + ' Paste the code in Notes or text it to yourself.</p>' +
    '<button class="btn pri" data-act="copycode">Copy my backup code</button>' + msgHTML('copycode') + codeBoxHTML() +
    '<button class="lk" data-act="bklater">Remind me later</button></div>';
}
function bkPersist(){ try { if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) navigator.storage.persist().then(function(){}, function(){}); } catch (e) {} }
function tipHTML(){ var hs = gbOld() ? movedHTML() : hsCardHTML(); return hs + (hs ? '' : bkCardHTML()) + goalHTML(); }
function goalDebtLeft(){ var l = 0; for (var i = 0; i < S.debts.length; i++) l += Math.max(0, num(S.debts[i].bal)); return cents(l); }
function goalHTML(){
  if (!S || !S.setupDone || S.lifeActive) return '';
  if (ui.goalEd) return goalEdHTML();
  var g = S.goal;
  if (!g) return '';
  var c = S.currentMonthIdx, line = '', pct = -1, cls = '', title = '', extra = '';
  if (g.t === 'pay'){
    var M = dueModel(), p = M.nextPay;
    title = 'Make it to every payday';
    if (M.safe >= 0){ line = 'On track. ' + money(M.safe) + ' safe to spend' + (p ? ' until ' + shortDate(p.dn) : '') + '.'; cls = 'ok'; }
    else { line = 'Short ' + money(-M.safe) + (p ? ' before ' + shortDate(p.dn) : '') + '. Check what is due first.'; cls = 'bad'; }
  } else if (g.t === 'save'){
    var r = calc(S)[c], up = cents(r.total - r.start), mn = meta(c).name;
    title = 'Save ' + money(g.a) + ' this month';
    pct = Math.max(0, Math.min(1, up / g.a));
    if (up >= g.a){ line = 'On track. Set to end ' + mn + ' ' + money(up) + ' up.'; cls = 'ok'; }
    else if (up >= 0) line = 'Set to end ' + mn + ' ' + money(up) + ' up. ' + money(g.a - up) + ' to go.';
    else { line = 'Set to end ' + mn + ' ' + money(-up) + ' down. Trim a bill or spending to turn it around.'; cls = 'bad'; }
  } else {
    var left = goalDebtLeft();
    title = 'Pay down my debt';
    if (!S.debts.length){ line = 'Add your debts to track this.'; extra = '<button class="btn ghost" data-act="tab" data-key="grow">Add a debt</button>'; }
    else if (g.b > left){ pct = Math.max(0, Math.min(1, (g.b - left) / g.b)); line = money(g.b - left) + ' paid down. ' + money(left) + ' left.'; cls = 'ok'; }
    else line = money(left) + ' left. Extra payments on the Debt tab show how much sooner it ends.';
  }
  return '<div class="pn card goalc"><div class="goh"><span>Your goal</span><button class="golk" data-act="goaled">Change</button></div><h3>' + title + '</h3>' +
    (pct >= 0 ? '<div class="gobar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct * 100) + '"><i style="width:' + Math.round(pct * 100) + '%"></i></div>' : '') +
    '<p class="' + cls + '">' + line + '</p>' + extra + '</div>';
}
function goalEdHTML(){
  var g = S.goal || { t: '', a: 100 }, h = '<div class="pn card goalc"><div class="goh"><span>Pick one goal</span></div>', i;
  for (i = 0; i < GOALS.length; i++){ var on = g.t === GOALS[i][0]; h += '<button class="tyo' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="goalset" data-key="' + GOALS[i][0] + '"><u></u><span><b>' + GOALS[i][1] + '</b><i>' + GOALS[i][2] + '</i></span></button>'; }
  if (g.t === 'save'){
    h += '<div class="goamt">';
    for (i = 0; i < GSAVE.length; i++) h += '<button class="' + (g.a === GSAVE[i] ? 'on' : '') + '" data-act="goalamt" data-key="' + GSAVE[i] + '">$' + GSAVE[i] + '</button>';
    h += '</div>';
  }
  return h + '<div class="tbtn">' + (S.goal ? '<button class="btn ghost" data-act="goaloff">No goal</button>' : '') + '<button class="btn pri" data-act="goaled">Done</button></div></div>';
}
/* ---------- welcome tour: a step for each part of the app, skippable at every step ---------- */
var TOUR = [
  ['home', 'Your money', 'This is what you have right now. Safe to spend is what is left after the bills due before payday.', '#hero', ''],
  ['plus', 'The plus button', 'Tap it every time you spend or get money. It takes a few seconds and keeps your balance true.', '.fab', 'top'],
  ['month', 'This month', 'Every bill and paycheck this month. Tap the circle next to one when it is paid.', '#nav [data-key="month"]', 'top'],
  ['up', 'Bills', 'What is due next, and how much is safe to spend until payday.', '.card.safe', ''],
  ['cal', 'Calendar', 'Every bill on the day it is due. Tap a day to see what is on it.', '.seg3.main', ''],
  ['set', 'Set dates', 'Add each bill once with its date. It repeats on its own.', '.seg3.main', ''],
  ['split', 'Split a bill', 'One bill with several dates, like subscriptions? Open it here and pick Split into parts. Each part gets its own day.', '.rc', ''],
  ['life', 'Every month', 'Your normal month. Every month ahead fills in from it. Change it here and the months ahead change too.', '', ''],
  ['plan', 'Plan ahead', 'See how each month ends, as far out as your level plans.', '', ''],
  ['menu', 'More', 'What if, how last month went, and help if something looks wrong. Your backup is here too. Your numbers live only on this phone, so copy your backup code now and then. One tap does it.', '#drw', '']
];
function tourGo(i){
  var st = TOUR[i][0];
  ui.tour = i; ui.more = ''; ui.msg = null; ui.drw = false; ui.pm = false; ui.kp = false; ui.ropen = null;
  if (st === 'home' || st === 'plus') ui.tab = 'home';
  else if (st === 'month') ui.tab = 'month';
  else if (st === 'up' || st === 'cal' || st === 'set' || st === 'split'){ ui.tab = 'due'; ui.dseg = st === 'up' ? 'up' : st === 'cal' ? 'cal' : 'set'; }
  else if (st === 'life'){ ui.tab = 'plan'; ui.year = 'life'; }
  else if (st === 'plan'){ ui.tab = 'plan'; ui.year = null; }
  else ui.drw = true;
}
function tourFlag(on){ var de = document.documentElement; if (!de) return; if (on){ if (de.setAttribute) de.setAttribute('data-tour', '1'); } else if (de.removeAttribute) de.removeAttribute('data-tour'); }
function tourHTML(){
  if (!S || S.tourOff || !S.setupDone){ tourFlag(false); return ''; }
  tourFlag(true);
  if (ui.tour == null || !TOUR[ui.tour]) ui.tour = 0;
  var i = ui.tour, t = TOUR[i], last = i === TOUR.length - 1, h = '<div class="tourS" aria-hidden="true"></div><div class="pn card tour' + (t[4] ? ' ' + t[4] : '') + '" role="dialog" aria-label="Welcome tour"><div class="tdots">';
  for (var k = 0; k < TOUR.length; k++) h += '<u' + (k === i ? ' class="on"' : '') + '></u>';
  return h + '<span class="tno">' + (i + 1) + ' of ' + TOUR.length + '</span></div><h3>' + t[1] + '</h3><p>' + t[2] + '</p><div class="tbtn">' +
    (last ? '' : '<button class="btn ghost" data-act="tour" data-key="skip">Skip</button>') +
    '<button class="btn pri" data-act="tour" data-key="next">' + (last ? 'Done' : 'Next') + '</button></div></div>';
}
/* Rings the part of the screen each step talks about. */
function tourMark(){
  if (!document.querySelectorAll) return;
  /* The card lives at the page level so it sits above the header and the bottom bar. */
  var gone = document.querySelectorAll('body > .tour');
  for (var g = 0; g < gone.length; g++) gone[g].parentNode.removeChild(gone[g]);
  var card = document.querySelector('#app .tour');
  if (card && document.body.appendChild) document.body.appendChild(card);
  var old = document.querySelectorAll('.thl,.thlp');
  for (var q = 0; q < old.length; q++){ old[q].classList.remove('thl'); old[q].classList.remove('thlp'); }
  if (!S || S.tourOff || !S.setupDone || ui.tour == null || !TOUR[ui.tour] || !TOUR[ui.tour][3]) return;
  var el = document.querySelector(TOUR[ui.tour][3]);
  if (!el) return;
  el.classList.add('thl');
  var nv = document.getElementById('nav');
  if (nv && nv.contains(el)) nv.classList.add('thlp');
  var main = document.querySelector('main');
  if (main && main.contains(el) && el.getBoundingClientRect){ var r = el.getBoundingClientRect(); window.scrollTo(0, Math.max(0, (window.pageYOffset || 0) + r.top - 170)); }
}
function tourEnd(){ S.tourOff = true; ui.tour = null; ui.tab = 'home'; ui.more = ''; ui.drw = false; save(); }
function pubAct(act, key){
  if (act === 'goaled'){ ui.goalEd = !ui.goalEd; render(); return true; }
  if (act === 'goalset'){
    var gt = gsPick(GOALS, key, '');
    if (gt){ var old = S.goal; S.goal = gsGoalClean({ t: gt, a: old && old.a || 100 }); if (gt === 'debt') S.goal.b = goalDebtLeft(); record('Goal: ' + GOALS[GOALS.map(function(x){ return x[0]; }).indexOf(gt)][1]); save(); }
    render(); return true;
  }
  if (act === 'goalamt'){ if (S.goal && S.goal.t === 'save'){ S.goal.a = clampInt(key, 1, 1000000, 100); record('Goal: save ' + money(S.goal.a) + ' this month'); save(); } render(); return true; }
  if (act === 'goaloff'){ S.goal = null; ui.goalEd = false; record('Removed the goal'); save(); render(); return true; }
  if (act === 'tour'){
    if (key === 'next' && ui.tour != null && ui.tour < TOUR.length - 1) tourGo(ui.tour + 1);
    else tourEnd();
    render(); return true;
  }
  if (act === 'more' && key === 'tour'){ S.tourOff = false; tourGo(0); save(); render(); return true; }
  if (act === 'level'){
    var lv = clampInt(key, 0, 2, S.level);
    if (lv !== S.level){ record('Changed level to ' + LEVELS[lv][0]); S.level = lv; ensureHorizon(); save(); settle(); }
    render(); return true;
  }
  if (act === 'hsopen'){ ui.hsOpen = !ui.hsOpen; render(); return true; }
  if (act === 'hsdev'){ ui.hsDev = gsPick(HSDEV, key, ''); ui.hsOpen = true; render(); return true; }
  if (act === 'hsoff'){ S.hsOff = true; ui.hsOpen = false; save(); render(); return true; }
  if (act === 'tipoff'){ S.tipOff = true; save(); render(); return true; }
  if (act === 'copycode' && S && S.setupDone){ S.bkAt = isoOf(todayDn()); S.bkLater = ''; save(); return false; }
  if (act === 'bklater'){ S.bkLater = isoOf(todayDn()); save(); render(); return true; }
  return false;
}
document.body.addEventListener('click', pubClick);
bkPersist();
setTimeout(pubRestore, 0);
/* Safety net: if the saved plan could not be read while the page was still loading, read it again now that everything exists. */
if (!S || !S.setupDone){ var pubAgain = load(); if (pubAgain && pubAgain.setupDone){ S = pubAgain; ensureHorizon(); syncLife(); } else pubRescue(); }
/* A finished plan that still cannot be read is set aside, so setting up again never writes over the only copy. */
function pubRescue(){
  var raw = pubStored(); if (!raw || raw.indexOf('"setupDone":false') >= 0) return;
  try { localStorage.setItem('getby_rescue_v1', raw); } catch (e) {}
  idbPut('rescue', raw);
}
/* Storage full or blocked: say it on Home, where it is seen, with the way to keep the numbers. */
function pubSaveHTML(){
  if (saveOk || !S || !S.setupDone) return '';
  return '<div class="pn card goalc bkc" role="alert"><h3>Your last change did not save</h3><p>This device is out of space or blocking storage. Copy your backup code now so nothing is lost, then free up some space.</p><button class="btn pri" data-act="copycode">Copy my backup code</button>' + msgHTML('copycode') + '</div>';
}
pubLast = pubStored();
try {
  document.addEventListener('visibilitychange', function(){ if (!pubSync() && document.hidden && S && S.setupDone) save(); });
  window.addEventListener('storage', function(e){ if (!e || e.key === STORAGE_KEY) pubSync(); });
} catch (e) {}
document.body.addEventListener('input', pubInput);
document.body.addEventListener('change', pubInput);
