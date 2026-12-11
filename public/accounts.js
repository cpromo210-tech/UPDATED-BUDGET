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
  return fetch(path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' })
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

/* ---- sync ---- */
/* Whenever one copy replaces another, the replaced one is kept here and can be brought back from the Account page. */
var AK_OTHER = 'getby_account_other_v1';
function akStash(data){ try { localStorage.setItem(AK_OTHER, JSON.stringify({ at: Date.now(), data: data })); return true; } catch (e) { return false; } }
function akOther(){ try { var o = JSON.parse(localStorage.getItem(AK_OTHER) || 'null'); return o && typeof o.data === 'string' ? o : null; } catch (e) { return null; } }
function akPlan(){ return JSON.stringify(S); }
function akPush(force){
  var a = akGet();
  if (!a || a.off || !S || !S.setupDone) return Promise.resolve(false);
  return akApi('PUT', '/api/plan', { data: akPlan(), base: a.ver || 0, force: !!force }).then(function(r){
    var b = akGet(); if (!b) return false;
    if (r.status === 200){ b.ver = r.body.ver; b.at = r.body.updated; b.dirty = false; akSet(b); return true; }
    if (r.status === 401){ akLost(); render(); return false; }
    if (r.status === 409 && !force) return akApi('GET', '/api/plan').then(function(g){
      /* Another device saved first. Keep its copy restorable, then save the change just made here. */
      if (g.status !== 200 || !akStash(g.body.data)) return false;
      var c = akGet(); if (!c) return false;
      c.ver = g.body.ver; akSet(c);
      return akPush(true);
    });
    return false;
  }, function(){ return false; });
}
function akDirty(){
  if (akApplying) return;
  var a = akGet(); if (!a || a.off) return;
  if (!a.dirty){ a.dirty = true; akSet(a); }
  if (akTimer) clearTimeout(akTimer);
  akTimer = setTimeout(function(){ akTimer = null; akPush(false); }, 2500);
}
function akAdopt(data, ver, at){
  var got = JSON.parse(data);
  if (!got || !Array.isArray(got.months) || !got.months.length) return false;
  if (S && S.setupDone && akPlan() !== data && !akStash(akPlan())) return false;
  akApplying = true;
  try { S = normalize(got); S.setupDone = true; ui.w = null; save(); } finally { akApplying = false; }
  var a = akGet(); if (a){ a.ver = ver; a.at = at; a.dirty = false; akSet(a); }
  try { localStorage.removeItem(SETUP_KEY); } catch (e) {}
  return true;
}
/* On open: bring in a newer copy from another device, or send ours if it changed while offline. */
function akOpen(){
  var a = akGet(); if (!a || a.off || !akOn()) return;
  akApi('GET', '/api/plan').then(function(r){
    var b = akGet(); if (!b) return;
    if (r.status === 401){ akLost(); render(); return; }
    if (r.status === 404){ if (S.setupDone) akPush(true); return; }
    if (r.status !== 200) return;
    if (r.body.ver > (b.ver || 0) && !b.dirty){ if (akAdopt(r.body.data, r.body.ver, r.body.updated)) render(); }
    else if (b.dirty || r.body.ver < (b.ver || 0)) akPush(false);
  }, function(){});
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
    akSet({ token: r.body.token, name: r.body.name || '', email: r.body.email || '', ver: 0, at: 0, dirty: false });
    u.name = r.body.name || '';
    var p = r.body.plan;
    if (p && !S.setupDone){
      /* A new device: bring the saved plan straight in. */
      akApi('GET', '/api/plan').then(function(g){
        if (g.status === 200 && akAdopt(g.body.data, g.body.ver, g.body.updated)){ u.step = 5; u.moved = true; ui.tab = 'home'; }
        else u.step = 3;
        render();
      }, function(){ u.err = 'Signed in, but the plan did not load. Try again.'; render(); });
      return;
    }
    if (p && S.setupDone){ u.step = 6; render(); return; }
    u.step = 3; render();
  }, function(){ u.busy = false; u.err = 'No connection. Your numbers are safe on this device.'; render(); });
}

