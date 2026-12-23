# Implementation Plan: The Host Plays Too in Every Game

**Branch**: `claude/project-thread-0l0cir` | **Date**: 2026-12-22 | **Spec**: [spec.md](./spec.md)

## Summary

The host becomes an ordinary player in the data of the room, marked with `host: true`. The page of the host shows the player's screen of the game while the host has a task, and the big screen otherwise.

## Technical Context

TypeScript and React, no new library. Firebase Realtime Database: the existing paths of players and teams, so `database.rules.json` stays. Tests: Playwright on the Firebase emulator.

## Constitution Check

| Principle | How the plan meets it |
| --- | --- |
| I, II. One build, offline | No new library or asset |
| III. Three modes | Only the shared `net` functions are used |
| IV. Four languages | Three new texts in each language |
| VII. Party-proof | After a reload the place and the task are there again; spectators keep the big screen |
| VIII. Spec-driven | Spec approved 2026-12-22 |

No violations.

## Design

- **Telephone**: `hostPlayer` (until now Activity only) puts the host into `players/`. `game.host` marks the host. `telephone/useMyStep.ts` holds the logic of one step, shared by the page of a player and `host/HostTelephone.tsx`. Once handed in, `TelephoneScreen` shows the progress.
- **Blind Draw**: `host/host-seat.ts` stores the place like that of any device: `teams/<team>/device` and `who` for the drawer, `guides` and `gwho` for a guide or describer. The place is read from the room, so a reload keeps it. It is given up in the lobby when the game changes or the team no longer takes part.
- **The round**: `host/HostRound.tsx` shows the drawing board or the guide's screen in the online game, else `DrawScreen`. Nothing is shown until the teams are loaded, so that a drawing host never sees the picture. The end of the round moves from `DrawScreen` to `host/useRoundEnd.ts`, because it has to run behind every one of these screens.
- **Buttons of the host**: `host/HostTools.tsx`, in the top bar of the player's screens.
- **Lobby**: the checkbox of Activity also in Telephone; in Blind Draw a list of teams and roles, with taken drawer places disabled. A reminder says that nobody else may see this screen (Telephone and a drawing host).

## Limits

In Blind Draw in the room the host can only describe on this device, because it shows the picture to everybody.
