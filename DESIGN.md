# Design

Default look: **Black glass** (`data-style="o"`, V26). Black screen, a soft blurred glow behind the live balance, frosted panels with 26px corners, pill buttons, floating pill tab bar. Nine colors: Black plus the eight Command Center colors. The glow colors per theme live in `ORBS`. Older looks (Command Center, Obsidian, Aurora, Champagne) stay selectable.

"I spent" keypad (V26): plus button above the tab bar opens a full-screen keypad (`kpHTML`). Background is the theme color, or black on the Black theme. It reuses the `quick` action, so the math is the same as the Log spending card.

## Colors (from the ADMT Command Center)
Noir gold (default), Platinum, Oxidized, Blue, Bordeaux, Aubergine, Teal glass, Coral glass. Tokens live in `THEMES` in index.html: `acc` accent, `bg`, `p`/`p2` panel tints, `txt`, `mu` muted, optional `back` backdrop.
Green (`--in`) and red (`--out`) mean money in and money out only. Late is `--late`.

## Type
Geist (embedded as "NIW Sans"). Card titles 13px/600 muted. Row names 16px/600. Big numbers tabular.

## Layout
- Home is cards, top to bottom: tiles, next due and safe to spend, payday countdown, rest of month line, next 3 bills, month so far, road to the last planned month, log spending, then the current month folded (tap to open).
- Plan keeps every year month by month, plus Life. Due keeps list, calendar, set dates. Nothing gets removed without the owner asking.
- Panels: `--glass` fill, `--line` border, 10px radius in the Command Center look. Tap targets 44px or more.

## Sources of ideas
Monarch (widget dashboard), Rocket Money (payday countdown, bill calendar), Copilot Money (month line, calm numbers).


Added years (V27, V28): Plan settings can add 2029 to 2031. Those months are filled from the Life month and follow it by themselves (`syncLife`, flags in `S.autoM`, last Life signature in `S.lifeSig`). A month changed by hand stops following. Months from the built-in plan (through 2028) never follow Life.
