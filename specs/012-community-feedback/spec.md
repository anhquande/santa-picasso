# Feature Specification: Community Ideas and Roadmap

**Feature Branch**: `[012-community-feedback]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document the existing public ideas, voting, roadmap, and moderation page."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Submit and follow an idea (Priority: P1)

A visitor opens the community page without joining a game, submits an idea or report, and later finds it in the public list or roadmap.

**Why this priority**: The page collects product feedback from people who may not be in a current game room.

**Independent Test**: Submit an idea with a title and body, search for it in the list, open its detail, and confirm its status appears in the roadmap.

**Acceptance Scenarios**:

1. **Given** the community page, **When** a visitor submits a valid title and type, **Then** the idea appears with its submitted status.
2. **Given** a visitor types a similar title, **When** matching ideas exist, **Then** the page shows them before submission.
3. **Given** an idea in the list, **When** a visitor searches or applies type and status filters, **Then** the visible results match those criteria.
4. **Given** an idea detail link, **When** another visitor opens it, **Then** the same idea and its status history are shown.

---

### User Story 2 - Vote and moderate ideas (Priority: P2)

Visitors vote on ideas, and an administrator updates their status, replies, or removes an entry.

**Why this priority**: Voting helps show interest and moderation provides a visible path from feedback to outcome.

**Independent Test**: Vote for an idea, reload the page, then use moderator controls to update its status and reply.

**Acceptance Scenarios**:

1. **Given** an idea not yet voted on by this browser, **When** the visitor votes, **Then** the vote count increases once.
2. **Given** a moderator session, **When** the moderator changes an idea's status or reply, **Then** its details and roadmap show the update.
3. **Given** a moderator session, **When** the moderator deletes an idea, **Then** the idea disappears from public views.

### Edge Cases

- A title shorter than three characters or longer than 120 characters MUST not be accepted.
- A visitor MUST not vote more than once for the same idea from the same browser.
- A second submission from the same browser MUST respect the 30-second wait.
- A rejected idea MUST remain accessible in the rejected-items view, not appear as a normal roadmap stage.
- The public page MUST remain usable without joining a game room.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The public page MUST allow ideas of type bug, feature, improvement, or general feedback without requiring a room.
- **FR-002**: A submitted idea MUST have a title from 3 to 120 characters and may include a body up to 3000 characters and a name up to 40 characters.
- **FR-003**: The page MUST enforce a 30-second wait between submissions from the same browser.
- **FR-004**: The page MUST show a searchable idea list with type and status filters, a personal-submissions filter, and sorting by newest, votes, or recent update.
- **FR-005**: The page MUST show a roadmap organized by status and a separate collapsed list for rejected ideas.
- **FR-006**: The page MUST show the three newest completed ideas in a completed-items strip.
- **FR-007**: A visitor MUST be able to open a shareable idea detail view with status history and moderator reply.
- **FR-008**: A browser MUST be limited to one vote per idea.
- **FR-009**: The moderator MUST be able to set a status, reply up to 1000 characters, or delete an idea.
- **FR-010**: The supported statuses MUST be submitted, review, planned, in progress, testing, completed, and rejected.
- **FR-011**: The page MUST be available in Vietnamese, English, German, and French and share the selected language with the main game.
- **FR-012**: The moderator controls MUST be hidden until the page accepts the administrator password.

### Key Entities *(include if feature involves data)*

- **Idea**: A public entry with a type, title, optional body and name, status, votes, and history.
- **Vote**: A browser-associated signal that a visitor supports an idea.
- **Moderator reply**: An administrator response attached to an idea.
- **Roadmap status**: A public stage describing review or delivery state.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A visitor can submit an idea without joining a game and find it through the public list.
- **SC-002**: Each browser can add no more than one vote to the same idea.
- **SC-003**: A moderator can update, reply to, and remove an idea from the public views.
- **SC-004**: Every supported roadmap status is represented in the roadmap or rejected-items view.

## Assumptions

- Visitor identity is browser-based and does not require an account.
- The moderator password gate is client-side and does not provide strong authorization by itself.
- The community page stores idea data separately from the short post-game feedback form.
