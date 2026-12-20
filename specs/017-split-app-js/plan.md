# Implementation Plan: Split js/app.js into smaller files

**Branch**: `claude/project-thread-w20y54` | **Date**: 2026-12-20 | **Spec**: [spec.md](spec.md)

## Summary

`js/app.js` was one `async` function of 4,611 lines whose parts share local variables. Top-level `const`, `let` and `function` declarations of classic scripts share one global scope, so the body can be cut into several classic scripts without renaming anything. Three `await`s in the old body (custom pictures, `Net.create()`, `CustomPics.useCloud`) and the early `return` on a connection error move into a small loader that injects the parts in order.

## Technical Context

**Language/Version**: plain JavaScript in the browser (no build)
**Primary Dependencies**: none new (Firebase compat SDK stays vendored)
**Storage**: Firebase RTDB / emulator / LocalNet, unchanged
**Testing**: Playwright script (dev only, not in the repo) run against the old and new code in test mode (LocalNet); a static check with acorn that no part uses, while it loads, a name declared in a later part
**Target Platform**: iPad Safari, phones, laptop Chrome/Edge
**Constraints**: no build step, offline, `?v=` cache busting

## Constitution Check

- I (no build step): kept, classic scripts only.
- II (offline, no CDN): kept, all files local.
- III (Firebase modes): unchanged code; tested in LocalNet. No new RTDB paths.
- IV (4 languages): no new text.
- V (cache busting): the loader appends its own `?v=` to every part; all stamps bumped.
- VI (deploy): merge to `main`.
- VII (party-proof): no behaviour change.
- VIII (spec-driven): this folder.

## Project Structure

```text
js/app/
├── loader.js          # loads the parts in order, keeps the start-up awaits
├── core.js            # $, show, titles, game info, team helpers, Activity constants
├── voice.js           # voice clips, live listening, bgm mute hook, `let net`
├── room.js            # Back/history, room chip, close room, notices, blocking, recent rooms, home views
├── net-ui.js          # offline badge, mode icons, QR, copy, wake lock
├── referee.js         # Activity / Telephone game logic
├── host.js            # device C
├── drawer.js          # drawing board devices A/B
├── guide.js           # online guide + shared text/voice input
├── telephone.js       # Telephone
├── activity.js        # Activity players, card scenes, waiting screen
├── join.js            # profile, closed rooms, spectators, join
├── settings.js        # picture settings, custom pictures, help
├── admin.js           # admin page, post-game feedback
├── archive.js         # saving finished games
├── activity-board.js  # castle map, final answers
├── album.js           # album, poster, ZIP, PDF
└── main.js            # resume, PIN, home, popstate, open screen from URL
```

Load order: `core`, `voice` → `await Santa.loadCustom()` → `room` → `net = await Net.create()` (error: alert, stop) → picLoader + `await CustomPics.useCloud(net)` → `net-ui` … `main`. The last statement of the old file (opening the screen from the URL, which awaits `roomGone`) runs inside an `async` arrow in `main.js`.

## Complexity Tracking

None.
