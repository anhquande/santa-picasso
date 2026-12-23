# Implementation Plan: One Back Button, Always at the Same Place

**Branch**: `claude/project-thread-p8ogvd` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

One button component, drawn once above all screens at a fixed position, replaces the ten different Back and Home buttons. It decides from the current screen whether it is tapped or held. The top bars keep room for it.

## Technical Context

TypeScript and React, no new library. No new data in the database. Tests: Playwright on the Firebase emulator.

## Constitution Check

| Principle | How the plan meets it |
| --- | --- |
| I, II. One build, offline | No new library or asset |
| III. Three modes | No data is read or written |
| IV. Four languages | Uses `holdBack` and `backTitle`, which exist in all languages; unused texts are removed |
| VII. Party-proof | Leaving a room by accident needs 5 seconds; a running game goes on without the device |
| VIII. Spec-driven | Spec approved 2026-12-23 |

No violations.

## Design

- **`src/ui/BackButton.tsx`**: the button with tap or hold, ring, note, mouse, touch and keyboard. Shared by the game and the ideas page.
- **`src/game/Back.tsx`**: shown on every screen except the start page. Hold = in a room and not a spectator. After a full hold the leave guard is removed, so no question follows. The screen is its key: a new screen ends the hold.
- **`css/_back.scss`**: fixed place and size as variables, used by both style files. The top bars get a padding of `--back-room`; on narrow phones their buttons get smaller or wrap instead of being cut off.
- **`navBack()`**: without a screen before, a join link also loads the start page anew, so the room does not stay in the address.
- **Unchanged**: `leaveGuard` still asks for the browser's Back and for changing the room.