/* ---- the screens (dots on every one, one thing per screen) ---- */
function akScreen(){
  var u = akUi(), a = akGet(), st = u.step, h = '<div class="gs acs">' + gsDots(Math.min(st, 5), 5);
  if (st === 1){
    return h + '<div style="margin-top:34px">' + gsOrb(64) + '</div><h1 class="ctr" style="margin-top:30px">Keep your numbers on every device</h1>' +
      '<ul class="acl"><li>Backs up by itself</li><li>Works on your phone and computer</li><li>Delete it any time</li></ul>' +
      '<p class="xs ctr" style="margin-top:16px">Getby stays free. You never need an account to use it.</p><div class="sp"></div>' +
      (u.busy ? '<p class="lead ctr" role="status">Signing you in&hellip;</p>' : '<div id="akg" class="akg" aria-label="Sign in with Google"></div>') +
      (u.err ? '<p class="err ctr">' + esc(u.err) + '</p>' : '') +
      '<p class="xs ctr" style="margin-top:10px">Google opens its own sign-in. Getby never sees your password. <a href="/privacy">Privacy</a></p>' +
      '<button class="lk" data-act="ak" data-key="close">Not now</button></div>';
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
    return h + '<h1>Your account already has a plan</h1><p class="lead">It was saved from another device. Which one should Getby use?</p><div class="sp"></div>' +
      (u.err ? '<p class="err">' + esc(u.err) + '</p>' : '') +
      '<button class="gb" data-act="ak" data-key="usecloud">Use my account&rsquo;s plan</button><button class="gb gh" data-act="ak" data-key="usehere">Keep this phone&rsquo;s plan</button>' +
      '<p class="xs ctr" style="margin-top:12px">Copy your backup code first if you are not sure. More, then Backup.</p></div>';
  }
  var nm = a && a.name ? ', ' + esc(a.name) : '';
  if (!S.setupDone) return h + '<div style="margin-top:44px">' + gsOrb(110, true) + '</div><h1 class="ctr" style="margin-top:36px">You are signed in' + nm + '</h1>' +
    '<p class="lead ctr">Now a few questions to build your plan. It backs up by itself as you go.</p>' +
    '<div class="sp"></div><button class="gb" data-act="ak" data-key="close">Set up my plan</button></div>';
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
  akPush(false).then(function(ok){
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
  if (akOther()) h += '<div class="pn card"><h3>Bring back the other copy</h3><p class="xs">Two copies of your plan were different, so Getby kept the one it replaced ' + akAgo(akOther().at) + '. Switching keeps the current one here too.</p>' +
    '<button class="btn ghost" data-act="ak" data-key="other">Switch to the other copy</button></div>';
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
  else if (key === 'close'){ u.step = 0; u.busy = false; if (!S.setupDone && ui.w && (akGet() || hsApp()) && (ui.w.step === 'hi' || ui.w.step === 'home')){ ui.w.step = ui.w.want === 'code' ? 'code' : 'q0'; ui.w.want = ''; gsSave(); } if (window.scrollTo) window.scrollTo(0, 0); }
  else if (key === 'skipname'){ akGo(S.setupDone ? 4 : 5); }
  else if (key === 'name'){
    var a = akGet(), nm = String(u.name || '').trim().slice(0, 40);
    if (a && nm !== a.name){ a.name = nm; akSet(a); akApi('POST', '/api/name', { name: nm }).then(function(){}, function(){}); }
    akGo(S.setupDone ? 4 : 5);
  }
  else if (key === 'move'){ var am = akGet(); if (am){ am.off = false; akSet(am); } akMove(); return true; }
  else if (key === 'keep'){ var ak = akGet(); if (ak){ ak.off = true; akSet(ak); } u.moved = false; akGo(5); }
  else if (key === 'usecloud'){
    akApi('GET', '/api/plan').then(function(g){
      if (g.status === 200 && akAdopt(g.body.data, g.body.ver, g.body.updated)){ u.moved = true; akGo(5); }
      else u.err = 'That did not load. Try again.';
      render();
    }, function(){ u.err = 'No connection. Try again.'; render(); });
    return true;
  }
  else if (key === 'usehere'){ akGo(4); }
  else if (key === 'now' || key === 'syncon'){
    var an = akGet(); if (an){ an.off = false; akSet(an); }
    u.msg = 'Backing up...';
    akPush(false).then(function(ok){ u.msg = ok ? 'Backed up just now.' : 'That did not send. It will try again later.'; render(); });
  }
  else if (key === 'out'){
    akApi('POST', '/api/signout').then(function(){}, function(){});
    akSet(null); u.msg = 'Signed out. Your numbers are still on this device.';
  }
  else if (key === 'other'){
    var o = akOther(), ao = akGet();
    if (o && ao && akAdopt(o.data, ao.ver, ao.at)){ u.msg = 'Switched. The copy you had is kept here.'; akDirty(); }
    else u.msg = 'That copy could not be opened. Nothing changed.';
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
