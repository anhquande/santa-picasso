# Feature Specification: Protected rooms and real administrator access

**Feature Branch**: `[022-protected-rooms]`

**Created**: 2026-12-22

**Status**: Draft, waiting for Quan's approval

**Input**: Quan: "từ tài liệu chi tiết hãy soạn kế hoạch để tạo cái tiến theo đúng chuẩn speckit" (from the detailed review, prepare the plan for the improvements the proper spec-kit way). Covers items 1, 2, 4, 10 and 18 of the review; see [the roadmap](../../docs/improvement-roadmap.md).

## Summary

Today the locks of the game exist only on the screen. Anyone on the internet can list all rooms, read the names, drawings and voice clips in them, and change or delete them. The administrator check can be passed without the password, and a host PIN can be worked out in a fraction of a second from data everybody can read. The players are often children.

After this change the database itself decides who may do what. Players notice nothing: they still join with a code or a link, without an account.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Strangers cannot find or touch a room (Priority: P1)

A family plays online. Someone who does not have the room code or link cannot see that the room exists, look into it, change it or delete it.

**Why this priority**: Names, drawings and voices of children are readable for everybody today.

**Independent Test**: From a device that never joined, try to list rooms, and to change and delete a room; every attempt is refused, while the party plays on.

**Acceptance Scenarios**:

1. **Given** several open rooms, **When** a stranger asks the database for a list of rooms, **Then** the request is refused.
2. **Given** a room, **When** a device that has not joined tries to change or delete it, **Then** the request is refused and the game is not affected.
3. **Given** a room code or link, **When** a player opens it, **Then** they join as today, without account or password.

---

### User Story 2 - Only the host leads the room (Priority: P1)

The device that created the room may close it, block players, send notices and use the other host controls. With the PIN, the host can move to another device.

**Why this priority**: Every player can do all of this today with a little knowledge.

**Independent Test**: Join as a player and try each host action outside the app; each one is refused. Move the host to a second device with the PIN.

**Acceptance Scenarios**:

1. **Given** a player in the room, **When** they try a host-only action by any means, **Then** it is refused.
2. **Given** a second device and the right PIN, **When** the host view is opened, **Then** that device becomes a host device and the game goes on.
3. **Given** wrong PINs, **When** the limit is reached, **Then** further attempts are refused for a while, also after a reload or from another browser.
4. **Given** the host device is gone, **When** a Telephone or Activity game is running, **Then** a player's device still takes over the referee role as today.

---

### User Story 3 - Only the administrator administers (Priority: P1)

Quan signs in once on his device and manages rooms and ideas. Nobody else can, whatever they find in the public code.

**Why this priority**: The current check can be passed with a value from the public repository.

**Independent Test**: With everything in the public repository, but without Quan's sign-in, try to list rooms, change an idea and delete feedback; all are refused.

**Acceptance Scenarios**:

1. **Given** a visitor without the sign-in, **When** they try to change the status of an idea, reply, or delete an idea or feedback, **Then** it is refused.
2. **Given** Quan signed in, **When** he opens the admin page, **Then** all actions of specs 011 and 012 work as today.
3. **Given** the author of an idea, **When** they send it and vote, **Then** both work without an account, one vote per device as today.

---

### User Story 4 - The offline party still works (Priority: P1)

The same rules hold on the laptop at a party without internet.

**Why this priority**: Offline play is a core promise (constitution II and III).

**Independent Test**: Disconnect the internet, start the laptop, play a round of each game with two devices and use the admin page.

**Acceptance Scenarios**:

1. **Given** the prepared laptop without internet, **When** it is started and players join, **Then** all four games, the host PIN and the admin page work.
2. **Given** a server restart in the middle of the evening, **When** the devices reconnect, **Then** host and players keep their places.

---

### User Story 5 - Old data disappears by itself (Priority: P2)

Rooms nobody keeps are deleted on time, even if nobody opens the app.

**Why this priority**: Today old rooms are only deleted when someone creates a room or opens the admin page, which would no longer be allowed for ordinary hosts.

**Independent Test**: Leave an unkept room for more than its time, open nothing, and check that it is gone.

**Acceptance Scenarios**:

1. **Given** an unkept online room, unused for 24 hours, **When** the next daily clean-up runs, **Then** the room with its pictures and voices is deleted.
2. **Given** a room marked to keep, **When** the clean-up runs, **Then** it stays.

