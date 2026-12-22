# Tasks: Keep the Room Code When Switching Games

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## Shared

- [x] T001 Move the list of games to `src/game/host/games.ts`
- [x] T002 `keptOf` in `src/game/rules/kinds.ts`, used in `referee.ts` and `host/start.ts` (FR-008)
- [x] T003 `switchGame` in `src/game/host/open-room.ts` (FR-002, FR-003, FR-007)
- [x] T004 The referee saves a finished game when it takes over, `src/game/rules/referee.ts` (FR-007)
- [x] T005 Texts in `src/i18n/` for vi, en, de, fr (FR-009)

## User Story 1: from the final screen

- [x] T006 [US1] `OtherGameButton` and `OtherGameDialog`, on the three final screens (FR-001)
- [x] T007 [US1] Test: all games one after the other in one room, `tests/switch-game.spec.ts`

## User Story 2: from the list of games

- [x] T008 [US2] `waiting-room.ts` and the note in `GameChooser.tsx` (FR-004 to FR-006)
- [x] T009 [US2] Test: same room while somebody is there, else a new one, `tests/switch-game.spec.ts`

## Documents

- [x] T010 Update spec 001, the catalog and the baseline notes
