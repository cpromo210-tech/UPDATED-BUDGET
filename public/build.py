#!/usr/bin/env python3
"""Turns the private tracker (index.html) into the public Getby app.

Usage: python3 public/build.py <private index.html> <output index.html>

Every step asserts that it matched. If the tracker changes shape, this fails loudly
instead of shipping a half-converted file. The last step is a privacy check: the
build stops if any personal word or private storage key is still in the output.
"""
import json, os, re, sys

here = os.path.dirname(os.path.abspath(__file__))
src_path, out_path = sys.argv[1], sys.argv[2]
s = open(src_path, encoding='utf-8').read()
VERSION = 'Getby B21'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, 'expected %d of %r, found %d' % (count, old[:70], n)
    s = s.replace(old, new)


def resub(pat, new, count=1, flags=re.S):
    global s
    s, n = re.subn(pat, lambda m: new, s, flags=flags)
    assert n == count, 'expected %d of /%s/, found %d' % (count, pat[:70], n)


def cut(start, end, new=''):
    """Removes from the start marker through the end marker, both included."""
    global s
    assert s.count(start) == 1, 'start marker %r x%d' % (start[:60], s.count(start))
    a = s.index(start)
    b = s.index(end, a)
    s = s[:a] + new + s[b + len(end):]


# ---- 1. names, storage keys, version ----
rep('<title>NIW Money Tracker</title>', '<title>Getby</title>')
rep('<meta name="apple-mobile-web-app-title" content="Money">', '<meta name="apple-mobile-web-app-title" content="Getby">\n<link rel="manifest" href="/manifest.webmanifest">')
rep("'niw_tracker_autosave_v1'", "'getby_data_v1'")
rep("'niw_tracker_prefs_v1'", "'getby_prefs_v1'")
rep("'niw_tracker_history_v1'", "'getby_history_v1'")
resub(r"var DATA_VERSION = '[^']*';", "var DATA_VERSION = '%s';" % VERSION)
rep('@niw-money-tracker', '@getby')
rep('-//NIW//Money Tracker//EN', '-//Getby//Getby//EN')
s = s.replace('"NIW Sans"', '"Getby Sans"').replace('"NIW Hanken"', '"Getby Hanken"').replace('"NIW Instrument"', '"Getby Instrument"')

# ---- 2. the plan starts the month the person starts, not July 2026 ----
resub(r"var START_YEAR = 2026, START_MONTH = 6;[^\n]*",
      "var START_YEAR = new Date().getFullYear(), START_MONTH = new Date().getMonth(); /* set from the saved plan in normalize() */")

# ---- 3. a blank plan instead of the owner's numbers ----
blank = {
    "junEnd": 0, "months": [{"income": [], "bills": []}], "discretionary": [0], "monthOverrides": [None],
    "closedMonths": [False], "hiddenTabs": [False], "currentMonthIdx": 0, "openMonth": -1, "phase": 0, "efTarget": 0,
    "lifeActive": False, "lifeMonthLabel": "",
    "life": {"checking": 0, "savings": 0, "investments": 0, "income": [], "bills": [], "disc": 0, "history": [], "efGoal": 0},
    "due": {}, "seedDue": 2, "debts": [], "debtv": 3, "goals": [], "assets": [], "holds": [], "growv": 1, "acctv": 1,
    "extra": 0, "nwHist": [], "spend": [{}], "setupDone": False, "level": 0,
}
resub(r"var RAW_DEFAULTS = \{.*?\};\n", "var RAW_DEFAULTS = %s;\n" % json.dumps(blank, separators=(',', ':')))

# ---- 4. remove the owner's seeds and one-time fixes ----
cut("/* Nate's two real debts", "];\n", "var SEED_DEBTS = [];\n")
cut("/* Nate's own dates", "function fixDue(src){", "function seedDates(o){ o.due = {}; }\nfunction fixDue(src){")
resub(r"\n  else if \(src\.seedDue === 1 && o\.due\['\+mariah'\][^\n]*", "")
cut("  /* One time (Dec 2 2026):", "  o.fix11 = 1;\n")
cut("  /* One time (V36): three dates", "  o.fix13 = 1;\n")
cut("  /* One time (V37): Subs+Apple", "  o.fix14 = 1;\n")
rep("{ id: 'fid', n: 'HYS', g: 'save', k: 'c', apr: 3.85, note: 'High-yield savings. Earns interest, not for spending.' }",
    "{ id: 'fid', n: 'HYS', g: 'save', k: 'c', note: 'High-yield savings. Earns interest, not for spending.' }")
