# Feature Specification: One Back Button, Always at the Same Place

**Feature Branch**: `029-consistent-back-button`

**Created**: 2026-12-23

**Status**: Approved by Quan on 2026-12-23, the host's device follows the 5-second rule too

**Input**: Quan, 2026-12-23: "i want the navigation BACK is consistent and should be in the same position (top left), the only difference is when the player in the room to wait or to play he needs to press the button 5 seconds to confirm that he really wants to go back to avoid accidental click"

## What happens today

| Screen | Place of Back | Look | Press |
| --- | --- | --- | --- |
| Help, settings, admin, album | Top right | Text button "← Back" | Tap |
| List of games; join form without a team | Below the card | Underlined link | Tap |
| Joining by room code, link or QR code | None | | |
| Closed or missing room | Below the card | Link "Home" | Tap |
| Ideas page | Top left | Text button "Back to the game" | Tap |
| Waiting screen | Top left | Round ⬅ | Tap, leaves at once |
| Describing or guessing | Top left | Round ⬅ | Tap, then a question during a game |
| Drawing board | Top left | Round ⬅ | Hold for 5 seconds |
| Map, stories and results on a player's device | Top left | "⬅ Home" | Tap, then a question during a game |
| Big screen of the host | Top left | "⬅ Home" | Tap, then a question during a game |
| Spectator | Top left | "⬅ Home" | Tap |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - No accidental exit from a room (Priority: P1)

A child in a room touches ⬅ while waiting, drawing, describing or guessing. Nothing is lost: a short note says that the button has to be held for 5 seconds. Whoever really wants to leave holds it; a ring shows how much time is left.

**Why this priority**: Leaving by accident interrupts the game for everybody. Today only the drawing board is protected in this way.

**Independent Test**: Join a Telephone room, tap ⬅ on the waiting screen (still there, note shown), hold it for 5 seconds (back on the previous screen). Repeat on each screen of a game.

**Acceptance Scenarios**:

1. **Given** a player on any screen of a room, **When** ⬅ is tapped or released before 5 seconds, **Then** the player stays and sees the note for a moment.
2. **Given** the same player, **When** ⬅ is held for 5 seconds, **Then** the player leaves without a further question.
3. **Given** the host's device in the lobby or in a game, **When** ⬅ is used, **Then** the same rule applies; the room stays open as today.

---

### User Story 2 - Back is always at the same place (Priority: P1)

On every screen that has a way back, the same round ⬅ is in the top left corner. Outside a room one tap goes back.

**Why this priority**: Nobody has to search for the button.

**Independent Test**: Open the list of games, a join link, help, settings, admin, an album and the ideas page on a phone, an iPad and a laptop: the button has the same look, size and place, and one tap goes back.

**Acceptance Scenarios**:

1. **Given** any screen outside a room except the start page, **When** it opens, **Then** ⬅ is in the top left corner and there is no second Back button elsewhere.
2. **Given** a person who has opened a room link but has not joined yet, **When** ⬅ is tapped, **Then** the app goes to the previous screen, or to the start page if there is none.
3. **Given** a long page such as the album, **When** it is scrolled, **Then** ⬅ stays reachable at its place.

### Edge Cases

- The finger slides off the button or the device interrupts the touch: it counts as released, the player stays.
- The screen changes while the button is held (the next turn begins): the hold is cancelled and has to start again.
- The keyboard: outside a room Enter or Space goes back; in a room the key has to be held for 5 seconds.
- The browser's own Back and the swipe on an iPad cannot be held: during a game they ask first, as today.
- The host plays too on the big screen: there is one ⬅, not a second one for the player part.
- Small phones: the button must not cover the room code, the clock or the languages.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every screen except the start page MUST show exactly one Back button: a round ⬅ in the top left corner, with the same look, size and distance from the edges on all screens of a device.
- **FR-002**: In a room, the Back button MUST be held for 5 seconds on the waiting screen, on every screen of a game and on the results, for players and for the host's device.
- **FR-003**: While it is held, a ring MUST show the remaining time. Releasing earlier MUST cancel and show the note "Hold ⬅ for 5 seconds to go back".
- **FR-004**: After a full hold the app MUST leave without another question.
- **FR-005**: Outside a room, and for spectators, one tap MUST go back.
- **FR-006**: The Back button MUST lead to the same place as today: the previous screen in the app, or the start page if there is none.
- **FR-007**: The former Back and Home buttons and links at other places MUST be removed. Buttons that lead on (album, another room, another game) and the close buttons of dialogs stay.
- **FR-008**: The browser's Back and swipe-back MUST behave as today, including the question during a game.
- **FR-009**: Name and note of the button MUST exist in all 4 languages.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On phone, iPad and laptop sizes the button's position is the same on every screen, to within 2 pixels.
- **SC-002**: In a room, a tap or a hold of less than 5 seconds never leaves it, on any screen of the four games.
- **SC-003**: Outside a room, every screen is left with one tap.

## Assumptions

- "In the room" includes the final results: the rule stays the same until the player has left.
- The host's device follows the rule for players, because it can play too and an accidental exit there disturbs everybody. The hold replaces its question.
- Spectators do not wait or play, so one tap is enough.
- Specs 027 and 028 (pull request 139) change some of the same screens; this change is built on top of them if they are merged first.
- With the implementation, the edge cases on leaving in spec 001 and the notes in the baseline are updated.
