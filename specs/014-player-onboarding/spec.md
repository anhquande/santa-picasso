# Feature Specification: Player Onboarding and Help

**Feature Branch**: `[014-player-onboarding]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document current home screen, player profile, language, waiting, and contextual help behavior."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose a game and set a player identity (Priority: P1)

A visitor chooses a game from the home screen and can set a reusable player name and avatar before joining a room.

**Why this priority**: Clear game and player identity choices help people enter the right activity quickly.

**Independent Test**: Choose each game tile, set a name and avatar, join a player-based game, and confirm the identity is reused.

**Acceptance Scenarios**:

1. **Given** the home screen, **When** a visitor chooses a game tile, **Then** a room is opened for that game.
2. **Given** the profile form, **When** a visitor saves a name and avatar, **Then** the values are reused when joining another player-based game on the same browser.
3. **Given** a player avatar already in use in a game, **When** another player opens the avatar choices, **Then** that avatar is unavailable until it is free.

---

### User Story 2 - Get help for the current role (Priority: P2)

A player, guide, host, or spectator opens help and sees instructions for the current game and role.

**Why this priority**: Role-specific instructions help people understand what they should see and do without leaving the game.

**Independent Test**: Open help from each game role, change the language, and confirm the guidance matches the current role.

**Acceptance Scenarios**:

1. **Given** a player waiting for a Telephone or Activity game to start, **When** the waiting screen is shown, **Then** the player sees the roster, game progress, and relevant next action.
2. **Given** an active game role, **When** the player opens contextual help, **Then** the help shows the steps and the player's responsibilities for that role.
3. **Given** a language change, **When** the player returns to the current screen, **Then** its visible text uses the chosen language.

---

### User Story 3 - Enjoy the wait before the game starts (Priority: P3)

A player who joined an Activity or Telephone room sees a playful waiting screen instead of an empty board: a greeting, how many players are still needed, every joined player as a hopping avatar, and silly Santa gags.

**Why this priority**: Players in the lobby did not know what was happening; kids wait more happily when something funny happens.

**Independent Test**: Join a room as two players before Start and tap Santa and an avatar.

**Acceptance Scenarios**:

1. **Given** a joined player before Start, **When** the waiting screen shows, **Then** it says the host will press Start and how many more players are needed.
2. **Given** the waiting screen, **When** a few seconds pass or the player taps Santa or an avatar, **Then** a short gag or avatar move plays on that device only.

### Edge Cases

- A player who has not set a profile MUST be able to provide a name when joining a player-based game.
- An avatar held by an active player MUST remain unavailable to another player.
- A participant waiting for the host MUST see that the game has not started yet and must not be shown an active turn.
- A language change MUST update visible text without changing the current room or game state.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The home screen MUST present the available game modes and let a visitor choose one to create a room.
- **FR-002**: The player profile MUST let a person save a name and avatar for reuse on the same browser.
- **FR-003**: Player identity MUST remain associated with the same room when the participant reloads or rejoins.
- **FR-004**: In a player-based game, avatars already held by active players MUST be shown as unavailable.
- **FR-005**: The app MUST provide contextual help describing the active mode and responsibilities for the current role.
- **FR-006**: The app MUST provide step-by-step general help with images in the available languages.
- **FR-007**: The app MUST provide a waiting view for joined Telephone and Activity players before a game starts.
- **FR-008**: The waiting view MUST show the relevant player roster and whether the host has started the game.
- **FR-009**: The app MUST let users choose Vietnamese, English, German, or French on every game screen.
- **FR-010**: The chosen language MUST be reused on the same browser and shared to the separate community ideas page.
- **FR-011**: The home screen MUST show available game modes and their current play and like counts where those counts are available.
- **FR-012**: Game names MUST be: VI Vẽ mù / Vẽ mù online / Tam sao thất bản / Activity; EN Blind Draw / Blind Draw Online / Telephone / Activity; DE Blindes Zeichnen / Blindes Zeichnen online / Stille Post / Activity; FR Dessin à l’aveugle / Dessin à l’aveugle en ligne / Téléphone dessiné / Activity.
- **FR-013**: The home screen MUST offer one main "Create a room" action, a room-code box, the player’s saved name and avatar, and a way back to the host’s last room while it still exists.
- **FR-014**: The waiting screen MUST include playful animations (snow, a dancing Santa, gags about every five seconds) and tappable Santa and avatars.
- **FR-015**: The waiting screen MUST let a player change name and avatar without leaving the room; the game cannot start meanwhile (spec 030).

### Key Entities *(include if feature involves data)*

- **Player profile**: A browser-local name and avatar used when joining a player-based game.
- **Game mode**: One of the in-person Blind Draw, online Blind Draw, Telephone, or Activity modes.
- **Help context**: A game mode and role used to select relevant help content.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can choose a game and enter a room with a reusable name and avatar.
- **SC-002**: A player can find the role-specific game instructions from an active screen.
- **SC-003**: A player waiting for a game can see who has joined and whether play has started.
- **SC-004**: All user-facing screens can be switched among the four supported languages.

## Assumptions

- Player profiles are local to the browser and are not user accounts.
- All participants in a room use the language chosen by the host for game content; UI language can be selected on each device.
- Counts on the home screen are aggregate game activity signals, not personal statistics.
