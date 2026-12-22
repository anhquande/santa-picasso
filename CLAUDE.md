# CLAUDE.md

Project notes for Claude. Read them before working on this repo.

## Project
Santa Picasso is a Christmas party drawing game (Blind Draw, Blind Draw Online, Telephone, Activity). Static web app in TypeScript and React, Firebase Realtime Database links the devices, UI in VI / EN / DE / FR. Hosted on Firebase Hosting (https://santa-picasso.web.app) and GitHub Pages.

## Where things are written down
- `.specify/memory/constitution.md`: the rules every change must follow (version 2.2.0: TypeScript with one build step, React for the UI, no CDN, online/offline, 4 languages, hashed file names instead of `?v=`, deploy via GitHub Actions, spec-driven workflow, new requirements need a test). Read it first.
- `specs/000-baseline/spec.md`: shared project context and runtime constraints.
- `specs/000-baseline/implementation-notes.md`: the old detailed notes (ids, RTDB paths, i18n keys, Quan's decisions). Use them when planning; the specs win where they differ.
- `specs/README.md`: catalog of current app and operations behavior. Read the relevant as-built spec before changing a feature.
- `specs/NNN-short-name/`: one folder per new behavior change (spec, plan, tasks); existing feature specs are current-state references.
- `docs/spec-kit-workflow.md`: developer walkthrough with the Activity background-music example, Claude Code prompts and a workflow diagram.

## Workflow (spec-kit, `/speckit-*` skills in `.claude/skills/`)
1. `/speckit-specify` writes the spec. 2. Quan approves the spec. 3. `/speckit-plan`. 4. `/speckit-tasks`. 5. `/speckit-implement`. 6. PR with the spec, plan and tasks next to the code.
- Small fixes (typos, wording, a style tweak, a clear one-line bug fix) may skip the spec; say so in the PR.
- Existing features may be backfilled into as-built specs when the product owner explicitly requests it; these snapshots are not proposals for implementation.
- When a change alters behavior already described by an as-built spec, update that spec in the same PR. Update the baseline when shared project context changes.

## Rules for every change (details in the constitution)
- One build (`npm run build` → `dist/`), React as the only UI framework, other browser libraries only with an approved plan, no external CDN assets: everything must load offline. All code is ES modules: `src/game/` is the game page (entry `start.tsx`; `rules/` = game rules and referee, `session/` = this device and its room), `src/feedback/` the ideas page, `src/ui/` the shared parts. `window.santa` (`net`, `I18N`) exists for the tests and the console only. `src/qrcode.js` is third-party JavaScript.
- New RTDB paths go into `database.rules.json`; online, emulator and test mode (LocalNet) must all work.
- Every visible text in all 4 languages (`src/i18n/<language>.ts`).
- No `?v=` stamps: `npm run build` gives JS/CSS content-hashed names. Run `npm run typecheck`, `npm run build` and `npm run test:smoke` before a PR (CI runs them too). The tests play all four games; `npm run test:compare -- <commit>` compares screenshots with an older commit.
- Every test names the requirements it checks: `covers('005 FR-001')` as its first line (`tests/helpers.ts`). `tests/spec-report.ts` turns that into a report (results, spec -> tests, requirements without a test): `test-results/spec-report.md`, and the "Summary" page of the CI run. Name a requirement only if the test would fail when it is broken. A new or changed requirement needs such a test or a line in `specs/checked-by-hand.md`, otherwise CI is red. Never renumber or reuse FR numbers. When a spec from 020 on is finished, set its status to `Implemented`: its requirements count from then on.
- `npm run record [-- activity]` films the walkthroughs in `tests/walkthrough/` (one per game, steps carry the spec ids) to `recordings/*.mp4`; needs ffmpeg. The films are not committed.
- Deploy = merge to `main` (`.github/workflows/deploy.yml`: Firebase Hosting, GitHub Pages, offline package); no manual `firebase deploy`. The offline laptop gets the build with `start-local update`.
- README is in Vietnamese (setup for online and offline modes).

## About the owner (Quan)
- Chats in Vietnamese; reply in Vietnamese.
- Prefers English as the default for console/script text.
- Local clone: `D:\projects\santa-picasso` on a Windows laptop.
- Offline setup: the laptop runs the emulator and drives the projector; a Wi-Fi router without internet connects the laptop and the iPads.
