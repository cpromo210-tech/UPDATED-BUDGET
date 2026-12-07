# Design

Default look: **Command Center** (`data-style="g"`). Glass panels on a soft color glow. Older looks (Obsidian, Aurora, Champagne) stay selectable.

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
