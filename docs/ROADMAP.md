# Getby roadmap: accounts, sign-in, Cloudflare, App Store

The owner's plans for what comes next. Nothing here is live unless HANDOFF.md says so.
This repo is public. Keep personal names and numbers out of every file.

## Order
1. Done: Getby B14 (first run with reactions, a goal, safe to spend while answering).
2. The build list below, top to bottom (from the December 2026 audit).
3. Fake-user testing (section 0.3) after each build-list item.
   Before posting Getby publicly (Reddit and finance forums), sign-in (step 7) must be live as an option.
4. Visitor counter (privacy-friendly, such as GoatCounter). The owner makes the account; then add the site code.
5. Custom domain on Cloudflare, with the "Moving to our new home" card first.
6. Privacy page in plain words.
7. Sign in with Apple and Google, with backup and sync.
8. Maybe: the App Store.

Ask the owner before any step that costs money, creates an account or touches DNS. Check current prices on the provider's own site; never guess.

## Launch checklist (before posting on Reddit)
Done: build item 1 (Home Screen first, B16).

**How setup runs:** Claude Code drives the owner's browser (Claude in Chrome, `claude --chrome`) and does every step it can: filling forms, choosing settings, copying keys into Cloudflare secrets. The owner only logs in, approves, and pays. Passwords, card numbers and secret keys are never typed into chat or committed; keys go straight into Cloudflare's secret settings.

**Domain:** check availability in Cloudflare Registrar's search, in this order: getby.com (likely taken), getby.app, getbyapp.com, usegetby.com, getbymoney.com. Note: "Getsby" (getsby.com) is an existing Dutch prepaid Mastercard brand, one letter off; prefer a name that will not be confused with it in search results.

**Owner does (accounts and money):**
1. Cloudflare account (free). Buy the Getby domain through Cloudflare Registrar (at cost, about $11 a year for a .com in 2026; check the price at checkout).
2. GoatCounter account (free for non-commercial sites). It counts visits, not accounts; the account count comes from the sign-in database.
3. Google Cloud project with an OAuth client for Sign in with Google (free).
4. Apple Developer Program ($99 a year) when ready for Sign in with Apple and the App Store. Google sign-in can launch first; Apple follows.

**Claude Code builds, in this order:**
1. Build items 2, 3 and 6 (no scary first number, one story at the top, see and fix each logged entry). These are what first-time testers will trip on.
2. Move Getby to the new domain with the "Moving to our new home" card. This also separates Getby from the owner's tracker, which today share one web address (github.io) and so one storage area.
3. Report a problem (section 0.4), sent one tap to a Cloudflare Worker that emails the owner. No share menu, no copying. Works from the new domain (and could work from github.io too, since the Worker accepts the request from either address).
4. Visitor counter (GoatCounter) and a short privacy page.
5. Sign-in (section 1): Cloudflare Worker plus D1 database (free tier: 100,000 requests a day). Options, all optional, never required:
   - Sign in with Google (free).
   - Email and a password they make (passwords stored only as a slow salted hash, such as PBKDF2 or Argon2; reset by an emailed link).
   - Phone number sign-in costs money per text message, so it waits until there is a reason to pay for it.
   - Sign in with Apple once the Apple Developer account exists.
6. Make it feel like an app while it lives on the web: a web app manifest (name, icons, theme color, standalone display), a proper Home Screen icon and splash, and a quiet update check on open ("New version ready. Tap to refresh") so nobody sits on an old build.
7. Fake-user test round (section 0.3), fix what it finds, then post.

After launch, let testers pick the order of items 4, 5, 7, 8 and 12.

## Audit and research, 11 December 2026 (after B16)

**Fake-user crowd (11 people through the B16 first run, in the Node harness):** no NaN or undefined on any tab; messy money like "$1,200.50" reads right. Three of eleven open Getby to a negative Safe to spend (-$500 to -$615): bills typed without a date count as due now, and gig income's "more this month" is not counted until it arrives. Bills dated earlier this month count as unpaid because setup never asks. This confirms build item 2 (no scary first number) as the next build.

