# CLAUDE.md

Project notes for Claude. Read them before working on this repo.

## Project
Santa Picasso is a Christmas party drawing game (Blind Draw, Blind Draw Online, Telephone, Activity). Plain static HTML/CSS/JavaScript, Firebase Realtime Database links the devices, UI in VI / EN / DE / FR. Hosted on Firebase Hosting (https://santa-picasso.web.app) and GitHub Pages.

## Where things are written down
- `.specify/memory/constitution.md`: the rules every change must follow (no build step, no CDN, online/offline, 4 languages, bump `?v=`, deploy via GitHub Actions, spec-driven workflow). Read it first.
- `specs/000-baseline/spec.md`: how every existing feature works today (files, online/offline mode, start-local scripts, all game and screen conventions with Quan's decisions). Search it before changing a feature; it was moved here from this file.
- `specs/NNN-short-name/`: one folder per new feature (spec, plan, tasks).

## Workflow (spec-kit, `/speckit-*` skills in `.claude/skills/`)
1. `/speckit-specify` writes the spec. 2. Quan approves the spec. 3. `/speckit-plan`. 4. `/speckit-tasks`. 5. `/speckit-implement`. 6. PR with the spec, plan and tasks next to the code.
- Small fixes (typos, wording, a style tweak, a clear one-line bug fix) may skip the spec; say so in the PR.
- Do not rewrite old features as new specs. When a change makes a paragraph in `specs/000-baseline/spec.md` wrong, update it in the same PR and point to the new spec.

## Rules for every change (details in the constitution)
- No build step, no framework, no npm dependencies for the app, no external CDN assets: everything must load offline.
- New RTDB paths go into `database.rules.json`; online, emulator and test mode (LocalNet) must all work.
- Every visible text in all 4 languages (`js/i18n.js`).
- When changing JS/CSS, bump the `?v=` cache-busting stamp on the script/style tags in `index.html`.
- Deploy = merge to `main` (GitHub Actions); no manual `firebase deploy`.
- README is in Vietnamese (setup for online and offline modes).

## About the owner (Quan)
- Chats in Vietnamese; reply in Vietnamese.
- Prefers English as the default for console/script text.
- Local clone: `D:\projects\santa-picasso` on a Windows laptop.
- Offline setup: the laptop runs the emulator and drives the projector; a Wi-Fi router without internet connects the laptop and the iPads.
