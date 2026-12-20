# Data Model: Move the game to TypeScript with a build step

No game data changes: rooms, albums, ideas, feedback, stats and every RTDB path stay as they are, and `database.rules.json` is unchanged (FR-004). The entities below are files produced by the build and the deploy.

## Build output (`dist/`)

| Item | Path | Notes |
| --- | --- | --- |
| Pages | `index.html`, `feedback.html` | Tags point to hashed files; served no-cache. |
| Shared scripts | `js/<name>-<hash8>.js` | One minified classic script per source file in step 1; after step 5 `i18n` becomes `js/i18n-core-<hash>.js` + `js/lang/<vi|en|de|fr>-<hash>.js`. |
| App groups | `js/app/g1-<hash>.js` (core, voice), `g2-<hash>.js` (room), `g3-<hash>.js` (net-ui … main) | Same groups and order as `js/app/loader.js` today. |
| Loader | `js/app/loader-<hash>.js` | Contains the group manifest (below). |
| Styles | `css/style-<hash>.css`, `css/feedback-<hash>.css` | Minified. |
| Copied as they are | `fonts/`, `img/`, `words/`, `assets/`, `js/vendor/`, `phone.png`, `.nojekyll` | Same paths as today (shared links keep working). |
| Build info | `build-info.json` | See below. |

**Rule**: a hashed file's content never changes under the same name; any change gives a new name.

## Group manifest (inside the loader)

```text
{ g1: "g1-<hash>.js", g2: "g2-<hash>.js", g3: "g3-<hash>.js" }   // dev build: unhashed names
```

The loader loads `g1`, waits for custom pictures, loads `g2`, connects to Firebase, then loads `g3`, exactly as today (FR-004, 017 FR-004).

## Build info (`build-info.json`)

| Field | Example | Use |
| --- | --- | --- |
| `commit` | `fce3328` | Shown by the start scripts; compared across hosting, Pages and the package (SC-007). |
| `date` | `2026-12-21T10:04:00Z` | Shown by the start scripts. |
| `version` | `2026.12.21-fce3328` | Human label. |

## Offline package (`santa-picasso-offline.zip`, release `offline-latest`)

```text
site/                 # the build output (dist/)
firebase.json         # emulator only: database 9000, hosting 5000 (public: site), ui 4000, host 0.0.0.0
.firebaserc           # project santa-picasso
database.rules.json
build-info.json
```

On the laptop it is unpacked to `offline/` in the game folder. `offline/site/assets/custom` is linked to the game folder's `assets/custom/` when the start script runs.

**States on the laptop**: *no package* → start script explains `update`; *package present* → serves it and prints its date/commit; *update run online* → old `offline/` replaced only after the new zip downloaded and unpacked completely (a failed download keeps the old package).
