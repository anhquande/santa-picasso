# Feature Specification: Keep the Room Code When Switching Games

**Feature Branch**: `claude/project-thread-0l0cir`

**Created**: 2026-12-22

**Status**: Approved by Quan (project thread, 2026-12-22), implemented in the same pull request

**Input**: Quan, 2026-12-22 (translated from Vietnamese): "I created a room for Activity. After one game, on the screen where one can play again, I chose another game, Telephone, and it made a different room code. I want it to keep the same code, so that the people who are in the room do not have to scan a code for another room. They stay in the room and it changes to the other game."

## What happens today

- The final screen of the host offers "Play again" and the album, but no other game.
- The host therefore goes back with ⬅ and lands on the list of games. A tile there always asks for a new PIN and creates a new room with a new code. The players stay behind in the old room. (Reproduced on 2026-12-22 with Activity, then Telephone.)
- Changing the game inside one room already works, but only in the lobby: "Play again", then the "Game" menu. The devices of the players follow by themselves. Nothing on the final screen points to it.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Another game from the final screen (Priority: P1)

When a game is over, the host presses "Play another game" next to "Play again", picks one of the other games, and the whole room moves to the lobby of that game. The room code stays.

**Why this priority**: This is the request: nobody has to scan again.

**Independent Test**: Finish a game of Activity with two players, pick Telephone on the final screen, and check that the code is the same and both players are in the waiting room of Telephone without touching their devices.

**Acceptance Scenarios**:

1. **Given** the final screen of any of the four games, **When** the host presses "Play another game", **Then** the other three games are offered by name.
2. **Given** that choice, **When** the host picks a game, **Then** the lobby of that game opens with the same room code and without asking for a PIN.
3. **Given** players of Activity, **When** the host picks Telephone (or the other way round), **Then** they are in the new waiting room with the same name and avatar, without scanning, typing or tapping.
4. **Given** players of Activity or Telephone, **When** the host picks a Blind Draw game, **Then** their devices show the choice of teams of the same room, because this game needs a team.
5. **Given** the teams of a Blind Draw game, **When** the host picks Activity or Telephone, **Then** each connected device enters with its saved name, or is asked for a name if it has none.
6. **Given** the choice of games is open, **When** the host cancels, **Then** the final screen is unchanged.

---

### User Story 2 - The list of games keeps the room (Priority: P2)

A host who leaves the final screen or the lobby with ⬅ and picks a game from the list on the home page also stays in the room, as long as somebody is waiting there.

**Why this priority**: This is the way Quan took. The new button makes it rarer, but the habit would still split the party.

**Independent Test**: Finish a game, go back to the list of games, pick another game, and check the code. Repeat after all players have left: now a new room is created.

**Acceptance Scenarios**:

1. **Given** the last room of this host is open, is in the lobby or finished, and another device is still connected to it, **When** the list of games opens, **Then** it says that the next game is played in that room and shows its code.
2. **Given** that note, **When** the host picks a game, **Then** the same room opens in the lobby of that game, without a new PIN.
3. **Given** that note, **When** the host chooses "New room instead" and picks a game, **Then** a new room is created as today.
4. **Given** nobody else is connected to the last room, or it is closed or deleted, **When** the host picks a game, **Then** a new room is created as today.

### Edge Cases

- A game is still running in the last room: the list of games MUST NOT end it. It creates a new room as today; the running game can be resumed from the home page.
- The host switches right after the end, before the game is saved: the finished game MUST still be in the album.
- A player is offline during the switch: opening the old link again MUST lead to the new game in the same room.
- Blocked players stay blocked after the switch.
- Spectators see the lobby of the new game without a new link.
- The host's device is away and a player leads the game: that player can start the same game again as today, but cannot change the game.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The final screen of every game MUST offer the host "Play another game" next to "Play again". Players and spectators MUST NOT see it.
- **FR-002**: Choosing another game MUST keep the room code, the PIN, the saved games, and the links and QR codes already handed out.
- **FR-003**: Connected devices MUST move to the new game without scanning or typing a code. Names and avatars MUST be kept between Telephone and Activity.
- **FR-004**: The list of games on the home page MUST use the host's last room when it is open, not in the middle of a game, and at least one other device is connected to it.
- **FR-005**: In that case the list MUST show the room code and offer a new room instead.
- **FR-006**: In all other cases the list MUST create a new room as today.
- **FR-007**: Switching games MUST NOT lose the finished game from the album.
- **FR-008**: The settings of Activity (word list, ages, times) MUST still be there when the host comes back to Activity in the same room.
- **FR-009**: New texts MUST exist in Vietnamese, English, German and French.
- **FR-010**: The feature MUST work online, with the offline laptop, and in test mode.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A party plays all four games one after the other with one room code, and every player scans at most once.
- **SC-002**: From the final screen, the host reaches the lobby of another game with two clicks.
- **SC-003**: Players of Activity and Telephone are in the next waiting room within 5 seconds, without touching their devices.

## Assumptions

- The existing way of moving devices when the game changes in the lobby stays as it is; this feature makes it reachable from the final screen and the list of games.
- The "Game" menu in the lobby stays.
- Being connected is what counts as "still in the room", so a room from last week is not reused by accident.
- Updates in the same pull request: spec 001 (User Story 2, FR-013) and the baseline notes about switching games.
