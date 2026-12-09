/* Getby accounts PREVIEW. Only in the preview build (build.py --accounts-preview).
   Nothing here talks to the internet. Apple and Google sign-in are stand-ins. */
var AC_MOMENTS = [
  ['7 days or 10 logs', 'Keep this plan safe.', 'Sign in to back it up and use it on any device.'],
  ['Opens Backup', 'Tired of copying codes?', 'Sign in and it backs up by itself.'],
  ['New month', 'Your first month is done.', 'Sign in so it is never lost.'],
  ['Second phone', 'Already using Getby on another phone?', 'Sign in to bring it here.']
];
function acState(){ if (!ui.ac) ui.ac = { step: 0, moment: 0, no: 0, via: 'apple', name: 'Alex', signed: false, moved: false, moving: 0, hide: false }; return ui.ac; }
function acWho(a){ return a.via === 'google' ? 'Google' : 'Apple'; }
function acBtns(from){
  return '<button class="acb ap" data-act="acct" data-key="via:apple:' + from + '">Sign in with Apple</button>' +
    '<button class="acb gg" data-act="acct" data-key="via:google:' + from + '">Sign in with Google</button>';
}
function acCounts(){
  var c = S.currentMonthIdx, m = S.months[c] || { bills: [] }, n = 0, seen = {};
  for (var i = 0; i < m.bills.length; i++){ var k = String(m.bills[i].n).trim().toLowerCase(); if (k && !seen[k] && k !== EVERY.toLowerCase()){ seen[k] = 1; n++; } }
  return { bills: n, months: S.months.length - c, bal: liveBalance(S, calc(S)) };
}
/* The soft card on Home. Never blocks, always has Not now. */
var acTip0 = tipHTML;
tipHTML = function(){
  var a = acState(), mo = AC_MOMENTS[a.moment], h = '';
  if (!a.signed && !a.hide){
    h += '<div class="pn card acc"><div class="acm" aria-hidden="true"></div><h3>' + mo[1] + '</h3><p>' + mo[2] + '</p>' + acBtns('card') +
      '<button class="acn" data-act="acct" data-key="no">Not now</button></div>';
  }
  return acTip0() + h + acPanelHTML();
};
/* Preview controls, so the wording can be tested. Not part of the real app. */
function acPanelHTML(){
  var a = acState(), h = '<div class="acp"><b>Preview only</b><span>Sign-in cards and screens. Nothing connects to the internet.</span><div class="acpc">';
  for (var i = 0; i < AC_MOMENTS.length; i++) h += '<button class="' + (a.moment === i && !a.hide && !a.signed ? 'on' : '') + '" data-act="acct" data-key="moment:' + i + '">' + AC_MOMENTS[i][0] + '</button>';
  h += '</div>';
  if (a.no) h += '<span>Not now tapped ' + a.no + (a.no === 1 ? ' time. One more and Getby waits a month to ask again.' : ' times. Getby would wait a month before asking again.') + '</span>';
  if (a.signed){
    h += '<span>Signed in as ' + esc(a.name || 'you') + ' with ' + acWho(a) + '. ' + (a.moved ? 'Backed up just now.' : 'Numbers still only on this phone.') + '</span>' +
      '<div class="acpc"><button data-act="acct" data-key="out">Sign out</button></div>' +
      (ui.armed === 'acdel' ? '<p class="acq">Delete your account and the copy stored in it? Your numbers stay on this phone.</p>' + twoTap('acdel') : twoTap('acdel', 'Delete my account and data', 'ghost'));
  }
  return h + '<div class="acpc"><button data-act="acct" data-key="top">Start at screen 1</button><button data-act="acct" data-key="reset">Reset preview</button></div></div>';
}
/* The five screens, one thing per screen. */
function acScreen(){
  var a = acState(), st = a.step, h = '<div class="gs acs">' + gsDots(st, 5);
  if (st === 1){
    return h + '<div style="margin-top:34px">' + gsOrb(64) + '</div><h1 class="ctr" style="margin-top:30px">Keep your numbers on every device</h1>' +
      '<ul class="acl"><li>Backs up by itself</li><li>Works on your phone and computer</li><li>Delete it any time</li></ul>' +
      '<p class="xs ctr" style="margin-top:16px">Getby stays free. You never need an account to use it.</p><div class="sp"></div>' +
      acBtns('top') + '<button class="lk" data-act="acct" data-key="close">Not now</button></div>';
  }
  if (st === 2){
    return h + '<div class="acsheet"><b>' + acWho(a) + ' opens its own sign-in here</b><p>' + (a.via === 'google' ? 'You pick your Google account.' : 'You confirm with Face ID.') +
      ' Getby never sees your password.</p></div><p class="xs ctr" style="margin-top:14px">Preview: nothing connects. Tap Continue to see the next screen.</p><div class="sp"></div>' +
      '<button class="gb" data-act="acct" data-key="go:3">Continue</button><button class="gb gh" data-act="acct" data-key="go:' + (a.from === 'card' ? 'close' : '1') + '">Back</button></div>';
  }
  if (st === 3){
    return h + '<h1>What should we call you?</h1><p class="lead">' + acWho(a) + ' shared this name. Change it or skip.</p>' +
      '<input class="gin t" type="text" autocomplete="off" maxlength="40" aria-label="Your name" value="' + esc(a.name) + '" data-acf="name">' +
      '<div class="sp"></div><button class="gb" data-act="acct" data-key="go:4">Next</button><button class="lk" data-act="acct" data-key="skipname">Skip</button></div>';
  }
  if (st === 4){
    var n = acCounts(), rows = [[n.bills + (n.bills === 1 ? ' bill' : ' bills')], [n.months + (n.months === 1 ? ' month planned' : ' months planned')], ['Balance ' + money(n.bal)]];
    h += '<h1>Bring the numbers from this phone?</h1><p class="lead">They go into your account. They stay on this phone too.</p><div class="gpn acmv">';
    for (var i = 0; i < rows.length; i++) h += '<div class="br' + (a.moving > i ? ' done' : '') + '"><span><b>' + rows[i][0] + '</b></span><em aria-hidden="true">' + (a.moving > i ? '&#10003;' : '') + '</em></div>';
    h += '</div>';
    if (a.moving) return h + '<p class="xs" style="margin-top:14px" role="status">Saved as it goes. If the signal drops, nothing is lost.</p><div class="sp"></div></div>';
    return h + '<div class="sp"></div><button class="gb" data-act="acct" data-key="move">Yes, bring them</button><button class="gb gh" data-act="acct" data-key="keep">Not now</button></div>';
  }
  return h + '<div style="margin-top:44px">' + gsOrb(110, true) + '</div><h1 class="ctr" style="margin-top:36px">You are signed in' + (a.name ? ', ' + esc(a.name) : '') + '</h1>' +
    '<p class="lead ctr">' + (a.moved ? 'Your plan backs up by itself. Last backup: just now.' : 'Your numbers stay on this phone. Bring them over any time in Settings.') + '</p>' +
    '<div class="sp"></div><button class="gb" data-act="acct" data-key="close">Back to my money</button></div>';
}
function acTake(app){
  var a = acState(), de = document.documentElement;
  if (!a.step || !S.setupDone) return false;
  if (de && de.setAttribute) de.setAttribute('data-setup', '1');
  app.innerHTML = acScreen();
  var kpEl = document.getElementById('kp'); if (kpEl) kpEl.innerHTML = '';
  var nv = document.getElementById('nav'); if (nv) nv.innerHTML = '';
  return true;
}
function acGo(st){ var a = acState(); a.step = st; if (window.scrollTo) window.scrollTo(0, 0); }
function acMove(){
  var a = acState(), fast = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  a.moving = 1; render();
  var tick = function(){
    if (a.step !== 4) return;
    a.moving++;
    if (a.moving > 3){ a.moved = true; a.signed = true; a.moving = 0; acGo(5); }
    render();
    if (a.moving) setTimeout(tick, fast ? 60 : 380);
  };
  setTimeout(tick, fast ? 60 : 380);
}
var acAct0 = pubAct;
pubAct = function(act, key){
  if (act === 'go' && key === 'acdel'){ var d = acState(); d.signed = false; d.moved = false; d.hide = false; render(); return true; }
  if (act !== 'acct') return acAct0(act, key);
  var a = acState(), p = String(key).split(':');
  if (p[0] === 'via'){ a.via = p[1] === 'google' ? 'google' : 'apple'; a.from = p[2]; a.name = a.name || 'Alex'; acGo(2); }
  else if (p[0] === 'go'){ if (p[1] === 'close') a.step = 0; else acGo(+p[1]); }
  else if (p[0] === 'skipname'){ a.name = ''; acGo(4); }
  else if (p[0] === 'move'){ acMove(); return true; }
  else if (p[0] === 'keep'){ a.signed = true; a.moved = false; acGo(5); }
  else if (p[0] === 'close'){ a.step = 0; a.hide = a.signed || a.hide; if (window.scrollTo) window.scrollTo(0, 0); }
  else if (p[0] === 'no'){ a.no++; a.hide = true; }
  else if (p[0] === 'moment'){ a.moment = Math.max(0, Math.min(3, +p[1] || 0)); a.hide = false; a.signed = false; a.moved = false; }
  else if (p[0] === 'top'){ a.from = 'top'; acGo(1); }
  else if (p[0] === 'out'){ a.signed = false; a.moved = false; a.hide = false; }
  else if (p[0] === 'reset'){ ui.ac = null; }
  render();
  return true;
};
document.body.addEventListener('input', function(e){
  var el = e.target;
  if (el && el.getAttribute && el.getAttribute('data-acf') === 'name') acState().name = String(el.value || '').slice(0, 40);
});
