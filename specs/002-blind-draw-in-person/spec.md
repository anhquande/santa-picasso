# Feature Specification: Blind Draw in Person

**Feature Branch**: `[002-blind-draw-in-person]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document the existing in-person Blind Draw game."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Play a blind drawing round (Priority: P1)

The host shows a reference picture on a shared screen. One player from each team draws on a separate device without seeing that picture while teammates describe it.

**Why this priority**: This is the core in-person game and the main reason a group creates a room.

**Independent Test**: Start an in-person room with two teams, submit a drawing from each team, and confirm that the host can reveal and score both.

**Acceptance Scenarios**:

1. **Given** the in-person mode lobby, **When** the host selects two, three, or four teams and starts the game, **Then** the host sees the reference and the active teams see their drawing boards.
2. **Given** a player drawing during a round, **When** the player submits or the timer ends, **Then** the drawing is available for the host to reveal.
3. **Given** each team's drawing is revealed, **When** applause scoring is measured or entered manually, **Then** the round result shows the score for every active team.

---

### User Story 2 - Score rounds and choose a champion (Priority: P2)

The host presents each team's drawing in turn and the room scores it with applause. The game reports round results and the final champion.

**Why this priority**: Shared scoring makes the drawings into a playable party competition.

**Independent Test**: Complete multiple rounds with different and tied clap scores, then compare the round and final results.

**Acceptance Scenarios**:

1. **Given** a reveal screen, **When** the host starts applause measurement, **Then** the app calibrates background noise, counts down, and displays applause above that baseline.
2. **Given** the microphone is unavailable or inaccurate, **When** the host uses manual scoring, **Then** the entered score is used for that drawing.
3. **Given** equal top scores in a round, **When** the round result is calculated, **Then** all tied leaders receive the round win; if all scores are equal, the round is a draw.
4. **Given** the final round is complete, **When** the champion is shown, **Then** the champion is based on rounds won and the screen also shows total claps.

---

### User Story 3 - Let spectators follow and score (Priority: P3)

People who are not drawing can open a spectator link to follow the host screen and, when enabled, contribute applause from their own devices.

**Why this priority**: Spectators let a larger room take part without occupying a team drawing slot.

**Independent Test**: Open the spectator link from another device, follow a reveal, and join applause when audience scoring is enabled.

**Acceptance Scenarios**:

1. **Given** a spectator link, **When** a viewer opens it, **Then** the viewer sees the current host presentation without host controls.
2. **Given** spectator applause is enabled, **When** a viewer joins during a reveal, **Then** the viewer's measured applause contributes to that team's score.
3. **Given** spectator applause is disabled, **When** a viewer opens a reveal, **Then** no audience microphone scoring control is offered.

### Edge Cases

- If a team submits no drawing, the host MUST still be able to finish scoring the reveal with a manual score.
- If microphone access is unavailable, manual scoring MUST remain available.
- If all active teams receive the same applause score, the result MUST show a draw rather than an arbitrary winner.
- A team count change MUST only affect the lobby before the game starts.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The host MUST be able to configure two to four teams, the drawing duration, the number of rounds, and the applause duration before starting.
- **FR-002**: The host view MUST show the reference picture during a round while each team drawing view hides it.
- **FR-003**: Each active team MUST have one drawing device for a round.
- **FR-004**: The app MUST save a team's submitted drawing and make it available to the host for reveal and scoring.
- **FR-005**: The host MUST be able to measure applause using a microphone or enter a score manually.
- **FR-006**: Applause measurement MUST establish a noise baseline before counting and show a live score.
- **FR-007**: The host MUST be able to enable or disable spectator applause.
- **FR-008**: The app MUST rotate the order in which teams are revealed between rounds.
- **FR-009**: The app MUST show each team's clap score, round winner or shared winners, and cumulative rounds won.
- **FR-010**: The final champion MUST be determined by rounds won; total claps MUST be shown as additional information only.
- **FR-011**: Results MUST identify ties clearly and show each team's score so that an equal result is understandable.
- **FR-012**: Player devices MUST show every team’s claps after a round and every team’s rounds won at the end, with their own team marked.
- **FR-013**: When teams share the top, the result MUST say so in words and fit all pictures on the screen.
- **FR-014**: The host MAY pick a team in the lobby and describe for it; the team card MUST then show the host's name. The host cannot draw on the shared screen.

### Key Entities *(include if feature involves data)*

- **Team**: One of up to four competing groups, with a name, drawing device, and round scores.
- **Round**: A timed drawing and reveal sequence with a reference, team drawings, applause scores, and outcome.
- **Applause score**: A measured or manually entered value associated with one team's revealed drawing.
- **Spectator**: A read-only viewer who may contribute applause when the host enables it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A host can complete a round with two to four teams and display every submitted drawing and its score.
- **SC-002**: A team without a drawing can still be scored manually, so microphone access is not required to complete the game.
- **SC-003**: Round ties and final standings are visible on both the host result and participant result views.
- **SC-004**: A spectator can follow the live presentation without gaining host controls.

## Assumptions

- The in-person mode uses one shared host screen and one drawing device per team.
- The host chooses how long applause is measured; the microphone is available only in a supported secure browser context.
- The built-in references and host-managed custom pictures are both valid picture sources.
