# Feature Specification: Visible errors and safe sending

**Feature Branch**: `[023-visible-errors]`

**Created**: 2026-12-22

**Status**: Draft, waiting for Quan's approval

**Input**: Quan: "từ tài liệu chi tiết hãy soạn kế hoạch để tạo cái tiến theo đúng chuẩn speckit" (from the detailed review, prepare the plan for the improvements the proper spec-kit way). Covers items 8 of the review; see [the roadmap](../../docs/improvement-roadmap.md).

## Summary

When something fails on a player's iPad, nobody finds out. The app shows a reload button at best, and 77 places in the code ignore an error silently, among them sending a guess and saving a drawing. After this change a player sees when something was not sent, the app tries again, and Quan can look up what went wrong.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Nothing gets lost silently (Priority: P1)

A child sends a guess while the Wi-Fi drops for a moment. The guess arrives when the connection is back, or the child sees that it was not sent.

**Why this priority**: A lost answer feels unfair and cannot be explained afterwards.

**Independent Test**: Interrupt the connection while sending a guess, a drawing and a voice clip; check each one.

**Acceptance Scenarios**:

1. **Given** a short interruption, **When** a player sends a guess, drawing, text or voice clip, **Then** it arrives once after the connection returns, if the turn is still running.
2. **Given** a sending that finally fails, **When** the player looks at the screen, **Then** a short message says so in their language and offers to try again.

---

### User Story 2 - Quan sees what went wrong (Priority: P1)

After a party Quan opens the admin page and sees the errors of the evening with version, screen and kind of device.

**Why this priority**: Bugs seen by guests can only be guessed at today.

**Independent Test**: Cause an error on a test device and find it in the list.

**Acceptance Scenarios**:

1. **Given** an unexpected error on any device, **When** it happens, **Then** a report appears in the admin page within a minute when the device is connected.
2. **Given** the same error many times, **When** the list is opened, **Then** it is one entry with a count.

---

### User Story 3 - Errors of an offline party are not lost (Priority: P2)

Errors at a party without internet are kept on the laptop.

**Why this priority**: Offline parties are where problems are hardest to repeat.

**Independent Test**: Cause an error in offline mode and open the list on the laptop.

**Acceptance Scenarios**:

1. **Given** offline mode, **When** an error happens on an iPad, **Then** it is listed on the laptop's admin page.

### Edge Cases

- Reporting itself fails: the game goes on and no further report is made about it.
- An error repeats in a loop: a device sends only a limited number of reports.
- A guess arrives after the end of the turn: it is not counted, as today.
- Sounds, the screen lock and saved settings of the browser may fail without a message when the game goes on without them.
- The report is made before the connection exists: it is sent later or dropped after a day.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Guesses, drawings, story steps, voice clips, chat messages, card choices and referee decisions MUST NOT fail silently.
- **FR-002**: Such an action MUST be tried again after a short interruption and MUST NOT be counted twice.
- **FR-003**: If it finally fails, the player MUST see a short message in their language, without losing the drawing or text.
- **FR-004**: Every unexpected error MUST be reported with time, game version, screen, mode and kind of browser.
- **FR-005**: A report MUST NOT contain names, drawings, texts, voices, PINs or full links with a room code.
- **FR-006**: The number and size of reports MUST be limited per device, and reports MUST be deleted after 30 days.
- **FR-007**: Only the administrator MUST be able to read or delete reports; any device may add one.
- **FR-008**: The admin page MUST list reports grouped by error, newest first, with version and count.
- **FR-009**: Reporting MUST work online and offline without another service on the internet.
- **FR-010**: Every place that still ignores an error on purpose MUST say why in the code, and the checks MUST refuse new ones without a reason.

### Key Entities

- **Error report**: one kind of error with version, screen, device kind, count and last time; names no person.
- **Pending action**: something a player sent that has not arrived yet.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a test with 20 interruptions of 5 seconds, no guess, drawing or clip is lost without a message and none is counted twice.
- **SC-002**: A caused error is visible in the admin page within 1 minute online and offline.
- **SC-003**: No report contains a name, a text of a player or a room code.
- **SC-004**: No error is ignored in the code without a stated reason.

## Relation to other work

- **Depends on**: 022, because only the administrator may read reports (FR-007). Story 1 does not depend on it and can go first.
- **Changes to existing documents**: Updates as-built specs 004, 005, 006, 011 and 015. Adds a database path, covered in the rules in the same change (constitution III).

## Assumptions

- No outside error service is used, because of constitution II and the children's data.
- Quan looks at the list himself; there are no messages by email or phone.
