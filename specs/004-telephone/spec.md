# Feature Specification: Telephone Drawing Game

**Feature Branch**: `[004-telephone]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document the existing Telephone drawing game, Tam sao thất bản."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pass a story around the player circle (Priority: P1)

At least three players join with their own devices. Each player starts with an idea and description; the description and later drawings pass to the next player, who alternates between drawing and describing what they received.

**Why this priority**: Passing a story through different interpretations is the defining game loop.

**Independent Test**: Start with three players and advance one story through all players, confirming that each step receives the previous step's content.

**Acceptance Scenarios**:

1. **Given** at least three players in the lobby, **When** the host starts, **Then** the app assigns each player a place in a circular order.
2. **Given** a player's turn to describe, **When** the player submits text or a voice message, **Then** the next player receives that description.
3. **Given** a player's turn to draw, **When** the player submits a drawing, **Then** the next player receives that drawing and can describe it.
4. **Given** a timed step, **When** the player finishes early or the timer expires, **Then** the step advances and the chain continues.

---

### User Story 2 - Reveal the completed stories (Priority: P2)

After the final step, the host presents each story in order so the group can compare the original idea with each later description and drawing.

**Why this priority**: The final reveal makes the chain of changing interpretations visible to the group.

**Independent Test**: Finish a story with text, voice, and drawing steps, then navigate its presentation from start to finish.

**Acceptance Scenarios**:

1. **Given** one or more completed stories, **When** the host opens the presentation, **Then** each story is shown as an ordered sequence of descriptions and drawings.
2. **Given** a story step that includes voice, **When** that step is presented, **Then** its audio can play.
3. **Given** a room without the host device, **When** a player holds the active game lead, **Then** the game can continue from its shared current step.

---

### User Story 3 - Watch the stories unfold on every device (Priority: P2)

After the last step, every device (host, players, spectators) plays the stories on its own, like a chat: a "… is typing / drawing / recording" bubble, then the step, with text typed out letter by letter and voice played automatically.

**Why this priority**: Players want to follow along on their own screen without waiting for the host.

**Independent Test**: Finish a three-player game, pause and resume on one phone, show a whole story at once, and confirm the other devices are not affected.

**Acceptance Scenarios**:

1. **Given** the game has ended, **When** a device shows the stories, **Then** they play automatically one story after another, each step staying long enough to read, listen, or look.
2. **Given** a story is playing, **When** the viewer pauses, taps "show all", or picks another story tab, **Then** only that device changes.
3. **Given** all stories have played, **When** the viewer taps watch again, **Then** playback restarts.
4. **Given** a game is still running, **When** the host looks at the host screen, **Then** it shows progress only and no story content.

### Edge Cases

- A room with fewer than three eligible players MUST not start Telephone.
- A step that reaches its time limit MUST be submitted automatically so the story does not wait indefinitely.
- If a player is skipped or blocked, later story steps MUST continue for the remaining players.
- If the host device disappears, the active game step MUST remain recoverable by the room.
- Two players MUST not use the same name in a room; names are compared ignoring case and extra spaces but keeping accents, and a free name is suggested.
- If a step was left empty, the next player MUST receive the latest earlier content of that story.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The game MUST require at least three players, each joining with a name and a device.
- **FR-002**: The game MUST assign players a circular order and pass each story to the next player in that order.
- **FR-003**: Players MUST alternate between describing received content and drawing received descriptions.
- **FR-004**: A description MUST be submittable as text and may be recorded as voice where recording is available.
- **FR-005**: Each description or drawing step MUST have its own timer; the host's default for both step types is 60 seconds.
- **FR-006**: A player MUST be able to submit a step early, and an expired timer MUST submit the step automatically.
- **FR-007**: The game MUST show players their current step and progress without exposing unrelated future steps.
- **FR-008**: The host MUST be able to pause, skip a step, and present completed stories.
- **FR-009**: The game MUST preserve current step completion so play can continue if the host device is absent or replaced.
- **FR-010**: The game MUST save completed story chains for later viewing and export through the game archive.
- **FR-011**: Every device MUST play the finished stories independently, with typing indicators, typewriter text, automatic voice playback, pause, show-all, story tabs, and watch again.
- **FR-012**: While the game runs, the host screen MUST show each player’s progress without revealing story content.
- **FR-013**: Player names MUST be unique within a room, and the join form MUST flag a taken name while typing and suggest a free one.
- **FR-014**: The game MUST advance a step when every entry is done, when the remaining players are offline, or 12 seconds after time-up.
- **FR-015**: The host MUST be able to play on the host device (on by default, the choice is shared with Activity). The host's screen MUST show the host's own step with pause and skip, and the progress once it is handed in.
- **FR-016**: While an on-screen keyboard covers part of the screen, the describing view MUST shrink to the area above it, so the received picture, the text box and Done stay visible; it returns to full size when the keyboard closes.
- **FR-017**: The game MUST NOT start while a connected, unblocked player is changing name or avatar on the waiting screen (spec 030).

### Key Entities *(include if feature involves data)*

- **Player**: A named participant with a position in the circular order.
- **Story**: One chain that begins with an idea and contains its successive descriptions and drawings.
- **Story step**: A timed description or drawing produced by a player from the previous chain item.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A room with three or more players can advance a story through its player order.
- **SC-002**: Every completed step is visible in the correct order during the final presentation.
- **SC-003**: A story can contain both written and voice descriptions as well as drawings.
- **SC-004**: The game can continue through its current step when the host device is absent.

## Assumptions

- A host who plays keeps the others from seeing the host's screen; the lobby reminds the host of it.
- All joined players use the same room and game language is selected by the host.
- Voice capture depends on browser microphone permission and context.