**Storage risk (checked on webkit.org, December 2026):**
- In a Safari tab, WebKit deletes everything a site saved (localStorage included) after 7 days of Safari use with no visit to the site. Home Screen web apps are exempt and keep their own storage. So "keep using it in Safari" is risky for anyone who skips a week; the Home Screen page (B16) is the right default.
- Deleting the Home Screen icon deletes that app's numbers. Clearing Safari history and website data, and a phone very low on storage, can too.
- `navigator.storage.persist()` exists in Safari 17+ and is more likely granted to Home Screen apps. Whether it covers localStorage is not stated outright.

**New build items (insert after item 2):**
- 2a. **Data safety.** Call `navigator.storage.persist()` at launch. A "Your numbers are safe" line in Backup: last backup date, installed or not. A weekly backup nudge when the last copy is over 7 days old. "Save a backup file" through the share sheet (Files, iCloud Drive). Plain warning: "Deleting the Getby icon deletes the numbers in it." In Safari tabs, say the 7-day rule plainly on the Home Screen page.
- 2b. **Overdraft early warning.** A day-by-day balance to payday that names the first day it would go below zero ("Dec 18 could go negative: Rent $700"). Bill dates already exist.
- 2c. **App manifest.** A small `manifest.webmanifest` next to index.html (name, short_name, start_url, display standalone, theme and background color, 192/512 icons plus a maskable 512) and a 180px apple-touch-icon. Do not rely on a data: URL manifest; Android Chrome may refuse it. This is the "feel like an app" step of the launch list, moved earlier.

**Ideas for after launch (let testers vote):** daily allowance ("$X a day until payday"); uneven-pay mode (plan on the lowest likely check, extra pay is a bonus to assign); calendar file export so the phone's own Calendar reminds about bills (no server needed); which paycheck covers which bills; a starter $500 cushion goal.

**Hosting and counting (developers.cloudflare.com, December 2026):**
- Cloudflare now says new static sites should start on Workers (static assets), not Pages. Static file requests are free and unlimited; code requests 100,000 a day free. D1 free tier: 5 million reads and 100,000 writes a day, 5 GB.
- Cloudflare Web Analytics is free, cookie-free, and lives in the same Cloudflare account. It can replace GoatCounter, so the owner needs one less account. Ask the owner which he prefers before setting either up.
- Domains (public RDAP lookup, 11 December 2026): getby.app and getbyapp.com are taken. usegetby.com and getbymoney.com looked free. Confirm in Cloudflare Registrar before buying.

**Shipped from this audit:** B16.1 (branch `getby-b16-1`): the iOS 26 step says "Tap the menu button in Safari (three lines or three dots)", since the owner's iPhone shows three lines.

## 0. Build list from the December 2026 audit

Getby's job: put in what you have, what you make and what you owe; see what is safe to spend; log spending; see where you land; get a short report each month. Free, no bank login, numbers stay on the phone. Beat the paid apps on clarity, not on feature count.

### 0.1 What the paid apps do, and what people hate
Checked December 2026 (prices change; re-check before quoting any):
- **YNAB** (about $15/month or $109/year, no free tier): give every dollar a job, targets for bills and savings, plan for irregular costs ("true expenses"), "age of money". Complaints: steep learning curve, repeated price rises, needs internet.
- **Monarch** (about $15/month or $100/year): cash-flow projection weeks or months ahead, recurring bills, rollover budgets, a "non-monthly" bucket for irregular bills, couples. Complaint: price.
- **Copilot** (iPhone first, paid): rollover budgets, recurring detection, month and year in review. Complaints: price rises, bank sync gaps.
- **PocketGuard**: built around one safe-to-spend number ("In My Pocket"). Free tier capped at two accounts and two categories, so it pushes upgrades.
- **Rocket Money**: free tier; main draw is finding and cancelling subscriptions.
- **EveryDollar, Goodbudget**: free manual tiers with limits (envelopes, devices, history).
- **Top complaints across all of them:** bank sync breaking or duplicating, subscription price shock, paywalled basics, ads and data sharing, long setup that people abandon, logging that feels like a chore.

