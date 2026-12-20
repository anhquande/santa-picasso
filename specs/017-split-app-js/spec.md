# Feature Specification: Split js/app.js into smaller files

**Feature Branch**: `[017-split-app-js]`

**Created**: 2026-12-20

**Status**: Approved by Quan (plan in the project thread, 2026-12-20)

**Input**: Quan: "hãy refactor code để tách nhỏ file app.js thành từng module nhỏ" (refactor the code so app.js is split into small modules).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Developers find code by topic (Priority: P1)

A developer (or Claude) who changes one game finds its code in a file named after that game or screen, instead of searching a 4,600-line file.

**Independent Test**: Open `js/app/`; each part of the app (host, drawing board, guide, Telephone, Activity, album, admin, ...) has its own file, and `js/app.js` is gone.

**Acceptance Scenarios**:

1. **Given** the repository, **When** a developer looks for the album export code, **Then** it is in `js/app/album.js`.
2. **Given** the refactor, **When** a developer reads `specs/000-baseline/implementation-notes.md`, **Then** it lists the files, their load order and what each one holds.

### User Story 2 - Players notice nothing (Priority: P1)

Hosts and players use every game exactly as before: online, offline (emulator) and test mode (LocalNet).

**Independent Test**: Run the same scripted session (create a room for each of the four games, join players, play a round, open the album, admin page, settings, help, switch the 4 languages) against the old and the new code and compare the screens and buttons seen at every step.

**Acceptance Scenarios**:

1. **Given** an iPad that opened the game before the change, **When** it loads the page again, **Then** it gets all the new files (new `?v=` stamp).
2. **Given** Firebase cannot be reached, **When** the page loads, **Then** the same error alert appears and nothing else starts, as before.

### Edge Cases

- Slow network: the parts are loaded in order and the game buttons are only wired after the connection is ready, as before.
- A part fails to load: the loader stops; nothing half-started runs.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The code of `js/app.js` MUST be moved, unchanged except for indentation, into files under `js/app/`.
- **FR-002**: No behaviour, text, RTDB path, or rule changes. `database.rules.json` and `js/i18n.js` stay as they are.
- **FR-003**: No build step, bundler or ES modules; the files are classic scripts that run from the repository as they are (constitution I).
- **FR-004**: The start-up order MUST stay the same: custom pictures are loaded before the room part runs, and the game parts run only after `Net.create()` succeeded and `CustomPics.useCloud` finished.
- **FR-005**: Bumping the `?v=` stamp in `index.html` MUST still refresh every app file (constitution V).
- **FR-006**: Docs that name `js/app.js` (README, baseline) MUST point to the new files.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: No file in `js/app/` is longer than about 950 lines (the old file had 4,611).
- **SC-002**: The scripted sessions on the old and new code give the same screens and buttons, with no new browser errors.
- **SC-003**: Every line of the old file (ignoring indentation and blank lines) appears once, in the same order, in the new files plus the loader.

## Assumptions

- Functions and variables of the app become globals (visible in the browser console). This is acceptable: the old code was not secret either (everything runs in the browser).
