# Feature Specification: Move the whole app to React

**Feature Branch**: `[019-react-migration]`

**Created**: 2026-12-21

**Status**: Draft, waiting for Quan's approval. No game code changes before that.

**Input**: Quan: "hãy tiếp tục refractor để dùng React trong toàn bộ dự án" (continue the refactor so the whole project uses React).

## Summary

The ideas page is already partly drawn with React (PR 119). The game itself is not: 30 screens and dialogs in one HTML page are filled in by about 11,500 lines of code in `src/app/` that find elements by id and change them by hand. After this change every page, screen and dialog is a React component, and the whole app shares one way to handle room state, language and navigation.

This is a refactor. Players and hosts must not notice it: same screens, same texts, same rules, same links, same data. What improves is the code: a screen always shows the current room state because it is drawn from it, and the parts of the app state what they need from each other instead of sharing one global scope.

### Where the app stands today (`main` at `2313738`)

| Area | Today |
| --- | --- |
| Ideas page (`feedback.html`) | Shown by React, but the logic is still the old 867-line `src/feedback.ts`; the two halves talk through browser events |
| Game page (`index.html`) | No React: 15 screens, 15 dialogs, 420 element ids |
| Game code | `src/app/`: 18 files sharing one global scope, the largest is `host.ts` with 2,152 lines |
| JavaScript for the game page | 1,017 KB, 298 KB compressed (gzip -9, each file on its own) |
| Build | The game scripts are not minified and their file names have no content hash, which breaks constitution V |
| Automatic tests | 9 smoke tests: they open pages, create rooms and join them, but play no round |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Players and hosts notice nothing (Priority: P1)

Hosts, players and spectators play all four games (Blind Draw, Blind Draw Online, Telephone, Activity) and use the album, admin page, settings, help and ideas page exactly as before.

**Why this priority**: The game is used at real parties. A rewrite that breaks a game is worse than no rewrite.

**Independent Test**: Run the same scripted session on the version before the move and on the new version (create a room for each game, join players, play to the final result, open the album, admin, settings and help, switch the 4 languages) and compare the screens at every step.

**Acceptance Scenarios**:

1. **Given** any game in any of the 4 languages, **When** it is played from lobby to final result, **Then** every screen, text, button, score and saved result is the same as before.
2. **Given** a link shared before the change (`?join=`, `?room=&team=`, `?host=`, `?watch=`, `?album=`, `?admin=1`, `/feedback`), **When** it is opened, **Then** it leads to the same place.
3. **Given** the browser's back button or a page reload, **When** it is used on any screen, **Then** the result is the same as before, including the guard against leaving a game by mistake.
4. **Given** a phone, an iPad (portrait and landscape) and a projector, **When** each screen is shown, **Then** its layout matches the version before.

---

### User Story 2 - Drawing stays as smooth as today (Priority: P1)

A child draws on an iPad while the host screen shows the strokes live.

**Why this priority**: Drawing is the heart of every game, and it is the part most easily slowed down by redrawing the screen too often.

**Independent Test**: On the same iPad, draw quickly for three minutes on the old and the new version while the timer, reactions and other players' updates come in, and compare.

**Acceptance Scenarios**:

1. **Given** a running round, **When** a player draws while other updates arrive, **Then** no stroke is lost, cut or visibly delayed compared with today.
2. **Given** a half-finished drawing, **When** the timer ticks, the language is switched or another player joins, **Then** the drawing, the chosen brush and the undo history stay as they were.
3. **Given** three games played in a row without reloading, **When** the third one runs, **Then** the device is as responsive as in the first one.

---

### User Story 3 - A running party survives the change (Priority: P1)

A room is open while a new version is deployed. Some devices reload and get the new version, others stay on the old one.

**Why this priority**: The move takes several deploys, and a game night can fall on any of them.

**Independent Test**: Start a room on the old version, reload half of the devices on the new version, and finish the game.

**Acceptance Scenarios**:

