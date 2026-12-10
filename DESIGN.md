# Design

Default look: **Black glass** (`data-style="o"`, V26). Black screen, a soft blurred glow behind the live balance, frosted panels with 26px corners, pill buttons, floating pill tab bar. Nine colors: Black plus the eight Command Center colors. The glow colors per theme live in `ORBS`. Older looks (Command Center, Obsidian, Aurora, Champagne) stay selectable.

"I spent" keypad (V26): plus button above the tab bar opens a full-screen keypad (`kpHTML`). Background is the theme color, or black on the Black theme. It reuses the `quick` action, so the math never changed.

## Colors (from the ADMT Command Center)
Noir gold (default), Platinum, Oxidized, Blue, Bordeaux, Aubergine, Teal glass, Coral glass. Tokens live in `THEMES` in index.html: `acc` accent, `bg`, `p`/`p2` panel tints, `txt`, `mu` muted, optional `back` backdrop.
Green (`--in`) and red (`--out`) mean money in and money out only. Late is `--late`.

## Type
Geist (embedded as "NIW Sans"). Card titles 13px/600 muted. Row names 16px/600. Big numbers tabular.

## Layout
- Tabs (V31): Home, the current month (short name, like Dec), Plan, Bills, Wealth, Settings.
- Home is a snapshot: big live balance with the on track pill, two tiles (safe to spend, next money in), next bill, month so far, road to the last planned month. No inputs on Home.
- Month tab holds the working view: tiles, next due and safe to spend, payday countdown, rest of month line, next 3 bills, month so far, Where it went (spending ring by category), then the month lines to edit by hand.
- Logging is only the plus button keypad. The old Log spending card is gone.
- Plan: years plus Usual. Usual is the usual month. Added years follow it unless a month was changed by hand. Life (the bigger income plan) only shows when Life is active.
- Settings is a short list of sub pages. Colors live under Appearance.
- Plan keeps every year month by month, plus Life. Due keeps list, calendar, set dates. Nothing gets removed without the owner asking.
- Panels: `--glass` fill, `--line` border, 10px radius in the Command Center look. Tap targets 44px or more.

## Sources of ideas
Monarch (widget dashboard), Rocket Money (payday countdown, bill calendar), Copilot Money (month line, calm numbers).


Added years (V27, V28): Plan settings can add 2029 to 2031. Those months are filled from the Life month and follow it by themselves (`syncLife`, flags in `S.autoM`, last Life signature in `S.lifeSig`). A month changed by hand stops following. Months from the built-in plan (through 2028) never follow Life.

## V32
- The glow behind the balance sits behind the whole page (`body:before`), not inside the header, so it never gets cut at the header edge. The header is clear at rest and turns to frosted glass with a hairline once you scroll.
- The app follows the calendar (`autoRoll`). First open in a new month seals the old month at the live balance, moves on, and shows one card on Home to confirm the balance and move any unchecked bills. Undoing the move or reopening the month holds it (`rollHold`).

## V34
- Set dates lists what is in this month. Bills and paydays that first show up in a later month fold under one row, Not due this month, each marked with the month it comes up.
- Usual: every named line shows its date under it. Tap it for the same date choices as Set dates, plus Starts and Ends months (`from`, `to` on the usual line). Months filled from the usual month only get a line inside its window (`lifeOn`). `autoSig` remembers what each following month was filled with.

## V35 (Getby B5)
- The Usual tab is called Every month. The Plan ahead card is short: Add {year} and Reset to my usual month.
- Starts and Ends sit behind a Starts later or ends toggle on each Every month line. It opens by itself when a month is set.
- Leftover money (`S.autoAlloc`, flag `alloc1`): off by default. When a month closes with money left, up to a set amount moves to a chosen account through the same path as Move money (a To line in the month). Never more than is left, once per month (`autoAlloc.done`).
- Getby only: a five-step welcome tour after the starting questions (`tourOff`, flag `tour1`; people already using it never see it). Settings has Show the tour again. No video.

## V36 (Getby B6)
- Switching a date type keeps the old setting (`dueWas`). Tapping the old type again brings it back exactly, so a stray tap never loses a split.
- A line's own date in a month ahead only counts inside that month (`lineOn`). Date pickers on a line stay inside its month, and an out-of-month date is refused.
- One time (`fix13`, private only): Phone, Subs+Apple and Paycheck dates that had been reset to a blank monthly date go back to what they were.

