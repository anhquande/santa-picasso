# Feature Specification: Change Name and Avatar While Waiting

**Feature Branch**: `claude/project-thread-6xmgv8`

**Created**: 2026-12-23

**Status**: Approved by Quan on 2026-12-23, with one addition the same day: the game cannot start while somebody is changing name or avatar (User Story 3)

**Input**: Quan, 2026-12-23: "when we can change the player name and avatar", then "write a spec about changing name and avatar"; after the approval: "when the name and avatar is on editing, the game should be put in waiting and cannot start"

## What happens today

| Where | Can the player change name and avatar? |
| --- | --- |
| Start page | Yes, "✏️ Change" next to the name (only if a name is already saved on the device) |
| Blind Draw and Blind Draw Online, choice of team | Yes, "✏️ Change" next to the greeting |
| Activity lobby, host who plays too | Yes, "✏️ Change name / avatar" |
| **Waiting screen of Activity and Telephone** | **No button.** The player has to leave with ⬅, change the form that appears, and join again |

A device with a saved name joins without being asked, so many players see their name for the first time on the waiting screen, for example the name of the child who used the iPad before. Spec 029 (pull request 141) makes ⬅ a 5-second hold in a room, so the way around gets slower.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Correct name and avatar on the waiting screen (Priority: P1)

A player who waits for the start of Activity or Telephone taps "✏️ Change" next to the greeting, changes the name, the avatar or both, and saves. The player stays in the room all the time.

**Why this priority**: This is the whole purpose of the change: shared iPads show the wrong name, and this is where the player notices it.

**Independent Test**: Join an Activity room and a Telephone room with a saved name, change name and avatar on the waiting screen, and look at the player's screen, another player's screen and the host's lobby.

**Acceptance Scenarios**:

1. **Given** a player on the waiting screen, **When** "✏️ Change" is tapped, **Then** the known form opens with the current name and avatar filled in.
2. **Given** the open form, **When** a new name and avatar are saved, **Then** the greeting, the avatars on every waiting screen and the host's lobby show them without a reload.
3. **Given** the same change, **When** the list of players is checked, **Then** the player is there once, at the same place in the order as before.
4. **Given** the open form, **When** the player goes back without saving, **Then** nothing has changed.
5. **Given** a saved change, **When** the host starts the game, **Then** the game, the results and the album show the new name and avatar.
6. **Given** a saved change, **When** the player joins another room on this device later, **Then** the new name and avatar are used.

---

### User Story 2 - No two players look the same (Priority: P1)

While changing, the player cannot take the name or the avatar of someone else in the room.

**Why this priority**: Players are told apart by name and avatar on the big screen. The rule exists when joining and must not be avoidable afterwards.

**Independent Test**: With two players in a room, try to take the other one's name and avatar.

**Acceptance Scenarios**:

1. **Given** another player has 🐧, **When** the form is open, **Then** 🐧 is greyed out and cannot be chosen.
2. **Given** another player is called "Minh", **When** "minh" is typed and saved, **Then** the form stays open, says that the name is taken and suggests a free one.
3. **Given** only the avatar is changed, **When** it is saved, **Then** the player's own name is not reported as taken.

---

### User Story 3 - The game waits for whoever is changing (Priority: P1)

While a player has the form open, the game stays in the lobby and cannot be started. Everybody sees whom they are waiting for.

**Why this priority**: Quan's decision. Names are fixed when the game starts, so a player in the middle of a change would play under the wrong name.

**Independent Test**: With enough players in the room, open the form on one device and try to start the game on the host's device; then save and start.

**Acceptance Scenarios**:

1. **Given** enough players for a start, **When** one of them opens the form, **Then** "Start" is disabled and the host's lobby says who is changing name and avatar.
2. **Given** the same moment, **When** the others look at their waiting screens, **Then** they see the same message.
3. **Given** the last open form, **When** it is saved or left, **Then** "Start" works again at once.
4. **Given** several players changing at the same time, **When** the message is shown, **Then** it names all of them.

