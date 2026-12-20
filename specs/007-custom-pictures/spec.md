# Feature Specification: Custom Reference Pictures

**Feature Branch**: `[007-custom-pictures]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document the existing feature for adding and selecting custom reference pictures."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add pictures for a game (Priority: P1)

The host adds pictures from local files, a web address, or drag and drop, then chooses them as references in a drawing game.

**Why this priority**: Hosts can tailor the reference set to their group or event.

**Independent Test**: Add a local picture and a picture link, open the settings list, select them, and confirm they can be used as game references.

**Acceptance Scenarios**:

1. **Given** the custom picture settings, **When** the host selects one or more local images, **Then** the images appear in the custom library.
2. **Given** an image link, **When** the host adds the link, **Then** it appears as a reference entry.
3. **Given** an oversized local image, **When** it is saved, **Then** the app reduces it to fit its supported image size.
4. **Given** an image source that cannot be copied locally, **When** it is added by link, **Then** the app keeps the link and identifies that it needs a network connection.

---

### User Story 2 - Manage and use the custom library (Priority: P2)

The host can remove custom pictures and choose whether built-in picture groups remain in the drawing game selection.

**Why this priority**: A reusable library makes preparation possible before the party and keeps the reference choice focused.

**Independent Test**: Remove a custom picture, disable built-in groups, create a game with the remaining custom references, and reopen settings.

**Acceptance Scenarios**:

1. **Given** a custom picture in the library, **When** the host removes it, **Then** it no longer appears as an available reference.
2. **Given** custom and built-in references, **When** the host disables built-in difficulty groups, **Then** the next selection uses the remaining enabled custom references.
3. **Given** the local library is opened again, **When** its entries are loaded, **Then** previously saved pictures remain listed.

### Edge Cases

- A remote image that cannot be fetched MUST remain identified as a link and may require internet at play time.
- A host using an unsupported browser MUST receive an explanation when local folder editing is unavailable.
- If all built-in picture groups are disabled, the custom picture library MUST remain usable when it contains an enabled picture.
- An image larger than the supported size MUST be reduced before it is saved.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The host MUST be able to add multiple local images in one selection.
- **FR-002**: The host MUST be able to add an image by link and by dragging or dropping an image into the picture settings.
- **FR-003**: The app MUST reduce local images larger than 1600 pixels before saving them.
- **FR-004**: A remote picture that cannot be fetched MUST remain usable by link and be marked as requiring connectivity.
- **FR-005**: The app MUST show custom pictures in a reusable library and let the host remove them.
- **FR-006**: The host MUST be able to use custom pictures instead of or alongside built-in references.
- **FR-007**: The app MUST make an online custom picture available to other devices participating in that room.
- **FR-008**: The local library MUST remain available when the game is served from the configured local game folder.
- **FR-009**: If the browser does not support local folder access, the app MUST communicate that local library management requires a supported browser.
- **FR-010**: The display name for a manually installed local picture MUST be editable in the library manifest.

### Key Entities *(include if feature involves data)*

- **Custom picture**: A reference image with a display name and local file or web address.
- **Picture library**: A collection of custom pictures available to the host when configuring a drawing game.
- **Reference set**: The enabled built-in and custom pictures from which a game selects a reference.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A host can add, view, remove, and select a custom picture.
- **SC-002**: Local images larger than the supported limit are reduced before they are saved.
- **SC-003**: Other participants in an online game can load the selected shared custom picture.
- **SC-004**: A picture stored only as a link is identifiable as dependent on that link being reachable.

## Assumptions

- Local folder editing is supported by Chrome or Edge on the host computer.
- Local custom files are kept in the game folder, while online custom images are shared through the room's online library.
- The host is responsible for making a linked picture reachable from the devices that need to view it.