rep("'fidelity cash': 'fid', 'fidelity cash management': 'fid', ", "")
rep("if (!src.growv){ for (var gf = 0; gf < o.assets.length; gf++) if (o.assets[gf].id === 'fid' && !o.assets[gf].apr) o.assets[gf].apr = 3.85; }", "")
rep("Typing a new balance into Bank savings, HYS, Roth IRA cash", "Typing a new balance into a savings or investing account")
rep("HYS is set to 3.85%; change it when the rate changes. ", "Type the rate your bank shows. ")
s = s.replace('Roth IRA', 'Investing').replace('your Investing', 'your investing')
resub(r"    /\* One time: move to the Command Center look[^\n]*\n[^\n]*\n[^\n]*\n[^\n]*\n",
      "    if (!pr){ prefs.style = 'o'; prefs.theme = 'black'; }\n")
rep("Card and buy-now-pay-later plans belong in your bills, not here.", "")
s = s.replace('Command Center', 'Glass')
resub(r"/\* The eight Glass colors[^\n]*\*/", "")
resub(r"/\* Glass look: glass panels[^\n]*\*/", "")

# ---- 5. normalize keeps the public fields; foreign codes are refused ----
rep("function normalize(src){\n  var o = {}, k;\n",
    "function normalize(src){\n  var o = {}, k;\n"
    "  if (src && src.sy != null && isFinite(+src.sy) && isFinite(+src.sm)){ START_YEAR = Math.round(+src.sy); START_MONTH = Math.min(11, Math.max(0, Math.round(+src.sm))); }\n")
rep("  o.__v = DATA_VERSION;\n  return o;\n",
    "  o.sy = START_YEAR; o.sm = START_MONTH; o.setupDone = !!src.setupDone; o.level = clampInt(src.level, 0, 2, 0); o.tipOff = !!src.tipOff; o.goal = gsGoalClean(src.goal);\n"
    "  o.tourOff = src.tour1 ? !!src.tourOff : true; o.tour1 = 1;\n"
    "  o.hsOff = !!src.hsOff;\n"
    "  o.bkAt = dnOfIso(src.bkAt) != null ? String(src.bkAt) : ''; o.bkLater = dnOfIso(src.bkLater) != null ? String(src.bkLater) : ''; o.startAt = dnOfIso(src.startAt) != null ? String(src.startAt) : ''; o.akNo = clampInt(src.akNo, 0, 9, 0); o.akNoAt = dnOfIso(src.akNoAt) != null ? String(src.akNoAt) : '';\n"
    "  o.once = [];\n"
    "  if (Array.isArray(src.once)) for (var oi = 0; oi < src.once.length && oi < 200; oi++){ var ox = src.once[oi]; if (ox && typeof ox === 'object' && dnOfIso(ox.on) != null) o.once.push({ n: String(ox.n == null ? '' : ox.n).slice(0, 40), a: Math.abs(num(ox.a)), on: String(ox.on) }); }\n"
    "  o.autoM = Array.isArray(src.autoM) ? src.autoM.map(Boolean) : [];\n"
    "  o.autoSig = Array.isArray(src.autoSig) ? src.autoSig.map(function(v){ return typeof v === 'string' ? v : ''; }) : [];\n"
    "  o.__v = DATA_VERSION;\n  return o;\n")
rep("  return normalize(o);\n}\n\n/* ---------- math ---------- */",
    "  if (o.sy == null) throw new Error('That code is from a different app.');\n  return normalize(o);\n}\n\n/* ---------- math ---------- */")

# ---- 6. usual month fills every month ahead (public versions live in setup.js) ----
cut("/* Added years follow the Life month by themselves.", "  S.lifeSig = now;\n}\n")
rep("function save(){\n  syncLife();", "function save(){\n  ensureHorizon();\n  syncLife();")
rep("var S = load();\nsyncLife();", "var S = load();\nensureHorizon();\nsyncLife();")
rep("function syncFrom(){ return BASE_COUNT; }\nfunction maxMonths(){ return BASE_COUNT + 36; }\n", "")
cut("function planAheadHTML(){", "msgHTML('addyear') + '</div>';\n}\n")
cut("function lifeMonth(i){", "bills: cp(S.life.bills, true) };\n}\n")

# ---- 7. logging eats the everyday budget and the income guess; the everyday line never counts against safe to spend ----
rep("a: cents(amt), done: true }); ui.quick = ''; ui.cat = ''; ui.kp = false;",
    "a: cents(amt), done: true }); pubEat(c, 'income', amt); ui.quick = ''; ui.cat = ''; ui.kp = false;")
