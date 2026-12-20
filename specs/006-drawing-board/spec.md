# Feature Specification: Drawing Board and Stickers

**Feature Branch**: `[006-drawing-board]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document the existing drawing board, drawing tools, and sticker editing behavior."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Draw and revise a picture (Priority: P1)

A player uses a touch or pointer device to draw with a chosen color and brush, erase or fill areas, undo recent work, and clear the board when needed.

**Why this priority**: Drawing is the central player interaction in Blind Draw, Telephone, and Activity.

**Independent Test**: Draw with multiple brushes and colors, use fill and eraser, undo a change, and confirm the board can be cleared after confirmation.

**Acceptance Scenarios**:

1. **Given** a drawing board, **When** a player selects a color and brush and draws, **Then** the board shows a stroke with that color and brush style.
2. **Given** a drawing with several strokes, **When** the player chooses Undo, **Then** the most recent drawing action is removed.
3. **Given** a nonempty board, **When** the player chooses Clear, **Then** the app requires a confirming action before removing the drawing.
4. **Given** the fill tool is selected, **When** the player taps a region, **Then** the region is filled with the current color.

---

### User Story 2 - Add and edit stickers (Priority: P2)

A player places a sticker on the board, then moves, resizes, rotates, recolors, layers, or deletes it before continuing to draw.

**Why this priority**: Stickers let players add expressive shapes without having to draw each one by hand.

**Independent Test**: Place a sticker, transform and recolor it, change its layer, undo, and verify its position and appearance.

**Acceptance Scenarios**:

1. **Given** the sticker tray, **When** a player drags a sticker to the board or taps one, **Then** the sticker is placed at the chosen location or board center.
2. **Given** a selected sticker, **When** the player changes its size, rotation, color, or layer, **Then** the board updates while preserving surrounding strokes.
3. **Given** a selected sticker, **When** the player deletes it or uses Undo, **Then** the sticker is removed or restored to its prior state.

### Edge Cases

- The clear action MUST not erase the board until the player confirms it.
- Selecting another tool or tapping outside a sticker MUST fix the current sticker edit in place.
- Moving or layering a sticker MUST preserve the drawing strokes above and below it.
- Touch and pointer interactions MUST not leave the board in a state where an accidental palm contact draws a stroke when the drawing mode is configured to ignore it.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The board MUST provide multiple colors and five brush styles: pencil, marker, crayon, big brush, and chalk.
- **FR-002**: The board MUST provide a paint bucket and an eraser.
- **FR-003**: The board MUST let the player undo a drawing action.
- **FR-004**: The board MUST ask for confirmation before clearing all drawing content.
- **FR-005**: The board MUST provide stickers that can be placed by dragging or tapping.
- **FR-006**: A placed sticker MUST be selectable for moving, resizing, rotating, recoloring, changing layer order, or deletion.
- **FR-007**: Undo MUST restore a sticker's previous position, appearance, and layer when undoing an edit.
- **FR-008**: Drawing with another tool MUST allow strokes to pass over sticker content.
- **FR-009**: Drawing interactions MUST work with pointer and touch input.
- **FR-010**: The board MUST expose a completed drawing to its current game so it can be submitted or passed to the next player.
- **FR-011**: Textured brushes (pencil, chalk) MUST look the same after undo or redraw as when first drawn.
- **FR-012**: A select tool MUST let the player pick an already placed sticker again without drawing.
- **FR-013**: Tapping a color while the eraser or bucket is active MUST switch back to the last brush; with a sticker selected it MUST recolor the sticker and fix it.
- **FR-014**: Undo and Clear MUST sit with the colors in the side column; Clear MUST ask once by turning red.

### Key Entities *(include if feature involves data)*

- **Stroke**: A drawing action with a path, color, brush style, and size.
- **Sticker**: A movable board element with a shape, color, size, rotation, and layer.
- **Board state**: The ordered drawing and sticker content currently shown to a player.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player can draw, undo, erase, fill, and clear a picture on a touch device.
- **SC-002**: A player can place and perform each supported edit on a sticker without losing nearby drawing strokes.
- **SC-003**: A completed picture can be submitted by the game that owns the board.

## Assumptions

- The same drawing board is reused by different game modes, with game-specific submit and time controls.
- A tap without dragging places a sticker near the center of the board.
- Stroke width and sticker geometry are presentation details of the current board.