## V37
- One time (`fix14`, private only): if Subs+Apple is not a split, or the paycheck does not repeat, they go back to the split and every-2-weeks schedule.

## V38 (Getby B8)
- A bill split into parts always uses the parts dates. A one-line date on a split bill is ignored and refused (`billOn`). One time (`fix15`): one-line dates on split bills in this month and later are dropped.

## V39 (Getby B9)
- Bottom bar: Home, month, Plan, Bills, More. More opens a push-over menu: Wealth or Debt, What if, How last month went, Activity, Backup, Something looks wrong, Settings (Getby adds Show the tour again). Swipe in from the left edge opens it in the home-screen app.
- The plus button grows into a menu: I spent, I got, Move money.
- The bar shrinks while scrolling down. The active tab icon pops once on change (off when motion is off).
- What if: try more or less pay, a new bill, dropping a bill, a one-time amount. Keep it adds lines to Every month with start and end months. Hand-typed months keep their numbers.
- How last month went: card on Home for the first 10 days, full page in More. `sumSeen` remembers Hide.
- Split bills: tapping a bill date offers Split into parts, or Edit the parts if already split. Parts that do not add up to the bill offer Make the bill X for this month only.
- Getby tour: 10 steps, each rings the part it talks about.

## V40 (Getby B10)
- Date kinds: an open bill shows its kind in one row with Change. Change opens four plain choices with a radio circle: No date, Same day every month, Every week or few weeks, Several dates.
- Same day every month and split parts use a 1 to 31 day grid, never a calendar wheel.
- Split parts: one line each (name, day, amount). Tap to edit in a card: name, amount, Every month or Just once, day grid, Remove, Done. A new split starts with the bill as part one on its old day.
- The bill this month is always the total of its parts (`splitSync`); its amount is read-only in the month. Every month and months ahead keep their own numbers.
- Set dates groups: Bills due this month and Paydays this month, soonest first with the next date; Paid this month and Starts later stay folded.
- Upcoming shows part progress once some parts are paid, like BNPL 2 of 5 paid.

## V41 (Getby B11)
- Months filled from Every month count on the real calendar: a bill every week or few weeks with an amount each time costs that amount times the times it falls in the month (Last paid sets the weekday; with none, weekly counts Mondays). A split bill costs the total of its parts that month (`ruleMonthAmt`, used inside `lifeMonth`).
- Months typed by hand keep their numbers. The current month keeps its weekly budget; split bills there follow their parts (`splitSync`).
- Checked against the real calendar for every month 2026 to 2031: first weekday, month length, leap years, Fridays, Mondays and every-2-weeks counts.

## V42 (Getby B12)
- A split bill always equals the total of its parts, in every month from this one on, typed months included (`splitAll`, run on every save and at boot). Add a part and every month ahead moves with it. Paid lines and lines with their own date stay as they are.
- Split amounts are read-only in every month ahead. Change the parts instead.
- The parts list ends with Each month $X (the monthly parts). With once parts, it also shows This month or In {Month}.
- Activity logs the first fix: Split bills now equal their parts in every month.

## V43 (Getby B13)
- Day pickers are a real calendar of the month the bill is about: the first month from now that has the line. Sunday first, real first weekday, real month length, leap years. Arrows move through the plan's months.
- One line under it names the weekday ("January 24 is a Sunday"). A day the month lacks moves to its last day and says so. Dots mark the other parts. Today shows in red.
- Just once parts pick their date on the same calendar.
- Sign-in preview lives in public/accounts.js and accounts.css. Built only with `build.py ... --accounts-preview`. Not shipped.

## V44 (Getby B13.1)
- Backup and Something looks wrong: one button, "Copy my backup code". It copies straight to the clipboard and says "Copied. Paste it somewhere safe, like Notes."
- If the phone blocks copying, the code box appears, selected, with "Press and hold the code below, then tap Copy."

## V45 (Getby B15)
- Spending categories: Gas, Food, Fun, Shopping, Car, Bills, Other.
- After picking a category in I spent, a "What was it?" box appears (optional, except it matters most for Other). A note with no category goes to Other.
- Where it went (Month tab) and How last month went show each named piece under its category, plus "Not named" for the rest.
