# Research: Move the game to TypeScript with a build step

All open points of the plan's Technical Context are decided here. Sizes were measured on `main` at `fce3328` (2026-12-20) with esbuild 0.24 and `gzip -9`.

## Baseline sizes (for SC-002)

| Part | Raw | gzip |
| --- | --- | --- |
| Shared scripts `js/*.js` loaded by `index.html` (i18n, qrcode, config, net, santa, custom, board, applause, fireworks, words, wordlist) | 381 KB | 126 KB |
| App parts `js/app/*.js` | 420 KB | 131 KB |
| Firebase compat SDK `js/vendor/` (already minified) | 197 KB | 58 KB |
| **Total JavaScript for `index.html`** | **~998 KB** | **~314 KB** |

Minifying alone (whitespace, syntax and local names) gives about 570 KB own code + 197 KB vendor ≈ 770 KB raw (−23%) and ≈ 258 KB gzip (−18%). `js/i18n.js` is 213 KB on its own: four languages, of which a device uses one. This means **minifying alone does not reach SC-002 (−40%)**; see decision 6.

## 1. Build tool

- **Decision**: esbuild (one devDependency) driven by a small Node script `scripts/build.mjs`, plus `tsc --noEmit` for type-checking.
- **Rationale**: the app is classic scripts that share one global scope and are loaded in groups with waits in between (`js/app/loader.js`). esbuild can strip types and minify each group as a classic script without wrapping it in a module, so the global names and the load order stay exactly as today (FR-004). It is a single native binary, builds the whole app in well under a second, and works the same on Windows, macOS and Linux (FR-010). `tsc` gives the real type errors; esbuild does not type-check.
- **Alternatives considered**: Vite (good dev server and HTML handling, but it only bundles `type="module"` scripts; classic scripts would need workarounds until the whole app is ES modules). Rollup/webpack (more configuration, slower, no gain here). `tsc` alone (no minify, no hashing).

## 2. How the code becomes TypeScript

- **Decision**: rename files to `.ts` as **global scripts** (no `import` / `export`), which TypeScript type-checks together as one shared scope, exactly like the browser runs them today. Tighten the compiler options in steps until `strict: true`. Converting to ES modules is not part of this feature.
- **Rationale**: keeps every step small and behaviour-neutral; no file has to be restructured to be type-checked. ES modules would change load timing and the shared scope, which is a separate, riskier change for little player benefit.
- **Alternatives considered**: convert to ES modules while moving to TS (big-bang, high risk at party time); JSDoc types with `checkJs` only (no compile step needed, but the spec asks for TypeScript source).

## 3. Cache busting

- **Decision**: the build names every script and style file `<name>-<hash8>.js|css` (hash of the content). The HTML pages get the hashed names written into their tags; the loader gets the hashed names of the app groups from a small manifest that the build writes into the loader itself. Hosting sends `Cache-Control: no-cache` for `*.html` and `/`, and `public, max-age=31536000, immutable` for hashed files. The `?v=` stamps are removed.
- **Rationale**: FR-003 and constitution V; an iPad always re-checks the page, and the page names files that cannot be stale.
- **Alternatives considered**: keep `?v=` but stamp it automatically with the commit (works, but every deploy re-downloads every file even when unchanged).

## 4. Firebase SDK types

- **Decision**: keep loading the vendored compat build at run time (unchanged in the first steps). Get the types from the `firebase@13.4.0` npm package as a devDependency (types only; nothing from it is bundled until decision 6b).
- **Rationale**: correct types for `firebase.database()` and friends with no run-time change.
- **Alternatives considered**: hand-written declarations (drift and gaps).

## 5. Run-time assets

- **Decision**: the build copies, unchanged and at the same paths, everything the app fetches at run time or that users link to: `words/`, `img/`, `assets/` (incl. `assets/custom/README.md`), `fonts/`, `phone.png`, `js/vendor/`, `database.rules.json` (offline package only). `fonts/fonts.css` is copied unchanged so font URLs stay valid.
- **Rationale**: edge cases in the spec (shared links to `words/sample.yaml`, help pictures, custom pictures).

## 6. Reaching −40 % download (SC-002)

