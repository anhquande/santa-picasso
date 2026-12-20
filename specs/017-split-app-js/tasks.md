# Tasks: Split js/app.js into smaller files

**Input**: [spec.md](spec.md), [plan.md](plan.md)

## Phase 1: Move the code

- [x] T001 Cut the body of `js/app.js` at top-level statement boundaries into the 17 files of `js/app/`, removing two spaces of indentation outside template literals
- [x] T002 Move the three `await`s and the connection-error `return` into `js/app/loader.js`
- [x] T003 Wrap the final URL router in `main.js` in an `async` arrow (it awaits `roomGone`)
- [x] T004 Replace the `js/app.js` tag in `index.html` with `js/app/loader.js`; bump every `?v=` stamp
- [x] T005 Delete `js/app.js`

## Phase 2: Check

- [x] T006 Compare the old file and the new files line by line (ignoring indentation and blank lines)
- [x] T007 Static check: no part uses, while it loads, a name declared in a later part; no global name clashes with `window`
- [x] T008 Scripted session on old and new code in test mode: four games (create, join, play a round, results/story/final), album, admin, settings, help, four languages; compare screens, buttons and browser errors

## Phase 3: Docs

- [x] T009 Update `README.md`, `specs/000-baseline/spec.md`, `specs/000-baseline/implementation-notes.md` and code comments that named `js/app.js`
