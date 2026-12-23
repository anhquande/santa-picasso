# Feature Specification: Room Lifecycle and Participant Access

**Feature Branch**: `[001-room-lifecycle]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document current room creation, joining, resuming, switching, and closure behavior from the repository."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and join a game room (Priority: P1)

The host creates a room, chooses a game, and shares its room code or invitation link. Participants open the link or enter the code and select an available team or player role.

**Why this priority**: A room is the shared context required for every multiplayer game.

**Independent Test**: Create a room, join it from separate browser sessions, and confirm the host and participants see the same lobby and game selection.

**Acceptance Scenarios**:

1. **Given** the home screen, **When** the host creates a room, **Then** the app shows a room code and a lobby for choosing a game.
2. **Given** an open room, **When** a participant opens its invitation or enters its code, **Then** the participant is offered the teams or player role available for that game.
3. **Given** a team already occupied by an active drawing device, **When** another device tries to take that team, **Then** the app explains that the slot is occupied and does not silently replace the player.

---

### User Story 2 - Return to, switch, or leave a room (Priority: P2)

The host and participants can return to rooms they recently used, switch to another room, and understand when a shared room link no longer leads to an open game.

**Why this priority**: Players often return after a reload or move between games during a party.

**Independent Test**: Join a room, reload or open a recent-room shortcut, switch to a second room, and close a room before revisiting its old link.

**Acceptance Scenarios**:

1. **Given** a room the host opened before, **When** the host chooses to resume it, **Then** the lobby or current game opens again.
2. **Given** a participant in a room, **When** they enter another valid room code, **Then** the app checks that room and asks before leaving an active game.
3. **Given** a link to a missing or closed room, **When** it is opened, **Then** the app explains the state and offers a way back home or to another room.
4. **Given** a room that has been closed, **When** its archived results are available, **Then** participants can view those results without changing the closed room.

### Edge Cases

- A malformed, missing, or closed room code MUST lead to the room recovery view with a clear message.
- A host PIN with five failed attempts MUST trigger the current temporary wait before another attempt.
- A participant MUST be asked before switching rooms during an active game.
- A closed room MUST refuse new play while leaving available results readable.
- In a room, players and the host's device MUST hold the back button for five seconds before leaving, so nobody leaves by a mistaken tap; no question follows ([spec 029](../029-consistent-back-button/spec.md)).
- Leaving a running game by the browser's back action MUST ask for confirmation first.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST let a host create a room and choose one of the available game modes in its lobby.
- **FR-002**: The app MUST provide a room code and shareable links for joining, hosting, or viewing a room.
- **FR-003**: The app MUST let a participant join by room code or invitation link and choose an available role or team when the link does not specify one.
- **FR-004**: The app MUST show whether a team or participant slot is occupied and prevent an ordinary join from taking an active slot.
- **FR-005**: The app MUST let the host issue a one-time replacement link for a team drawing device.
- **FR-006**: The app MUST support a four-digit host access PIN for rooms where one has been set; rooms without a PIN remain joinable as before.
- **FR-007**: A host PIN MUST be requested before opening the host view of a protected room; five failed attempts MUST trigger a 30-second wait.
- **FR-008**: The app MUST show up to six recent rooms for the current connection mode and let a participant switch rooms after checking that the destination exists.
- **FR-009**: The app MUST let the host close a room and prevent new participation or game changes after closure.
- **FR-010**: A closed room MUST remain readable for its available results and saved games.
- **FR-011**: Links to missing or closed rooms MUST provide a recovery view with navigation back home, recent rooms, and room-code entry.
- **FR-012**: Navigation within a room MUST allow returning to the prior app screen or home while preserving the current room state.
- **FR-013**: When the host changes the selected game in the lobby, joined devices MUST move to the matching game join or waiting flow.
- **FR-014**: A room code MUST contain four to six uppercase letters or digits.
- **FR-015**: Every in-app screen MUST be a browser history entry, so the in-app Back, the browser Back, and swipe-back return to the previous screen.
- **FR-016**: When a team drawing device is connected, that team’s join QR code MUST be blurred and its link hidden until the device disconnects.
- **FR-017**: The player board, guide view, and waiting screen MUST show the current room code, which opens the room switcher.
- **FR-018**: The final screen of every game MUST let the host continue with another game in the same room ([027](../027-keep-room-code/spec.md)).
- **FR-019**: The list of games on the home page MUST continue in the host's last room while it is open, not in the middle of a game, and another device is connected; the host MAY choose a new room instead.

### Key Entities *(include if feature involves data)*

- **Room**: A shared game space with a code, selected game, current phase, participants, and open or closed state.
- **Participant slot**: A team or individual player place with a current device and participation status.
- **Invitation**: A room link or code that opens a host, team, player, guide, or spectator view.
- **Host PIN**: A room access value used to restrict entry to the host view.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A host can create a room and provide an invitation that opens the corresponding lobby on another device.
- **SC-002**: A participant can re-enter a recent room or choose another valid room without creating a duplicate room.
- **SC-003**: An occupied team slot cannot be taken by an ordinary join action.
- **SC-004**: A closed or missing room link displays an explanatory recovery view instead of a dead-end screen.

## Assumptions

- A room is one game session at a time; the host may change the selected game while the room is in its lobby or when a game is over.
- Recent-room entries are stored on the current browser and are separated by connection mode.
- A host PIN is a lightweight access prompt in the current product, not an account-based identity system.
