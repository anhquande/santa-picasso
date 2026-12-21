# Research: Move the whole app to React

Measured on `main` at `2313738` (2026-12-21) with `npm run build` and `gzip -9` per file.

## 1. Old and new code side by side

- **Decision**: React components are ES modules, mounted into the existing `<section>` / `<div>` of the screen they replace. Old global scripts stay classic scripts until their last screen is moved. A module may use a top-level name of an old script directly (browsers share those names with modules, and TypeScript already knows them). Old code reaches moved screens only through one object, `window.UI` (`src/ui/bridge.ts`).
- **Rationale**: no big switch-over; each screen can be moved and reverted alone (FR-012). One bridge object is easy to find and to delete at the end, unlike the browser events used on the ideas page today.
- **Alternatives considered**: a second app at another address (two versions of every screen, against FR-013); converting all scripts to modules first (touches all 11,500 lines before any benefit).
- **Rule**: old code may read an element right after opening a screen, so bridge calls that show something render synchronously (`flushSync`).

## 2. Room state

- **Decision**: a small store of our own on top of `Net.on`, read with React's `useSyncExternalStore`. One subscription per path, shared by all components, closed when the last one leaves. No state library.
- **Rationale**: the app already works by listening to paths (`game`, `teams`, `players`, `chat/...`, `act/...`). FR-008 asks for a reason per library, and there is none here. Closing with the last reader gives the clean-up the spec asks for.
- **Alternatives considered**: Redux or Zustand (extra download, second copy of the state); one listener on the whole room (drawings and voice messages are large, every device would download all of them).

## 3. Rules and timing

- **Decision**: the referee (`referee.ts`) and the rule functions (scoring, matching, ring order) stay plain TypeScript. Countdowns are computed from `net.now()` and the stored end time, never from a counter in a component.
- **Rationale**: a redraw or a remount can then never change a rule, a score or a timer.

## 4. Drawing board and other drawing code

- **Decision**: `Board`, the 3D board, the fireworks and the Santa pictures are kept. One component each creates them once, gives them their element and disposes of them. Strokes never go through React state.
- **Rationale**: FR-005 and Story 2.

## 5. Texts

- **Decision**: `I18N.t` stays; `useLang()` redraws on the existing `langchange` event. Texts that contain markup (such as `<b>`) go through one component, `<Rich>`, which turns a short list of allowed tags into elements and inserts parameters as plain text. No `dangerouslySetInnerHTML`.
- **Rationale**: the four languages stay as they are, and text typed by players can never become markup.

## 6. Navigation

- **Decision**: keep `history.state = { scr, d }`, `navPush` / `navSet` / `navBack` and all addresses. No routing library.
- **Rationale**: the back guard and old links depend on this format, and old and new screens share it during the move.

## 7. Minified files with hashed names

- **Decision**: the Vite build minifies every classic script with esbuild (top-level names kept, as the build before PR 119 did) and names it `<name>-<8 hex digits>.js`. The page entries and `loader.ts` get the name list from the build. Vite's own files use hex hashes as well.
- **Rationale**: FR-011. Today the names of Vite's own files contain letters outside 0-9a-f, so the long-term cache rule in `firebase.json` matches no file.

## 8. Download size (SC-003)

| Game page | gzip |
| --- | --- |
| Today | 298 KB |
| Classic scripts minified again (estimate, spec 018 research) | ~258 KB |
| plus React (estimate from the ideas page bundle, 74 KB with its components) | ~320 KB |
| minus three unused languages (estimate, 018 research 6a) | ~275 KB |
| minus the unused part of the Firebase library (estimate, 018 research 6b) | ~250 KB |

- **Decision**: load one language per download in the first game page step, so React never makes the page larger than today. The smaller Firebase library comes last and only if the limit needs it.
- **Alternatives considered**: loading each game's code only when it is played. A device that opened the page before a deploy could then ask for a file that no longer exists, in the middle of a party.

## 9. Tests

- **Decision**: Playwright plays each game from lobby to final result on the emulator, with one browser context per device. Checks use texts, roles and existing ids, not component names, so the same tests run on old and new code. For pictures, `npm run test:compare -- <commit>` builds that commit and the current code, runs the same session on both on the same machine and compares the screenshots.
- **Rationale**: FR-010. Committed screenshots would differ between Windows, macOS and Linux because of the emoji fonts.
- **Limits**: test devices have no real Pencil, microphone or iPad Safari. Quan checks those ([quickstart.md](./quickstart.md)).