rep("S.discretionary[c] = cents(num(S.discretionary[c]) + amt); ui.quick = ''; ui.kp = false;",
    "S.discretionary[c] = cents(num(S.discretionary[c]) + amt); pubEat(c, 'bills', amt); ui.quick = ''; ui.kp = false;")
rep("      if (arr[i].done || billOn(arr[i], cur) != null) continue;\n      var r = S.due[ruleKey(arr[i].n, false)];",
    "      if (arr[i].done || billOn(arr[i], cur) != null || pubLoose(arr[i])) continue;\n      var r = S.due[ruleKey(arr[i].n, false)];")

# ---- 8. levels: Debt tab for Stay afloat, Wealth above it; level page in Settings ----
rep("{ id: 'grow', label: 'Wealth' }", "{ id: 'grow', label: S.level === 0 ? 'Debt' : 'Wealth' }")
rep("if (ui.tab === 'grow') return growHTML();", "if (ui.tab === 'grow') return S.level === 0 ? debtTabHTML() : growHTML();")
rep("  h += '<div class=\"sec\"><span class=\"lbl\">My debt</span></div>';\n  if (S.debts.length){",
    "  return h + debtSecHTML();\n}\nfunction debtSecHTML(){\n  var h = '<div class=\"sec\"><span class=\"lbl\">My debt</span></div>' + dtiHTML(), k, x, f, del;\n  if (S.debts.length){")
rep("  if (ui.more === 'plan') return planSetHTML();\n", "  if (ui.more === 'plan') return planSetHTML();\n  if (ui.more === 'level') return levelHTML();\n")
rep("    ['plan', 'Plan settings', 'Starting balance, years shown, start over']\n",
    "    ['level', 'My level', LEVELS[S.level][0]],\n    ['plan', 'Plan settings', 'Starting balance, years shown, start over']\n")
rep("  var h = '<div class=\"yhead\"><span class=\"yy\">Settings</span></div><div class=\"pn menu\">';",
    "  if (akOn()) items.unshift(['acct', 'Account', akNote()]);\n  var h = '<div class=\"yhead\"><span class=\"yy\">Settings</span></div><div class=\"pn menu\">';")
rep("  return v;\n}\nfunction refresh(){", "  dtiVals(v);\n  return v;\n}\nfunction refresh(){")
rep("  disarm();\n  if (act === 'tab'){", "  disarm();\n  if (pubAct(act, key)) return;\n  if (act === 'tab'){")
rep("  return h + soFarHTML(c, true) + roadHTML();", "  return tipHTML() + h + soFarHTML(c, true) + roadHTML();")

rep("    S = clone(DEFAULTS);\n    ui.msg = { where: 'reset'", "    pubReset();\n    S = clone(DEFAULTS);\n    ui.msg = { where: 'reset'")

# ---- 9. first-run screens take over until the questions are answered ----
rep("  var app = document.getElementById('app');\n  if (!app) return;\n  app.innerHTML = buildHTML();",
    "  var app = document.getElementById('app');\n  if (!app) return;\n  if (rpTake(app)) return;\n  if (akTake(app)) return;\n  if (pubSetup(app)) return;\n  app.innerHTML = buildHTML();")
rep("  app.innerHTML = buildHTML();\n  ui.anim = false;", "  app.innerHTML = buildHTML() + tourHTML();\n  ui.anim = false;")
rep("  refresh();\n  afterRender();\n}", "  refresh();\n  afterRender();\n  tourMark();\n}")
rep("Paste it into your chat with Claude. It shows exactly what the app sees, so the problem can be found and fixed.",
    "Send it to the person who shared Getby with you. They can load it in a test copy, see exactly what you see, and fix the problem.")
rep("    ['plan', 'Plan settings', 'Starting balance, years shown, start over']\n",
    "    ['plan', 'Plan settings', 'Starting balance, years shown, start over'],\n    ['tour', 'Show the tour again', 'A quick look at each tab']\n")

# ---- 10. wording ----
rep("Throws away what is on this phone and reloads the numbers built into the app.",
    "Clears this phone and asks the starting questions again. Copy a backup code first if you want to keep your numbers.")
