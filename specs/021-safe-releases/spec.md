# Feature Specification: Safe releases and automatic upkeep

**Feature Branch**: `[021-safe-releases]`

**Created**: 2026-12-22

**Status**: Draft, waiting for Quan's approval

**Input**: Quan: "từ tài liệu chi tiết hãy soạn kế hoạch để tạo cái tiến theo đúng chuẩn speckit" (from the detailed review, prepare the plan for the improvements the proper spec-kit way). Covers items 3, 5, 6, 7, 16 and 20 of the review; see [the roadmap](../../docs/improvement-roadmap.md).

## Summary

Every merge to `main` goes live within two minutes in three places. The review of 2026-12-22 found that one of them (GitHub Pages) is published twice from two different sources, that the merged result is never tested itself, that there is no way back to an earlier version, and that nobody is told when a tool or library becomes unsafe. After this change a release is tested, visible, reversible and kept up to date.

The first step is a setting, not code: Quan switches the Pages source to "GitHub Actions" (already asked for by spec 018 FR-008). It does not have to wait for this spec.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Only a tested build goes live (Priority: P1)

Quan merges a pull request. The game goes live only after exactly that merged version has passed all checks, and every address shows the same version.

**Why this priority**: A broken live game reaches every family at once. On 2026-12-22 GitHub Pages was last published from the unbuilt source files after one merge and stayed that way for about 23 minutes.

**Independent Test**: Merge two pull requests that pass alone but fail together; nothing goes live and the failed run is visible.

**Acceptance Scenarios**:

1. **Given** a merge to `main` whose checks fail, **When** the release runs, **Then** no address changes and the run is shown as failed.
2. **Given** a successful release, **When** the version of each address is read, **Then** the hosted game, GitHub Pages and the offline package show the same commit.
3. **Given** a merge, **When** GitHub Pages is published, **Then** it is published once, from the built game.

---

### User Story 2 - Go back to an earlier version (Priority: P1)

A new version turns out to be bad shortly before a party. Quan puts the previous version back online and onto the laptop without changing code.

**Why this priority**: Today the only way back is another code change, and the offline package of the day before is gone.

**Independent Test**: Release two versions, return to the first one online and on the laptop, and play a round on each.

**Acceptance Scenarios**:

1. **Given** at least two releases, **When** Quan starts the way back and names the earlier version, **Then** the hosted game, its database rules and GitHub Pages return to that version together.
2. **Given** a laptop with internet, **When** the update command names an earlier version, **Then** that version is downloaded and started; without a name the latest one is taken as today.
3. **Given** a download that fails or is damaged, **When** the update command ends, **Then** the version already on the laptop still starts.

---

### User Story 3 - Outdated or unsafe parts are reported (Priority: P2)

Tools and libraries are checked automatically. Quan gets a pull request with the update, already tested.

**Why this priority**: The project has no known vulnerability today, but nobody would be told about the next one.

**Independent Test**: Let an outdated part be found; a pull request appears and runs the normal checks.

**Acceptance Scenarios**:

1. **Given** a library or build tool with a newer version, **When** the weekly check runs, **Then** updates arrive grouped in few pull requests, each with the normal checks.
2. **Given** a release, **When** it is repeated later from the same commit, **Then** it uses the same versions of all tools.

---

### User Story 4 - A newcomer finds the way (Priority: P3)

Someone who finds the public repository learns how to report a bug, report a security problem privately, and propose a change.

**Why this priority**: The repository is public but has no such instructions.

**Independent Test**: Open the repository as a stranger and find the three answers in under two minutes.

**Acceptance Scenarios**:

1. **Given** a new pull request, **When** it is opened, **Then** its form asks for the spec, the reason when there is none, and what was tested.
2. **Given** a new release, **When** someone opens the release list, **Then** it says in plain words what changed.

### Edge Cases

- The deploy key is missing or expired: the run says clearly that the hosted game was **not** updated. It must not look like a full success.
- One of the three places fails while the others succeed: the run fails and names the place.
- Two merges shortly after each other: the last one ends up live everywhere.
- Going back past a change of the database rules: the rules of the older version come back with it, and rooms created in between stay readable.
- The offline laptop has no internet: starting the game needs no new download.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A release MUST run only after all checks have passed on exactly the commit that is released.
- **FR-002**: The hosted game with its database rules, GitHub Pages and the offline package MUST come from one build, and each MUST be published by one route only.
- **FR-003**: After publishing, the release MUST check that every address shows the new version and that the home page opens, and MUST fail visibly if not.
- **FR-004**: If the hosted game was not updated for any reason, the run MUST NOT be reported as a full success.
- **FR-005**: Every release MUST have its own version and stay available for at least the last 10 releases, including the offline package.
- **FR-006**: Quan MUST be able to bring back any available release, with its database rules, in one action and without a code change.
- **FR-007**: `start-local update` MUST accept a version, keep "latest" as the default, check that the download is complete, and keep the installed version when it fails, on Windows, macOS and Linux.
- **FR-008**: All tools and actions used to check, build and deploy MUST have fixed versions recorded in the repository.
- **FR-009**: The permission used to deploy MUST be limited to publishing this game. It SHOULD NOT be a key that never expires.
- **FR-010**: Known vulnerabilities and new versions MUST be reported automatically, grouped to at most a few pull requests a week, and never merged without the normal checks.
- **FR-011**: Every library in the browser MUST be part of this reporting, including the database library that is copied by hand today, and MUST be loaded only from the game's own build (constitution II).
- **FR-012**: The repository MUST contain a contributing guide, a security contact, forms for issues and pull requests, and notes for every release.
- **FR-013**: The README MUST separate playing and setting up from developing, stay in Vietnamese, and start with a short English summary.

### Key Entities

- **Release**: one version of the game with its commit, date, notes, database rules and offline package.
- **Release target**: a place that shows the game: hosted game, GitHub Pages, offline laptop.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 10 releases in a row, all addresses show the same version within 10 minutes after the merge.
- **SC-002**: Quan returns to the previous version online in under 5 minutes, following the written steps.
- **SC-003**: The laptop gets a named earlier version with one command.
- **SC-004**: A known vulnerability in any part of the game is reported within 7 days.
- **SC-005**: No release uses a tool version that is not recorded in the repository.

## Relation to other work

- **Depends on**: None. It should come first, because every later change profits from a way back.
- **Changes to existing documents**: Updates as-built spec 016 (FR-006 to FR-008, FR-010) and spec 018 FR-014. Constitution VI is widened (test before release, way back), a MINOR version that needs Quan's approval with the plan.

## Assumptions

- The three places stay as they are; no separate test website is added.
- Quan changes repository settings and the deploy permission himself; the plan lists each step.
- Database rules and game are always released together, as today.
