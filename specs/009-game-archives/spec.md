# Feature Specification: Game Archives and Exports

**Feature Branch**: `[009-game-archives]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document the existing game album, history, and export behavior."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Revisit a completed game (Priority: P1)

After a game ends, the host and players can open its album, choose a saved game, and review its drawings, results, or story chain.

**Why this priority**: An album preserves the work and outcome after the live game has ended.

**Independent Test**: Complete each game type, open its album, and select a saved session.

**Acceptance Scenarios**:

1. **Given** a team game reaches its final result, **When** the host finishes the game, **Then** its references, drawings, names, scores, and results are saved.
2. **Given** a Telephone or Activity game is complete, **When** its archive is opened, **Then** its stories or turns and results are available.
3. **Given** a room with multiple saved games, **When** the participant changes the selected game in the album, **Then** the album shows the selected session.
4. **Given** an archived game, **When** a player opens its share link, **Then** the album opens the intended room and game.

---

### User Story 2 - Download and share a game record (Priority: P2)

A player downloads individual pictures, a team poster, or a package of game images and results to share or keep.

**Why this priority**: Exports let a group keep the drawings and final results beyond the room.

**Independent Test**: Download a drawing and a full game export, then open the files to confirm they contain the chosen archived game.

**Acceptance Scenarios**:

1. **Given** a team game album, **When** a player chooses the PDF export, **Then** a printable landscape report shows the game ranking and round content.
2. **Given** any supported game album, **When** a player chooses Download All, **Then** a ZIP export contains the available pictures, audio, and results.
3. **Given** a team with drawings across rounds, **When** the player downloads its poster, **Then** the reference and drawings are shown together for each round.

### Edge Cases

- A game stopped before its final stage MAY have no saved-game entry in the album.
- Starting another game in the same room MUST not overwrite an earlier saved game.
- A local test archive MUST retain only its two newest saved games.
- A custom or linked picture that is no longer available MUST not prevent the rest of the saved game results from being viewed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST archive completed team games with their references, team names, drawings, scores, and results.
- **FR-002**: The app MUST archive completed Telephone stories and Activity turns with their available content and results.
- **FR-003**: The host and participants MUST be able to open the archive for a completed game.
- **FR-004**: The archive MUST let users choose among saved games in a room and share a link to a selected game.
- **FR-005**: Users MUST be able to download an individual drawing.
- **FR-006**: Users MUST be able to download a team poster that pairs each round's reference and team drawing.
- **FR-007**: A team game MUST provide a PDF report containing a cover summary and a page for each round.
- **FR-008**: A full-game ZIP export MUST include the available drawings or story images and a results summary.
- **FR-009**: Telephone exports MUST include the available voice messages and a text story summary.
- **FR-010**: Export actions MUST remain available from the saved-game list in room administration.
- **FR-011**: The local test mode MUST retain the two newest saved games, while online and emulator modes retain saved games until their room is deleted.
- **FR-012**: Starting another game in the same room MUST preserve the earlier saved game.
- **FR-013**: Telephone games MUST offer ZIP export but no PDF report.
- **FR-014**: Posters MUST carry a footer with the site link and QR code, and every PDF page a small site line.

### Key Entities *(include if feature involves data)*

- **Saved game**: A completed session with its game mode, date, participants or teams, and content.
- **Album**: A room's list of saved games and the selected game detail.
- **Game export**: A downloaded report, image, poster, or archive of game content.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A completed game remains available after the live game returns to the lobby.
- **SC-002**: A user can select the intended saved game when a room contains multiple completed games.
- **SC-003**: The team-game PDF and ZIP exports include results corresponding to the selected archived session.
- **SC-004**: A Telephone export contains its available voice content and readable story sequence.

## Assumptions

- A game is archived at its final stage; a game stopped before completion may not have a saved album entry.
- Individual image download is available for supported game images.
- The archive uses the selected game language for its result text.
