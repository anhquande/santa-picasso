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

---

### User Story 3 - Draw cards from a pile and swap a card (Priority: P2)

The drawer pulls a card from a face-down "New cards" pile, sees three words on it, and may put the card on a face-up "Used" pile to draw a fresh one before choosing. Everyone else only sees the card's back and, after the choice, its point value.

**Why this priority**: Kids often get a word they do not know; swapping a card keeps the turn going without revealing the answer.

**Independent Test**: Start a turn, swap the card twice, open the used pile on another device, pick a word, and confirm the word is never shown to guessers.

**Acceptance Scenarios**:

1. **Given** the drawer's card is shown, **When** the drawer taps the "New cards" pile, **Then** the old card slides to the "Used" pile, a new card is dealt, and the 30-second choice timer restarts.
2. **Given** any device, **When** a player opens the "Used" pile, **Then** it lists earlier cards newest first, and the card being drawn right now only appears after its turn ends.
3. **Given** a word was drawn in an earlier game in the same room, **When** new cards are dealt, **Then** that word is not offered again until every other word has been used.
4. **Given** the drawer and the guessers use different languages, **When** the card is shown, **Then** each word also appears in the other languages, and a guess in any supported language counts.

---

### User Story 4 - Keep scoring fair with hints and speed points (Priority: P2)

Hints help when nobody guesses, and points reward fast guessers, so two players are not always tied.

**Why this priority**: Playtests showed endless ties and stuck turns without hints.

**Independent Test**: Let a turn run past one third and two thirds of the drawing time and check the hints and points; then guess right quickly in another turn and slowly in a third.

**Acceptance Scenarios**:

1. **Given** hints are enabled, **When** one third of the drawing time has passed, **Then** everyone sees the word's topic and the turn is worth one point less; at two thirds a clue that never contains the answer appears and the value drops by one more, never below one.
2. **Given** a correct guess within the first 15 seconds, **When** the turn ends, **Then** the guesser gets the full value; later guesses get linearly fewer points down to one at time-up.
3. **Given** a correct guess, **When** the turn ends, **Then** the drawer gets the card's full value (when the drawer-moves option is on), whatever the speed or hints.
4. **Given** time runs out or the turn is skipped, **When** the turn ends, **Then** nobody scores and nobody loses points.

---

### User Story 5 - Judge answers fairly (Priority: P2)

The drawer and the referee (the host device) can confirm answers, and the result proves why it counts.

**Why this priority**: Kids type near-misses and argue about results; the referee needs to see the answer and act on cheating.

**Independent Test**: Type a guess that contains the answer, mark a non-matching guess by hand, hold the peek button, and call cheating after a right guess.

**Acceptance Scenarios**:

1. **Given** a guess contains the whole answer (for example "ice skating shoes" for "ice skating"), **When** it is sent, **Then** it counts as right; very short answers must appear as a whole word.
2. **Given** a right guess, **When** the turn ends, **Then** every device shows who guessed, what they typed, and which language form of the answer it matched; a guess marked by hand is labelled as such.
3. **Given** the drawer's board, **When** the drawer taps ✔ and chooses a player, or ⏭️ and confirms, **Then** that player wins the turn, or the turn is skipped.
4. **Given** the host device on the projector, **When** the referee holds the 👁 button, **Then** the word and its alternatives show only while it is held.
5. **Given** a turn being drawn, or a finished turn with a right guess, **When** the referee calls 🚩 cheating, **Then** the turn ends without points and any moves from it are taken back.
6. **Given** a right guess arrives just before time-up, **When** the referee only sees it late, **Then** it still counts if it was sent before time-up plus two seconds.

---

### User Story 6 - Follow the race and finish the game (Priority: P3)

Everyone follows the race on a castle road map, sees a shared countdown to the next turn, and the host can end the game early.

**Why this priority**: Players need to see who leads and parties often run out of time.

**Independent Test**: Finish a turn and watch the countdown on two devices; press Next early; end the game early with two players tied at the top.

**Acceptance Scenarios**:

