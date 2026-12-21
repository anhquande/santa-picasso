# Implementation Plan: Know which test covers which requirement

**Branch**: `claude/project-thread-2kmuk0` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

## Summary

Tests name requirements with Playwright tags such as `@005-FR-007`. A Node.js script reads the specs and Playwright's test list, prints the report, and compares the specs with `main` to find new or changed requirements without a test or a reason. CI runs it as the last step of the existing `checks` job.

## Technical Context

**Language/Version**: Node.js 20 or later, plain JavaScript modules like the other files in `scripts/`

**Primary Dependencies**: none new (`@playwright/test` and git are already there)

**Storage**: Markdown files in the repository; no database, no RTDB path

**Testing**: `tests/requirements.spec.ts` (no browser, no emulator)

**Target Platform**: Windows, macOS, Linux and GitHub Actions

**Project Type**: developer tool of the web app; nothing is added to the build output

**Performance Goals**: under 30 seconds in CI (SC-004); about 3 seconds measured

**Constraints**: tests are listed, not played

**Scale/Scope**: 20 specs, 263 requirements, 30 tests

## Constitution Check

| Principle | Result |
| --- | --- |
| I, II, III, IV, V, VII | Not affected: the app, its texts and its data do not change |
| VI. GitHub Actions | One more step in the required `checks` job |
| VIII. Spec-driven | Followed. The new rule needs an amendment: 2.1.0 to 2.2.0 (MINOR), approved by Quan with this pull request |

## Project Structure

```text
scripts/requirements-lib.mjs   parsing, comparison, report (pure functions)
scripts/requirements.mjs       reads files, git and the test list; npm run requirements
scripts/test-spec.mjs          npm run test:spec -- 005
specs/checked-by-hand.md       reasons, one line per requirement
tests/requirements.spec.ts     tests of the check itself
tests/*.spec.ts                tags on the existing tests
playwright.config.ts           TEST_SPEC filter
.github/workflows/ci.yml       last step of "checks"
```

**Structure Decision**: no new folder. Decisions are in [research.md](./research.md), how to try it in [quickstart.md](./quickstart.md). There is no data-model or contract file: nothing is stored or offered to other systems.
