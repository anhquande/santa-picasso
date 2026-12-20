<!--
Sync Impact Report
- Version: 1.0.0 -> 1.1.0
- Ratified: first constitution. Version 1.1.0 clarifies that explicitly requested as-built spec backfills document existing behavior without starting implementation.
- Templates checked: plan-template.md (Constitution Check reads this file, no change needed), spec-template.md, tasks-template.md: no change needed.
- Follow-up: as-built feature catalog added in specs/README.md.
-->

# Santa Picasso Constitution

Santa Picasso is a party drawing game (Blind Draw, Blind Draw Online, Telephone, Activity) that runs in the browser on a host laptop ("device C"), iPads and phones. These principles apply to every change. Shared project context is in `specs/000-baseline/spec.md`; current app and operations behavior is cataloged in `specs/README.md`.

## Core Principles

### I. Plain static web app, no build step
The app is plain HTML, CSS and JavaScript served as static files. There is no build step, no framework, no bundler, and no npm dependencies for the app itself. A change must work by opening the files as they are in the repository. Tools for development (Firebase CLI, test scripts) may use npm, but nothing the browser loads may need them.

### II. Works offline, no external CDN
Everything the page loads must come from this repository: the Firebase JS SDK (`js/vendor/`, compat builds) and fonts (`fonts/`) are vendored. No external CDN, font service or remote script. The offline party setup (laptop running the Firebase emulator, a Wi-Fi router without internet, iPads) must keep working.

### III. Firebase links the devices; online and offline stay in step
Devices talk through Firebase Realtime Database: real Firebase online, the Firebase emulator offline, and `LocalNet` (localStorage) in test mode. `js/net.js` picks the mode from the page address. A feature that stores data must work in all three, and any new RTDB path must be covered in `database.rules.json` in the same change. Changing offline/mode logic must not change online behaviour. A new game mode must not change the behaviour of the existing ones unless the spec says so.

### IV. Four languages
Every text the user sees exists in Vietnamese, English, German and French (`js/i18n.js`; the ideas page keeps its own texts in `js/feedback.js`). Word lists and presets stay index-aligned across the four languages. A feature is not done while a language is missing.

### V. Cache busting
Whenever a JS or CSS file changes, bump the `?v=` stamp on the script and style tags in `index.html` (and on the tags of any other page that loads the changed file), so iPads that already opened the game get the new code.

### VI. Deploy through GitHub Actions
Pushing to `main` deploys Firebase Hosting and `database.rules.json` with `.github/workflows/firebase-deploy.yml` (secret `FIREBASE_SERVICE_ACCOUNT`). GitHub Pages serves the same files. Nobody runs `firebase deploy` by hand. A change is live when it is merged to `main`.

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

## Additional Constraints

- Local start scripts (`start-local.sh`, `start-local.bat`, `start-local.ps1`) print English console text. `start-local.bat` keeps CRLF line endings; `start-local.ps1` is UTF-8 with BOM (Windows PowerShell 5.1).
- `README.md` is in Vietnamese and covers the online and offline setup.
- The microphone needs HTTPS or `localhost`; in offline mode the host opens `http://localhost:5000`. Features that use the microphone must handle LAN http without it (disable the control or offer a fallback, as Activity and the applause meter already do).
- No secrets in the repository. Firebase web config in `js/config.js` is public by design.

## Governance

This constitution overrides other habits in the repository. `CLAUDE.md` is a short guide that points here and to `specs/`. Amendments are made with `/speckit-constitution`, need Quan's approval, and bump the version: MAJOR when a principle is removed or reversed, MINOR when one is added or widened, PATCH for wording. Each plan's "Constitution Check" lists any principle the plan breaks and why; a plan that breaks one needs Quan's approval.

**Version**: 1.1.0 | **Ratified**: 2026-12-20 | **Last Amended**: 2026-12-20
