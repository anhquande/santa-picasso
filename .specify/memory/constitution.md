<!--
Sync Impact Report
- Version: 2.1.0 -> 2.2.0 (MINOR: principles VI and VIII widened, requirements name their test or a reason, specs/020-requirement-test-map)
- Earlier: 2.0.1 -> 2.1.0 (MINOR: principle I widened, React is the UI framework, specs/019-react-migration)
- Transition: until specs/019-react-migration is implemented, screens that are not moved yet stay global scripts that fill in the HTML by hand.
- Follow-up: when 019 lands, remove the transition note of I and update CLAUDE.md, specs/000-baseline, README.md and docs/spec-kit-workflow.md.
- Earlier: 1.1.0 -> 2.0.0 (MAJOR: principle I reversed, V replaced, II and VI widened) -> 2.0.1 (V transition note removed)
- I. "Plain static web app, no build step" -> "TypeScript source, one build step".
- II. Works offline, no external CDN: now also covers the build output and offline builds.
- V. Cache busting: manual ?v= stamps -> content-hashed file names from the build.
- VI. Deploy through GitHub Actions: CI builds and type-checks; PR checks must pass before merge; one build goes to Firebase Hosting, GitHub Pages and an offline download package.
- Transition: until specs/018-typescript-build is implemented, the old rule of I (plain JavaScript classic scripts) still applies to the code on main. 2.0.1: the transition note of V is removed (step 1 of 018 added the build with hashed names).
- Templates checked: plan-template.md, spec-template.md, tasks-template.md: no change needed.
- Follow-up: when 018 lands, update CLAUDE.md, specs/000-baseline, specs/015, specs/016, README.md and docs/spec-kit-workflow.md.
-->

# Santa Picasso Constitution

Santa Picasso is a party drawing game (Blind Draw, Blind Draw Online, Telephone, Activity) that runs in the browser on a host laptop ("device C"), iPads and phones. These principles apply to every change. Shared project context is in `specs/000-baseline/spec.md`; current app and operations behavior is cataloged in `specs/README.md`.

## Core Principles

### I. TypeScript source, one build step
The app is written in TypeScript. One build command type-checks the source, then compiles, bundles and minifies it into an output folder; browsers only load that output. npm packages may be used at build time and may be bundled into the output, but the page never fetches code from npm or a CDN while it runs. React is the UI framework: every page, screen and dialog is made of React components. Another UI framework, or another library that runs in the browser, needs an approved spec or plan. Code that draws on a canvas or in 3D, game rules, the database connection, sound and exports may be plain TypeScript without React. The build must run with one command on Windows, macOS and Linux with the same Node.js version the local start scripts already need.

*Transition*: until `specs/019-react-migration` is implemented, screens that are not moved yet stay TypeScript global scripts that share one scope. New screens and dialogs are written in React where the surrounding code allows it; small fixes to old screens stay in the old style.

### II. Works offline, no external CDN
Everything the page loads must come from this repository or its build output: libraries such as the Firebase JS SDK and the fonts are vendored or bundled. No external CDN, font service or remote script. The offline party setup (laptop running the Firebase emulator, a Wi-Fi router without internet, iPads) must keep working, using a ready-made build downloaded beforehand: starting the game at the party must not need internet or the build tools.

### III. Firebase links the devices; online and offline stay in step
Devices talk through Firebase Realtime Database: real Firebase online, the Firebase emulator offline, and `LocalNet` (localStorage) in test mode. `js/net.js` picks the mode from the page address. A feature that stores data must work in all three, and any new RTDB path must be covered in `database.rules.json` in the same change. Changing offline/mode logic must not change online behaviour. A new game mode must not change the behaviour of the existing ones unless the spec says so.

### IV. Four languages
Every text the user sees exists in Vietnamese, English, German and French (`src/i18n/`, one file per language; the ideas page keeps its own texts in `src/feedback/texts.ts`). Word lists and presets stay index-aligned across the four languages. A feature is not done while a language is missing.

### V. Cache busting
iPads that already opened the game must get the new code after a change. The build gives every script and style file a name that contains a hash of its content; the HTML pages that point to them are always re-checked by the browser (no-cache). Nobody bumps a version stamp by hand.

### VI. Deploy through GitHub Actions
Every pull request runs the type-check, the build, the tests and the requirement check (principle VIII) in GitHub Actions; all must pass before merging. Pushing to `main` builds the app once and deploys that build to Firebase Hosting together with `database.rules.json` (secret `FIREBASE_SERVICE_ACCOUNT`), to GitHub Pages, and as a downloadable package for the offline laptop; all three carry the same build. Nobody builds or runs `firebase deploy` by hand for production. A change is live when it is merged to `main`.

### VII. Party-proof for kids and non-technical hosts
The game is played at real parties, often by children, with one shared screen on a projector. Prefer big, clear controls; guard actions that are easy to hit by mistake; never lose a running game because one device drops (players can rejoin, another device can take over the referee role). Decisions Quan made after play-testing, marked "(Quan)" in the baseline, stand until a new spec changes them.

### VIII. Spec-driven changes
Every feature follows this order:
1. Spec (`/speckit-specify`, in `specs/NNN-short-name/spec.md`).
2. Quan approves the spec.
3. Plan (`/speckit-plan`).
4. Tasks (`/speckit-tasks`).
5. Code (`/speckit-implement`).
6. Pull request that contains the spec, plan and tasks together with the code.

Small fixes (typos, wording, a style tweak, a clear one-line bug fix) may skip the spec; the PR says why. Existing features may be documented in as-built specs when the product owner explicitly requests that backfill. These specs record current behavior and are not proposals for implementation. When a change makes an as-built spec or baseline statement wrong, the same PR updates it.

Every new or changed functional requirement in force has an automatic test that names it (`@005-FR-007`) or a reason in `specs/checked-by-hand.md`. A test names a requirement only if it would fail when that requirement is broken. Requirement numbers stay fixed: they are not renumbered or used again. Older requirements without a test are listed, not blocked. Specs from 017 on count from the moment their status says `Implemented`.

## Additional Constraints

- Local start scripts (`start-local.sh`, `start-local.bat`, `start-local.ps1`) print English console text. `start-local.bat` keeps CRLF line endings; `start-local.ps1` is UTF-8 with BOM (Windows PowerShell 5.1).
- `README.md` is in Vietnamese and covers the online and offline setup.
- The microphone needs HTTPS or `localhost`; in offline mode the host opens `http://localhost:5000`. Features that use the microphone must handle LAN http without it (disable the control or offer a fallback, as Activity and the applause meter already do).
- No secrets in the repository. Firebase web config in `js/config.js` is public by design.

## Governance

This constitution overrides other habits in the repository. `CLAUDE.md` is a short guide that points here and to `specs/`. Amendments are made with `/speckit-constitution`, need Quan's approval, and bump the version: MAJOR when a principle is removed or reversed, MINOR when one is added or widened, PATCH for wording. Each plan's "Constitution Check" lists any principle the plan breaks and why; a plan that breaks one needs Quan's approval.

**Version**: 2.2.0 | **Ratified**: 2026-12-20 | **Last Amended**: 2026-12-21
