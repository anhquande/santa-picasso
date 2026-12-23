# Feature Specification: Readable for everyone, quick to open

**Feature Branch**: `[026-accessible-light-pages]`

**Created**: 2026-12-22

**Status**: Draft, waiting for Quan's approval

**Input**: Quan: "từ tài liệu chi tiết hãy soạn kế hoạch để tạo cái tiến theo đúng chuẩn speckit" (from the detailed review, prepare the plan for the improvements the proper spec-kit way). Covers items 17 and 19 of the review; see [the roadmap](../../docs/improvement-roadmap.md).

## Summary

Some texts have too little contrast, the game page cannot be enlarged, and drawings have no description for people who use a screen reader. Every player also downloads the administration page and the PDF export, which only hosts or Quan use. After this change the game is easier to read and opens with less data.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Everybody can read the screens (Priority: P1)

A grandparent joins on a phone, enlarges the text and reads every button.

**Why this priority**: The game is made for whole families.

**Independent Test**: Check all screens automatically and enlarge the page to 200% on a phone.

**Acceptance Scenarios**:

1. **Given** any screen in any language, **When** its contrast is checked, **Then** no text is below the limit.
2. **Given** a screen without a drawing board, **When** the player enlarges it, **Then** it grows and nothing is cut off.
3. **Given** the drawing board, **When** a child draws with several fingers or the palm on the glass, **Then** the page does not move or grow, as today.

---

### User Story 2 - Usable without seeing or touching (Priority: P2)

Someone uses a keyboard or a screen reader for joining, guessing and the results.

**Why this priority**: Guessing and telling do not need a drawing hand.

**Independent Test**: Join, guess and open the results with the keyboard only.

**Acceptance Scenarios**:

1. **Given** the keyboard only, **When** a player joins and guesses, **Then** every step is possible and the current position is visible.
2. **Given** a drawing in the results, **When** a screen reader reaches it, **Then** it says whose drawing it is and what the word was, but never before the word is revealed.

---

### User Story 3 - Players download only what they need (Priority: P2)

A player opens a join link over a slow mobile connection.

**Why this priority**: Guests join with their own phones, often on a weak connection.

**Independent Test**: Compare the data needed to open a join link before and after.

**Acceptance Scenarios**:

1. **Given** a join link, **When** it is opened for the first time, **Then** administration, exports and settings are not downloaded.
2. **Given** one of these parts is opened later, **When** the connection is slow or gone, **Then** a short waiting sign or a message appears, not an empty screen.
3. **Given** the offline laptop, **When** any part is opened, **Then** it works without internet.

### Edge Cases

- A new version goes live while a page is open: a part loaded later still works or asks to load the page again.
- The iPad enlarges the page by itself when a text field is touched.
- Descriptions must not give the word away during a turn, also not in the page's hidden texts.
- Reduced motion set on the device is respected, as today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Texts and controls MUST meet the contrast limits of WCAG 2.2 level AA on all screens.
- **FR-002**: Every screen except an active drawing board MUST allow enlarging to at least 200% without losing content.
- **FR-003**: The drawing board MUST keep today's protection against accidental moving and enlarging.
- **FR-004**: Joining, guessing, describing in text and the results MUST be usable with a keyboard and a visible position.
- **FR-005**: Pictures with content MUST have a description in the chosen language that never reveals a secret word; decoration is marked as such.
- **FR-006**: An automatic accessibility check MUST cover the home, join, lobby, drawing, guessing, result, album, help and ideas screens on every pull request.
- **FR-007**: Parts used only by hosts, the administrator or exports MUST NOT be part of the first download of a join link.
- **FR-008**: Every part MUST still come from the game's own build and work offline (constitution II).
- **FR-009**: The checks MUST fail when the first download grows beyond the limit set in the plan.
- **FR-010**: The colours and the character of the design MUST stay; only what is needed for contrast changes.

### Key Entities

- **First download**: all data a browser needs before the player can type a name.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The automatic check reports no serious problem on the screens of FR-006 (today 3 on the home page and 7 on the ideas page).
- **SC-002**: The compressed scripts for a join link are at least 20% smaller than today's 205 kB (without database library and texts).
- **SC-003**: A person using only the keyboard joins and guesses without help.
- **SC-004**: Drawing on Quan's iPad feels the same as before.

## Relation to other work

- **Depends on**: None. Best after 021, because parts loaded later depend on how releases are published.
- **Changes to existing documents**: Updates as-built specs 006 and 014. Constitution unchanged.

## Assumptions

- Drawing itself needs sight and a pointer and is not made accessible here.
- Quan checks the drawing board and the new colours on real devices.
