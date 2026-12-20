# Feature Specification: Activity Drawing and Guessing Game

**Feature Branch**: `[005-activity]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document the existing Activity game."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Draw a selected word and collect guesses (Priority: P1)

Players take turns choosing a word and drawing or describing it. Other players watch the current work and submit guesses; correct guesses move players along the shared race track.

**Why this priority**: The timed word, drawing, and guessing loop is the core of Activity.

**Independent Test**: Start with two players, complete one drawing turn, enter a correct guess, and confirm the turn and positions update.

**Acceptance Scenarios**:

1. **Given** at least two eligible players, **When** a turn begins, **Then** the current player can choose one of three words of different point values.
2. **Given** no word is chosen before the 30-second choice period ends, **When** the period expires, **Then** a medium-value word is selected automatically.
3. **Given** an active drawing turn, **When** another player enters a correct answer, **Then** that player earns the word's movement points and the turn ends.
4. **Given** the option to award movement to the drawer is enabled, **When** another player guesses correctly, **Then** the drawer also advances.
5. **Given** a game in progress, **When** a player reaches the finish position first, **Then** that player is declared the winner.

---

### User Story 2 - Use age and communication options (Priority: P2)

The host can choose age-appropriate words and optional voice-related settings so younger players and players who prefer speaking can take part.

**Why this priority**: Age filtering and optional voice input make the game usable by a wider range of party guests.

**Independent Test**: Select an age range, start turns, and verify that the chosen words meet the configured age range; then try available voice or buzzer answers.

**Acceptance Scenarios**:

1. **Given** one or more age groups selected, **When** the deck is dealt, **Then** each offered word meets the selected age range.
2. **Given** word description is enabled, **When** the player chooses it instead of drawing, **Then** other players can still submit guesses.
3. **Given** voice-answer support is enabled and available, **When** a player uses the voice answer or buzzer control, **Then** the answer is available to the referee for judging.
4. **Given** the host chooses not to play, **When** the game starts, **Then** the host can still control and oversee turns.

### Edge Cases

- A room with fewer than two eligible players MUST not start Activity.
- If the active player does not choose a card in time, a medium-value word MUST be selected automatically.
- If automatic answer matching misses a valid answer, the host MUST be able to confirm it.
- If a player joins after the game starts, that player MUST not enter the current game's active player ring.
- If a blocked player is drawing when blocked, the turn MUST end and the game MUST continue to the next eligible turn.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Activity MUST support at least two players, with one active player drawing or describing a selected word and the others guessing.
- **FR-002**: At the start of a turn, the active player MUST be offered three words worth one, two, or three movement points.
- **FR-003**: If the player does not choose within 30 seconds, the game MUST select a two-point word.
- **FR-004**: The host MUST be able to configure the drawing duration and whether the drawer advances after a correct guess.
- **FR-005**: The game MUST let other players see the current drawing and submit text guesses during a drawing turn.
- **FR-006**: Guess matching MUST ignore letter case, accents, and whitespace differences.
- **FR-007**: The first accepted correct guess MUST end the turn and advance that guesser by the word's point value.
- **FR-008**: The host MUST be able to confirm a valid answer that automatic matching did not recognize.
- **FR-009**: The game MUST support an optional describe-out-loud turn mode and optional voice-answer or buzzer controls when enabled.
- **FR-010**: The host MUST be able to see the selected answer, review cheating calls, skip or end a turn, and oversee the game.
- **FR-011**: The host MUST be able to include or exclude themselves as a player.
- **FR-012**: The game MUST allow the host to select age groups and use a word deck appropriate to those groups.
- **FR-013**: The game MUST declare the first player to reach the configured finish position as the winner; the default finish is 15 positions.
- **FR-014**: A player who joins after the game starts MUST be treated as a spectator for that game.
- **FR-015**: Completed turns and drawings MUST be available through the game archive.
- **FR-016**: Activity MUST be able to continue its shared turn flow when the host device is absent or replaced.

### Key Entities *(include if feature involves data)*

- **Player**: A named participant with an avatar, position, points, and turn history.
- **Word card**: A selectable word with a difficulty value, answer alternatives, and age suitability.
- **Turn**: A timed word selection, drawing or description, guesses, and result.
- **Game position**: A player's current place on the race track.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A game with two or more players can complete a turn from word selection to an accepted guess or timeout.
- **SC-002**: Accepted guesses advance the correct player by the displayed word value.
- **SC-003**: The host can complete a game without playing and can optionally join as a player.
- **SC-004**: The final result identifies a player who reached the finish position first.
- **SC-005**: An Activity turn can continue and resolve when the host device is absent.

## Assumptions

- The host chooses one word deck before a game starts; available deck behavior is described in the Activity Word Decks spec.
- Voice features are optional and depend on microphone access.
- The game uses one shared language selected by the host for its word cards.
