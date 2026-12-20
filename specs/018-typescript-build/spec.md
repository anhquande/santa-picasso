# Feature Specification: Move the game to TypeScript with a build step

**Feature Branch**: `[018-typescript-build]`

**Created**: 2026-12-20

**Status**: Draft (waiting for Quan's approval; no plan or code before that)

**Input**: Quan: rewrite the game in TypeScript with compile and minify; the constitution was amended to 2.0.0 for it (build step, cache busting, deploy).

## Clarifications

### Session 2026-12-20

- Q: Keep GitHub Pages or use only santa-picasso.web.app? → A: Keep GitHub Pages; it is deployed from the same build by GitHub Actions.
- Q: How does the offline laptop get the build: rebuild in the start script or download a ready-made build? → A: Download a ready-made build beforehand; the laptop does not need the build tools.

## Summary

Today the game is about 1 MB of plain JavaScript (835 KB of our own code in `js/` and `js/app/`, 197 KB of vendored Firebase SDK) and 178 KB of CSS, loaded as-is by every iPad and phone. After this change the source is TypeScript, one command type-checks it and produces a small, minified build, and every hosted copy and the offline laptop serve that build. Players must not notice any change except faster loading. The team gets type errors before a game night instead of during it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Players notice nothing, except faster loading (Priority: P1)

Hosts, players and spectators play all four games (Blind Draw, Blind Draw Online, Telephone, Activity), the album, the admin page and the ideas page exactly as before, online, offline (emulator) and in test mode.

**Why this priority**: The game is used at real parties. A rewrite that breaks a game is worse than no rewrite.

**Independent Test**: Run the same scripted session (create a room for each game, join players, play a round, open the album, admin, settings, help, switch the 4 languages) against the current site and the built site and compare the screens and buttons at every step.

**Acceptance Scenarios**:

1. **Given** the built site, **When** a host runs any game in any of the 4 languages, **Then** every screen, text, button and saved result is the same as before.
2. **Given** an iPad that opened the old site, **When** it opens the game after the change is deployed, **Then** it gets the new build without clearing its cache.
3. **Given** a running room started on the old site, **When** the new build is deployed, **Then** devices that reload still join the room and play on (the data in Firebase does not change shape).
4. **Given** a phone on a slow connection, **When** it opens the join link, **Then** it downloads clearly less than today (see SC-002).

---

### User Story 2 - Offline party still works without internet (Priority: P1)

Quan prepares the laptop at home, then at the party starts the game with the usual start script on a Wi-Fi router without internet; iPads join as today.

**Why this priority**: Offline play is a core promise (constitution II).

**Independent Test**: Prepare the laptop, disconnect it from the internet, run the start script, play a round with two iPads.

**Acceptance Scenarios**:

1. **Given** a laptop prepared beforehand, **When** the start script runs without internet, **Then** the game starts and serves the current build.
2. **Given** the source changed since the last build, **When** the start script runs, **Then** it does not build anything: it serves the ready-made build that was downloaded beforehand and prints in English which version (date and commit) that build is. Getting a newer build means downloading it again while online.
3. **Given** a laptop that was never prepared (no downloaded build), **When** the start script runs without internet, **Then** it explains in English how to download the build while online, instead of failing silently.
4. **Given** the laptop is online, **When** Quan downloads the build (one command or one link in the README), **Then** he gets the build of the latest deploy of `main`, the same one that is live on the hosted sites.

---

### User Story 3 - The team gets errors before merging, not at the party (Priority: P2)

A developer (or Claude) opens a pull request; GitHub runs the type-check and the build. A mistake such as a wrong field name on a room or a missing parameter shows up as a red check on the PR.

**Why this priority**: This is the main reason for TypeScript; it pays off on every later feature.

**Independent Test**: Open a PR with a deliberate type error; the check fails. Fix it; the check passes.

**Acceptance Scenarios**:

1. **Given** a PR, **When** it is opened or updated, **Then** a type-check and build check run and must pass before merging.
2. **Given** `main` gets a merge, **When** the deploy workflow runs, **Then** it builds, then deploys the build and the database rules; if the build fails, nothing is deployed and the live site stays as it was.

---

### User Story 4 - Developing stays simple (Priority: P2)

A developer runs one command to get a local page that reloads on change, and one command to build. It works on Quan's Windows laptop and in cloud sessions.

**Why this priority**: Without a simple loop, every small change becomes slower than today's "edit file, reload".

**Independent Test**: On a fresh clone on Windows, install once, start the dev page, change a text, see it in the browser.

**Acceptance Scenarios**:

1. **Given** a fresh clone, **When** the developer installs once and runs the dev command, **Then** the game opens locally with the emulator and reloads on change.
2. **Given** a change to a file, **When** the developer builds, **Then** no version stamp has to be bumped by hand.

---

### User Story 5 - The move happens in safe steps (Priority: P3)

The 4,600 lines of app code and the other files are moved to TypeScript in several PRs; each PR leaves the game fully playable and deployable.

**Why this priority**: A single huge PR cannot be checked properly and would block other features for a long time.

**Independent Test**: After each step PR is merged, the scripted session from Story 1 passes on the live site.

**Acceptance Scenarios**:

1. **Given** the first step, **When** it is merged, **Then** the build step, hashed file names, PR checks and new deploy are in place while the code may still be mostly JavaScript.
2. **Given** later steps, **When** each one is merged, **Then** more files are TypeScript and the game still passes Story 1.
3. **Given** the last step, **When** it is merged, **Then** no hand-written JavaScript is left in the app source (vendored third-party files excepted) and the transition notes in the constitution are removed.

### Edge Cases

- Build fails on `main` after a merge: nothing is deployed, the live game stays on the previous build, and the failed run is visible in GitHub Actions.
- A device keeps an old page open during a deploy: when it reloads it gets the new page and files; old file names may disappear, so a page that loads late parts of the app must not break (the build keeps the whole app loadable from one page load).
- Custom pictures in `assets/custom/`, word lists in `words/`, help pictures in `img/help/`, fonts and `manifest`-style files that the app reads at run time must still be found at the same addresses (shared links to `words/sample.yaml` keep working).
- Links already shared (`?join=`, `?room=&team=`, `?album=`, `/feedback`, `?admin=1`) keep working.
- Microphone rules are unchanged: HTTPS or `localhost` only, fallbacks on LAN http.
- Firebase web config in `js/config.js` stays public and editable without a code change being needed for the emulator LAN IP.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app source MUST be TypeScript, type-checked in strict mode by the end of the move (earlier steps may type-check JavaScript files loosely).
- **FR-002**: One build command MUST produce a self-contained, minified output folder with the HTML pages, scripts, styles and every run-time asset; the page MUST NOT load anything from a CDN or npm at run time.
- **FR-003**: Script and style file names in the build MUST contain a content hash; HTML pages MUST be served so browsers re-check them every time. The manual `?v=` stamp is removed.
- **FR-004**: Behaviour, texts in all 4 languages, RTDB paths and `database.rules.json` MUST NOT change as part of this feature. Data written by the old and the new code MUST be compatible during the switch.
- **FR-005**: Online, emulator and test (LocalNet) modes MUST keep working, including the mode detection from the page address and the `?mode=` / `?lan=` parameters.
- **FR-006**: Every PR MUST run the type-check and build in GitHub Actions; the result MUST be a required check before merging.
- **FR-007**: The deploy on `main` MUST build first and deploy only a successful build, together with the database rules, as one deploy.
- **FR-008**: GitHub Pages MUST keep serving the game, deployed by GitHub Actions from the same build as Firebase Hosting (the repository's Pages source changes from "Deploy from a branch" to "GitHub Actions", a one-time setting Quan changes). Existing github.io links keep working.
- **FR-009**: The local start scripts (Windows, macOS, Linux) MUST keep working offline on a prepared laptop, keep printing English text, keep CRLF (`.bat`) and UTF-8 BOM (`.ps1`), and serve a ready-made build downloaded beforehand; they MUST NOT need the build tools or npm packages.
- **FR-014**: Every deploy of `main` MUST also publish the same build as one downloadable package (for example a zip attached to a GitHub release), and the project MUST offer a simple way to download the latest one onto the laptop while online (Windows, macOS, Linux).
- **FR-010**: The build MUST work with Node.js 20 or later on Windows, macOS and Linux, and a full build SHOULD take under one minute on Quan's laptop.
- **FR-011**: No UI framework is added; the HTML structure, element ids and CSS stay as they are unless a later spec changes them.
- **FR-012**: The move MUST happen in several PRs; each one keeps the game playable and deployable (Story 5).
- **FR-013**: When the move is finished, `CLAUDE.md`, `README.md` (Vietnamese), `docs/spec-kit-workflow.md`, `specs/000-baseline`, `specs/015-connection-modes` and `specs/016-operations-and-deployment` MUST describe the new build, dev and deploy steps, and the transition notes in the constitution are removed.

### Key Entities

- **Source**: TypeScript (and, during the move, JavaScript) files, styles, HTML pages and assets in the repository.
- **Build output**: the folder produced by the build; the only thing served to players, online and offline.
- **PR check**: GitHub Actions job that type-checks and builds every pull request.
- **Deploy**: GitHub Actions job on `main` that builds once, deploys the output and the database rules to Firebase Hosting, deploys the same output to GitHub Pages, and publishes it as a downloadable package.
- **Offline package**: the downloadable copy of a build, with its date and commit, that the laptop serves at the party.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The scripted session (Story 1) gives the same screens and buttons on the old and the new site in all 4 languages and all 3 modes, with no new browser errors.
- **SC-002**: The JavaScript a player's device downloads to open the game is at least 40% smaller than today's ~1 MB (compressed transfer is measured the same way before and after).
- **SC-003**: After a deploy, an iPad that opened the old site gets the new code on its next reload in 100% of tests, without clearing its cache.
- **SC-004**: A PR with a type error cannot be merged (red check), in 100% of tests.
- **SC-005**: Quan can start an offline game on the prepared laptop with no internet in under 2 minutes, as today.
- **SC-007**: Firebase Hosting, GitHub Pages and the latest offline package always contain the same build after a deploy (same commit shown).
- **SC-006**: No developer bumps a version stamp by hand after the first step is merged.

## Assumptions

- Node.js 20+ and Java are still required on the laptop for the Firebase emulator; the laptop does not need the build tools because it uses a ready-made build. Developers who change code need the build tools.
- The build tool, TypeScript settings, folder names and how the Firebase SDK is bundled are plan decisions, not spec decisions.
- Firebase Hosting keeps serving HTML pages with no-cache, as today.
- The PR check needs a branch protection setting on GitHub that Quan turns on once (the plan will say where).
- The move does not change the game data, so no migration of rooms, albums or ideas is needed.
