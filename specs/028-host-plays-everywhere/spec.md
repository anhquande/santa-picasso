# Feature Specification: The Host Plays Too in Every Game

**Feature Branch**: `028-host-plays-everywhere`

**Created**: 2026-12-22

**Status**: Approved by Quan on 2026-12-22, all three games

**Input**: Quan, 2026-12-22 (translated from Vietnamese): "The feature that lets the host play too currently works only in Activity. It should apply to all the games."

## What happens today

- **Activity**: the checkbox "The host plays too" makes the host a player on the device of the big screen. It is on by default and the last choice is remembered.
- **Telephone**: the host only watches the progress. To play, the host needs a second device.
- **Blind Draw Online**: the same; the host's screen shows the picture and all live drawings.
- **Blind Draw** (in the room): the host's screen shows the picture to everybody. The host can describe it aloud, but the app does not know in which team.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Telephone (Priority: P1)

The host ticks "The host plays too" and gets a place in the circle, with name and avatar. In every step the host's screen shows the host's own task (describe or draw). When it is handed in, the progress of the others is shown until the next step.

**Why this priority**: It needs three players, so a host who may play makes small groups possible.

**Independent Test**: A host and two players finish a game of Telephone with three stories, without a fourth device.

**Acceptance Scenarios**:

1. **Given** the lobby with the host playing, **When** two others have joined, **Then** the game can start with three players.
2. **Given** a step, **When** it begins, **Then** the host sees the own task and can still pause or skip the step.
3. **Given** the host has handed in, **When** others are still busy, **Then** the host sees the progress and no story content.
4. **Given** the end, **When** the stories are shown, **Then** the host's entries carry the host's name.

---

### User Story 2 - Blind Draw Online (Priority: P2)

In the lobby the host picks a team and a role: drawer or guide. During the round the host's screen is the screen of that role. For the applause and the results it is the big screen again.

**Independent Test**: Two teams with four people in all, one of them the host, play one round to the result, once with the host as drawer and once as guide.

**Acceptance Scenarios**:

1. **Given** the host is the drawer, **When** the round runs, **Then** the picture, its name and the live drawings are not shown anywhere on the host's screen.
2. **Given** the host is a guide, **When** the round runs, **Then** the host sees the picture and the live drawing of the own team only, and can send hints by text and voice.
3. **Given** either role, **When** the round runs, **Then** pause, end early and another picture are still within reach.
4. **Given** the time is over, **When** all drawings are in, **Then** the host leads the applause and the results as today.

---

### User Story 3 - Blind Draw in the room (Priority: P3)

The host picks a team and describes for it. The host's screen has to show the picture to everybody, so the host cannot draw on it; the team card shows the host's name as a describer.

**Independent Test**: The host picks team A, the lobby shows the name on the card of team A, and a round runs as today.

**Acceptance Scenarios**:

1. **Given** the lobby, **When** the host picks a team, **Then** the team card shows the host's name and avatar.
2. **Given** the host wants to draw, **When** the host opens the team's QR code on another device, **Then** that works as today.

### Edge Cases

- The host's screen is on a projector: Telephone and the drawer's role would show secrets to everybody. The lobby MUST say next to the choice that the others must not see this screen.
- The host's device is lost in the middle of a game: it counts as a player who has left, and the game goes on with the existing rules. After a reload the host has the same place and task again.
- The place that the host picks is taken: it is offered as taken, as for every player.
- The host switches the game: the choice of playing stays, a team has to be picked again.
- The host stops playing in the lobby: the place becomes free at once.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The lobby of every game MUST offer "The host plays too".
- **FR-002**: Activity and Telephone MUST share the remembered choice, which is on by default as in Activity today.
- **FR-003**: In both Blind Draw games the host MUST NOT play until a team is picked.
- **FR-004**: A playing host MUST count for the minimum number of players or the roles a team needs.
- **FR-005**: The host's screen MUST show the host's own task while there is one, and the big screen otherwise.
- **FR-006**: The controls of the host (pause, skip, end early) MUST stay available during the own task.
- **FR-007**: The host's screen MUST NOT show what the host's role may not know.
- **FR-008**: Spectators MUST keep seeing the big screen, not the task of the host.
- **FR-009**: The host's name and avatar MUST appear with "(host)" wherever players are listed, and in the album.
- **FR-010**: Activity MUST stay as it is.
- **FR-011**: New texts MUST exist in Vietnamese, English, German and French, and the feature MUST work online, offline and in test mode.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Three people with three devices can play Telephone, four people with four devices Blind Draw Online.
- **SC-002**: The host starts playing with at most two clicks in the lobby.
- **SC-003**: No screen of a drawing host shows the picture before the reveal.

## Assumptions

- The host plays on the device of the big screen, as in Activity.
- Specs 002, 003 and 004 are updated in the same pull request; spec 004 says today that the host does not play.
- This follows after pull request 139 (spec 027), which changes the same files.
