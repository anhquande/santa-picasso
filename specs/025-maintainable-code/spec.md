# Feature Specification: Smaller parts for rules, data and styles

**Feature Branch**: `[025-maintainable-code]`

**Created**: 2026-12-22

**Status**: Draft, waiting for Quan's approval

**Input**: Quan: "từ tài liệu chi tiết hãy soạn kế hoạch để tạo cái tiến theo đúng chuẩn speckit" (from the detailed review, prepare the plan for the improvements the proper spec-kit way). Covers items 13, 14 (types) and 15 of the review; see [the roadmap](../../docs/improvement-roadmap.md).

## Summary

The riskiest part of the game, the referee, is one function of about 900 lines that runs on several devices at once. Four older files hold almost all of the 179 lines without a real type, and all styles of the game are in one file of 9,916 lines. After this change these parts are small enough to understand and test one by one. This is a refactor: players and hosts must not notice it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Players notice nothing (Priority: P1)

All games, screens and saved results are the same as before.

**Why this priority**: A refactor that breaks a game is worse than none.

**Independent Test**: Compare the screens of all games before and after each step, and finish a room with old and new devices together.

**Acceptance Scenarios**:

1. **Given** any game in any language, **When** it is played before and after a step, **Then** screens, scores and saved results are the same.
2. **Given** a room with devices on the old and new version, **When** the referee role moves between them, **Then** the game goes on to the end.

---

### User Story 2 - One rule can be changed alone (Priority: P2)

A developer changes a rule of Telephone without reading Activity.

**Why this priority**: Every rule change touches the riskiest file today.

**Independent Test**: Change one rule; only the files of that game change and its direct tests cover it.

**Acceptance Scenarios**:

1. **Given** the state of a game and an event, **When** the rules decide, **Then** the same input always gives the same result, without database, clock or sound.

---

### User Story 3 - Data from outside is checked (Priority: P2)

Word lists and pictures added by hosts are read by code that knows what they may contain.

**Why this priority**: These files handle foreign data and have the fewest types.

**Independent Test**: Read damaged files; each gives a clear message.

**Acceptance Scenarios**:

1. **Given** a word list or picture that is not as expected, **When** it is added, **Then** the host sees the same messages as today and nothing else breaks.

---

### User Story 4 - One screen can be restyled alone (Priority: P3)

A developer changes the look of one screen without side effects.

**Why this priority**: Nobody can tell which styles are still used.

**Independent Test**: Change the style of one screen; the picture comparison shows a change only there.

**Acceptance Scenarios**:

1. **Given** a style that no screen uses, **When** the step is finished, **Then** it is gone.

### Edge Cases

- Two devices believe they are the referee for a moment: the result stays the same as today.
- The referee device sleeps in the middle of a turn.
- Styles that depend on their order in the one large file.
- An urgent bug fix during the move can be merged between two steps.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Behaviour, texts, layout, links, database paths and stored data MUST NOT change.
- **FR-002**: The decisions of the referee MUST be separate from the database, the clock, sound and the archive, and MUST have direct tests before they are moved.
- **FR-003**: Activity and Telephone MUST have separate rule files. Shared parts are only the referee role and what both really use.
- **FR-004**: Rule files MUST NOT depend on screens or dialogs.
- **FR-005**: Code of the app MUST NOT use untyped values, except for the third-party database library and QR code, at one marked place each.
- **FR-006**: The checks MUST refuse new untyped values.
- **FR-007**: Styles MUST be split by screen or part, with shared colours, sizes and distances defined once. Unused styles are removed.
- **FR-008**: Every step MUST be its own pull request, keep the game playable and be reversible on its own.
- **FR-009**: No new feature MAY be part of these pull requests.

### Key Entities

- **Rule decision**: from the state of a game and an event to the changes of the state.
- **Referee role**: the device that currently carries out the decisions.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: No function with rules is longer than 150 lines and no source or style file written by hand is longer than 500 lines, except lists of words and texts.
- **SC-002**: The number of untyped lines falls from 179 to the marked places of FR-005.
- **SC-003**: The picture comparison of all four games shows no difference after each step.
- **SC-004**: The compressed styles of the game are not larger than today's 29 kB.

## Relation to other work

- **Depends on**: 024 (direct tests of the rules) must be finished before the referee is touched. Types and styles do not wait for it. 022 and 023 should be finished first, because they change the same files.
- **Changes to existing documents**: No as-built spec changes. The baseline notes and `CLAUDE.md` get the new file names. Constitution unchanged.

## Assumptions

- The styles stay in their current language; no new style library.
- Element names that tests use may stay.