### Edge Cases

- **A player forgets the open form**: after 60 seconds without a tap or a key it closes without saving, so that one device cannot hold up the party.
- **The device of a player who is changing is switched off, loses the connection or loads the page again**: it no longer holds up the game.
- **The form is opened at the very moment the host starts**: the game wins. The form closes, unsaved changes are dropped and the player is in the game with the old name and avatar.
- **The host's device is away and a player may start the game**: the same rule applies to that player's "Start".
- **Two players take the same avatar or name almost at the same moment**: it is checked again when saving. The second player stays in the form and chooses another one.
- **Someone takes the chosen avatar while the form is open**: a free one is selected instead, as in the join form.
- **Empty name**: it cannot be saved; the form asks for a name.
- **The connection fails while saving**: the form stays open with what was typed and says that it could not be saved.
- **The host closes the room or changes the game while the form is open**: the form closes and the usual screen appears.
- **A blocked player** does not get the button until the host unblocks them.
- **The game ends and the host plays again**: on the new waiting screen the button is there again. Albums of finished games keep the old name.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The waiting screen of Activity and Telephone MUST show a "✏️ Change" button next to the player's own name.
- **FR-002**: The button MUST open the same name and avatar form that players know from the start page, filled with the current values.
- **FR-003**: Saving MUST change name and avatar for everybody in the room without a reload. The player MUST keep the place in the room and stay connected.
- **FR-004**: Saving MUST also store name and avatar on the device for the next room.
- **FR-005**: Names and avatars of other players in the room MUST be refused by the same rules as when joining, checked again at the moment of saving.
- **FR-006**: The form MUST NOT offer "That's me" here: taking over another player's place belongs to joining.
- **FR-007**: Going back without saving MUST change nothing.
- **FR-008**: The form MUST close by itself when the waiting screen ends.
- **FR-009**: Name and avatar MUST NOT be changeable from the waiting screen once the game has started.
- **FR-010**: The button MUST be easy to hit with a finger on a phone and an iPad and MUST NOT cover the greeting, Santa or the players.
- **FR-011**: All texts MUST exist in Vietnamese, English, German and French, and the feature MUST work online, offline and in test mode.
- **FR-012**: Activity and Telephone MUST NOT start while a connected player who is not blocked has the form open. "Start" is disabled on the host's device and on the device of a player who may start instead.
- **FR-013**: The host's lobby and the waiting screens of the others MUST name the players the game waits for.
- **FR-014**: The form MUST close without saving after 60 seconds without input.

### Key Entities

- **Player**: a participant of one room with name, avatar and place in the order. Only name and avatar change.
- **Player profile**: the name and avatar saved on the device for the next room.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player changes the avatar on the waiting screen with three taps and without leaving the room.
- **SC-002**: The other devices show the change within 2 seconds.
- **SC-003**: After any number of changes the number of players in the room is the same as before.
- **SC-004**: No room ever starts a game with two players who took the same name or avatar through this form.
- **SC-005**: No game starts while a connected player has the form open, and no forgotten form delays a start by more than about a minute.

## Out of scope

- Changing name or avatar during a running game. The names of a game are fixed at its start, so that turns, results and album agree.
- The host changing the name of another player.
- Blind Draw and Blind Draw Online: they have no such waiting screen, and the button already exists at the choice of team.
- New avatars or own photos.

## Assumptions

- The host who plays too keeps the existing button in the lobby.
- The host who plays too changes the own name on the host's device, where the form covers "Start". This needs no further rule.
- One new detail is stored per player: whether the form is open. It is removed when the form closes.
- Specs 027 and 028 (pull request 139) and 029 (pull request 141) touch the same screens. This change is built on top of whatever is merged first and does not depend on them.
- With the implementation, spec 014 (Player onboarding) and the notes in the baseline are updated in the same pull request.
