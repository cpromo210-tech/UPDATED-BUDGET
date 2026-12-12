/* ---------- Getby accounts (optional). Sign in with Google, one backup copy of the plan, sync between devices. ----------
   Signed out, Getby makes no network calls at all. Google's sign-in script loads only when someone taps to sign in.
   The phone stays the source of truth: the account is a backup and a sync. Server: BUDGET-APP worker/index.js. */
var AK_KEY = 'getby_account_v1', AK_CID = '929282963557-g4vne9gr0i9kpa0r1q2lueojjcfuth0c.apps.googleusercontent.com';
var AK_GSI = 'https://accounts.google.com/gsi/client', akTimer = null, akApplying = false, akGsiState = 0;

function akOn(){
  try { var h = String(location.hostname || ''); return h === 'getbymoney.com' || h === 'localhost'; } catch (e) { return false; }
}
function akGet(){
  try { var a = JSON.parse(localStorage.getItem(AK_KEY) || 'null'); if (a && /^[a-f0-9]{64}$/.test(a.token)) return a; } catch (e) {}
  return null;
}
function akSet(a){ try { if (a) localStorage.setItem(AK_KEY, JSON.stringify(a)); else localStorage.removeItem(AK_KEY); } catch (e) {} }
function akUi(){ if (!ui.ak) ui.ak = { step: 0, from: '', err: '', busy: false, moving: 0, moved: false, name: '', del: false, msg: '' }; return ui.ak; }
function akApi(method, path, body){
  var a = akGet(), headers = { 'content-type': 'application/json' };
  if (a) headers.authorization = 'Bearer ' + a.token;
  var text = body ? JSON.stringify(body) : undefined;
  return fetch(path, { method: method, headers: headers, body: text, cache: 'no-store', keepalive: !!(text && text.length < 60000) })
    .then(function(r){ return r.json().then(function(j){ return { status: r.status, body: j }; }, function(){ return { status: r.status, body: {} }; }); });
}
function akLost(){ akSet(null); var u = akUi(); u.msg = 'You were signed out. Your numbers are still on this device.'; }
function akAgo(t){
  if (!t) return 'not yet';
  var m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return m + (m === 1 ? ' minute ago' : ' minutes ago');
  var h = Math.round(m / 60); if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
  var d = Math.round(h / 24); return d + (d === 1 ? ' day ago' : ' days ago');
}

/* ---- sync ----
   Rules: only a real change is ever sent. A newer copy from another device is picked up on open, on resume and when back online.
   If both sides changed, the person picks. Whatever gets replaced is kept on this device and can be brought back from the Account page. */
