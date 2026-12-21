# Tasks: Know which test covers which requirement

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [quickstart.md](./quickstart.md)

- [x] T001 [US1] `scripts/requirements-lib.mjs`: read specs, reasons and the test list; find wrong references and numbers used twice; report (FR-001, 002, 004, 005, 006, 010)
- [x] T002 [US2] Comparison with `main`, planned specs, "wording only" (FR-007, 008, 009)
- [x] T003 [US1] `scripts/requirements.mjs`, `npm run requirements` (FR-011)
- [x] T004 [US1] `tests/requirements.spec.ts`
- [x] T005 [US1] Tags on the existing tests (FR-003, 013)
- [x] T006 [US3] `scripts/test-spec.mjs`, `npm run test:spec` (FR-012)
- [x] T007 [US2] `specs/checked-by-hand.md`, last step in `.github/workflows/ci.yml`
- [x] T008 Rules in `CLAUDE.md`, `docs/spec-kit-workflow.md`, the constitution, `README.md` and spec 016 (FR-014, 015)
- [x] T009 Quickstart 1 to 4

T001 → T002 → T003 come first; the rest is independent.
