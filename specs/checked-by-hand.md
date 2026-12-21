# Requirements checked by hand

Requirements that no automatic test can check, one line each: the requirement and how it is checked. `npm run requirements` reads this file (rules: [020 Which test covers which requirement](020-requirement-test-map/spec.md)).

If only the wording of a requirement changed, write `wording only` and the pull request, for example `wording only (PR 130)`. That line counts for this one pull request and can be removed later.

- 016-FR-011: the "checks" job on every pull request shows these steps.
- 020-FR-003: reviewers compare the tags with what the test checks.
- 020-FR-011: the report is the last step of the "checks" job; run `npm run requirements` on a computer.
- 020-FR-012: run `npm run test:spec -- 012` and look at the list of played tests.
- 020-FR-013: reviewers compare the tags with what the existing tests check.
- 020-FR-014: reviewers look at removed and added numbers in the diff of a spec.
- 020-FR-015: reviewers read the three documents.
