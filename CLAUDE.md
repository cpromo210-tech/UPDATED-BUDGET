# Money tracker: rules for any AI working here

Start with HANDOFF.md: what is live, what is waiting, and how a merge to `main` publishes both apps (the tracker right away, Getby within 10 minutes).

Before any UI work, load the `frontend-design` skill (also `impeccable`, `ui-ux-pro-max`, `emil-design-eng` when available) and read DESIGN.md if it exists.

## Never break these
1. One self-contained `index.html`. No build step, no network requests, fonts embedded. Works offline.
2. The owner's data lives on his phone in localStorage. Keys never change: `niw_tracker_autosave_v1` (data), `niw_tracker_prefs_v1` (looks), `niw_tracker_history_v1` (activity).
3. `load()` accepts any older save and migrates it through `normalize()`. Never discard a save.
4. Any change to saved numbers is a new one-time migration in `normalize()`, guarded by a flag (`fix15` is the latest, V41; V42 added no flag: `splitAll()` is a standing rule run on every save and at boot, like `syncLife()`; looks moved once with `ccv`, then to Black glass with `ogv`, both in prefs). Bump `DATA_VERSION`.
5. No `window.confirm`, `alert` or `prompt`. iOS home-screen apps block them. Use the in-page two-tap confirm (`twoTap`).
6. Balance math: month total = previous total + income - bills - spending. Sealed months use `monthOverrides`.
7. Test before every push: `node tests/app.test.js`, the Getby tests (`public/test.js` on a fresh build), checks against the owner's backup code when he gives one (never commit it), plus Playwright screenshots of every tab at 390px wide. Never push with a failing test.
8. Show the owner previews before shipping any design change.
9. Each ship: keep the previous index.html and hand over a before and an after restore code.

## Wording
Plain words. Never call the top number "net worth" and never subtract debt from it. Debts sit at the bottom, labeled as his debt. Card and buy-now-pay-later balances are bills, not debts.

## Public copy (Getby)
`public/build.py` turns this `index.html` into the public app in the BUDGET-APP repo. It strips every personal number and name, swaps the storage keys to `getby_*`, and adds the first-run questions. Both sites share one web address, so the public file must never contain `niw_tracker`. Change the look here first, then rebuild the public copy. Never hand-edit the public file.