### Edge Cases

- **Rooms from before the change** have no recorded owner: their albums stay readable with the link, the right PIN gives the host role as today, and the administrator can manage them.
- **Old and new versions during the switch**: a room that is open while the new version goes live can be finished.
- **The browser forgets its data** (private window, cleared storage): a player gets the place back with the existing recovery ways of specs 001 and 010; a host needs the PIN.
- **Several tabs or players on one device** keep working.
- **A blocked player** stays blocked when the page is loaded again.
- **Somebody tries room codes at random**: a code alone still opens a room, so codes of new rooms must be hard enough to hit by chance.
- **Players inside the room** are trusted with the game itself, because any of their devices may become the referee. The change does not stop cheating by a player with technical knowledge.
- **Unusual data** (too long, wrong kind, a program instead of a picture) is refused by the database.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The database MUST refuse a list of rooms to everybody except the administrator.
- **FR-002**: The database MUST refuse changes to a room by a device that has not joined it, and deletion by anyone except its host or the administrator.
- **FR-003**: Joining MUST need only the room code or link, as today; no account, email address or password for players and hosts.
- **FR-004**: Host-only actions (close the room, block, notices, change the PIN, give the host role on) MUST be enforced by the database.
- **FR-005**: The PIN or anything it can be worked out from MUST NOT be readable by other devices.
- **FR-006**: Wrong PIN attempts MUST be limited per room by the database, not by the browser: at most 5, then a wait of at least 30 seconds.
- **FR-007**: The referee takeover of Telephone and Activity MUST keep working when the host device is gone.
- **FR-008**: Administrator rights MUST need a personal sign-in checked by the server. Nothing in the public repository or in the browser code may grant them.
- **FR-009**: Moderation of ideas and deletion of ideas and feedback MUST be limited to the administrator by the database.
- **FR-010**: Every value a device may write MUST have an allowed kind and size, checked by the database.
- **FR-011**: The same rules MUST hold online and offline; the test mode in one browser keeps its behaviour without protection. The offline laptop MUST NOT need internet for any sign-in.
- **FR-012**: Unkept online rooms MUST be deleted within 48 hours after their last use without anybody opening the app. Offline rooms keep today's clean-up.
- **FR-013**: Automatic tests MUST show for every protected area at least one allowed and one refused action. They MUST exist before the rules are changed.
- **FR-014**: The hosted pages MUST tell the browser to run only the game's own code, not to be shown inside other websites, and to use the microphone only for the game itself.
- **FR-015**: Existing rooms, kept albums, ideas, votes and shared links MUST stay usable after the switch.
- **FR-016**: New texts MUST exist in Vietnamese, English, German and French.
- **FR-017**: The help or ideas page MUST say in simple words which data a room stores and when it is deleted.

### Key Entities

- **Device identity**: an anonymous identity a browser keeps; it names no person.
- **Room member**: a device identity that joined with the code; may play.
- **Room host**: a member with the host role; may lead the room.
- **Administrator**: Quan's personal sign-in; may manage rooms, ideas and feedback.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the listed forbidden actions are refused in automatic tests, online rules and offline rules alike.
- **SC-002**: Joining with a code takes no additional step and at most 1 second longer than today.
- **SC-003**: All four games can be played to the end online, offline and in the test mode, including a referee takeover.
- **SC-004**: All kept albums from before the change open with their old links.
- **SC-005**: No unkept online room is older than 48 hours after its last use.
- **SC-006**: The PIN cannot be worked out from any data a player can read.

## Relation to other work

- **Depends on**: 021, because this change needs a way back that includes the database rules. Its tests of the rules (FR-013) can start at once.
- **Changes to existing documents**: Updates as-built specs 001 (FR-006, FR-007, FR-014), 010, 011 (FR-005, FR-007, FR-011), 012 (FR-009, FR-012), 013, 015 and 016. No principle of the constitution is broken.

## Assumptions

- A person who has the room code is meant to see that room, including its album.
- Room codes of new rooms may become longer within the 4 to 6 characters allowed by spec 001 FR-014.
- The game stays free to run at today's size; a paid plan needs Quan's approval in the plan.
- The other headers of the hosted game cannot be set on GitHub Pages; the hosted game is the recommended address.
