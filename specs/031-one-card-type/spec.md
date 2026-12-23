# Feature Specification: Always One Card Type in Activity

**Feature Branch**: `claude/project-thread-hqp5n4`

**Created**: 2026-12-23

**Status**: Draft, waiting for Quan's approval in the pull request that also contains the code

**Input**: Quan, 2026-12-23 (translated from Vietnamese): "When choosing the card type in Activity, at least one type must be chosen (drawing, speaking, or both). Think about a convenient UX design and which control should be used for the choice."

## What happens today

The lobby has two checkboxes, "Drawing cards" and "Description cards". Both can be switched off. Then an error appears and Start is disabled, so the host has to find and repair the mistake.

## Choice of the control

| Control | Verdict |
| --- | --- |
| Two checkboxes and an error (today) | Allows a state that makes no sense |
| Two checkboxes, the last one cannot be switched off | A tap that does nothing looks broken; from "drawing" to "speaking" takes two taps in the right order |
| Drop-down menu | Always valid, but hides the choices and takes two taps |
| **One row of three buttons: Draw, Speak, Both** | Always valid, everything visible, one tap for any change, big enough for fingers |

The row of three buttons is used. The lobby already has the same kind of control for the number of teams.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Choose the card type with one tap (Priority: P1)

The host taps Draw, Speak or Both. One of them is always on, and a line below says what it means for the turns.

**Why this priority**: This is the request.

**Independent Test**: Open the lobby of Activity, tap each button, also twice, and check that exactly one is on and Start stays available.

**Acceptance Scenarios**:

1. **Given** a new room, **When** the lobby of Activity opens, **Then** Both is chosen.
2. **Given** any choice, **When** the host taps another button, **Then** only that one is chosen.
3. **Given** any choice, **When** the host taps the chosen button again, **Then** it stays chosen.
4. **Given** a choice, **When** the page is loaded again, **Then** the choice is still there.

### Edge Cases

- A room saved earlier with both types switched off MUST count as Both.
- The choice MUST also work with the keyboard and be announced as one group by a screen reader.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The lobby MUST offer Draw, Speak and Both, and exactly one MUST be chosen at any time.
- **FR-002**: The card type MUST NOT be able to block Start, neither for the host nor for a player who starts the game.
- **FR-003**: A line below the buttons MUST explain the current choice.
- **FR-004**: The turns themselves MUST NOT change: Draw and Speak apply to every turn, with Both each player chooses.
- **FR-005**: The texts MUST exist in Vietnamese, English, German and French, and fit into the settings panel.

## Success Criteria *(mandatory)*

- **SC-001**: Every change of the card type takes one tap.
- **SC-002**: No error message about card types exists any more.

## Assumptions

- The default stays Both.
