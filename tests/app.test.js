// Safety tests for the tracker. Run: node tests/app.test.js
// Uses only the numbers built into index.html. Never put a real backup code in this repo.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const src = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(x => x[1]).join('\n').replace(/\nboot\(\);\n/, '\n');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const mk = () => ({ style: { setProperty() {} }, classList: { contains: () => false, toggle() {}, add() {}, remove() {} }, addEventListener() {}, getAttribute: () => null, setAttribute() {}, removeAttribute() {}, textContent: '', innerHTML: '', value: '', className: '', dataset: {} });
function fresh(seed) {
  const store = Object.assign({}, seed || {});
  global.window = { addEventListener() {}, matchMedia: () => ({ matches: false }), devicePixelRatio: 1, innerWidth: 390, innerHeight: 844, scrollTo() {}, requestAnimationFrame() {} };
  global.document = { getElementById: () => mk(), querySelectorAll: () => [], querySelector: () => null, addEventListener() {}, body: mk(), documentElement: mk(), hidden: false, activeElement: null };
  global.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  global.btoa = s => Buffer.from(s, 'binary').toString('base64'); global.atob = s => Buffer.from(s, 'base64').toString('binary');
  const mod = { exports: {} }; new Function('module', src)(mod); const A = mod.exports;
  A.store = store; A.ui.now = '2026-12-09T12:00:00'; A.splitAll && A.splitAll();
  return A;
}

