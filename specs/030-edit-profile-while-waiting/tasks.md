# Tasks: Change Name and Avatar While Waiting

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Shared

- [x] T001 Texts `meSaveErr` and `waitEdit` in `src/i18n/` for vi, en, de, fr (FR-011)

## User Story 1: Change on the waiting screen

- [x] T002 [US1] `changePlayer` in `src/game/play/change-player.ts` and `renamePlay` in `src/game/play/play-store.ts` (FR-003, FR-004, FR-009)
- [x] T003 [US1] `src/game/dialogs/PlayerDialog.tsx`, opened and closed in `src/game/dialogs/index.tsx` (FR-002, FR-006 to FR-008)
- [x] T004 [US1] The button in `src/game/screens/WaitScreen.tsx` and `css/style.scss` (FR-001, FR-010)
- [x] T005 [US1] Telephone shows the name from the room, `src/game/telephone/TelephonePlay.tsx` (FR-003)

## User Story 2: No two players look the same

- [x] T006 [US2] Check before and after writing in `src/game/play/change-player.ts` (FR-005)

## User Story 3: The game waits

- [x] T007 [US3] `editing` in `PlayerDialog.tsx`, `enter-player.ts` and `editorsIn` in `src/game/rules/people.ts` (FR-012)
- [x] T008 [US3] No start in `src/game/rules/referee.ts`; message and disabled "Start" in `LobbyScreen.tsx` and `WaitScreen.tsx` (FR-012, FR-013)
- [x] T009 [US3] The form closes after 60 seconds without input, `PlayerDialog.tsx` (FR-014)

## Tests and documents

- [x] T010 `tests/change-player.spec.ts`: Activity and Telephone, refused names, blocked player, waiting start, reload, no connection, forgotten form
- [x] T011 Update specs 004, 005 and 014 and the baseline notes
