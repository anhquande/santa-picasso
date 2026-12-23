# Feature Specification Catalog

These are as-built specifications for app and operations behavior present in the repository as of 2026-12-20. Each file follows the project-local Spec Kit feature specification template. The word “Draft” means the documentation has not been separately reviewed as an approved future change; the content records current behavior.

| Spec | Current feature |
| --- | --- |
| [001 Room lifecycle and participant access](001-room-lifecycle/spec.md) | Create, join, resume, switch, protect, and close game rooms |
| [002 Blind Draw in person](002-blind-draw-in-person/spec.md) | Team drawing rounds, applause scoring, and spectators |
| [003 Blind Draw Online](003-blind-draw-online/spec.md) | Remote drawing and guide roles with text and voice prompts |
| [004 Telephone](004-telephone/spec.md) | Pass descriptions and drawings around a player circle |
| [005 Activity](005-activity/spec.md) | Draw or describe words, collect guesses, and race to the finish |
| [006 Drawing board](006-drawing-board/spec.md) | Brushes, colors, fill, eraser, undo, clear, and editable stickers |
| [007 Custom pictures](007-custom-pictures/spec.md) | Add and use custom reference pictures |
| [008 Activity word decks](008-activity-word-decks/spec.md) | Built-in and custom word lists, mixed decks, and age filters |
| [009 Game archives](009-game-archives/spec.md) | Review completed games and export pictures, results, PDF, and ZIP files |
| [010 Host controls](010-host-controls/spec.md) | Recover player slots, send room notices, and block or unblock players |
| [011 Room administration](011-room-administration/spec.md) | Review rooms, retention, saved-game notes, and cleanup |
| [012 Community feedback](012-community-feedback/spec.md) | Submit, search, vote on, and moderate public ideas |
| [013 Post-game feedback](013-post-game-feedback/spec.md) | Rate a session and leave a short comment |
| [014 Player onboarding](014-player-onboarding/spec.md) | Home game selection, profiles, waiting screens, languages, and help |
| [015 Connection modes](015-connection-modes/spec.md) | Same-browser testing, hosted online play, and offline local-network play |
| [016 Operations and deployment](016-operations-and-deployment/spec.md) | Start the local offline service and deploy the hosted app |

Which test checks which requirement is in the report of every CI run (Summary page) and in `test-results/spec-report.md` after a local test run. Requirements checked by hand are in [checked-by-hand.md](checked-by-hand.md).

Proposed improvements (specs 021 to 026, not implemented yet) are listed with their order and dependencies in the [improvement roadmap](../docs/improvement-roadmap.md) (Vietnamese).

Behavior changes with their own spec, plan and tasks: [027 Keep the room code when switching games](027-keep-room-code/spec.md), [028 The host plays too in every game](028-host-plays-everywhere/spec.md), [029 One Back button, always at the same place](029-consistent-back-button/spec.md), [030 Change name and avatar while waiting](030-edit-profile-while-waiting/spec.md), [031 Always one card type in Activity](031-one-card-type/spec.md).

Implementation detail (element ids, database paths, i18n keys, constants, the reasons behind Quan's decisions) is kept in [000-baseline/implementation-notes.md](000-baseline/implementation-notes.md); the specs win where they differ.

These files are current-state documentation, not implementation plans. Future behavior changes should update the affected spec and use the normal Spec Kit flow for plans and tasks.