**Where Getby already wins:** free with no caps, no bank login, offline, safe to spend tied to the real payday, a multi-year plan, split bills, what-if, last month report, real calendars, one-tap backup.
**What Getby must never do:** require bank linking, paywall a basic, show ads, sell or share data, require an account, nag.

### 0.2 The build list (top to bottom)
Each item: change `index.html` (shared) or `public/setup.js` (Getby-only), add tests, take 390px screenshots, show the owner, ship on "ship".

1. **Add to Home Screen, first, with coaching on keeping your numbers safe.** Confirmed on the owner's iPhone in December 2026: in iOS 26 a site added to the Home Screen opens as its own full-screen app by default ("Open as Web App" is on), and that app keeps its own saved numbers, separate from the Safari tab. Numbers typed in Safari do not show up in the Home Screen app. Older Home Screen icons (added before iOS 26, or with the switch off) open in Safari and share the Safari tab's numbers.
   - Right after Tap to start, if the page is not already running as a Home Screen app (`navigator.standalone` or `display-mode: standalone`), show one page before any numbers are typed: "Put Getby on your Home Screen first. Your numbers live in the app you use, so start there."
   - iPhone with iOS 26 or newer: tap the three dots (or Share), Add to Home Screen, leave "Open as Web App" on, tap Add, then open Getby from the new icon. It opens full screen, like a real app.
   - Older iPhone: Share, Add to Home Screen, Add. The icon opens Safari, so always open Getby the same way.
   - Android: Chrome menu, Add to Home screen, Install.
   - Show a small picture for each step. Buttons: "I'll do it now" and "Not now, keep going here".
   - Coach the safety habit in plain words: "Your numbers stay on this phone in the app you use. Copy your backup code now and then. One tap does it." If someone set up in Safari and later adds the icon, offer "Move my numbers": copy the code in Safari, open the icon, paste.
   - Before the public launch (friends and family are fine without it), accounts must exist as an option (section 1) so people who do not want to manage codes can sign in and never lose their numbers. Still never required.
2. **No scary first number.** New users type bills without dates, and undated bills count as due now, so Safe to spend opens negative ("Short $280"). In setup step 3, replace the date box with the same calendar used in Bills ("Which day is it due?") plus "Already paid this month". Undated bills stay allowed but the Home card says "2 bills have no date. Add dates" instead of only a red number.
3. **One story at the top.** The header chip says "On track" while the goal card says "Short $280". Make the chip reflect the nearest problem first: "Tight until Dec 11" when safe to spend is below zero, "On track" only when both payday and month end are fine.
4. **Spending budgets with what is left.** Let each spending category have an optional monthly amount (Fun $200). Show "Fun: $115 left of $200" on Home and in Where it went, with a thin bar. Optional rollover: unspent carries to next month. Every paid app has this; it matches how the owner uses Fun.
5. **Save up for irregular costs.** "Set aside for" pots: car upkeep $1,500 a year becomes $125 a month set aside. Set-aside money is not safe to spend. When the cost happens, log it as spending from the pot (Car, "Oil change"). This is YNAB's true expenses and Monarch's non-monthly bucket, without the jargon.
6. **See and fix each thing you logged.** Spending is stored as category totals plus notes. Add a list of this month's entries (amount, category, note, day) with edit and delete. Store entries as `S.spendLog[month] = [{a, k, n, d}]` and keep `S.spend` and `S.spendNote` as totals built from it (one-time migration; old totals become one entry each).
7. **Subscriptions list.** One screen listing every recurring bill under $50 a month (including split-bill parts), with the yearly cost of each ("Disney+ $23 a month, $276 a year") and a "Thinking of cancelling" check that adds up what you would save. Rocket Money's main draw, done by hand.
8. **Bring in a bank statement from the plus menu.** The statement reader exists but is buried in Settings. Put "Import a statement" on the plus menu, and sort imported lines into categories with notes.
9. **Less repeated on Home.** Home and the Month tab both show "December so far" and the next bill. Home keeps: balance, safe to spend, next money, next bill, goal, spending left. The Month tab keeps the details. When the goal is "Make it to every payday", fold it into the Safe to spend tile instead of a separate card.
10. **Plan shows the next months, not year tabs, at the first level.** "Stay afloat" users see a list of their next 6 months; year tabs appear from "Get ahead" up.
10b. **Report a problem** (section 0.4) before the public launch.
11. **Small fixes:** the plus button covers the bottom of cards (add bottom padding equal to its height); "Nothing dated is unpaid" becomes "No dated bills left this month"; check every screen at 320px and with large text.
12. **Year in review** each January (biggest categories, best month, how much the plan grew) and category change versus last month in the monthly report.
13. **Later, needs a server:** bill-day reminders (web push works for Home Screen web apps but needs Cloudflare), shared plans for couples (needs accounts).