- **Decision** (two steps, each measured):
  - **6a. Load only the active language's texts**: the build splits `js/i18n.js` into one file per language (plus the language-independent part); the page loads the language from `localStorage` `santa-lang` / the browser first and fetches another one when the user switches (local file, also offline). Saves about 160 KB raw / ~45 KB gzip.
  - **6b. Bundle only the Realtime Database part of the Firebase SDK** (modular API, tree-shaken) instead of the full compat build, with a thin wrapper so `js/net.js` keeps its interface. Expected −25 to −30 KB gzip; to be measured.
- **Rationale**: with 6a alone the estimate is about −34 % gzip; 6a + 6b ≈ −40 to −43 %. Both are behaviour-neutral for players if language switching stays instant.
- **Alternatives considered**: lazy-loading each game's code only when that game runs (needs ES modules, see decision 2); dropping QR code generation to a smaller library (small gain).
- **Risk**: if 6b brings less than expected, the shortfall is reported in the final PR with the measured numbers, and Quan decides whether to accept it or plan lazy-loaded games as a follow-up.

## 7. CI and deploy

- **Decision**:
  - `ci.yml` on every pull request: `npm ci`, `npm run typecheck`, `npm run build`, `npm run test:smoke` (Playwright, Chromium, inside `firebase emulators:exec`). Quan marks the job as required once in branch protection.
  - `deploy.yml` (replaces `firebase-deploy.yml`) on push to `main` and manual run: job **build** (same commands, uploads `dist/` as an artifact) → jobs **firebase** (deploy `dist/` + `database.rules.json`, secret `FIREBASE_SERVICE_ACCOUNT`, skips with a warning without it), **pages** (`actions/upload-pages-artifact` + `actions/deploy-pages`), **offline-package** (zip + upload to the rolling GitHub release `offline-latest`, replacing the asset). If **build** fails, none of the deploy jobs run.
- **Rationale**: FR-006, FR-007, FR-008, FR-014, SC-007: one build, three destinations.
- **Alternatives considered**: Pages from a `gh-pages` branch (extra branch with build output, more noise); a versioned release per deploy (many releases; the rolling one is all the laptop needs, and the commit is inside the package).

## 8. Offline package and the laptop

- **Decision**: the package `santa-picasso-offline.zip` contains `site/` (the build), `firebase.json` (emulator only, `public: site`), `database.rules.json`, `.firebaserc` and `build-info.json` (`commit`, `date`, `version`). `start-local.* update` downloads the latest package while online (curl on macOS/Linux, `Invoke-WebRequest` on Windows) into `offline/` (git-ignored) and prints the build date and commit. `start-local.*` without arguments serves `offline/` with `firebase emulators:start --config offline/firebase.json`, keeps `emulator-data/` import/export where it is today, and prints the build date and commit. Without a package it prints, in English, how to run `update` while online (spec Story 2, scenario 3).
- **Custom pictures**: the game folder's `assets/custom/` stays the place where pictures live. Before starting, the script links `offline/site/assets/custom` to it (directory junction on Windows, which needs no admin rights; symlink on macOS/Linux) and falls back to copying when a link cannot be made. To validate on Quan's laptop in the first PR (quickstart step 4).
- **Rationale**: the laptop needs no npm packages or build tools (FR-009, Quan's answer), only Node and Java for the emulator, as today.
- **Alternatives considered**: committing the build to the repository (noise in every PR, merge conflicts); serving `dist/` built locally (needs the build tools, which Quan ruled out for the laptop).

## 9. Developer loop

- **Decision**: `npm run dev` = build in watch mode into `dist/` + Firebase emulators with `public: dist` + a tiny reload snippet injected only in dev builds. Works in cloud sessions and on Windows.
- **Rationale**: Story 4; replaces "edit file, reload" with "edit file, page reloads".

## 10. Smoke test for "players notice nothing"

- **Decision**: one Playwright script (`tests/smoke.spec.ts`) that opens the built site served by the Firebase emulator (`firebase emulators:exec`, the same path as the offline party), creates a room for each of the four games, joins players in extra pages, plays one round of each, opens album / admin / settings / help and switches the four languages, collecting screenshots and console errors. Run against the unbuilt source before the first PR to record the reference, then on every PR. Manual run of the same flow against the emulator and the live site at the end of each step (quickstart).
- **Rationale**: SC-001; no test suite exists today.
