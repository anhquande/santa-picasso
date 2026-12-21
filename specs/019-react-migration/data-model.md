# Data Model: Move the whole app to React

The database does not change: no new path, no new field, no rule change. This file describes the types and the state inside the page.

## Types for stored data (`src/types/room.ts`)

| Type | Path | Notes |
| --- | --- | --- |
| `Game` | `game` | `play` is `online`, `chain`, `activity` or missing (Blind Draw); holds `phase`, scores and settings |
| `Team` | `teams/<A-D>` | name, device, guides |
| `Player` | `players/<pid>` | Telephone and Activity |
| `ChatMessage` | `chat/<round>/<team>` | text or voice |
| `Story` | `chain/s<n>` | Telephone |
| `Turn` | `act/t<n>/...` | Activity: word, guesses, buzzer, voice, score |
| `Archive` | saved games | album, admin page |
| `Idea` | `ideas/<key>` | ideas page |

Every field that older rooms may lack is optional. The exact fields are taken from `database.rules.json` and the current code when a screen is moved.

## State inside the page

| State | Lives in | Lifetime |
| --- | --- | --- |
| Room data by path | room store | while a component reads the path |
| Current screen, room code | `history.state` and address, as today | page |
| Language | `I18N`, `localStorage` | device |
| Profile, player ids, PINs, recent rooms, half-finished drawing | `localStorage` / `sessionStorage`, same keys as today | device or tab |
| Open dialog, text being typed, chosen filter | the component | while it is shown |
| Strokes, undo, brush | `Board` object | while the board is shown |

**Rules**: storage keys and formats stay the same, so a device can move between the old and the new version in both directions. A value that can be computed from room data is not stored a second time.