### 0.3 Fake-user testing
After each item, run a crowd of fake users in Playwright (the owner may point to a GitHub skill repo for this; use it if he does). At least these people: paid weekly, every two weeks, twice a month, gig income that changes, a student with little money, a couple, someone in debt, a saver, someone who skips every optional step, someone using large text, Android Chrome at 360px. Each one goes through the first run, logs a week of spending, adds and pays bills, and changes their mind once. Check: no NaN or undefined anywhere, safe to spend matches hand math, nothing negative without a plain reason on screen, every screen fits at 320 to 430px, no network calls, every tap target at least 44px. Write what confused them into a short report before fixing.

### 0.4 When a Getby user has a problem (support and debugging)
Getby has no server, so the owner cannot see anyone's numbers. Problems must come to him, by the user's choice.
1. **"Something looks wrong?" becomes "Report a problem" in Getby.** Three short steps: what happened (one text box), which screen (picked for them), then "Send to Getby". It builds a report with the app version, phone and browser, the screen, the last few errors the app caught, and, only if they tick "Include my numbers so it can be fixed", their backup code. Plain warning before that box: "Anyone with this code can read your numbers. Only send it to Getby."
2. **Catch errors quietly.** Keep the last 20 errors (`window.onerror` and failed checks such as NaN in a total) in local storage with time and screen. Nothing leaves the phone unless the user sends a report.
3. **Send it.** Until there is a server: the phone's Share sheet (Messages, Mail, Instagram) to the owner, plus Copy. After the Cloudflare move: a small Worker endpoint that emails the report to the owner; no numbers are stored on the server.
4. **Show the version** in Settings and on the report ("Getby B15"), so a report always says which build it came from.
5. **The owner's fix flow:** paste the report into Claude Code, which loads the code into the test harness, reproduces the problem, adds a test that fails, fixes it, runs every test and ships. Home Screen web apps load the newest version when opened online, so the fix reaches everyone within minutes, with no App Store review. A bad build is rolled back with the `keep-*` branches.
6. **Keep a public "Known issues" note** on the help page, so people see a problem is known before reporting it.

## 1. Accounts and sign-in

### The framework (from a reel the owner liked)
- Lead with their need, not ours.
- One question per screen.
- Save each answer as it comes, so stopping halfway loses nothing.
- Ask for contact details last, once the value is clear.
- Show progress with dots.

### Rules
- **Never required.** Getby works fully without an account. Numbers stay on the phone.
- **Offered, not pushed.** Only after the person has seen value. Never a pop-up on first open.
- **One tap.** Sign in with Apple first, Sign in with Google second. No passwords. Use each provider's official button design.
- **Ask for the least.** A name and an email. Apple's Hide My Email is fine and never blocked.
- **Plain reasons:** "Keep your numbers on every device." "Never lose your plan if you lose your phone."
- **Easy out.** Every prompt has Not now. Two Not nows stop the asking for a month.
- **Easy leave.** Settings has "Delete my account and data", a two-tap confirm, final.

