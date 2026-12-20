# Feature Specification: Host Controls and Participant Moderation

**Feature Branch**: `[010-host-controls]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document existing host controls for player recovery, room notices, and blocking."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Restore a participant's place (Priority: P1)

When a player's device disconnects or breaks, the host can help the player return without losing their current team or game progress. Players can also reclaim their own slot when appropriate.

**Why this priority**: Device failures are common at a party and should not erase a player's place in a game.

**Independent Test**: Disconnect a participant, use the host recovery flow or self-service identity flow, and confirm the player returns with the same game state.

**Acceptance Scenarios**:

1. **Given** a team drawing device needs replacement, **When** the host issues a replacement link, **Then** the new device takes that team's slot and the old device is prevented from submitting.
2. **Given** a solo-game player needs a new device, **When** the host issues a player recovery link, **Then** the player returns with the same name, avatar, score, and turn state.
3. **Given** a participant opens the room on another device and identifies a name that is still held by a disconnected player, **When** the old device does not answer the availability check, **Then** the participant may reclaim that slot.

---

### User Story 2 - Send a message and manage participation (Priority: P2)

The host can send a short message to devices in the room and block or unblock a participant when the room needs moderation.

**Why this priority**: Host messaging and moderation help a group manage a live session.

**Independent Test**: Send a message, confirm it appears on another device, then block and unblock a participant and verify the participant's ability to play changes.

**Acceptance Scenarios**:

1. **Given** an open room, **When** the host sends a short message, **Then** other active devices see it once and the host can see how many devices acknowledged it.
2. **Given** a player is blocked, **When** that player attempts an action that affects the game, **Then** the action is rejected and the player cannot win.
3. **Given** a blocked player is unblocked, **When** the next eligible turn or round begins, **Then** the player may participate again.

### Edge Cases

- A used or expired recovery link MUST not take over a participant slot.
- If the existing player device answers a self-service availability check, a second device MUST not take that live slot.
- A blocked participant MUST not submit actions even if they reconnect or reload.
- A host notice MUST be ignored when it is stale and must not repeatedly reopen after dismissal in the same tab.
- A blocked team drawer MUST not be treated as an eligible drawer for starting a round.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The host MUST be able to issue one-time recovery links for team drawing devices and individual players in Telephone or Activity.
- **FR-002**: A recovered solo-game player MUST retain their name, avatar, score, and turn state.
- **FR-003**: A replaced team or player device MUST stop submitting game actions after its slot has been claimed.
- **FR-004**: A participant MUST be able to reopen the same room in another tab of the same browser and recover their saved identity.
- **FR-005**: A participant MUST be able to request their own slot when the existing device does not answer the availability check.
- **FR-006**: The host MUST be able to send a message of up to 200 characters, including a quick preset message.
- **FR-007**: Each device MUST show a fresh host message no more than once per tab and make it dismissible.
- **FR-008**: The host MUST be able to block and unblock participants in team and solo games.
- **FR-009**: A blocked participant MUST not submit game actions or be counted as a winner.
- **FR-010**: Blocking a participant MUST persist across reloads and play-again sessions in the same room.
- **FR-011**: A blocked participant in a team game MUST be benched for the round in which they were blocked; a team drawing slot held by a blocked device may be reassigned.
- **FR-012**: Blocking the current Activity drawer MUST end that turn and pass play onward; a blocked player MUST not enter guesses or a buzz.
- **FR-013**: In Telephone, blocked players MUST be skipped in later steps while completed story content remains available.
- **FR-014**: The host MUST not be blockable through the participant moderation controls.

### Key Entities *(include if feature involves data)*

- **Recovery claim**: A one-time request that allows a replacement device to take a participant or team slot.
- **Host notice**: A short message delivered to participants in a room.
- **Blocked participant**: A participant whose game actions are disabled until the host unblocks them.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A participant can recover a slot without losing the saved identity and game progress.
- **SC-002**: A replaced device cannot submit after the slot is claimed by another device.
- **SC-003**: A host notice appears at most once on each receiving tab and the host can see acknowledgements.
- **SC-004**: A blocked participant cannot change scores or become a game winner.

## Assumptions

- The host is the only person who can block or unblock a participant.
- Self-service recovery is offered only for a named solo-game player and checks whether the existing device responds.
- Blocking changes affect eligibility immediately or from the next described turn or round, depending on game mode.
