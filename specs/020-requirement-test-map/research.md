# Research: Know which test covers which requirement

## How a test names a requirement
- **Decision**: Playwright tags, `@005-FR-007`.
- **Rationale**: built in, many per test, usable to choose the tests to run (FR-012), and present in the test list.
- **Alternatives**: comments (not in the test list, nothing checks them); annotations (cannot be used to choose tests); a table by hand (gets out of date).

## Where the tests come from
- **Decision**: `playwright test --list --reporter=json`.
- **Rationale**: Playwright resolves loops and groups itself, and marks tests skipped with `test.skip(...)` or `test.fixme(...)`. No emulator or browser is needed.
- **Limit**: a skip decided inside a running test is not visible in the list.

## What "new or changed" is compared with
- **Decision**: in CI the first parent of the pull request's merge commit (`HEAD^1`, which is `main`); on a computer the common ancestor with `origin/main`. Compared is the text of each requirement with spaces and line ends evened out.
- **Rationale**: only the changes of this pull request count. A comparison commit that was asked for but is missing is an error, so the check never passes without checking.

## Where reasons are written
- **Decision**: one file, `specs/checked-by-hand.md`.
- **Rationale**: as-built specs stay free of test details, and all reasons can be reviewed in one place.
- **"Wording only"**: such a line is accepted only in the pull request that adds or changes it. Otherwise it would also excuse the next, real change. The requirement stays in the list of gaps.

## In force or planned
- **Decision**: specs 001 to 016 are always in force; later ones when their status line starts with `Implemented`.

## Place in CI
- **Decision**: last step of `checks`, also when a test failed; the report goes to the summary page of the run.
- **Rationale**: `checks` is the job meant to be required for a merge; a second job would have to be made required too, and would install the packages again.
