# Saved versions

Every shipped build is kept as its own branch. To go back, copy that branch's `index.html` onto `main`.

| Build | Branch | What it was |
|---|---|---|
| V23 | `keep-v23-old-look` | Last build before the Command Center look. Tap-to-edit on Due. |
| V24 | `keep-v24` | Command Center look, 8 colors, new Home cards, December folds. |
| V25 | `keep-v25` | Mariah $400 every two weeks. Live on `main` as of Dec 8 2026. |

Work in progress lives on `next`. Nothing on `next` reaches the live app until it is merged into `main`.

`afloat/` on `next` is the test build for other people (interview, setup, payday view). It uses its own storage key (`afloat_test_v1`) and never reads the owner's tracker data.
