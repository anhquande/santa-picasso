# Implementation Plan: Change Name and Avatar While Waiting

**Branch**: `claude/project-thread-6xmgv8` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

A button on the waiting screen opens the existing `ProfileForm` in a new dialog. Saving updates the player in the room. While the form is open the player is marked with `editing`, and the referee does not start a game as long as a mark counts.

## Technical Context

TypeScript and React, no new library. Tests: Playwright on the Firebase emulator. No unknowns, so there is no separate research file; the decisions are below.

## Constitution Check

| Principle | How the plan meets it |
| --- | --- |
| I, II. One build, offline | No new library or asset |
| III. Three modes | Only the shared `net` functions. `players/<id>/editing` lies under `rooms/<room>`, which `database.rules.json` already opens for writing, so the rules stay |
| IV. Four languages | Two new texts, `meSaveErr` and `waitEdit`, in each language |
| VII. Party-proof | A forgotten form, a lost device or a blocked player cannot hold up the start |
| VIII. Spec-driven | Spec approved 2026-12-23 |

No violations.

## Design

- **Data**: `players/<id>/editing: true` while the form is open, else missing. It counts only if the player is online and not blocked (`editorsIn` in `src/game/rules/people.ts`). Joining clears it, also after a reload.
- **Dialog**: `src/game/dialogs/PlayerDialog.tsx`, separate from `ProfileDialog` (start page and host) because it follows the players of the room live, saves by itself and closes after 60 seconds without input.
- **Saving**: `src/game/play/change-player.ts` checks name and avatar on fresh data, writes, and checks again. If two players take the same thing at the same moment, the later one sees it and goes back to the old values. After 8 seconds without an answer it reports a failure and writes the old values, so that a delayed change has no effect.
- **Start**: `startActGame` and `startChainGame` in `src/game/rules/referee.ts` refuse; `LobbyScreen` and `WaitScreen` disable "Start" and name the players.
- **Telephone** takes the player's name from the room, as Activity does, instead of the name at joining.
- **Closing**: `WaitRoom` closes the dialog when it ends or the player is blocked. A closed room already closes all dialogs.

## Limits

A device that still runs the previous version does not know `editing` and can start a game. The deploy reaches it with the next page load.