1. **Given** a finished turn, **When** the done view shows, **Then** every device counts down the same 15 seconds to the next turn, and pressing Next stops the countdown everywhere.
2. **Given** a game in progress, **When** the host taps 🏁 and confirms, **Then** the game ends, the unfinished turn does not count, and everyone tied at the top is champion (no champion if nobody scored).
3. **Given** the host view, **When** players move, **Then** their avatars walk along a road map to the castle so the leader is easy to see.
4. **Given** a drawing turn, **When** the drawer taps one of ten emoji, **Then** guessers and the host see it as a big bubble that floats over the drawing once.
5. **Given** a drawing turn, **When** the host pauses, **Then** the timer and hints stop until it resumes.

### Edge Cases

- A room with fewer than two eligible players MUST not start Activity.
- If the active player does not choose a card in time, a medium-value word MUST be selected automatically.
- If automatic answer matching misses a valid answer, the host MUST be able to confirm it.
- If a player joins after the game starts, that player MUST not enter the current game's active player ring.
- If a blocked player is drawing when blocked, the turn MUST end and the game MUST continue to the next eligible turn.
- The lobby MUST NOT allow a choice without any card type. A room saved earlier with both types switched off MUST count as both switched on.
- If only description cards are on, every turn MUST be a describe-out-loud turn, including automatic picks; a device without a microphone MUST tell the describer to speak out loud in the room.
- The «I know!» (🙋) voice-answer button MUST stay hidden unless the host switches it on in the lobby (default off).
- While a 🙋 answer is being judged, the turn MUST pause and typed guesses MUST not win; a wrong 🙋 answer MUST block that player's 🙋 button for 10 seconds.
- An early end or cheating call MUST not undo a turn that has already been followed by a new turn.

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
- **FR-017**: The drawer MUST be able to swap the dealt card for a new one any number of times; swapped cards MUST be visible to everyone on a "Used" pile, and the current card MUST never be shown to guessers.
- **FR-018**: A word that was drawn MUST not be offered again in the same room, across games, until the whole word bank is used up.
- **FR-019**: Guesses MUST be accepted in any of the four languages; a guess counts when it contains the whole answer after dropping case, accents, punctuation, spaces, and leading articles.
- **FR-020**: When hints are on, the game MUST show the topic at one third and a clue at two thirds of the drawing time, each lowering the turn value by one point, never below one.
- **FR-021**: A correct guesser MUST receive full points within the first 15 seconds of drawing time and linearly fewer afterwards, at least one; the drawer MUST receive the card’s full value when the drawer-moves option is on.
- **FR-022**: The host MUST be able to choose drawing cards, description cards, or both (the default) with one control in which exactly one of the three is always chosen; with both, the player chooses per turn. (Changed by [031](../031-one-card-type/spec.md).)
- **FR-023**: The drawer MUST be able to confirm a guesser by hand or skip the turn from the drawing board.
- **FR-024**: The result of a right guess MUST show what the guesser typed and which language form of the answer it matched.
- **FR-025**: The referee MUST be able to call cheating, which ends the turn with no points and reverses any moves of that turn.
- **FR-026**: The drawer MUST be able to send one of ten reaction emoji while drawing, with a one-second cooldown.
- **FR-027**: All devices MUST show the same next-turn countdown (15 seconds), and a manual Next MUST stop it everywhere.
- **FR-028**: The host MUST be able to end the game early; the champions are the unblocked players tied at the top.
- **FR-029**: The host view MUST show player positions on a road map that ends at a castle, with walking animation when players move.
- **FR-030**: A correct guess sent before time-up MUST still count when the referee processes it up to two seconds late.
- **FR-031**: While an on-screen keyboard covers part of the screen, the guessing view MUST shrink to the area above it, so the live drawing and the text box stay visible; it returns to full size when the keyboard closes.
- **FR-032**: The game MUST NOT start while a connected, unblocked player is changing name or avatar on the waiting screen (spec 030).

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
- The game uses one shared card language selected by the host; guesses still count in any supported language.
