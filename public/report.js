/* ---------- Report a problem: straight to the owner, with replies back inside Getby. ----------
   Nothing leaves the device until the person taps Send. Numbers go only if they tick the box. Server: BUDGET-APP worker/index.js. */
var RP_KEY = 'getby_reports_v1', RP_ERR = 'getby_errors_v1', rpBusy = false, rpWhere = 'home';
var RP_KINDS = [['numbers', 'Numbers look wrong'], ['broken', 'Something is broken'], ['idea', 'I have an idea'], ['other', 'Something else']];
var RP_STAT = { 'new': 'Sent', looking: 'Looking into it', fixed: 'Fixed' };

function rpStore(){
  try { var o = JSON.parse(localStorage.getItem(RP_KEY) || 'null'); if (o && Array.isArray(o.list) && Array.isArray(o.out)) return o; } catch (e) {}
  return { list: [], out: [], at: 0 };
}
function rpKeep(o){ try { localStorage.setItem(RP_KEY, JSON.stringify(o)); return true; } catch (e) { return false; } }
function rpUi(){ if (!ui.rp) ui.rp = { kind: '', msg: '', contact: '', incl: false, err: '', done: '', full: false }; return ui.rp; }

/* ---- errors the app runs into, kept on the device and only sent inside a report ---- */
function rpErrs(){ try { var l = JSON.parse(localStorage.getItem(RP_ERR) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function rpNote(msg, stack){
  var l = rpErrs(), m = String(msg || 'error').slice(0, 160); if (l.length && l[0].m === m){ l[0].n = (l[0].n || 1) + 1; l[0].t = Date.now(); }
  else l.unshift({ t: Date.now(), m: m, s: String(stack || '').split('\n').slice(0, 4).join(' | ').slice(0, 300), w: rpWhere, v: DATA_VERSION });
  try { localStorage.setItem(RP_ERR, JSON.stringify(l.slice(0, 8))); } catch (e) {}
}
try {
  window.addEventListener('error', function(e){ if (e && (e.message || e.error)) rpNote(e.message || e.error.message, e.error && e.error.stack); });
  window.addEventListener('unhandledrejection', function(e){ var r = e && e.reason; rpNote('promise: ' + (r && r.message || r), r && r.stack); });
} catch (e) {}
/* If a screen cannot be drawn, never leave a blank page: say the numbers are safe and offer a way out. */
var rpDraw0 = render;
render = function(){
  if (S && !(ui.tab === 'more' && (ui.more === 'help' || ui.more === 'inbox'))) rpWhere = !S.setupDone ? 'setup ' + (ui.w ? ui.w.step : '') : ui.tab + (ui.tab === 'more' && ui.more ? ' ' + ui.more : '');
  try { return rpDraw0(); }
  catch (e) {
    rpNote(e && e.message, e && e.stack);
    var app = document.getElementById('app'); if (!app) return;
    if (document.documentElement && document.documentElement.setAttribute) document.documentElement.setAttribute('data-setup', '1');
    app.innerHTML = '<div class="gs"><h1 style="margin-top:60px">That screen did not load</h1><p class="lead">Your numbers are safe. Go back to Home, or tell us what happened so we can fix it.</p><div class="sp"></div>' +
      '<button class="gb" data-act="rp" data-key="home">Back to Home</button>' + (akOn() ? '<button class="gb gh" data-act="rp" data-key="full">Report a problem</button>' : '') + '</div>';
  }
};

/* ---- sending ---- */
function rpPhone(ua){
  ua = String(ua || ''); var m;
  if (/iPhone|iPad/.test(ua)){ m = /Version\/(\d+)/.exec(ua) || /OS (\d+)_/.exec(ua); return (/iPad/.test(ua) ? 'iPad' : 'iPhone') + (m ? ' iOS ' + m[1] : ''); }
  if (/Android/.test(ua)){ m = /Android (\d+)/.exec(ua); return 'Android' + (m ? ' ' + m[1] : ''); }
  return /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'Mac' : 'Other';
}
function rpInfo(){
  var ua = ''; try { ua = String(window.navigator.userAgent || ''); } catch (e) {}
  return { v: DATA_VERSION, phone: rpPhone(ua), ua: ua.slice(0, 220), size: (window.innerWidth || 0) + 'x' + (window.innerHeight || 0), icon: hsApp(), account: !!akGet(), screen: rpWhere, saving: !!saveOk, errors: rpErrs().slice(0, 5) };
}
/* Sends whatever is waiting, oldest first. Reports written with no signal wait on the device. */
function rpFlush(){
  var o = rpStore(); if (rpBusy || !o.out.length || !akOn()) return Promise.resolve('');
  rpBusy = true; var p = o.out[0];
  return akApi('POST', '/api/report', p).then(function(r){
    rpBusy = false; var q = rpStore();
    if (r.status === 429) return 'many';
    if (r.status !== 200 && r.status !== 400) return 'later';
    q.out.shift();
    if (r.status === 400){ rpKeep(q); return 'bad'; }
    q.list.unshift({ id: r.body.id, key: r.body.key, at: Date.now(), msg: p.msg.slice(0, 120), status: 'new', reply: '', seen: true });
    q.list = q.list.slice(0, 10); rpKeep(q);
    return q.out.length ? rpFlush() : 'sent';
  }, function(){ rpBusy = false; return 'later'; });
}
function rpSend(){
  var u = rpUi(), msg = u.msg.trim();
  if (!u.kind){ u.err = 'Pick what it is about.'; render(); return; }
  if (msg.length < 3){ u.err = 'Tell us what happened, in a few words.'; render(); return; }
  var o = rpStore(), p = { kind: u.kind, msg: msg, contact: u.contact.trim(), info: rpInfo() };
  if (u.incl && S.setupDone) p.plan = JSON.stringify(S);
  o.out.push(p);
  if (!rpKeep(o)){ u.err = 'This device is out of space, so the report could not be saved. Free up some space and try again.'; render(); return; }
  u.err = ''; u.done = 'sending'; render();
  rpFlush().then(function(x){
    if (x === 'bad'){ u.done = ''; u.err = 'That did not send. Change the words a little and try again.'; render(); return; }
    u.done = x === 'sent' ? 'sent' : x === 'many' ? 'many' : 'later'; u.msg = ''; u.kind = ''; u.incl = false; render();
  });
}
/* Only people who have sent a report ever ask the server anything here. */
function rpCheck(now){
  if (!akOn()) return;
  var a = akGet();
  if (a && (a.admin || a.admin === undefined || now)) akApi('GET', '/api/me').then(function(r){
    var b = akGet(); if (!b || r.status !== 200) return;
    var ch = b.admin !== r.body.admin || ui.rpNew !== r.body.fresh; b.admin = r.body.admin; akSet(b); ui.rpNew = r.body.fresh; if (ch && b.admin) render();
  }, function(){});
  rpFlush();
  var o = rpStore(), l = o.list.filter(function(x){ return x.status !== 'fixed' || !x.reply; });
  if (!l.length || (!now && Date.now() - (o.at || 0) < 600000)) return;
  akApi('POST', '/api/report/status', { items: l.map(function(x){ return { id: x.id, key: x.key }; }) }).then(function(r){
    if (r.status !== 200) return; var q = rpStore(), ch = false; q.at = Date.now();
    (r.body.items || []).forEach(function(n){ q.list.forEach(function(x){ if (x.id !== n.id) return; if (x.status !== n.status || x.reply !== n.reply){ ch = true; if (n.reply && x.reply !== n.reply) x.seen = false; x.status = n.status; x.reply = n.reply; } }); });
    rpKeep(q); if (ch) render();
  }, function(){});
}

/* ---- the page ---- */
function rpFormHTML(){
  var u = rpUi(), h = '';
  if (u.done){
    var t = { sending: ['Sending...', 'One moment.'], sent: ['Got it. Thank you.', 'Your report went straight to the person who makes Getby. Any answer shows up here in Getby.'],
      later: ['Saved. It will send by itself.', 'There is no connection right now. Getby sends it the next time you open the app with signal.'], many: ['Saved for later', 'You sent a lot of reports today, so this one goes out tomorrow.'] }[u.done];
    return '<div class="pn card rpt" role="status"><h3>' + t[0] + '</h3><p>' + t[1] + '</p>' + (u.done === 'sending' ? '' : '<button class="btn" data-act="rp" data-key="again">Report something else</button>') + '</div>';
  }
  h += '<div class="pn card rpt"><h3>What is it about?</h3><div class="rpk" role="radiogroup" aria-label="What is it about?">';
  for (var i = 0; i < RP_KINDS.length; i++) h += '<button role="radio" aria-checked="' + (u.kind === RP_KINDS[i][0]) + '" class="' + (u.kind === RP_KINDS[i][0] ? 'on' : '') + '" data-act="rp" data-key="kind:' + RP_KINDS[i][0] + '">' + RP_KINDS[i][1] + '</button>';
  h += '</div><label for="rpm">What happened?</label><textarea id="rpm" maxlength="2000" rows="5" data-rpf="msg" placeholder="What you saw, and what you expected">' + esc(u.msg) + '</textarea>' +
    '<label for="rpc">Email, if you also want a reply there <i>(optional)</i></label><input id="rpc" type="email" inputmode="email" autocomplete="email" maxlength="120" data-rpf="contact" value="' + esc(u.contact) + '">';
  if (S.setupDone) h += '<button class="rpi' + (u.incl ? ' on' : '') + '" role="checkbox" aria-checked="' + u.incl + '" data-act="rp" data-key="incl"><em aria-hidden="true">' + (u.incl ? '&#10003;' : '') + '</em><span><b>Include my numbers</b><i>We see your balance, pay and bills, so we can find the problem faster. Deleted after 30 days.</i></span></button>';
  return h + (u.err ? '<p class="err" role="alert">' + esc(u.err) + '</p>' : '') + '<button class="btn pri" data-act="rp" data-key="send">Send report</button>' +
    '<p class="xs rpn">Also sent: Getby&rsquo;s version, your phone type, the screen you were on and any errors. Never your numbers unless you tick the box. <a href="/privacy">Privacy</a></p></div>';
}
function rpListHTML(){
  var o = rpStore(), h = ''; if (!o.list.length && !o.out.length) return '';
  h += '<div class="pn card rpt"><h3>Your reports</h3>';
  o.out.forEach(function(x){ h += '<div class="rpl"><b>Waiting to send</b><p>' + esc(x.msg.slice(0, 120)) + '</p></div>'; });
  o.list.forEach(function(x){ h += '<div class="rpl"><b>' + (RP_STAT[x.status] || 'Sent') + ' <i>' + akAgo(x.at) + '</i></b><p>' + esc(x.msg) + '</p>' + (x.reply ? '<p class="rpr"><b>Getby:</b> ' + esc(x.reply) + '</p>' : '') + '</div>'; });
  return h + '</div>';
}
var rpHelp0 = helpHTML;
helpHTML = function(){
  if (!akOn()) return rpHelp0();
  return menuHead('Report a problem') + rpFormHTML() + rpListHTML() +
    '<div class="pn card"><h3>Made a mistake?</h3><p>Every change is saved in Activity with an undo button.</p><button class="btn" data-act="drwgo" data-key="more:log">Open Activity</button></div>';
};
/* The same form as a full page, for people still setting up or stuck on signing in. */
function rpTake(app){
  var u = rpUi(), de = document.documentElement; if (!u.full) return false;
  if (de && de.setAttribute) de.setAttribute('data-setup', '1');
  app.innerHTML = '<div class="gs rpfull"><button class="lk rpb" data-act="rp" data-key="back">Back</button><h1>Need help?</h1><p class="lead">Tell us where you got stuck. It goes straight to the person who makes Getby.</p>' + rpFormHTML() + rpListHTML() + '</div>';
  var kpEl = document.getElementById('kp'); if (kpEl) kpEl.innerHTML = '';
  var nv = document.getElementById('nav'); if (nv) nv.innerHTML = '';
  return true;
}
var rpSet0 = gsHTML, rpAk0 = akScreen;
function rpLink(h){ return h.replace(/<\/div>$/, '<button class="lk rpq" data-act="rp" data-key="full">Need help?</button></div>'); }
gsHTML = function(){ var h = rpSet0(); return akOn() && ui.w && ui.w.step !== 'hi' ? rpLink(h) : h; };
akScreen = function(){ var h = rpAk0(), u = akUi(); return u.err ? rpLink(h) : h; };

/* ---- the owner's inbox. The server decides who may read it; this only shows what it sends. ---- */
function ibUi(){ if (!ui.ib) ui.ib = { items: null, err: '', open: '', plan: {}, reply: {}, del: '', msg: '' }; return ui.ib; }
function ibLoad(){
  var b = ibUi();
  akApi('GET', '/api/inbox').then(function(r){ if (r.status === 200){ b.items = r.body.items || []; b.err = ''; ui.rpNew = b.items.filter(function(x){ return x.status === 'new'; }).length; } else b.err = 'The inbox did not load.'; render(); }, function(){ b.err = 'No connection.'; render(); });
}
function ibInfo(x){ try { return JSON.parse(x.info) || {}; } catch (e) { return {}; } }
function ibText(x){
  var b = ibUi(), p = b.plan[x.id];
  return 'Getby report ' + x.id + ' (' + x.kind + ', ' + new Date(x.created).toISOString() + ')\nWhat they said: ' + x.msg + '\nDetails: ' + x.info + (p ? '\nTheir backup code:\n' + exportCode(JSON.parse(p)) : '\nNo numbers included.');
}
function ibHTML(){
  var b = ibUi(), h = menuHead('Reports');
  if (b.err) h += '<div class="pn card rpt"><p class="err">' + esc(b.err) + '</p><button class="btn" data-act="ib" data-key="load">Try again</button></div>';
  if (!b.items) return h + (b.err ? '' : '<div class="pn card rpt"><p>Loading...</p></div>');
  if (!b.items.length) return h + '<div class="pn card rpt"><h3>No reports yet</h3><p>When someone sends one, it shows up here.</p></div>';
  b.items.forEach(function(x){
    var f = ibInfo(x), op = b.open === x.id, kn = gsPick(RP_KINDS, x.kind, 'other'), kl = RP_KINDS.filter(function(k){ return k[0] === kn; })[0][1];
    h += '<div class="pn card rpt ibx"><button class="ibh" data-act="ib" data-key="open:' + esc(x.id) + '" aria-expanded="' + op + '"><span><b>' + (x.status === 'new' ? '<u>New</u> ' : '') + kl + '</b><i>' + akAgo(x.created) + ' &middot; ' + esc(f.phone || '') + ' &middot; ' + (RP_STAT[x.status] || '') + '</i></span></button><p class="ibm">' + esc(x.msg) + '</p>';
    if (op){
      h += '<p class="xs">' + esc((f.v || '') + ', ' + (f.icon ? 'Home Screen icon' : 'browser') + ', ' + (x.signed ? 'signed in' : 'no account') + ', screen: ' + (f.screen || '?') + (f.saving === false ? ', CANNOT SAVE' : '')) + '</p>';
      if (x.contact) h += '<p class="xs">Reply to: ' + esc(x.contact) + '</p>';
      (Array.isArray(f.errors) ? f.errors : []).forEach(function(e){ if (e) h += '<p class="xs ibe">' + esc(String(e.m) + ' (' + String(e.w) + ')') + '</p>'; });
      h += x.has_plan ? '<p class="xs">Their numbers are included' + (b.plan[x.id] ? '. Balance ' + esc(akBal(b.plan[x.id])) : ', loading...') + '</p>' : '<p class="xs">They did not include their numbers.</p>';
      h += '<button class="btn" data-act="ib" data-key="copy:' + esc(x.id) + '">Copy it all for Claude</button>' + (b.msg ? '<p class="xs" role="status">' + esc(b.msg) + '</p>' : '') +
        '<label for="ibr">Your reply, shown in their Getby</label><textarea id="ibr" rows="3" maxlength="2000" data-rpf="reply:' + esc(x.id) + '">' + esc(b.reply[x.id] != null ? b.reply[x.id] : (x.reply || '')) + '</textarea>' +
        '<div class="ibb"><button class="btn" data-act="ib" data-key="looking:' + esc(x.id) + '">Send, still looking</button><button class="btn pri" data-act="ib" data-key="fixed:' + esc(x.id) + '">Send, fixed</button></div>' +
        (b.del === x.id ? '<div class="tt"><button class="btn ghost" data-act="ib" data-key="delno">Cancel</button><button class="btn go" data-act="ib" data-key="delyes:' + esc(x.id) + '">Tap again to delete</button></div>' : '<button class="btn ghost" data-act="ib" data-key="del:' + esc(x.id) + '">Delete report</button>');
    }
    h += '</div>';
  });
  return h;
}
function ibAct(key){
  var b = ibUi(), i = key.indexOf(':'), k = i < 0 ? key : key.slice(0, i), id = i < 0 ? '' : key.slice(i + 1), x = (b.items || []).filter(function(y){ return y.id === id; })[0];
  b.msg = '';
  if (k === 'load'){ b.err = ''; ibLoad(); }
  else if (k === 'open'){
    b.open = b.open === id ? '' : id; b.del = '';
    if (b.open && x && x.has_plan && !b.plan[id]) akApi('POST', '/api/inbox/plan', { id: id }).then(function(r){ if (r.status === 200){ b.plan[id] = r.body.plan; render(); } }, function(){});
  }
  else if (k === 'copy' && x){
    var t = ibText(x), done = function(ok){ b.msg = ok ? 'Copied. Paste it to Claude.' : 'This phone would not copy it.'; render(); };
    try { if (navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(function(){ done(true); }, function(){ done(copyLegacy(t)); }); return; } } catch (e) {}
    done(copyLegacy(t));
  }
  else if ((k === 'looking' || k === 'fixed') && x){
    var rp = b.reply[id] != null ? b.reply[id] : (x.reply || '');
    akApi('POST', '/api/inbox', { id: id, status: k, reply: rp }).then(function(r){ if (r.status === 200){ x.status = k; x.reply = rp; delete b.reply[id]; b.msg = 'Sent.'; ui.rpNew = b.items.filter(function(y){ return y.status === 'new'; }).length; } else b.msg = 'That did not send. Try again.'; render(); }, function(){ b.msg = 'No connection. Try again.'; render(); });
  }
  else if (k === 'del') b.del = id;
  else if (k === 'delno') b.del = '';
  else if (k === 'delyes') akApi('DELETE', '/api/inbox', { id: id }).then(function(r){ if (r.status === 200) b.items = b.items.filter(function(y){ return y.id !== id; }); b.del = ''; render(); }, function(){ b.msg = 'No connection. Try again.'; render(); });
}

/* ---- wiring ---- */
var rpMore0 = moreExtraHTML;
moreExtraHTML = function(){
  if (ui.more === 'inbox' && akOn()){ var a = akGet(); if (a && a.admin) return ibHTML(); ui.more = ''; }
  return rpMore0();
};
var rpDrw0 = drwItems;
drwItems = function(){
  var it = rpDrw0(), a = akGet(); if (!akOn()) return it;
  it = it.map(function(x){ return x[0] === 'more:help' ? ['more:help', 'Report a problem', 'Goes straight to the person who makes Getby'] : x; });
  if (a && a.admin) it.splice(1, 0, ['more:inbox', 'Reports', ui.rpNew ? ui.rpNew + ' new' : 'What people sent you']);
  return it;
};
/* The plus button would sit on top of the form. */
var rpFab0 = fabHTML;
fabHTML = function(){ return akOn() && ui.tab === 'more' && (ui.more === 'help' || ui.more === 'inbox') ? '' : rpFab0(); };
var rpTip0 = tipHTML;
tipHTML = function(){
  var n = akOn() ? rpStore().list.filter(function(x){ return x.reply && !x.seen; })[0] : null;
  return (n ? '<div class="pn card rpt"><h3>You got an answer</h3><p class="rpr">' + esc(n.reply) + '</p><button class="btn" data-act="rp" data-key="seen">See your report</button></div>' : '') + rpTip0();
};
var rpAct0 = pubAct;
pubAct = function(act, key){
  var u = rpUi(), o;
  if (act === 'drwgo' && key === 'more:help' && akOn()){ u.done = ''; u.err = ''; rpCheck(true); return rpAct0(act, key); }
  if (act === 'drwgo' && key === 'more:inbox'){ ibUi().items = null; ibLoad(); return rpAct0(act, key); }
  if (act === 'ib'){ ibAct(key); render(); return true; }
  if (act !== 'rp') return rpAct0(act, key);
  if (key.indexOf('kind:') === 0){ u.kind = gsPick(RP_KINDS, key.slice(5), ''); u.err = ''; }
  else if (key === 'incl') u.incl = !u.incl;
  else if (key === 'send'){ rpSend(); return true; }
  else if (key === 'again'){ u.done = ''; u.err = ''; }
  else if (key === 'full'){ u.full = true; u.done = ''; u.err = ''; if (window.scrollTo) window.scrollTo(0, 0); }
  else if (key === 'back'){ u.full = false; if (window.scrollTo) window.scrollTo(0, 0); }
  else if (key === 'home'){ u.full = false; ui.tab = 'home'; ui.more = ''; ui.drw = false; ui.tour = null; akUi().step = 0; }
  else if (key === 'seen'){ o = rpStore(); o.list.forEach(function(x){ x.seen = true; }); rpKeep(o); u.done = ''; ui.tab = 'more'; ui.more = 'help'; if (window.scrollTo) window.scrollTo(0, 0); }
  render();
  return true;
};
document.body.addEventListener('input', function(e){
  var el = e.target, k = el && el.getAttribute && el.getAttribute('data-rpf'); if (!k) return;
  if (k.indexOf('reply:') === 0) ibUi().reply[k.slice(6)] = String(el.value || ''); else if (k === 'msg' || k === 'contact') rpUi()[k] = String(el.value || '');
});
setTimeout(function(){ rpCheck(false); }, 0);
try {
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) rpCheck(false); });
  window.addEventListener('online', function(){ rpCheck(false); });
} catch (e) {}
