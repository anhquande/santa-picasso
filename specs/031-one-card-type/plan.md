# Implementation Plan: Always One Card Type in Activity

**Branch**: `claude/project-thread-hqp5n4` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

Radio buttons, drawn as one row, replace the two checkboxes. The saved data keeps its form (`game/cfg/draw`, `game/cfg/voice`).

## Constitution Check

| Principle | How the plan meets it |
| --- | --- |
| I, II. One build, offline | No new library or asset |
| III. Three modes | No new database path, no change of the data format |
| IV. Four languages | Six texts in each language replace three |
| VII. Party-proof | A wrong state is impossible; buttons at least 40 px high |
| VIII. Spec-driven | Exception to the order: code was written before the approval, so that Quan can try it; nothing is merged before the approval |

## Design

- `src/game/rules/cards.ts`: `cardKindOf` reads the saved pair as `draw`, `voice` or `both` (both off counts as `both`), `kindsOf` writes it. The referee uses the same functions, so an old room can start too. `actCardsOk` goes.
- `src/game/host/GameSettings.tsx`: `CardKinds`, a radio group with the explaining line.
- `LobbyScreen.tsx`, `WaitScreen.tsx`: Start no longer looks at the card types.