### When to ask: a soft card on Home, at the first of these moments
| Moment | Card |
| --- | --- |
| 7 days of use or 10 things logged | Keep this plan safe. Sign in to back it up and use it on any device. |
| They open Backup and restore | Tired of copying codes? Sign in and it backs up by itself. |
| A new month starts | Your first month is done. Sign in so it is never lost. |
| Getby opens on a second device | Already using Getby on another phone? Sign in to bring it here. |

Buttons: Sign in with Apple, Sign in with Google, Not now.

### The five screens (progress dots on all five)
1. **The reason.** "Keep your numbers on every device." Backs up by itself. Works on your phone and computer. Delete it any time. "Getby stays free. You never need an account to use it."
2. **The tap.** Apple or Google opens its own sheet. Getby never sees a password.
3. **One optional question.** "What should we call you?" Filled from Apple or Google. Skip.
4. **Bring the numbers.** "Bring the numbers from this phone?" Shows bills, months planned and the balance. Each part ticks off as it saves. "Saved as it goes. If the signal drops, nothing is lost." Not now keeps them on the phone only.
5. **Done.** "You are signed in. Your plan backs up by itself. Last backup: just now."

### The preview is already built
- `public/accounts.js` and `public/accounts.css` hold the cards and all five screens, with no network.
- Build it with: `python3 public/build.py index.html /tmp/preview.html --accounts-preview`
- The owner has seen it and approved the look. To make it real: keep the screens, swap the stand-ins on screen 2 for the real Apple and Google sign-in, and save to the backend below.

### How sync works
- Local first. The phone stays the source of truth. The account is a backup and a sync.
- One stored item per person: their plan (the same data as the backup code) plus a version number and a last-changed time. No change to how numbers are saved on the phone.
- Sync on open and after each change, if signed in. If two devices changed at once, keep the newer one and keep the other as a restorable copy in Activity.
- Sign out leaves the numbers on the phone. Delete account removes the stored copy for good.
- Signed-out Getby stays fully offline: no network calls at all.
- The owner's private tracker stays fully offline unless he asks otherwise.

### What it needs
- Apple Developer Program membership, for Sign in with Apple. Check the current fee first.
- A sign-in and storage service. Compare at build time: Firebase (sign-in and a database, supports Apple and Google on the web), or Cloudflare Workers with a database. The owner already runs a Cloudflare Worker for another project.
- A custom domain first (section 2), so sign-in is tied to the final address.
- A rule change: today `public/test.js` fails on any network call. Allow only the sign-in and sync calls, and only when signed in.

## 2. Cloudflare and a custom domain
- Move Getby from GitHub Pages to Cloudflare Pages on its own address. The owner buys the domain; check current prices.
- **Watch out:** saved numbers are tied to the web address. On a new domain the app opens empty. Before switching, ship a "Moving to our new home" card on the old address that copies the backup code and links to the new one, where it pastes in. Leave the old address up with that card.
- Today Getby and the tracker share one address (`github.io`), kept apart by different storage keys. A custom domain separates them for good.
- Cloudflare Workers can run sign-in, sync and the user count later.
- After the move, BUDGET-APP's rebuild workflow publishes to Cloudflare instead of GitHub Pages.

## 3. Visitor counter
- Privacy-friendly only (for example GoatCounter): no cookies, no personal data.
- The owner makes the account and gives the site code. Add it to Getby only, never the private tracker.
- This is the one allowed network call in signed-out Getby. Update the no-network test to allow exactly that address.

## 4. Privacy page
- Plain words: what is stored, where, who can see it, how to delete it.
- Before accounts: "Everything stays on your phone. We count visits without cookies."
- With accounts: what the account stores, why, and how to delete it. A lawyer checks it before launch, since this is people's money data.

## 5. App Store (maybe)
- Needs the same Apple Developer membership.
- Wrap the web app in a native shell (for example Capacitor), keep it offline-first, and check Apple's current review rules for web-wrapped apps before building.
- Sign in with Apple is required on iOS if any other sign-in is offered there.

## Done already (for context)
- First-run questions: one per screen, saved as they go.
- The backup code is the same data an account would store, so accounts need no change to saved numbers.
- "Something looks wrong?" shares the code by choice, with a plain warning.
