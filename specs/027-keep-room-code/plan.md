# Implementation Plan: Keep the Room Code When Switching Games

**Branch**: `claude/project-thread-0l0cir` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

The devices of the players already follow when `game.play` changes in the lobby (`followGame`). The final screens get a button that puts the room into the lobby of another game, and the list of games on the home page does the same with the host's last room while people are connected to it.

## Technical Context

TypeScript and React, no new library. Firebase Realtime Database: no new paths, so `database.rules.json` stays. Tests: Playwright on the Firebase emulator.

## Constitution Check

| Principle | How the plan meets it |
| --- | --- |
| I, II. One build, offline | No new library or asset |
| III. Three modes | Only the shared `net` functions are used |
| IV. Four languages | Five new texts in each language |
| VII. Party-proof | A running game is never ended; players do nothing; Cancel changes nothing |
| VIII. Spec-driven | Spec approved 2026-12-22 |

No violations.

## Design

- **`switchGame(room, kind)`** in `src/game/host/open-room.ts`. Lobby: `chooseGame` as before. Final: waits until the game is in the album (at most 10 s, so that a lost connection does not block the party), clears the data of the finished game, and writes a new lobby. Any other phase: does nothing.
- **Saving**: the referee also saves a finished game when it takes over the lead. Before, a game was lost when the host's device left within the first seconds after the end.
- **Settings**: `keptOf(game)` in `src/game/rules/kinds.ts` carries `cfg`, `wl` and `hostPlay` through every start and restart, so Activity finds its settings after another game.
- **Final screens**: `OtherGameButton` in Blind Draw, Telephone and Activity, for the host only. It opens `OtherGameDialog` with the other three games. The list of games moves to `src/game/host/games.ts`, shared with the home page.
- **Home page**: `useWaitingRoom()` in `src/game/home/waiting-room.ts` gives the host's last room when it is open, in the lobby or finished, and another device is connected. `GameChooser` shows the code and the choice of a new room.
- **Host as a player**: `hostPlayer` looks again after it has entered, because the game may have been switched in the meantime.

## Limits

Spectators have no presence in the database, so a room with spectators only counts as empty.