var AK_OTHER = 'getby_account_other_v1', akChain = Promise.resolve(false), akArmed = false;
function akSig(s){
  var a = 5381, b = 52711, i, c; s = String(s);
  for (i = 0; i < s.length; i++){ c = s.charCodeAt(i); a = (a * 33) ^ c; b = (b * 31) ^ c; }
  return s.length + '.' + (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
}
function akOthers(){
  try { var o = JSON.parse(localStorage.getItem(AK_OTHER) || 'null'); if (o && typeof o.data === 'string') o = [o]; return Array.isArray(o) ? o.filter(function(x){ return x && typeof x.data === 'string'; }) : []; } catch (e) { return []; }
}
function akStash(data){
  var l = akOthers().filter(function(x){ return x.data !== data; }); l.unshift({ at: Date.now(), data: data });
  for (var n = 3; n > 0; n--){ try { localStorage.setItem(AK_OTHER, JSON.stringify(l.slice(0, n))); return true; } catch (e) {} }
  return false;
}
function akBal(data){ try { var s = normalize(JSON.parse(data)); return money(liveBalance(s, calc(s))); } catch (e) { return ''; } }
function akPlan(){ return JSON.stringify(S); }
/* Opening a plan fills in blanks and can change the order, so compare both copies after the same clean-up. */
function akFlat(v){
  if (Array.isArray(v)) return '[' + v.map(akFlat).join() + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(function(k){ return v[k] !== undefined; }).map(function(k){ return k + ':' + akFlat(v[k]); }).join() + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function akSame(data){ try { return akFlat(normalize(JSON.parse(data))) === akFlat(normalize(JSON.parse(akPlan()))); } catch (e) { return false; } }
function akPush(){ akChain = akChain.then(akSend, akSend); return akChain; }
function akSend(){
  var a = akGet();
  if (!a || a.off || a.ask || !S || !S.setupDone) return Promise.resolve(false);
  var data = akPlan(), sig = akSig(data), sent = Array.isArray(a.sent) ? a.sent : [];
  a.sent = sent.concat(sig).slice(-5); akSet(a);
  return akApi('PUT', '/api/plan', { data: data, base: a.ver || 0 }).then(function(r){
    var b = akGet(); if (!b || b.token !== a.token) return false;
    if (r.status === 200){
      b.ver = r.body.ver; b.at = r.body.updated; b.sig = sig; b.sent = []; b.dirty = akSig(akPlan()) !== sig; akSet(b);
      if (b.dirty) akLater();
      return true;
    }
    if (r.status === 401){ akLost(); render(); return false; }
    if (r.status !== 409) return false;
    return akApi('GET', '/api/plan').then(function(g){
      var c = akGet(); if (!c || g.status !== 200) return false;
      var cs = akSig(g.body.data);
      if (cs === sig || cs === c.sig || sent.indexOf(cs) >= 0 || akSame(g.body.data)){ /* our own earlier send, or nothing new there */
        c.ver = g.body.ver; c.at = g.body.updated; akSet(c);
        if (cs !== sig) return akSend();
        c.sig = sig; c.sent = []; c.dirty = akSig(akPlan()) !== sig; akSet(c); if (c.dirty) akLater(); return true;
      }
      akAsk(g.body); return false;
    });
  }).then(function(x){ return x; }, function(){ return false; });
}
function akLater(){ if (akTimer) clearTimeout(akTimer); akTimer = setTimeout(function(){ akTimer = null; akPush(); }, 2500); }
function akDirty(){
  if (akApplying || !akArmed) return;
  var a = akGet(); if (!a || a.off || a.ask) return;
  if (!a.dirty){ if (akSig(akPlan()) === a.sig) return; a.dirty = true; akSet(a); }
  akLater();
}
function akAdopt(data, ver, at){
  var got, next;
  try { got = JSON.parse(data); if (!got || !Array.isArray(got.months) || !got.months.length) return false; next = normalize(got); } catch (e) { return false; }
  if (S && S.setupDone && akPlan() !== data && !akStash(akPlan())) return false;
  akApplying = true;
  try { S = next; S.setupDone = true; ui.w = null; save(); } finally { akApplying = false; }
  var a = akGet(); if (a){ a.ver = ver; a.at = at; a.dirty = false; a.off = false; a.ask = false; a.sent = []; a.sig = akSig(akPlan()); akSet(a); }
  try { localStorage.removeItem(SETUP_KEY); } catch (e) {}
  return true;
}
/* Both sides have numbers the other has not seen. Never guess: show both and let the person pick. */
function akAsk(c){
  var u = akUi(); u.cloud = { data: c.data, at: c.updated }; u.step = 6; u.moving = 0; u.busy = false; u.err = ''; render();
}
/* On open, on resume and when back online. */
function akOpen(){
  var a = akGet();
  if (!akArmed){ akArmed = true; if (a && !a.dirty && S && S.setupDone){ a.sig = akSig(akPlan()); akSet(a); } }
  if (!a || a.off || !akOn()) return;
  if (a.ask && S.setupDone){ if (!akUi().step){ akUi().step = 4; render(); } return; }
  akChain = akChain.then(akCheck, akCheck);
}
function akCheck(){
  if (!akGet() || akUi().step === 6) return false;
  return akApi('GET', '/api/plan').then(function(r){
    var b = akGet(), c = r.body; if (!b || b.off || b.ask) return false;
    if (r.status === 401){ akLost(); render(); return false; }
    if (r.status === 404) return akSend();
    if (r.status !== 200) return false;
    if (!S.setupDone){ if (c.ver > (b.ver || 0) && akAdopt(c.data, c.ver, c.updated)) render(); return true; }
    var cs = akSig(c.data);
    if (c.ver === b.ver) return b.dirty ? akSend() : true;
    var same = cs === akSig(akPlan()) || akSame(c.data);
    if (cs === b.sig || same || (Array.isArray(b.sent) && b.sent.indexOf(cs) >= 0)){
      b.ver = c.ver; b.at = c.updated; if (same){ b.sig = akSig(akPlan()); b.dirty = false; } akSet(b);
      return b.dirty ? akSend() : true;
    }
    if (!b.ver || b.dirty || c.ver < b.ver){ akAsk(c); return false; }
    if (akAdopt(c.data, c.ver, c.updated)) render();
    return true;
  }).then(function(x){ return x; }, function(){ return false; });
}

/* ---- Google's own button ---- */
function akLoadGsi(cb){
  if (typeof google !== 'undefined' && google.accounts && google.accounts.id){ cb(true); return; }
  if (akGsiState === 1){ setTimeout(function(){ akLoadGsi(cb); }, 200); return; }
  if (!document.createElement){ cb(false); return; }
  akGsiState = 1;
  var s = document.createElement('script');
  s.src = AK_GSI; s.async = true;
  s.onload = function(){ akGsiState = 2; cb(true); };
  s.onerror = function(){ akGsiState = 0; cb(false); };
  document.head.appendChild(s);
}
function akMount(){
  var el = document.getElementById('akg'); if (!el) return;
  akLoadGsi(function(ok){
    var box = document.getElementById('akg'); if (!box) return;
    if (!ok){ box.innerHTML = '<p class="xs ctr">Could not reach Google. Check your connection and try again.</p>'; return; }
    try {
      google.accounts.id.initialize({ client_id: AK_CID, callback: akCred, ux_mode: 'popup', auto_select: false, itp_support: true, use_fedcm_for_button: true });
      google.accounts.id.renderButton(box, { type: 'standard', theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', width: Math.min(340, Math.max(220, box.clientWidth || 300)) });
    } catch (e) { box.innerHTML = '<p class="xs ctr">Google sign-in did not load. Try again in a moment.</p>'; }
  });
}
function akCred(resp){
  var u = akUi(); u.busy = true; u.err = ''; render();
  akApi('POST', '/api/signin', { credential: resp && resp.credential }).then(function(r){
    u.busy = false;
    if (r.status !== 200){ u.err = 'Sign-in did not work. Try again.'; render(); return; }
    var p = r.body.plan;
    akSet({ token: r.body.token, name: r.body.name || '', email: r.body.email || '', ver: 0, at: 0, dirty: false, ask: !!S.setupDone });
    u.name = r.body.name || '';
    if (!p){ u.step = 3; render(); return; }
    return akApi('GET', '/api/plan').then(function(g){
      if (g.status === 200 && !S.setupDone && akAdopt(g.body.data, g.body.ver, g.body.updated)){ u.step = 5; u.moved = true; ui.tab = 'home'; render(); return; } /* a new device */
      if (g.status === 200 && S.setupDone){
        if (!akSame(g.body.data)){ akAsk(g.body); return; }
        var b = akGet(); b.ver = g.body.ver; b.at = g.body.updated; b.ask = false; b.sig = akSig(akPlan()); akSet(b); u.step = 5; u.moved = true; render(); return;
      }
      throw new Error('plan');
    }).then(null, function(){ akSet(null); u.err = 'Your numbers did not load. Nothing was changed. Try again.'; render(); });
  }, function(){ u.busy = false; u.err = 'No connection. Your numbers are safe on this device.'; render(); });
}

/* ---- the screens (dots on every one, one thing per screen) ---- */
function akScreen(){
  var u = akUi(), a = akGet(), st = u.step, h = '<div class="gs acs">' + gsDots(Math.min(st, 5), 5);
  if (st === 1){
    var pc = hsGuess() === 'pc', back = u.from === 'back', after = u.from === 'after';
    h += '<div style="margin-top:34px">' + gsOrb(64) + '</div><h1 class="ctr" style="margin-top:30px">' + (back ? 'Welcome back' : after ? 'Your plan is saved on this ' + (pc ? 'computer' : 'phone') : 'Keep your numbers on every device') + '</h1>';
    if (back) h += '<p class="lead ctr">Sign in with the same Google account you used before. Your numbers come right back.</p>';
    else if (after) h += '<p class="lead ctr">Want a free account too? Without one, ' + (pc ? 'clearing this browser or losing the computer' : 'deleting the icon or losing the phone') + ' can erase your numbers. With one, they come back.</p>';
    else h += '<ul class="acl"><li>Backs up by itself</li><li>Works on your phone and computer</li><li>Delete it any time</li></ul>';
    return h + (back ? '' : '<p class="xs ctr" style="margin-top:16px">Getby stays free. You never need an account to use it.</p>') + '<div class="sp"></div>' +
      (u.busy ? '<p class="lead ctr" role="status">Signing you in&hellip;</p>' : '<div id="akg" class="akg" aria-label="Sign in with Google"></div>') +
      (u.err ? '<p class="err ctr">' + esc(u.err) + '</p>' : '') +
      '<p class="xs ctr" style="margin-top:10px">Google opens its own sign-in. Getby never sees your password. <a href="/privacy">Privacy</a></p>' +
      '<button class="lk" data-act="ak" data-key="close">' + (back ? 'Back' : 'Not now') + '</button></div>';
  }
  if (st === 3){
    return h + '<h1>What should we call you?</h1><p class="lead">Google shared this name. Change it or skip.</p>' +
      '<input class="gin t" type="text" autocomplete="off" maxlength="40" aria-label="Your name" value="' + esc(u.name) + '" data-akf="name">' +
      '<div class="sp"></div><button class="gb" data-act="ak" data-key="name">Next</button><button class="lk" data-act="ak" data-key="skipname">Skip</button></div>';
  }
  if (st === 4){
    var n = akCounts(), rows = [n.bills + (n.bills === 1 ? ' bill' : ' bills'), n.months + (n.months === 1 ? ' month planned' : ' months planned'), 'Balance ' + money(n.bal)];
    h += '<h1>Bring the numbers from this phone?</h1><p class="lead">They go into your account. They stay on this phone too.</p><div class="gpn acmv">';
    for (var i = 0; i < rows.length; i++) h += '<div class="br' + (u.moving > i ? ' done' : '') + '"><span><b>' + rows[i] + '</b></span><em aria-hidden="true">' + (u.moving > i ? '&#10003;' : '') + '</em></div>';
    h += '</div>';
    if (u.err) h += '<p class="err">' + esc(u.err) + '</p>';
    if (u.moving) return h + '<p class="xs" style="margin-top:14px" role="status">Saved as it goes. If the signal drops, nothing is lost.</p><div class="sp"></div></div>';
    return h + '<div class="sp"></div><button class="gb" data-act="ak" data-key="move">Yes, bring them</button><button class="gb gh" data-act="ak" data-key="keep">Not now</button></div>';
  }
  if (st === 6){
    var cl = u.cloud || {}, cb = cl.data ? akBal(cl.data) : '';
    return h + '<h1>You have two sets of numbers</h1><p class="lead">Your account and this device are different. Which one should Getby use? The other one is kept in More, then Account.</p>' +
      '<div class="gpn acmv"><div class="br"><span><b>Your account</b><i>Saved ' + akAgo(cl.at) + '</i></span><b>' + esc(cb) + '</b></div><div class="br"><span><b>This device</b><i>What you see here now</i></span><b>' + esc(money(liveBalance(S, calc(S)))) + '</b></div></div><div class="sp"></div>' +
      (u.err ? '<p class="err">' + esc(u.err) + '</p>' : '') +
      '<button class="gb" data-act="ak" data-key="usecloud">Use my account&rsquo;s numbers</button><button class="gb gh" data-act="ak" data-key="usehere">Use this device&rsquo;s numbers</button></div>';
  }
  var nm = a && a.name ? ', ' + esc(a.name) : '';
  if (!S.setupDone) return h + '<div style="margin-top:44px">' + gsOrb(110, true) + '</div><h1 class="ctr" style="margin-top:36px">You are signed in' + nm + '</h1>' +
    '<p class="lead ctr">' + (u.from === 'back' ? 'There are no saved numbers on ' + esc(a && a.email || 'this Google account') + ' yet. If you used another Google account, try that one.' : 'Now a few questions to build your plan. It backs up by itself when you finish.') + '</p>' +
    '<div class="sp"></div><button class="gb" data-act="ak" data-key="close">Set up my plan</button>' + (u.from === 'back' ? '<button class="gb gh" data-act="ak" data-key="swap">Try another account</button>' : '') + '</div>';
  return h + '<div style="margin-top:44px">' + gsOrb(110, true) + '</div><h1 class="ctr" style="margin-top:36px">You are signed in' + nm + '</h1>' +
    '<p class="lead ctr">' + (u.moved ? 'Your plan backs up by itself. Last backup: just now.' : 'Your numbers stay on this phone. Turn on backup any time in More, then Account.') + '</p>' +
    '<div class="sp"></div><button class="gb" data-act="ak" data-key="close">Back to my money</button></div>';
}
function akCounts(){
  var c = S.currentMonthIdx || 0, m = S.months[c] || { bills: [] }, n = 0, seen = {};
  for (var i = 0; i < m.bills.length; i++){ var k = String(m.bills[i].n).trim().toLowerCase(); if (k && !seen[k] && k !== EVERY.toLowerCase()){ seen[k] = 1; n++; } }
  return { bills: n, months: S.months.length - c, bal: liveBalance(S, calc(S)) };
}
function akTake(app){
  var u = akUi(), de = document.documentElement;
  if (!u.step) return false;
  if (de && de.setAttribute) de.setAttribute('data-setup', '1');
  app.innerHTML = akScreen();
  var kpEl = document.getElementById('kp'); if (kpEl) kpEl.innerHTML = '';
  var nv = document.getElementById('nav'); if (nv) nv.innerHTML = '';
  if (u.step === 1 && !u.busy) setTimeout(akMount, 0);
  return true;
}
function akGo(st){ var u = akUi(); u.step = st; u.err = ''; if (window.scrollTo) window.scrollTo(0, 0); }
function akMove(){
  var u = akUi(), fast = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  u.moving = 1; u.err = ''; render();
  akPush().then(function(ok){
    if (!ok && u.step !== 4) return;
    if (!ok){ u.moving = 0; u.err = 'That did not save. Check your connection and try again.'; render(); return; }
    var tick = function(){
      if (u.step !== 4) return;
      u.moving++;
      if (u.moving > 3){ u.moved = true; u.moving = 0; akGo(5); }
      render();
      if (u.moving) setTimeout(tick, fast ? 60 : 320);
    };
    setTimeout(tick, fast ? 60 : 320);
  });
}

/* ---- Account page in More ---- */
function akPageHTML(){
  var a = akGet(), u = akUi(), h = subHead('Account');
  if (!a){
    return h + '<div class="pn card acc"><div class="acm" aria-hidden="true"></div><h3>Keep your numbers on every device</h3>' +
      '<p>Sign in with Google and Getby backs up by itself. Optional, free, and you can delete it any time.</p>' +
      (u.msg ? '<p class="err">' + esc(u.msg) + '</p>' : '') +
      '<button class="acb gg" data-act="ak" data-key="start">Sign in with Google</button>' +
      '<p class="xs" style="margin-top:12px"><a href="/privacy">What is stored and why</a></p></div>';
  }
  h += '<div class="pn card acc"><h3>Signed in' + (a.name ? ' as ' + esc(a.name) : '') + '</h3><p>' + esc(a.email || 'Google account') + '</p>' +
    '<p>' + (a.off ? 'Backup is off. Your numbers are only on this device.' : 'Backs up by itself. Last backup: ' + akAgo(a.at) + (a.dirty ? ' (a newer change is waiting to send)' : '') + '.') + '</p>' +
    (u.msg ? '<div class="msg ok">' + esc(u.msg) + '</div>' : '') +
    (!hsApp() && hsGuess() !== 'pc' ? '<p>Using the Home Screen icon too? Sign in there as well. It does not share this sign-in.</p>' : '') +
    '<button class="btn pri" data-act="ak" data-key="' + (a.off ? 'syncon' : 'now') + '">' + (a.off ? 'Turn on backup' : 'Back up now') + '</button>' +
    '<button class="btn ghost" data-act="ak" data-key="out" style="margin-top:8px">Sign out</button></div>';
  var ol = akOthers();
  if (ol.length){
    h += '<div class="pn card"><h3>Replaced copies</h3><p class="xs">When one set of numbers replaces another, the old one is kept on this device. Switching keeps your current one too.</p>';
    for (var oi = 0; oi < ol.length; oi++) h += '<button class="btn ghost" style="margin-top:8px" data-act="ak" data-key="other:' + oi + '">Switch to ' + esc(akBal(ol[oi].data) || 'this copy') + ', replaced ' + akAgo(ol[oi].at) + '</button>';
    h += '</div>';
  }
  h += '<div class="pn card"><h3>Delete my account</h3><p class="xs">Removes your account and the copy stored in it, for good. Your numbers stay on this device.</p>' +
    (u.del ? '<div class="tt"><button class="btn ghost" data-act="ak" data-key="delno">Cancel</button><button class="btn go" data-act="ak" data-key="del">Tap again to delete</button></div>'
           : '<button class="btn ghost" data-act="ak" data-key="delarm">Delete my account and data</button>') + '</div>';
  return h + '<p class="xs" style="margin:10px 4px"><a href="/privacy">Privacy</a></p>';
}
function akCardHTML(){
  if (!akOn() || akGet() || !S || !S.setupDone || !S.tourOff) return '';
  var no = clampInt(S.akNo, 0, 9, 0), last = dnOfIso(S.akNoAt);
  if (last != null && todayDn() - last < (no >= 2 ? 30 : 7)) return '';
  var st = dnOfIso(S.startAt); if (st == null || todayDn() - st < 7) return '';
  return '<div class="pn card acc"><div class="acm" aria-hidden="true"></div><h3>Keep this plan safe.</h3><p>Sign in to back it up and use it on any device.</p>' +
    '<button class="acb gg" data-act="ak" data-key="start">Sign in with Google</button><button class="acn" data-act="ak" data-key="no">Not now</button></div>';
}

/* ---- wiring into the app ---- */
function akNote(){ var a = akGet(); return a ? (a.off ? 'Signed in, backup is off' : 'Signed in, backs up by itself') : 'Sign in with Google, optional'; }
var akDrw0 = drwItems;
drwItems = function(){ var it = akDrw0(); if (akOn()) it.unshift(['more:acct', 'Account', akNote()]); return it; };
var akTip0 = tipHTML;
tipHTML = function(){
  var bad = pubSaveHTML(); if (bad) return bad;
  if (!akOn()) return akTip0();
  var base = akTip0(), card = akCardHTML();
  return card && base.indexOf('Copy your backup code</h3>') < 0 && base.indexOf('Home Screen') < 0 ? card + base : base;
};
var akMore0 = moreExtraHTML;
moreExtraHTML = function(){ if (ui.more === 'acct' && akOn()) return akPageHTML(); return akMore0(); };
var akMirror0 = pubMirror;
pubMirror = function(){ akMirror0(); if (S && S.setupDone) akDirty(); };
var akAct0 = pubAct;
pubAct = function(act, key){
  if (act !== 'ak') return akAct0(act, key);
  var u = akUi();
  if (key === 'start'){ u.from = ui.tab; u.msg = ''; akGo(1); }
  else if (key === 'close'){ u.step = 0; u.busy = false; if (!S.setupDone && ui.w && akGet() && (ui.w.step === 'hi' || ui.w.step === 'home')){ ui.w.step = ui.w.want === 'code' ? 'code' : 'q0'; ui.w.want = ''; gsSave(); } if (window.scrollTo) window.scrollTo(0, 0); }
  else if (key === 'skipname'){ akGo(S.setupDone ? 4 : 5); }
  else if (key === 'name'){
    var a = akGet(), nm = String(u.name || '').trim().slice(0, 40);
    if (a && nm !== a.name){ a.name = nm; akSet(a); akApi('POST', '/api/name', { name: nm }).then(function(){}, function(){}); }
    akGo(S.setupDone ? 4 : 5);
  }
  else if (key === 'move'){ var am = akGet(); if (am){ am.off = false; am.ask = false; akSet(am); } akMove(); return true; }
  else if (key === 'keep'){ var ak = akGet(); if (ak){ ak.off = true; ak.ask = false; akSet(ak); } u.moved = false; akGo(5); }
  else if (key === 'usecloud' || key === 'usehere'){
    akApi('GET', '/api/plan').then(function(g){
      var b = akGet();
      if (!b || g.status !== 200){ u.err = 'That did not load. Nothing was changed. Try again.'; render(); return; }
      if (key === 'usecloud'){
        if (akAdopt(g.body.data, g.body.ver, g.body.updated)){ u.moved = true; akGo(5); } else u.err = 'That did not load. Nothing was changed. Try again.';
        render(); return;
      }
      if (!akStash(g.body.data)){ u.err = 'There is no room to keep the other copy, so nothing was changed.'; render(); return; }
      b.ver = g.body.ver; b.off = false; b.ask = false; b.dirty = true; akSet(b);
      return akPush().then(function(ok){
        if (ok){ u.moved = true; akGo(5); } else u.err = 'That did not send. Try again.';
        render();
      });
    }).then(null, function(){ u.err = 'No connection. Nothing was changed. Try again.'; render(); });
    return true;
  }
  else if (key === 'now' || key === 'syncon'){
    var an = akGet(); if (an){ an.off = false; an.ask = false; akSet(an); }
    u.msg = 'Backing up...';
    akPush().then(function(ok){ u.msg = ok ? 'Backed up just now.' : u.step === 6 ? '' : 'That did not send. It will try again by itself.'; if (!ok){ var aq = akGet(); if (aq){ aq.dirty = true; akSet(aq); } } render(); });
  }
  else if (key === 'swap'){ akApi('POST', '/api/signout').then(function(){}, function(){}); akSet(null); akGo(1); }
  else if (key === 'out'){
    akApi('POST', '/api/signout').then(function(){}, function(){});
    akSet(null); u.msg = 'Signed out. Your numbers are still on this device.';
  }
  else if (key.indexOf('other:') === 0){
    var o = akOthers()[+key.slice(6)], ao = akGet();
    if (o && ao && akAdopt(o.data, ao.ver, ao.at)){
      ao = akGet(); ao.dirty = true; akSet(ao); akLater(); u.msg = 'Switched. The copy you had is kept here.';
    } else u.msg = 'That copy could not be opened. Nothing changed.';
  }
  else if (key === 'delarm'){ u.del = true; }
  else if (key === 'delno'){ u.del = false; }
  else if (key === 'del'){
    u.del = false;
    akApi('DELETE', '/api/account').then(function(r){
      if (r.status === 200 || r.status === 401){ akSet(null); u.msg = 'Your account is deleted. Your numbers are still on this device.'; }
      else u.msg = 'That did not work. Try again.';
      render();
    }, function(){ u.msg = 'No connection. Try again.'; render(); });
  }
  else if (key === 'no'){ S.akNo = clampInt(S.akNo, 0, 9, 0) + 1; S.akNoAt = isoOf(todayDn()); save(); }
  render();
  return true;
};
document.body.addEventListener('input', function(e){
  var el = e.target;
  if (el && el.getAttribute && el.getAttribute('data-akf') === 'name') akUi().name = String(el.value || '').slice(0, 40);
});
setTimeout(akOpen, 0);
/* Closing the app: send a waiting change right away. Coming back: look for newer numbers. */
try {
  document.addEventListener('visibilitychange', function(){
    if (!document.hidden){ akOpen(); return; }
    if (akTimer){ clearTimeout(akTimer); akTimer = null; akPush(); }
  });
  window.addEventListener('online', function(){ akOpen(); });
} catch (e) {}
