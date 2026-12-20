# Implementation Plan: Move the game to TypeScript with a build step

**Branch**: `018-typescript-build` (work branches `claude/...`, one PR per step) | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Add one build (esbuild + `tsc`) that turns the current classic scripts into minified, content-hashed files in `dist/`, then rename the scripts to TypeScript as global scripts and tighten the type-checker until `strict`. One GitHub Actions build feeds Firebase Hosting, GitHub Pages and a downloadable offline package; the start scripts serve that package on the laptop without build tools. Two extra steps (per-language texts, a smaller Firebase SDK) bring the download size down by about 40%. The work lands in six PRs; after each one the game is fully playable and deployed. Details and measurements: [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.x (target ES2020, matching the browsers in use: iPad Safari 14+, Chrome/Edge), JavaScript during the move.

**Primary Dependencies** (devDependencies only, nothing loaded from npm at run time): `typescript`, `esbuild`, `firebase@13.4.0` (types only until step 6), `@playwright/test` (smoke test). Firebase Tools stays `npx firebase-tools@15` as today.

**Storage**: Firebase Realtime Database, unchanged (no new paths, `database.rules.json` unchanged).

**Testing**: `tsc --noEmit` (type-check), Playwright smoke test on the Firebase emulator, manual scripted session on emulator and live site ([quickstart.md](./quickstart.md)).

**Target Platform**: browsers on iPad, phones and the host laptop; build on Node.js 20+ (Windows, macOS, Linux; GitHub Actions `ubuntu-latest`, Node 22).

**Project Type**: static multi-page web app (`index.html`, `feedback.html`) with no server code.

**Performance Goals**: full build < 1 min on Quan's laptop (esbuild: about 1 s); JavaScript download −40% vs ~998 KB raw / ~314 KB gzip today (SC-002).

**Constraints**: works offline from a downloaded package; no CDN at run time; same global names and load order as today; start scripts keep English output, CRLF (`.bat`), UTF-8 BOM (`.ps1`).

**Scale/Scope**: ~4,600 lines in `js/app/` + ~4,200 lines in `js/*.js` (`js/i18n.js` is 213 KB of strings), 2 HTML pages, 3 start scripts, 1 workflow.

## Constitution Check

*Checked against constitution 2.0.0, before research and again after design.*

| Principle | Status | How the plan meets it |
| --- | --- | --- |
| I. TypeScript source, one build step | ✅ | `npm run build` type-checks and builds; no UI framework; only devDependencies. Transition note removed in step 6. |
| II. Works offline, no CDN | ✅ | Build copies vendor SDK, fonts and assets; offline package served by the start scripts without internet; the CDN fallback in `js/net.js` is removed in step 6 (the vendored file is always in the build). |
| III. Firebase, online / emulator / LocalNet | ✅ | No data or rules change; smoke test runs on the emulator, quickstart covers emulator, LocalNet and live. Step 6b keeps `Net`'s interface. |
| IV. Four languages | ✅ | Texts unchanged; step 5 only changes how they are loaded; smoke test switches all 4. |
| V. Cache busting | ✅ | Hashed names + no-cache HTML from step 1; `?v=` removed in step 1. |
| VI. Deploy through GitHub Actions | ✅ | `ci.yml` on PRs, `deploy.yml` on `main`: one build → Firebase, Pages, offline package. |
| VII. Party-proof | ✅ | Each step deployable alone; old and new code share the same data; offline package carries its commit/date. |
| VIII. Spec-driven | ✅ | Spec approved by Quan 2026-12-20; this plan, then tasks, then code. |

No violations; Complexity Tracking is empty.

## Steps (one PR each)

1. **Build pipeline, no code change** (Stories 1, 3, 4, part of 2): `package.json`, `tsconfig.json` (`allowJs`, `checkJs: false`), `scripts/build.mjs`, loader manifest, `?v=` removed from HTML, `firebase.json` `public: dist` + cache headers, `ci.yml`, `deploy.yml` (Firebase + Pages + offline package), `start-local.* update` and serving the package, `.gitignore` (`dist/`, `offline/`, `node_modules/`), smoke test with reference run on `main`. Ends constitution V's transition note. Quan switches Pages to "GitHub Actions" and makes the CI check required.
2. **Rename to TypeScript (loose)**: every `js/**/*.js` except `js/vendor/` becomes `src/**/*.ts` as global scripts; `types/globals.d.ts` declares shared globals and `window` fields; `noImplicitAny: false`. Type-check passes; output identical in behaviour.
3. **Strict, part 1**: shared scripts (`i18n`, `config`, `net`, `santa`, `custom`, `board`, `applause`, `fireworks`, `words`, `wordlist`, `qrcode`, `feedback`) and `core`, `voice`, `room` under `strict`.
4. **Strict, part 2**: the remaining app parts (`net-ui`, `referee`, `host`, `drawer`, `guide`, `telephone`, `activity`, `activity-board`, `join`, `settings`, `admin`, `archive`, `album`, `main`, `loader`); `strict: true` for the whole project.
5. **One language per download** (research 6a), measured.
6. **Smaller Firebase SDK + finish** (research 6b): modular Database SDK bundled behind `Net`, CDN fallback removed, transition notes removed from the constitution (rule I), docs updated (FR-013), final size report against SC-002.

Each step: smoke test green, quickstart session on the emulator and after deploy on the live site.

## Project Structure

### Documentation (this feature)

```text
specs/018-typescript-build/
├── spec.md
├── plan.md              # this file
├── research.md          # decisions and measurements
├── data-model.md        # build output, manifest, offline package
├── quickstart.md        # how to validate each step
├── contracts/
│   ├── commands.md      # npm scripts and start-local commands
│   └── hosting.md       # URLs, cache headers, deploy outputs
└── tasks.md             # /speckit-tasks (not yet)
```

### Source Code (repository root, after step 2)

```text
index.html, feedback.html      # source pages (script tags point to source names; the build rewrites them)
src/
├── *.ts                       # was js/*.js (i18n, qrcode, config, net, santa, custom, board, ...)
└── app/*.ts                   # was js/app/*.js (loader, core, voice, room, ...)
types/globals.d.ts             # shared globals, window fields, Firebase compat namespace
js/vendor/                     # Firebase compat SDK (until step 6)
css/, fonts/, img/, words/, assets/, phone.png   # copied as they are
scripts/build.mjs              # the build (esbuild): groups, minify, hash, HTML rewrite, copy, build-info
tests/smoke.spec.ts            # Playwright smoke test (Firebase emulator)
package.json, package-lock.json, tsconfig.json
.github/workflows/ci.yml       # PR: typecheck, build, smoke
.github/workflows/deploy.yml   # main: build → Firebase, Pages, offline package (replaces firebase-deploy.yml)
start-local.sh / .bat / .ps1   # serve offline/ ; "update" downloads the package
dist/                          # build output (git-ignored)
offline/                       # downloaded package on the laptop (git-ignored)
```

**Structure Decision**: keep a single static project; move script sources to `src/` in step 2 so `js/` no longer exists as hand-edited code. Step 1 builds straight from `js/` so it changes no code.

## Documents to update (FR-013)

Step 1: `README.md` (Vietnamese: dev commands, `start-local update`, Pages setting), `CLAUDE.md` (no more `?v=`), `specs/016-operations-and-deployment`, `specs/015-connection-modes` (served folder), `docs/spec-kit-workflow.md` where it mentions `?v=`. Step 6: constitution transition notes, `specs/000-baseline`, final README pass.

## Complexity Tracking

None.