1. **Given** a room with old and new devices, **When** the game goes on, **Then** they play together to the end.
2. **Given** a device that dropped out, **When** it opens the game again on the new version, **Then** it gets its place back, and another device can still take over the referee role.
3. **Given** a problem found after a deploy, **When** that step is reverted, **Then** the previous version works again with the rooms and albums created in between.

---

### User Story 4 - The offline party still works (Priority: P1)

Quan prepares the laptop at home and starts the game at the party on a Wi-Fi router without internet.

**Why this priority**: Offline play is a core promise (constitution II).

**Independent Test**: Download the offline package, disconnect the internet, start it with the usual script, and play a round of each game with two iPads.

**Acceptance Scenarios**:

1. **Given** the prepared laptop without internet, **When** the start script runs, **Then** the game starts and plays as today, and no device asks the internet for anything.

---

### User Story 5 - The move happens in safe steps (Priority: P2)

The move is split into several pull requests. After each one the whole game is playable and deployable.

**Why this priority**: One huge pull request over 11,000 lines cannot be checked properly and would block every other change.

**Independent Test**: After each merge, the scripted session of Story 1 passes and an old screen and a moved screen work in the same game.

**Acceptance Scenarios**:

1. **Given** only some screens are moved, **When** a game goes from a moved screen to an old one and back, **Then** players notice no difference.
2. **Given** an urgent bug fix during the move, **When** it is needed, **Then** it can be merged without waiting for the next step.
3. **Given** the last step, **When** it is merged, **Then** no screen is filled in by the old method any more and the old way of loading the app is gone.

---

### User Story 6 - Changing a screen gets easier (Priority: P3)

A developer (or Claude) changes one screen without having to know the whole app.

**Why this priority**: This is the long-term reason for the move, but it only counts if Stories 1 to 5 hold.

**Independent Test**: Add a small line of text to one dialog; only that dialog's files and the texts change, and the checks report a missing language or a wrong field name.

**Acceptance Scenarios**:

1. **Given** a component that uses a room field that does not exist, **When** the pull request is checked, **Then** the type-check fails.

### Edge Cases

- **Texts typed by players** (names, team names, guesses, notes, ideas) that contain `<`, `&` or quotes are shown as typed and never run as code.
- **Focus and typing**: an update from another device must not clear a text field, move the cursor or close the keyboard on an iPad.
- **Emoji, animations and sound**: a redraw must not restart a running animation, countdown, sound or voice recording, or play it twice.
- **Leaving a screen** stops its timers, microphone, database listeners and keyboard shortcuts.
- **An error in one screen** shows a short message with a reload button in the current language, not an empty page. The room itself is not affected.
- **No connection at the start**: the same message as today appears and nothing half-started runs.
- **Several devices in one browser** (test mode, one tab per device) keep working.
- **Microphone rules** stay the same: HTTPS or `localhost`, with the current fallbacks on local Wi-Fi.
- **Album exports** (poster, PDF, ZIP) produce the same files as today.

## Requirements *(mandatory)*

### Functional Requirements

**What must stay the same**

- **FR-001**: Behaviour, texts in all 4 languages, layout, links, database paths, stored data and `database.rules.json` MUST NOT change. The as-built specs 001 to 016 are the reference. A bug found on the way is fixed in its own pull request, or listed for Quan.
- **FR-002**: Online, emulator and test (LocalNet) modes MUST keep working, including `?mode=` and `?lan=`.
- **FR-003**: The app MUST run on the same devices and browsers as today and load nothing from outside its own build.

**What changes**

- **FR-004**: By the end, every page, screen and dialog of the game and the ideas page MUST be drawn by React components. No app code fills in HTML by hand.
- **FR-005**: The drawing canvas, the 3D board, the fireworks and the Santa pictures MAY keep their own drawing code, each wrapped in one component. The rules of the games, the database connection, sound and exports are not screens and MAY stay plain TypeScript.
- **FR-006**: By the end, the app MUST be made of modules that state what they use. The shared global scope, the script loader and the event bridge of the ideas page are removed.
- **FR-007**: Every file MUST pass the strict type-check when it is moved, and the whole project by the end, without using `any` for room, player and game data. This replaces steps 3 and 4 of spec 018.
- **FR-008**: React is the only UI framework. Any other library that runs in the browser (state, routing, styling, components) needs a reason in the plan and Quan's approval.
- **FR-009**: The existing styles and class names SHOULD be kept; a new design is not part of this change.

