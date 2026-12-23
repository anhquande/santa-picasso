# Feature Specification: Fast and reliable tests

**Feature Branch**: `[024-fast-reliable-tests]`

**Created**: 2026-12-22

**Status**: Draft, waiting for Quan's approval

**Input**: Quan: "từ tài liệu chi tiết hãy soạn kế hoạch để tạo cái tiến theo đúng chuẩn speckit" (from the detailed review, prepare the plan for the improvements the proper spec-kit way). Covers items 9, 11 and 14 (checks), after the decision on 12 of the review; see [the roadmap](../../docs/improvement-roadmap.md).

## Summary

The checks of a pull request grew from about 1.5 to 7 minutes in one day, and 5 of 36 runs failed in the game tests, mostly, as far as the logs show, because a slow machine ran out of time. The rules of the games are only tested by playing them in a browser. After this change the rules have their own tests that run in seconds, the whole check is faster, and red means a real error.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Red means a real error (Priority: P1)

A developer opens a pull request. When a check fails, something is really broken.

**Why this priority**: People stop looking at checks that fail for no reason.

**Independent Test**: Run the checks 20 times on the same version.

**Acceptance Scenarios**:

1. **Given** a version without errors, **When** the checks run 20 times, **Then** all runs pass.
2. **Given** a failed browser test, **When** the developer opens the result, **Then** it shows the steps and pictures up to the error.
3. **Given** a test that passes only on the second try, **When** the run ends, **Then** the test is named as unreliable.

---

### User Story 2 - The rules are tested directly (Priority: P1)

Scores, matching of answers, ages, cards, the order in Telephone and word lists have their own tests with unusual cases.

**Why this priority**: These rules decide who wins, and playing them in a browser covers only a few cases.

**Independent Test**: Change one rule on purpose; a test fails within seconds and names the rule.

**Acceptance Scenarios**:

1. **Given** an answer with other accents, capitals or spelling, **When** it is compared, **Then** the result matches spec 005.
2. **Given** a damaged or unusual word list, **When** it is read, **Then** the result or the message matches spec 008.

---

### User Story 3 - Quick answer on a pull request (Priority: P2)

A developer knows within a few minutes whether a change is fine.

**Why this priority**: Slow checks delay every other improvement in this plan.

**Independent Test**: Measure the last 10 runs.

**Acceptance Scenarios**:

1. **Given** a normal pull request, **When** the checks run, **Then** the result is there within 5 minutes.

---

### User Story 4 - Mistakes are found before the game runs (Priority: P2)

The checks also cover the tests themselves, unused code and forgotten waiting for a result.

**Why this priority**: The checks skip these today; a quick trial found 8 unused names.

**Independent Test**: Add one example of each mistake; the checks refuse it.

**Acceptance Scenarios**:

1. **Given** unused code, a wrong type in a test, or a result nobody waits for, **When** the checks run, **Then** they fail and name the place.

### Edge Cases

- Tests that need real time (three minutes of drawing) use a clock the test can move, but at least one test per game keeps the real clock.
- Tests running side by side must not share a room, the ideas list or the admin list.
- A repeated try must not hide a real error: unreliable tests are listed, not just passed.
- The check that is required for merging keeps its name, or the setting is changed in the same step, so that no pull request can be merged unchecked.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The rules for scores, answers, hints, ages, cards, story order and word lists MUST have direct tests that need no browser and no database.
- **FR-002**: These tests MUST run in under 10 seconds together and be the first step of the checks.
- **FR-003**: The checks MUST show how much of the rules is covered, and the share MUST NOT fall below the value agreed in the plan.
- **FR-004**: Every one of the four games MUST still be played from lobby to final result in a browser on every pull request.
- **FR-005**: Tests MUST wait for events or a controlled clock, not for a fixed time.
- **FR-006**: A browser test MAY be repeated once; a test that needed it MUST be listed in the summary of the run.
- **FR-007**: A failed browser test MUST leave a recording of its steps for at least 7 days.
- **FR-008**: The type-check MUST include the tests, and the checks MUST refuse unused code, forgotten waiting and wrong use of React.
- **FR-009**: No existing test MAY be removed or weakened to save time, unless a direct test covers the same requirement.
- **FR-010**: Every new test MUST name the requirement it checks in the one form chosen for the project (see Dependencies).

### Key Entities

- **Direct test**: checks one rule without a browser.
- **Game test**: plays with several devices in a browser.
- **Unreliable test**: passes and fails on the same version.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 20 runs in a row on the same version pass.
- **SC-002**: 9 of 10 pull request checks finish within 5 minutes.
- **SC-003**: At least 90% of the rule code named in FR-001 is covered by direct tests.
- **SC-004**: Fewer than 1 in 50 runs contains an unreliable test in the month after the change.

## Relation to other work

- **Depends on**: Quan's choice between pull requests 127 and 137, which name requirements in two different forms. Until then only FR-010 waits.
- **Changes to existing documents**: Updates as-built spec 016 (FR-011) and `CLAUDE.md`. Constitution unchanged.

## Assumptions

- The free runners of GitHub are used; several may run side by side.
- Rules are not changed. A bug found by a new test gets its own pull request.
- Real iPads are still tested by Quan.
