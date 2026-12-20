# Feature Specification: Activity Word Decks and Age Filters

**Feature Branch**: `[008-activity-word-decks]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document built-in and custom Activity word decks, mixing, and age filtering."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose an age-appropriate deck (Priority: P1)

The host chooses a built-in collection or topic list, selects one or more age groups, and starts an Activity game with words appropriate to those players.

**Why this priority**: The word deck controls the content and difficulty of each Activity turn.

**Independent Test**: Select different built-in lists and age groups and verify that the offered words belong to the selected content and age range.

**Acceptance Scenarios**:

1. **Given** a built-in collection or topic list, **When** the host selects it, **Then** Activity deals words from that source.
2. **Given** one or more age groups, **When** the host starts a game, **Then** dealt words meet the selected age range.
3. **Given** multiple selected topic lists, **When** the host chooses a mixed deck, **Then** words can be drawn from the selected topics.

---

### User Story 2 - Load a custom deck (Priority: P2)

The host loads a word deck from a local file or web address and uses it in Activity.

**Why this priority**: Custom decks let hosts adapt the game to an event or language set.

**Independent Test**: Load a supported sample deck from a file and URL, then confirm that its words can be dealt in a game.

**Acceptance Scenarios**:

1. **Given** a supported local word file, **When** the host selects it, **Then** the deck is parsed and its words become available.
2. **Given** a reachable URL with supported deck content, **When** the host loads it, **Then** Activity can use the returned deck.
3. **Given** an invalid or unreachable custom deck, **When** the host loads it, **Then** the app reports that the deck could not be loaded.

### Edge Cases

- If a custom file is invalid or a URL cannot be reached, the app MUST show a load error and leave built-in decks selectable.
- If no custom words meet the selected age filter, the host MUST be able to change the filter or deck before starting.
- A selected list mix MUST not include a topic the host did not select.
- A word's display language and accepted alternatives MUST remain associated with the same word entry.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Activity MUST provide built-in word decks in Vietnamese, English, German, and French.
- **FR-002**: The host MUST be able to choose a general collection, a themed collection, a mix of selected themes, or a custom deck.
- **FR-003**: The host MUST be able to load a custom deck from a local file or a URL.
- **FR-004**: The custom deck reader MUST accept the supported YAML and JSON forms.
- **FR-005**: A word MAY include localized display text, accepted answer alternatives, age suitability, and a topic.
- **FR-006**: The host MUST be able to filter words using the age groups 4–6, 7–9, 10–12, 13–15, and 16+.
- **FR-007**: Selecting multiple age groups MUST allow words suitable for any selected group while excluding words outside the selection.
- **FR-008**: The host MUST be able to choose a mixed deck from selected ready-made themes.
- **FR-009**: A failed custom deck load MUST leave the host able to choose a built-in deck.
- **FR-010**: The host MUST be able to use deck words as the cards offered during Activity turns.

### Key Entities *(include if feature involves data)*

- **Word deck**: A named collection of words and optional theme or locale information.
- **Word entry**: A display word, accepted alternatives, and optional age or topic metadata.
- **Age group**: A minimum age band used to include or exclude a word entry.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A host can select a built-in or custom deck and start an Activity game with its words.
- **SC-002**: Every offered word falls within the host's configured age selection.
- **SC-003**: A custom deck can be loaded from a supported local file or reachable URL.
- **SC-004**: The game remains startable with built-in content after a custom deck load fails.

## Assumptions

- Word decks use a documented subset of YAML or JSON rather than requiring arbitrary file formats.
- The host selects the shared deck language before the first turn.
- Age filtering limits card choices; it does not change the scoring of the three difficulty levels.
