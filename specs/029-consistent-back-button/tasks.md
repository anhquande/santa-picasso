# Tasks: One Back Button, Always at the Same Place

**Input**: [spec.md](./spec.md), [plan.md](./plan.md)

## User Story 1: no accidental exit from a room

- [x] T001 [US1] `src/ui/BackButton.tsx`: hold, ring, note, slip, keyboard (FR-002, FR-003)
- [x] T002 [US1] `src/game/Back.tsx`: hold in a room, tap for spectators, leave without a question (FR-004, FR-005)
- [x] T003 [US1] Test: short press, slip, new screen, full hold, host, spectator, `tests/back.spec.ts`

## User Story 2: always at the same place

- [x] T004 [US2] `css/_back.scss`, room in the top bars of all screens (FR-001)
- [x] T005 [US2] Remove the old buttons, links, styles and texts (FR-007)
- [x] T006 [US2] The ideas page uses the same button (FR-001)
- [x] T007 [US2] `navBack` from a join link leads to the start page (FR-006)
- [x] T008 [US2] Test: position on 5 screen sizes, nothing covered, one tap, `tests/back.spec.ts`

## Documents

- [x] T009 Update spec 001, the catalog and the baseline notes
