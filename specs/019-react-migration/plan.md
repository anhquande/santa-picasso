# Implementation Plan: Move the whole app to React

**Branch**: `019-react-migration` (work branches `claude/...`, one PR per step) | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Move the screens one group at a time. A moved screen is a React component mounted where the old one was; it reads room data through a small store on top of `Net`. Old scripts and new modules run side by side until the last screen is moved, then the loader and the shared global scope go. Steps 1 to 3 (build, tests, ideas page) happen now. Steps 4 to 11 change game screens and wait until Quan says the party season is over (FR-016). Decisions: [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 7, target ES2020

**Primary Dependencies**: React 19 and React DOM 19 (already in the project), Vite 6; no further browser library

**Storage**: Firebase Realtime Database, unchanged ([data-model.md](./data-model.md))

**Testing**: `tsc`, ESLint, Playwright on the Firebase emulator, screenshot comparison with an older commit

**Target Platform**: the browsers in use today on iPad, phones and the host laptop

**Project Type**: static web app with two pages, no server code

**Performance Goals**: drawing as smooth as today; join link at most 298 KB compressed JavaScript

**Constraints**: works offline; old and new devices share a room; every step deployable and revertible

**Scale/Scope**: 30 screens and dialogs, about 11,500 lines in `src/app/`, 867 lines in `src/feedback.ts`

## Constitution Check

*Checked against constitution 2.1.0, before research and after design.*

| Principle | Status | How the plan meets it |
| --- | --- | --- |
| I. TypeScript, React, one build | ✅ | No library besides React; transition note removed in step 11 |
| II. Offline, no CDN | ✅ | React is bundled; quickstart 5 |
| III. Firebase, three modes | ✅ | `Net` keeps its interface; no new paths |
| IV. Four languages | ✅ | Texts unchanged; tests switch all four |
| V. Cache busting | ✅ after step 1 | `main` breaks this today; step 1 repairs it |
| VI. GitHub Actions | ✅ | Same workflows, longer tests |
| VII. Party-proof | ✅ | Game screens wait for the end of the season; each step can be reverted |
| VIII. Spec-driven | ✅ | Spec approved 2026-12-21 |

## Steps (one PR each)

**Now**

1. **Build**: minified classic scripts and hashed names again.
2. **Tests**: four full games, language switch in a game, rejoin, and the comparison script.
3. **Ideas page**: `feedback.ts` becomes modules (data, texts, components) under one React root; the browser events go. This also builds the shared parts: `useLang`, `<Rich>`, dialog, error message.

**After the party season**

4. **Game page base**: React root, bridge, room store, one language per download, and the small dialogs (confirm, QR, game info, notice, closed room, password, PIN, feedback, microphone).
5. **Help, settings, admin**, with the new picture dialog.
6. **Album and saved games**; poster, PDF and ZIP code stays, as modules.
7. **Home and join**: home, profile, choosing a team, room switch, waiting screen.
8. **Blind Draw on the player side**: drawing board, guide, chat, voice.
9. **Telephone and Activity on the player side**, with the card pile.
10. **Host**: lobby, the four game views, reveal, result, player lists. Split into two PRs if one gets too large to check: lobby first, then the games.
11. **Finish**: remaining scripts become modules, loader and bridge deleted, strict types everywhere, final size check, docs (FR-015).

The host comes last because it is the largest part and every game depends on it. Each step passes the [quickstart](./quickstart.md) checks before it is merged.

## Project Structure

### Documentation (this feature)

```text
specs/019-react-migration/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md, tasks.md
├── contracts/ui.md          # addresses, bridge, page elements
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/
├── ui/            # shared: useLang, Rich, Dialog, error message, room store, bridge (until step 11)
├── feedback/      # ideas page
├── game/          # moved screens: dialogs/, home/, player/, telephone/, activity/, host/, album/, admin/
├── types/room.ts  # types of the stored data
├── app/           # old scripts, shrinking to nothing by step 11
└── *.ts           # net, i18n, board, ...: classic scripts until step 11
tests/             # smoke.spec.ts, one file per game, compare script
```

**Structure Decision**: one project as today. Folders follow the screens, so a change to one game stays in one folder.

## Complexity Tracking

None.
