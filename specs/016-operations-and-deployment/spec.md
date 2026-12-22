# Feature Specification: Local Service Setup and Deployment

**Feature Branch**: `[016-operations-and-deployment]`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "Document the existing offline service startup and hosted deployment workflows."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start the offline game setup (Priority: P1)

A game organizer prepares the local game service once, then starts it for an offline party and shares the printed host and participant links with devices on the local Wi-Fi network.

**Why this priority**: Offline play depends on a repeatable way to start the local service and let other devices reach it.

**Independent Test**: With the required tools installed and a local Wi-Fi network available, run the platform start script and open the printed host and participant links.

**Acceptance Scenarios**:

1. **Given** the organizer downloaded the offline build with `start-local update` while online (see specs/018-typescript-build), **When** they run the start script without internet, **Then** the script detects the LAN address, starts the local game service, and prints links for the host and players.
2. **Given** the local hosting service is ready, **When** its web address responds, **Then** the script opens the host view in a browser.
3. **Given** the game service has been stopped and started again, **When** a prior local data export exists, **Then** saved room data is loaded for the next run.
4. **Given** no offline build has been downloaded, **When** the organizer runs the start script, **Then** it explains in English how to run `update` while online and does not start.

---

### User Story 2 - Publish the hosted game (Priority: P2)

A maintainer pushes a change to the main branch or manually starts the deployment workflow so the hosted game and its database rules are updated together.

**Why this priority**: The hosted service must be updated through the repository's repeatable release path.

**Independent Test**: Run the deployment workflow with the required repository secret and confirm that the hosting site and rules deploy; repeat without the secret and confirm that deployment is skipped with a warning.

**Acceptance Scenarios**:

1. **Given** a push to the main branch and a valid deployment secret, **When** the workflow runs, **Then** it builds once and deploys that build to Firebase Hosting with the database rules, to GitHub Pages, and as the offline package on the release `offline-latest`; if the build fails nothing is deployed (see specs/018-typescript-build).
2. **Given** a manual workflow run and a valid deployment secret, **When** the maintainer starts deployment, **Then** the same hosted deployment steps run.
3. **Given** the deployment secret is absent, **When** the workflow runs, **Then** it reports a warning and skips the Firebase deployment without failing for a missing secret; GitHub Pages and the offline package still deploy.

### Edge Cases

- A missing local runtime prerequisite MUST be reported before the offline service is treated as ready.
- On a first offline setup, the emulator files must be downloaded while internet access is available.
- If the local site never responds on its configured port, the script MUST not announce that the host browser is ready.
- If the repository deployment secret is absent, the workflow MUST skip deployment and report the reason.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The project MUST provide local start scripts for Windows, macOS, and Linux.
- **FR-002**: The offline startup flow MUST check for Node.js 20 or later, Java JDK 21 or later, and Firebase tooling before starting the game service; it MUST support the installed Firebase CLI or its npx fallback.
- **FR-003**: The offline startup flow MUST detect the local network address, print host and participant URLs, and open the host page once it is available.
- **FR-004**: The offline startup flow MUST restore previously exported local room data when available and save room data when the service stops.
- **FR-005**: The offline startup documentation MUST explain the network and browser conditions needed for local play.
- **FR-006**: The deployment workflow MUST run on pushes to the main branch and allow a manual run.
- **FR-007**: A successful deployment MUST update the hosted game and its database rules together.
- **FR-008**: The deployment workflow MUST use the FIREBASE_SERVICE_ACCOUNT repository secret and MUST skip with a warning when the secret is not present.
- **FR-009**: The local start scripts MUST print their console messages in English.
- **FR-010**: The local start scripts MUST serve a ready-made build downloaded beforehand with `start-local update` (into `offline/`), print its version and commit, and never need the build tools (see specs/018-typescript-build).
- **FR-011**: Every pull request MUST run the type-check, the build and the smoke test in GitHub Actions.
- **FR-012**: The test run of a pull request MUST publish a report on its GitHub Actions summary page: the result of every test, and for every requirement in specs 001 to 016 which tests check it, that it is checked by hand, or that nothing checks it.
- **FR-013**: The checks of a pull request MUST fail for every requirement in force that is new or changed compared with `main` and has neither a test that names it nor a reason in `specs/checked-by-hand.md`, for a test or reason that names a requirement that does not exist, and for a number used twice in one spec. Older requirements without a test are only listed. Specs 001 to 016 are in force; a later spec counts once its status says `Implemented`.

### Key Entities *(include if feature involves data)*

- **Offline service session**: A local game service run with a host address and participant links.
- **Local room data**: Room state saved between service sessions.
- **Deployment run**: A workflow execution that publishes the site and database rules.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An organizer can start the offline game service from the supported platform script and receive a host URL and LAN participant URL.
- **SC-002**: A subsequent offline service run restores available saved room data.
- **SC-003**: A deployment run with the required secret publishes the site and database rules.
- **SC-004**: A deployment run without the secret clearly skips deployment without reporting a successful publish.

## Assumptions

- The organizer installs the required runtime tools and downloads emulator components while internet access is available.
- Offline party devices are connected to the same Wi-Fi network as the host computer.
- Hosted release is managed by the repository workflow; maintainers do not deploy manually.