// ---- rules from CLAUDE.md ----
const body = html.replace(/base64,[A-Za-z0-9+/=]+/g, 'base64,X');
ok(/'niw_tracker_autosave_v1'/.test(html) && /'niw_tracker_prefs_v1'/.test(html) && /'niw_tracker_history_v1'/.test(html), 'storage keys never change');
ok(!/window\.(confirm|alert|prompt)\(/.test(body), 'no confirm, alert or prompt');
ok(!/https?:\/\/(?!www\.w3\.org)/.test(body) && !/fetch\(|XMLHttpRequest|sendBeacon|WebSocket/.test(body), 'no network calls, works offline');
ok(!/net worth/i.test(body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/netWorth/g, '')), 'never says net worth on screen');

// ---- loads and migrates ----
let A = fresh(), S = A.getS();
ok(S && S.months && S.months.length > 0 && S.__v === A.DATA_VERSION, 'fresh phone loads the built-in plan, version ' + A.DATA_VERSION);
let threw = null; try { A.normalize({}); A.normalize({ months: [{}], due: { x: { t: 'p' } } }); } catch (e) { threw = e.message; }
ok(!threw, 'an old or half-empty save still loads ' + (threw || ''));
const old = JSON.parse(JSON.stringify(S)); delete old.__v; delete old.autoSig;
const B = fresh({ niw_tracker_autosave_v1: JSON.stringify(old) });
ok(B.getS().months.length === S.months.length, 'an older save is migrated, not discarded');

// ---- balance math: month total = previous total + income - bills - spending ----
const rows = A.calc(S); let bad = [];
/* The current month ends from the live balance, so the rule is checked from next month on. */
for (let i = S.currentMonthIdx + 1; i < rows.length; i++) {
  const r = rows[i];
  if (i > 0 && Math.abs(r.start - rows[i - 1].total) > 0.011) bad.push(i + ' start');
  if (!r.locked && Math.abs(r.total - (r.start + r.inc - r.out - r.disc)) > 0.011) bad.push(i + ' total');
}
ok(!bad.length, 'every month ahead: start = last month end, end = start + in - out - spending ' + bad.slice(0, 4).join(', '));

// ---- backup code round trip ----
const back = A.decodeCode(A.exportCode(S));
ok(JSON.stringify(A.calc(A.normalize(back)).map(r => Math.round(r.total))) === JSON.stringify(rows.map(r => Math.round(r.total))), 'backup code brings back the same month totals');

// ---- split bills equal their parts in every month ahead ----
{ const C = fresh(), T = C.getS(), c = T.currentMonthIdx;
  let name = null; for (let i = c; i < T.months.length && !name; i++) for (const b of T.months[i].bills) if (!b.done && b.n && C.ruleKey(b.n, false)) { name = b.n; break; }
  const key = C.ruleKey(name, false);
  T.due[key] = { t: 'p', parts: [3, 10, 17, 24, 28].map((d, k) => ({ n: 'Part ' + (k + 1), a: 50, o: false, d, on: '' })), pd: {} };
  C.save(); const T2 = C.getS(); let off = [];
  for (let i = c; i < T2.months.length; i++) for (const b of T2.months[i].bills) if (C.ruleKey(b.n, false) === key && !b.done && !b.on && b.a !== 250) off.push(i + ':' + b.a);
  ok(name && !off.length, 'split "' + name + '" into 5 parts of $50: $250 in every month ahead ' + off.slice(0, 3).join(' '));
}

// ---- calendars match the real calendar ----
{ const C = fresh(), T = C.getS(), c = T.currentMonthIdx; let n = 0, wrong = [];
  for (let i = c; i < T.months.length; i++) {
    C.ui.gm = { 0: i };
    const h = C.dayGridHTML(5, 'rday', 0, {}), m = C.meta ? C.meta(i) : null; if (!m) break;
    const first = new Date(m.y, m.m, 1).getDay(), dim = new Date(m.y, m.m + 1, 0).getDate();
    const pads = (h.match(/class="pad"/g) || []).length, days = (h.match(/data-act="rday"/g) || []).length;
    n++; if (pads !== first || days !== dim) wrong.push(m.label);
  }
  ok(n > 0 && !wrong.length, n + ' month calendars start on the right weekday with the right days ' + wrong.slice(0, 3).join(', '));
}

// ---- every tab draws cleanly ----
for (const t of ['home', 'month', 'plan', 'due', 'grow', 'more']) {
  A.ui.tab = t; let h = '', e = null; try { h = A.buildHTML(); } catch (x) { e = x.message; }
  ok(!e && h.length > 200 && !/NaN|undefined/.test(h), 'tab ' + t + ' draws with no NaN or undefined ' + (e || ''));
}


// ---- backup: one tap copies the code ----
(async () => {
  const C = fresh(); const click = (act, key) => C.onClick({ target: { disabled: false, closest: () => null, getAttribute: n => n === 'data-act' ? act : n === 'data-key' ? key : null } });
  C.ui.tab = 'more'; C.ui.more = 'backup'; let h = C.buildHTML();
  ok((h.match(/data-act="copycode"/g) || []).length === 1 && !/Select all/.test(h) && !/id="exp"/.test(h), 'backup screen: one Copy button, no code box to select');
  let copied = null; const setNav = v => Object.defineProperty(globalThis, 'navigator', { value: v, configurable: true, writable: true });
  setNav({ clipboard: { writeText: t => { copied = t; return Promise.resolve(); } } });
  click('copycode'); await new Promise(r => setTimeout(r, 5)); h = C.buildHTML();
  ok(copied === C.exportCode(C.getS()) && /Copied\. Paste it somewhere safe/.test(h) && !/id="exp"/.test(h), 'one tap puts the whole code on the clipboard');
  ok(JSON.stringify(C.decodeCode(copied).months) === JSON.stringify(C.getS().months), 'the copied code restores the same numbers');
  setNav({}); click('copycode'); await new Promise(r => setTimeout(r, 5)); h = C.buildHTML();
  ok(/id="exp"/.test(h) && /Press and hold the code below/.test(h), 'if the phone blocks copying, the code box shows with plain steps');
  C.ui.more = 'help'; C.ui.codeShow = false; h = C.buildHTML();
  ok((h.match(/data-act="copycode"/g) || []).length === 1 && !/id="exp"/.test(h), 'Something looks wrong uses the same one button');

  // ---- spending: say what it was ----
  { const D = fresh(), T = D.getS(), c = T.currentMonthIdx;
    const tap = (act, key) => D.onClick({ target: { disabled: false, getAttribute: n => n === 'data-act' ? act : n === 'data-key' ? key : null } });
    const type = (f, v) => D.onInput({ target: { value: v, getAttribute: n => n === 'data-f' ? f : null } });
    const disc0 = Number(T.discretionary[c]) || 0;
    D.ui.kp = true; D.ui.kdir = 'out'; tap('cat', 'Car'); let h = D.kpHTML();
    ok(/data-key="Car">Car</.test(h) && /class="knote"/.test(h) && /What was it\? \(optional\)/.test(h), 'Car is a category, and a "What was it?" box shows once a category is picked');
    D.ui.quick = '80'; type('ui.knote', 'oil change'); tap('quick', 'spend');
    D.ui.kp = true; D.ui.quick = '40'; tap('cat', 'Car'); type('ui.knote', 'Oil Change'); tap('quick', 'spend');
    D.ui.kp = true; D.ui.quick = '50'; tap('cat', 'Other'); type('ui.knote', 'radiator service'); tap('quick', 'spend');
    D.ui.kp = true; D.ui.quick = '30'; tap('cat', 'Other'); tap('quick', 'spend');
    D.ui.kp = true; D.ui.quick = '12'; type('ui.knote', 'parking'); tap('quick', 'spend');
    const S2 = D.getS(), notes = S2.spendNote[c];
    ok(S2.spend[c].Car === 120 && notes.some(x => x.k === 'Car' && x.n === 'Oil change' && x.a === 120), 'two oil changes add up under one name: Car, Oil change $120');
    ok(S2.spend[c].Other === 92 && notes.some(x => x.k === 'Other' && x.n === 'Parking' && x.a === 12), 'a note with no category goes to Other under its name');
    ok(Math.abs((Number(S2.discretionary[c]) || 0) - disc0 - 212) < 0.01, 'every amount still counts once in spending: $212');
    D.ui.kp = false; h = D.spendRingHTML(c);
    ok(/<span>Oil change<\/span><b>\$120/.test(h) && /<span>Radiator service<\/span><b>\$50/.test(h) && /<span>Not named<\/span><b>\$30/.test(h), 'Where it went lists each named piece, and what was not named');
    const back = D.normalize(D.decodeCode(D.exportCode(S2)));
    ok(JSON.stringify(back.spendNote[c]) === JSON.stringify(notes), 'notes ride along in the backup code');
    ok(D.normalize({ spendNote: [[{ k: 'Nope', n: '  x  ', a: -5 }, { n: '', a: 3 }, 'bad']] }).spendNote[0].length === 1, 'bad notes are cleaned up, never crash');
  }
  console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASS'); process.exit(fails ? 1 : 0);
})();
