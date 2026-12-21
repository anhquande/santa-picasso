# Feature Specification: Know which test covers which requirement

**Feature Branch**: `[020-requirement-test-map]`

**Created**: 2026-12-21

**Status**: Implemented (approved by Quan in the project chat, 2026-12-21)

**Input**: Quan: "trong best practice thì người ta làm thế nào để tổ chức test, có khi 1 test chạy thôi là cover mấy cái spec" (what is the best practice for organizing tests, when a single test run can cover several specs).

## Clarifications

### Session 2026-12-21

- Q: How strict is the automatic check? → A: It blocks only new or changed requirements that have neither a test nor a reason for checking by hand. Old requirements without a test are only listed.

## Summary

Specs 001 to 016 hold 212 functional requirements and the project has 21 automatic tests, but nothing says which test checks which requirement. After this change each test names the requirements it checks, a report shows both directions, and a pull request cannot add or change a requirement without saying how it is checked. The tests stay organized by what players do: one test that plays a whole game may cover requirements of several specs.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See what is tested (Priority: P1)

Quan or a developer asks for the report and sees, for every requirement, the tests that check it, and which requirements have none.

**Why this priority**: This answers the question that started this feature, and is useful even without any blocking.

**Independent Test**: Name two requirements of different specs in one test, create the report, and find that test under both requirements and all other requirements in the list without a test.

**Acceptance Scenarios**:

1. **Given** one test that names requirements of two specs, **When** the report is made, **Then** the test appears under each of them.
2. **Given** a requirement that no test names, **When** the report is made, **Then** it is listed as not covered.
3. **Given** a requirement with a reason for checking by hand, **When** the report is made, **Then** it is listed separately with that reason, not as covered by a test.
4. **Given** a test that names a requirement that does not exist, **When** the report is made, **Then** the check fails and names the test and the wrong reference.

---

### User Story 2 - New requirements cannot be forgotten (Priority: P2)

A pull request that adds or changes a requirement gets a red check until a test names that requirement or the author gives a reason for checking it by hand.

**Why this priority**: Coverage then grows with every change, without stopping work to catch up on old requirements.

**Independent Test**: Open one pull request that changes a requirement without a test, and one that changes only code; the first is red, the second is not affected.

**Acceptance Scenarios**:

1. **Given** a pull request that adds a requirement to a spec in force, **When** no test and no reason exist for it, **Then** the check is red and names the requirement.
2. **Given** the same pull request, **When** a test naming the requirement or a reason is added, **Then** the check is green.
3. **Given** a pull request that touches no requirement, **When** old requirements have no test, **Then** the check is green and only lists them.
4. **Given** a pull request that only adds the spec of a planned feature, **When** the check runs, **Then** it is green and lists those requirements as planned.
5. **Given** a pull request that marks a planned spec as implemented, **When** one of its requirements has no test and no reason, **Then** the check is red.

---

### User Story 3 - Run the tests of one spec (Priority: P3)

A developer who changes one feature runs only the tests that name requirements of that spec.

**Why this priority**: It saves time, but the full run in the pull request already protects the game.

**Independent Test**: Ask for the tests of spec 005 and see that only tests naming a requirement of spec 005 run.

**Acceptance Scenarios**:

1. **Given** tests for several specs, **When** the developer asks for the tests of one spec, or of one requirement, **Then** only the tests that name it run.

### Edge Cases

- The same number exists in many specs (every spec has an FR-001), so a reference without the spec number MUST be rejected.
- A requirement that is removed while a test still names it MUST make the check fail.
- A skipped test MUST NOT count as coverage.
- Two requirements with the same number in one spec MUST make the check fail.
- A correction of the wording also counts as a changed requirement, because the check cannot judge meaning. "Wording only" is then an accepted reason.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every automatic test MUST be able to name any number of requirements, from any number of specs, and a requirement MAY be named by several tests.
- **FR-002**: A reference MUST contain the spec number and the requirement number, for example spec 005 with FR-007.
- **FR-003**: A test MUST name a requirement only if the test would fail when that requirement is broken. Reviewers check this; the automatic check cannot.
- **FR-004**: The report MUST show the tests of each requirement, the requirements of each test, the requirements checked by hand with their reason, the planned ones, and the ones not covered, with totals per spec.
- **FR-005**: The report MUST be made from the specs and the tests each time, so that nobody maintains a table by hand.
- **FR-006**: The check MUST fail for a reference to a requirement that does not exist, a reference without a spec number, and a requirement number used twice in one spec.
- **FR-007**: On a pull request, the check MUST fail for each requirement in force that is new or changed compared with `main` and has neither a test nor a written reason, and MUST name it.
- **FR-008**: Old, unchanged requirements without a test MUST be listed and MUST NOT make the check fail.
- **FR-009**: Specs 001 to 016 are in force. The requirements of a later spec MUST count as planned until its status says it is implemented; from then on they count as new.
- **FR-010**: A reason MUST name one requirement and be readable in the repository. An empty reason MUST NOT be accepted.
- **FR-011**: The report MUST be available on every pull request and on a developer's computer (Windows, macOS, Linux) without playing the tests.
- **FR-012**: A developer MUST be able to run only the tests of one spec or one requirement.
- **FR-013**: The existing 21 tests MUST be given their references as part of this change, following FR-003. Their steps are not changed and no new game tests are written.
- **FR-014**: Requirement numbers MUST stay fixed: a removed number is not used again and the others are not renumbered.
- **FR-015**: The rules MUST be written in `CLAUDE.md`, `docs/spec-kit-workflow.md` and the constitution. The constitution change needs Quan's approval in the same pull request.

### Key Entities

- **Requirement**: A numbered functional requirement (FR) in one spec; in force or planned.
- **Reference**: The link from a test to one requirement.
- **Reason**: A short text saying why a requirement is checked by hand.
- **Report**: The list of requirements and tests in both directions, with the gaps.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For any requirement, Quan can find in under one minute which tests check it, or that none does.
- **SC-002**: 100% of the requirements in the specs appear in the report exactly once, as covered, checked by hand, planned or not covered.
- **SC-003**: In trials, every pull request with a new requirement in force and no test or reason is red, and every pull request that touches no requirement is not blocked by old gaps.
- **SC-004**: The check adds less than 30 seconds to a pull request.

## Assumptions

- Only functional requirements (FR) are counted. Success criteria (SC) and acceptance scenarios are not tracked.
- "Covered" means that a test names the requirement, not that every case of it is tested.
- The game, its texts and its stored data do not change.
- Writing tests for the old gaps is separate work.
