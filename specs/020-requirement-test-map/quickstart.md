# Quickstart: Know which test covers which requirement

1. `npm ci`, then `npm run requirements`: the report ends with "No problems." `npm run requirements -- 005` shows spec 005 only.
2. Change the text of FR-007 in `specs/005-activity/spec.md` and run it again: it ends with a problem that names 005-FR-007. Undo the change.
3. Add the tag `@005-FR-099` to a test: the problem names the test and the wrong reference. Undo the change.
4. `npm run test:spec -- 012` (needs Java for the emulator): only the ideas page tests are played.
5. On a pull request, open the run of the `checks` job: the report is on its summary page.
