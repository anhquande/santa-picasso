# Tasks: Move the game to TypeScript with a build step

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Organization**: grouped by the plan's six steps; each step is one PR and leaves the game playable and deployed. `[P]` = can be done in parallel (different files). `[USn]` = user story in the spec.

## Step 1: Build pipeline, no game code change (PR 1)

### Setup

- [x] T001 Add `package.json` (private, `engines.node >=20`, scripts from contracts/commands.md) and devDependencies `typescript`, `esbuild`, `@playwright/test`; commit `package-lock.json`
- [x] T002 [P] Add `tsconfig.json` (`allowJs`, `checkJs: false`, `noEmit`, target ES2020, include `js/**/*.js` except `js/vendor/`)
- [x] T003 [P] Extend `.gitignore` with `node_modules/`, `dist/`, `offline/`, `test-results/`, `playwright-report/`

### Build (US1, US4)

- [x] T004 [US1] `scripts/build.mjs`: read the `<script>` / `<link rel="stylesheet">` tags of `index.html` and `feedback.html`, minify each local script (classic script, top-level names kept) and stylesheet with esbuild, name them `<name>-<hash8>.<ext>`, rewrite the tags without `?v=`
- [x] T005 [US1] Same script: minify and hash every part listed in `js/app/loader.js`; write the name → file manifest into the built loader
- [x] T006 [US1] `js/app/loader.js`: take part file names from the build manifest when present (source run keeps working: plain names, no `?v=`); only infrastructure change, no game code
- [x] T007 [US1] Same script: copy `fonts/`, `img/`, `words/`, `assets/`, `js/vendor/`, `phone.png`, `.nojekyll` unchanged; write `build-info.json` (`commit`, `date`, `version`); build into a temp folder and swap it into `dist/` only on success
- [x] T008 [US4] `--dev` / `--watch` mode: no minify, no hash, rebuild on change, inject a small reload snippet that polls `dev-reload.txt` (dev builds only)
- [x] T009 [US4] `scripts/dev.mjs` (`npm run dev`): watch build + `npx firebase-tools@15 emulators:start` serving `dist/`
- [x] T010 [US1] Remove the `?v=` stamps from `index.html` and `feedback.html`
- [x] T011 [US1] `firebase.json`: `public: dist`, short ignore list, headers no-cache for everything and `immutable` for hashed `js` / `css` (contracts/hosting.md)

### Checks (US1, US3)

- [x] T012 [US1] `tests/smoke.spec.ts` + `playwright.config.ts`: open the site on the emulator; home screen, create a room for each of the four games, a player joins each, switch VI / EN / DE / FR, open help, settings and `feedback.html`; fail on any console error or page error
- [x] T013 [US1] Run the smoke test against the source (current `main` behaviour) and against `dist/`; both green
- [x] T014 [US3] `.github/workflows/ci.yml` on pull requests: `npm ci`, `npm run typecheck`, `npm run build`, smoke test inside `firebase emulators:exec` (Java 21)

### Deploy (US1, US2)

- [x] T015 [US2] `scripts/package-offline.mjs` (`npm run package:offline`): `site/` + emulator-only `firebase.json` + `.firebaserc` + `database.rules.json` + `build-info.json` → `santa-picasso-offline.zip`
- [x] T016 [US1] `.github/workflows/deploy.yml` replaces `firebase-deploy.yml`: job build (typecheck, build, package, upload artifacts) → jobs firebase (skips with a warning without `FIREBASE_SERVICE_ACCOUNT`), pages (`upload-pages-artifact` + `deploy-pages`), offline-package (release `offline-latest`, asset replaced, notes carry commit and date)

### Offline laptop (US2)

- [x] T017 [US2] `start-local.sh`: `update` downloads and swaps in `offline/`; normal start needs `offline/build-info.json`, links `offline/site/assets/custom` → `assets/custom`, prints the build version, starts the emulators with `--config offline/firebase.json`; English messages
- [x] T018 [P] [US2] `start-local.ps1` (UTF-8 BOM): same as T017 with `Invoke-WebRequest`, `Expand-Archive` and a directory junction (copy fallback)
- [x] T019 [P] [US2] `start-local.bat` (CRLF): pass the arguments through to the `.ps1`

### Docs

- [x] T020 [P] `README.md` (Vietnamese): dev commands, `start-local update`, Pages setting "GitHub Actions", required CI check
- [x] T021 [P] `CLAUDE.md`, constitution V transition note removed, `specs/016-operations-and-deployment`, `specs/015-connection-modes`, `docs/spec-kit-workflow.md`: no more `?v=`, new deploy and offline flow
- [x] T022 Measure sizes (quickstart 2) and put them in the PR description

**Checkpoint**: quickstart 1–3 pass in the cloud session; quickstart 4–6 are done by Quan after merge (Pages setting, required check, laptop test).

## Step 2: Rename to TypeScript, loose (PR 2)

- [x] T023 Move `js/*.js` → `src/*.ts`, `js/app/*.js` → `src/app/*.ts` (global scripts; `src/qrcode.js` stays JavaScript, third-party), update the build (HTML and loader keep naming the output files `js/...`)
- [x] T024 [P] `types/globals.d.ts`: shared globals, `window` fields, Firebase compat namespace (types from `firebase@13.4.0`)
- [x] T025 `tsconfig.json`: TS sources, `noImplicitAny: false`; fix type errors without behaviour changes
- [x] T026 Smoke test green; the one-time comparison showed the type-stripped sources equal the old JavaScript (28/30 files identical, 2 with deliberate equivalent edits); docs updated

## Step 3: Strict, part 1 (PR 3)

- [x] T027 `strict` for `src/{i18n,config,net,santa,custom,board,applause,fireworks,words,wordlist,qrcode,feedback}.ts` and `src/app/{core,voice,room}.ts`; smoke test green

## Step 4: Strict, part 2 (PR 4)

- [x] T028 `strict` for the remaining `src/app/*.ts`; `strict: true` project-wide; smoke test green (done together with T027 in one PR, redone on the Vite/TS 7 build after PR 119; codemod adds explicit `any`, type-stripped output identical for all 39 files)

## Step 5: One language per download (PR 5)

- [ ] T029 Build splits the texts into a core file + one file per language; page loads the active language first and fetches another on switch (also offline); smoke test switches all four
- [ ] T030 Measure and report sizes

## Step 6: Smaller Firebase SDK and finish (PR 6)

- [ ] T031 Bundle the modular Realtime Database SDK behind the `Net` interface; drop `js/vendor/` and the CDN fallback in `net`
- [ ] T032 Remove the transition notes from the constitution (I), update `specs/000-baseline`, README, CLAUDE.md (FR-013)
- [ ] T033 Final size report against SC-002; quickstart 1–5 on emulator, laptop and live

## Dependencies

Step 1 → Step 2 → Steps 3 and 4 (in order) → Step 5 → Step 6. Within step 1: T001–T003 → T004–T011 → T012–T013 → T014–T016; T017–T019 need T015; docs last.
