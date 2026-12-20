# Feature Specification: Post-Game Feedback

**Feature Branch**: `[013-post-game-feedback]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document the existing short feedback form shown from a game."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Rate the game experience (Priority: P1)

A host or participant opens the short feedback form, rates the game, indicates whether they would play again, and optionally writes a comment.

**Why this priority**: Short feedback captures a player's immediate reaction after a session.

**Independent Test**: Open the feedback form, submit a rating and replay choice with a comment, then confirm a feedback entry is saved.

**Acceptance Scenarios**:

1. **Given** a game screen or completed-game view, **When** the user opens feedback, **Then** the form offers a one-to-five star rating, a replay choice, and a comment field.
2. **Given** a completed feedback form, **When** the user submits it, **Then** the app stores the feedback and confirms submission.
3. **Given** an optional comment, **When** the user enters up to 1500 characters, **Then** the comment is accepted with the rating and replay choice.

### Edge Cases

- The user MUST be able to close the form without submitting feedback.
- An empty optional comment MUST not prevent a rating and replay choice from being submitted.
- A comment longer than 1500 characters MUST not be accepted.
- A failed submission MUST show an error instead of a success confirmation.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST provide a short feedback form reachable from the game navigation and player end-of-game views.
- **FR-002**: The form MUST allow a rating from one to five stars.
- **FR-003**: The form MUST ask whether the user would play again, with yes, maybe, and no choices.
- **FR-004**: The user MUST be able to submit an optional comment of up to 1500 characters.
- **FR-005**: The app MUST store submitted feedback without requiring the user to open the separate public ideas page.
- **FR-006**: The app MUST show a submission result or error message.

### Key Entities *(include if feature involves data)*

- **Game feedback**: A submitted rating, replay intention, optional comment, and session context.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can submit a rating and replay choice without leaving the game flow.
- **SC-002**: A submitted comment within the length limit is saved with its rating.
- **SC-003**: The user receives a visible confirmation when feedback is submitted successfully.

## Assumptions

- Feedback is optional and does not block the user from leaving a finished game.
- Feedback from the short in-game form is distinct from ideas on the community roadmap.