**How the move is done**

- **FR-010**: Before the first game screen is moved, automatic tests MUST play each of the four games from lobby to final result, with screenshots of the main screens, and pass on the old version. They run on every pull request after that.
- **FR-011**: The first step MUST bring back minified scripts and content-hashed file names for everything the build produces (constitution V).
- **FR-012**: The move MUST happen in several pull requests, from the simplest screens to the most critical ones. Each one keeps the game playable and deployable and can be reverted on its own.
- **FR-013**: A screen MUST have only one version in the code at a time. When it is moved, the old code for it is deleted in the same pull request.
- **FR-014**: While the move runs, new features MUST NOT be mixed into the pull requests of the move.
- **FR-015**: When the move is finished, the constitution's transition note, `CLAUDE.md`, `README.md` (Vietnamese), `specs/000-baseline` and `docs/spec-kit-workflow.md` MUST describe the new structure.

### Key Entities

- **Screen**: a full view such as the lobby, the drawing board, the album or the admin page.
- **Dialog**: a window on top of a screen, such as the PIN or the QR code.
- **Room state**: the shared data of a room in the database. Its shape does not change.
- **Migration step**: one pull request that moves one group of screens and deletes their old code.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All four games can be played from lobby to final result in all 4 languages and all 3 modes with the same screens as before and no new browser errors.
- **SC-002**: All 30 screens and dialogs of the game page and the whole ideas page are moved, and none is still filled in by the old method.
- **SC-003**: The compressed JavaScript needed to open a join link is not larger than today's 298 KB, although React is added. A step in between may be larger, and its pull request states the size.
- **SC-004**: On Quan's iPad, drawing feels no slower than before in a side-by-side test, and three games in a row need no reload.
- **SC-005**: A room started on the previous version can be finished with old and new devices together, in 100% of the tests at each step.
- **SC-006**: The offline package plays a round of each game with the internet disconnected.
- **SC-007**: No source file with game screens is longer than 500 lines (the longest today has 2,152).

## Constitution amendment (part of this pull request)

Principle I currently says "No UI framework unless an approved spec adds one". It becomes "React is the UI framework", with a transition note until this spec is done. Version 2.0.1 → 2.1.0: the principle is widened, not reversed. Merging this pull request with Quan's approval approves the amendment as well.

## Relation to other work

- **Spec 018 (TypeScript)**: this spec replaces its FR-011 (no UI framework) and what is left of steps 3 to 6: strict types, one language per download, and the smaller Firebase library. The last two are only done here as far as SC-003 needs them.
- **PR 118 (strict mode)**: it conflicts with `main` since PR 119 and adds about 1,900 `any` annotations to code that this move rewrites. See open question 2.

## Open Questions for Quan

1. **When may moved game screens go live?** Recommended: work on the tests, the build and the ideas page now, and merge the first game screen only after the last party of this season. The alternative is to merge as soon as each step is ready, which is faster but changes the live game during the party season.
2. **What happens to PR 118?** Recommended: close it, because each file gets real types when it is moved (FR-007). The alternative is to redo it on the new `main` first, which gives strict checks earlier for code that is then rewritten.

## Assumptions

- "The whole project" means everything a user sees, on the game page and the ideas page. Build scripts, start scripts and the drawing code of FR-005 are not rewritten for its own sake.
- The two addresses (game page and ideas page) stay separate.
- React stays a client-side library. There is no server rendering, so Firebase Hosting, GitHub Pages and the offline package work as they do now.
- React 19 is already in the project; the exact version, the order of the steps, the folder structure and how state is shared are decided in the plan.
- Quan tests drawing on a real iPad and the offline laptop, because a cloud session cannot.
