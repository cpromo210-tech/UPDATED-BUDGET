# Getby roadmap: accounts, sign-in, Cloudflare, App Store

The owner's plans for what comes next. Nothing here is live unless HANDOFF.md says so.
This repo is public. Keep personal names and numbers out of every file.

## Order
1. Ship Getby B14 (branch `getby-b14`): a reaction to every answer, one goal, safe to spend while answering.
2. Visitor counter (privacy-friendly, such as GoatCounter). The owner makes the account; then add the site code.
3. Custom domain on Cloudflare, with the "Moving to our new home" card first.
4. Privacy page in plain words.
5. Sign in with Apple and Google, with backup and sync.
6. Maybe: the App Store.

Ask the owner before any step that costs money, creates an account or touches DNS. Check current prices on the provider's own site; never guess.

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
