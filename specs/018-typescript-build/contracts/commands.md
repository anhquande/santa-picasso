# Contract: commands

## npm scripts (developers and CI)

| Command | Does | Exit code |
| --- | --- | --- |
| `npm ci` | Installs devDependencies from `package-lock.json`. | 0 on success |
| `npm run typecheck` | `tsc --noEmit` on all sources. | ≠ 0 on any type error |
| `npm run build` | Clean `dist/`, build, minify, hash, rewrite HTML, copy assets, write `build-info.json`. | ≠ 0 on any error; nothing half-written is left in `dist/` |
| `npm run dev` | Watch build into `dist/` (unminified, unhashed, live reload) + Firebase emulators serving `dist/` on port 5000. | runs until stopped |
| `npm run test:smoke` | Builds if needed, then runs the Playwright smoke test on `dist/` served by the Firebase emulator (`emulators:exec`). | ≠ 0 on a failed step or a console error |
| `npm run package:offline` | Zips `dist/` + emulator config into `santa-picasso-offline.zip` (used by CI). | ≠ 0 on error |

## Start scripts (the laptop; English output)

| Command | Needs | Does |
| --- | --- | --- |
| `start-local.sh update` / `start-local.bat update` / `start-local.ps1 update` | Internet | Downloads `https://github.com/anhquande/santa-picasso/releases/download/offline-latest/santa-picasso-offline.zip`, unpacks to a temp folder, replaces `offline/`, prints `Offline build <version> (commit <commit>, <date>) is ready.` On failure keeps the old package and says so. |
| `start-local.sh` / `.bat` / `.ps1` | Node 20+, Java 21+, a package in `offline/` | Checks tools as today, links `assets/custom`, prints `Serving offline build <version> (commit <commit>, <date>)`, the LAN URLs, starts the emulators with `--config offline/firebase.json` and the usual `emulator-data` import/export, opens `http://localhost:5000/?lan=<IP>`. |
| same, no package | — | Prints: `No offline build found. While online, run "start-local update" once, then start again.` and exits with a non-zero code. |

The build tools and `node_modules` are never needed by the start scripts.
