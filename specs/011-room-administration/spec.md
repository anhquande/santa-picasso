# Feature Specification: Room Administration and Retention

**Feature Branch**: `[011-room-administration]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document existing room administration, saved-game management, and retention behavior."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Review and clean up rooms (Priority: P1)

The administrator reviews rooms, their activity, and saved-game counts, then deletes individual rooms or a selected group of rooms.

**Why this priority**: Room cleanup keeps the shared game service manageable and lets the administrator find active rooms.

**Independent Test**: Open the room list, identify an active and inactive room, delete one room, and confirm the remaining room stays available.

**Acceptance Scenarios**:

1. **Given** rooms exist, **When** the administrator opens the room list, **Then** the app shows room codes, game phases, online activity, and saved-game counts.
2. **Given** a room selected for deletion, **When** the administrator confirms deletion, **Then** the room and its saved games are removed.
3. **Given** multiple rooms selected, **When** the administrator confirms bulk deletion, **Then** only the selected rooms are removed.

---

### User Story 2 - Keep rooms and annotate saved games (Priority: P2)

The administrator can preserve a room beyond the normal retention period and add a note to one of its saved games.

**Why this priority**: A party organizer may want to keep a room's album or label a memorable game.

**Independent Test**: Mark a room to keep, add a note to a saved game, and confirm that both settings appear again in the administration view.

**Acceptance Scenarios**:

1. **Given** an ordinary inactive room, **When** the administrator marks it to keep, **Then** it is excluded from automatic cleanup.
2. **Given** a saved game, **When** the administrator edits its note, **Then** the album and saved-game list show the updated note.
3. **Given** an inactive room not marked to keep, **When** it is more than 24 hours past its last recorded use and no participant is online, **Then** it is eligible for cleanup.

### Edge Cases

- An unkept room MUST not be deleted while someone is online.
- A room marked to keep MUST remain available regardless of its age.
- Rooms that predate automatic retention MUST be preserved by default.
- A cleanup check MUST re-read the room's current activity and keep setting before deletion.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The administration view MUST list rooms and show each room's phase, online state, and saved-game count.
- **FR-002**: The administrator MUST be able to open the host view or album for a listed room.
- **FR-003**: The administrator MUST be able to delete one room or a selected group of rooms after confirmation.
- **FR-004**: The administrator MUST be able to mark a room to keep or remove that mark.
- **FR-005**: A room not marked to keep MUST be eligible for cleanup 24 hours after its last use when no participant is online.
- **FR-006**: The app MUST check current room use and keep state before deleting an eligible room.
- **FR-007**: The app MUST offer cleanup when the administration view opens and after the host creates a new room.
- **FR-008**: Existing rooms from before automatic retention MUST be preserved by default.
- **FR-009**: The administrator MUST be able to expand a room's saved-game list and edit a note for each saved game.
- **FR-010**: The saved-game list MUST provide its available image ZIP and PDF export actions.
- **FR-011**: The administration password prompt MUST be presented before showing administration controls.
- **FR-012**: The administrator MUST be able to select all junk rooms (nobody online, still in the lobby or closed, not kept, no saved games) in one step and delete them with the normal delete action.

### Key Entities *(include if feature involves data)*

- **Managed room**: A room with current phase, participant presence, retention preference, and saved-game references.
- **Retention preference**: A room-level choice to preserve the room from automatic cleanup.
- **Saved-game note**: A short administrator-entered description associated with an archived game.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An administrator can identify active rooms and remove a selected inactive room.
- **SC-002**: A room marked to keep is not selected for automatic cleanup.
- **SC-003**: An unkept room with no active participants becomes eligible for cleanup after 24 hours of inactivity.
- **SC-004**: A saved-game note appears in the album and administration list after it is saved.

## Assumptions

- Automatic cleanup is opportunistic and occurs only when an administration view is opened or a room is created; it is not a scheduled background job.
- The current password prompt is a browser-side gate rather than a separate authenticated account system.
- Deleting a room also removes its saved-game archive.
