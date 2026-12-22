# Tasks: Move the whole app to React

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/ui.md](./contracts/ui.md), [quickstart.md](./quickstart.md)

**Organization**: one section per step of the plan, one PR per section. `[P]` = can be done in parallel. `[USn]` = user story in the spec. The tasks of steps 5 to 10 are refined at the start of each step, when its code is read in detail.

## Step 1: Build (now)

- [x] T001 [US1] `vite.config.js`: minify each classic script with esbuild (top-level names kept), name it `<name>-<8 hex>.js`, hex hashes for Vite's own files
- [x] T002 [US1] Give the name list to `src/vite-entry.ts`, `src/feedback-entry.tsx` and `src/app/loader.ts`; plain names in `npm run dev`
- [x] T003 [US4] Check: smoke test, both pages under `/santa-picasso/`, offline package, long-term cache rule in `firebase.json` matches, sizes in the PR

## Step 2: Tests (now)

- [x] T004 [US1] `tests/helpers.ts`: devices, room creation, joining, drawing, error watch (from `smoke.spec.ts`)
- [x] T005 [P] [US1] `tests/blind-draw.spec.ts`: two teams, one round, applause by hand, result, album
- [x] T006 [P] [US1] `tests/blind-draw-online.spec.ts`: drawer and guide per team, chat, one round, result
- [x] T007 [P] [US1] `tests/telephone.spec.ts`: three players, all steps, stories, result
- [x] T008 [P] [US1] `tests/activity.spec.ts`: card, drawing, right and wrong guess, final result
- [x] T009 [US3] Rejoin after reload, language switch in the middle of a drawing, text with `<b>` and `&` in a player name
- [x] T010 [US1] `scripts/compare.mjs` (`npm run test:compare -- <commit>`)

## Step 3: Ideas page (now)

- [x] T011 [US6] `src/ui/`: `useLang`, `Dialog`, error message with reload button (4 languages); `<Rich>` moves to step 4, the ideas page has no texts with markup
- [x] T012 [US1] `src/feedback/`: texts, data functions and state as modules; one React root for the page
- [x] T013 [US5] Delete `src/feedback.ts` and the browser events
- [x] T014 [US1] `tests/feedback.spec.ts`: send, vote, search, filter, moderate, reject, delete; run on the old version first

## GATE (passed): Quan said on 2026-12-21 that the party season is over (FR-016)

## Step 4: Game page base

- [x] T015 [US5] `src/ui/bridge.ts`, React root in `index.html`
- [x] T016 [US2] `src/ui/room-store.ts`; types of the room data come with the screens that use them
- [x] T017 [US1] One language per download, preloaded switch, works offline
- [x] T018 [US1] Small dialogs in `src/game/dialogs/`; old code deleted

## Steps 5 to 10: Screens

- [x] T019 [US1] Help, settings, admin, new picture dialog
- [x] T020 [US1] Album and saved games; exports compared with files from the old version
- [x] T021 [US1] Home, profile, team choice, room switch, waiting screen
- [x] T022 [US2] Drawing board, guide, chat, voice; Quan tests on the iPad before the merge
- [x] T023 [US1] Telephone and Activity on the player side, card pile; the big board of Activity
- [ ] T024 [US1] Host lobby
- [ ] T025 [US3] Host game views, reveal, result, player lists; referee takeover tested

## Step 11: Finish

- [ ] T026 [US5] Remaining scripts to modules; delete `src/app/`, the loader, the bridge and `types/globals.d.ts`
- [ ] T027 [US6] No `any` for room, player and game data
- [ ] T028 [US1] Final size against SC-003; smaller Firebase library if needed
- [ ] T029 Docs (FR-015), transition note removed from the constitution
- [ ] T030 [US4] Quickstart 4 and 5 by Quan

## Dependencies

Step 1 → 2 → 3 → GATE → 4 → 5 to 9 (in order) → 10 → 11. Within step 2, T004 comes first.