rep("twoTap('reset', 'Reset to built-in numbers', 'ghost')", "twoTap('reset', 'Start over', 'ghost')")
rep("return 'Reset to the built-in numbers';", "return 'Started over';")
rep("text: 'Reset to the built-in numbers.'", "text: 'Started over.'")
rep("return p[0] === 'd' ? meta(+p[1]).name : 'Life'; }", "return p[0] === 'd' ? meta(+p[1]).name : 'my usual month'; }")
rep("'Logged spending for Life' : 'Life ' + p[1]", "'Logged spending for my usual month' : 'Usual month ' + p[1]")
rep("'Renamed a Life line' : (l.n || 'Line') + ' amount (Life)'", "'Renamed a usual month line' : (l.n || 'Line') + ' amount (usual month)'")
rep("' from Life'; }", "' from my usual month'; }")
rep('like gas and hair,', 'like gas and food,')
rep("record('Added a new Life ' + ", "record('Added a new usual month ' + ")

# ---- 10b. every save is also copied to IndexedDB, a sturdier store on phones ----
rep("  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); saveOk = true; }\n  catch (e) { saveOk = false; }\n}\n",
    "  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(S)); saveOk = true; }\n  catch (e) { saveOk = false; }\n  pubMirror();\n}\n")

# ---- 11. add the public-only styles and code ----
css = open(os.path.join(here, 'setup.css'), encoding='utf-8').read()
js = open(os.path.join(here, 'setup.js'), encoding='utf-8').read()
assert s.count('</style>\n</head>') == 1
s = s.replace('</style>\n</head>', css + '</style>\n</head>')
assert s.count('\nboot();\n') == 1
s = s.replace('\nboot();\n', js + '\nboot();\n')
# accounts (optional Google sign-in); signed out it makes no network calls
s = s.replace('</style>\n</head>', open(os.path.join(here, 'accounts.css'), encoding='utf-8').read() + open(os.path.join(here, 'report.css'), encoding='utf-8').read() + '</style>\n</head>')
s = s.replace('\nboot();\n', open(os.path.join(here, 'accounts.js'), encoding='utf-8').read() + open(os.path.join(here, 'report.js'), encoding='utf-8').read() + '\nboot();\n')

rep("  module.exports = {\n", "  module.exports = {\n    pubRestore: pubRestore, akGet: akGet, akSet: akSet, akUi: akUi, akCred: akCred, akPush: akPush, akOpen: akOpen, akOthers: akOthers, rpStore: rpStore, rpUi: rpUi, rpErrs: rpErrs, render: render, akPageHTML: akPageHTML, akCardHTML: akCardHTML, gsHTML: gsHTML, gsBuild: gsBuild, gsFinish: gsFinish, gsLoad: gsLoad, gsBlank: gsBlank, pubClick: pubClick, pubInput: pubInput, lifeMonth: lifeMonth, syncLife: syncLife, ensureHorizon: ensureHorizon, occIn: occIn, tabsAvailable: tabsAvailable, tourMark: tourMark, TOUR: TOUR, LEVELS: LEVELS, EVERY: EVERY, GUESS: GUESS, PREFS_KEY: PREFS_KEY, dtiInfo: dtiInfo, maxMonths: maxMonths, render: render, tourHTML: tourHTML,\n")

# ---- 12. privacy check: nothing personal, no private storage key ----
body = re.sub(r'base64,[A-Za-z0-9+/=]+', 'base64,X', s)
deny = ['niw', 'nate', 'mariah', 'woodard', 'fidelity', 'cpromo', 'admt', 'command center', 'plasma', 'jewelry', 'child support',
        'student loan', 'kikoff', 'collection', 'gas and hair', 'overdfat', 'brake', 'gma', '35462', '21800', '10,400', 'parents', 'his ']
low = body.lower()
bad = []
for w in deny:
    for m in re.finditer(r'(?<![a-z])' + re.escape(w), low):
        bad.append((w, body[max(0, m.start() - 50):m.end() + 50].replace('\n', ' ')))
if bad:
    for w, ctx in bad[:40]:
        print('PRIVACY: %-16s ...%s...' % (w, ctx))
    sys.exit('privacy check failed: %d hits' % len(bad))
for fn in re.findall(r'window\.(confirm|alert|prompt)\(', body):
    sys.exit('dialog call found: ' + fn)
assert 'http://' not in body.replace('http://www.w3.org', '') and 'https://' not in body.replace('https://getbymoney.com/', '').replace('https://accounts.google.com/gsi/client', ''), 'network address found'

open(out_path, 'w', encoding='utf-8').write(s)
print('built %s: %d bytes, version %s' % (out_path, len(s.encode('utf-8')), VERSION))
