# Feature Specification: Blind Draw Online

**Feature Branch**: `[003-blind-draw-online]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document the existing remote, two-device-per-team Blind Draw mode."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pair a drawing player with a guide (Priority: P1)

Each team joins with one drawing device and at least one guide device. The guide sees the reference and the team's live drawing; the drawing player sees the board and incoming guidance.

**Why this priority**: The separate guide and drawing roles make remote Blind Draw possible.

**Independent Test**: Join one team as a drawer and guide, start a round, send a hint, and confirm that the drawing and hint appear in the intended views.

**Acceptance Scenarios**:

1. **Given** a team invitation, **When** one participant joins as drawer and another as guide, **Then** each receives the screen for that role.
2. **Given** a guide view, **When** a round starts, **Then** the guide sees the reference and the team's drawing as it changes.
3. **Given** a drawer view, **When** a guide sends text or a quick hint, **Then** the hint appears above the drawing board.
4. **Given** an online room, **When** the host starts before a team has a drawer and at least one guide, **Then** the game remains unavailable to start.

---

### User Story 2 - Communicate with text or voice (Priority: P2)

Guides send written descriptions, quick prompts, or short voice messages to help the drawer recreate the reference.

**Why this priority**: The guidance channel is the main interaction between the two remote roles.

**Independent Test**: Send each guidance type during a round and confirm it is available to the drawer, including replaying a voice message.

**Acceptance Scenarios**:

1. **Given** an active round, **When** a guide sends a written description or quick prompt, **Then** it is delivered to that team's drawer.
2. **Given** a supported recording context, **When** a guide sends a voice message of up to 60 seconds, **Then** the drawer can play it and replay it.
3. **Given** an active round, **When** the drawer submits or time expires, **Then** the host can reveal and score the drawing using the team scoring flow.

### Edge Cases

- A team without a drawing device or without a guide MUST keep the start action unavailable.
- A voice recording that is unavailable or denied MUST not prevent the guide from sending written prompts.
- A replacement drawer MUST use the host-issued one-time link when the existing device is still active.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The online mode MUST provide separate drawing and guide roles for each team.
- **FR-002**: Each team MUST have exactly one active drawing device and may have multiple guide devices.
- **FR-003**: The drawing view MUST hide the reference picture.
- **FR-004**: The guide view MUST show the reference picture and the team's current drawing.
- **FR-005**: A guide MUST be able to send text guidance and quick prompts to the paired drawer.
- **FR-006**: A guide MUST be able to record and send a voice message up to 60 seconds when voice recording is available.
- **FR-007**: The drawing view MUST show incoming guidance and allow voice messages to be replayed.
- **FR-008**: The host MUST be able to invite participants with a shared room link and links for individual team roles.
- **FR-009**: The host MUST NOT be able to start until every active team has one drawer and at least one guide.
- **FR-010**: An occupied drawer slot MUST not be silently taken by another device.
- **FR-011**: The online mode MUST use the same reveal, applause or manual scoring, and result rules as in-person Blind Draw.
- **FR-012**: The host MAY play on the host device as the drawer or a guide of one team. During the round the host's screen MUST then show only what that role may see, with the host's buttons; it is the shared screen again for the reveal.
- **FR-013**: While an on-screen keyboard covers part of the screen, the guide view MUST shrink to the area above it, so both pictures and the text box stay visible; it returns to full size when the keyboard closes.

### Key Entities *(include if feature involves data)*

- **Team**: A competing group with a single drawer and one or more guides.
- **Guide message**: Text, quick prompt, or voice message sent by a guide to their team's drawer.
- **Live drawing**: The current drawing state shared between the drawer, guides, and host.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every team that starts a round has one drawer and at least one guide.
- **SC-002**: A guide can view the reference and current drawing while the drawer cannot view the reference.
- **SC-003**: Text and quick prompts reach the correct drawer, and supported voice messages can be replayed.
- **SC-004**: Completed online drawings appear in the host reveal and scoring flow.

## Assumptions

- Participants use the shared game room and choose their team and role through an invitation or join flow.
- Voice recording requires a browser context that grants microphone access; written guidance remains available without it.
- Team scoring follows the in-person Blind Draw rules.
