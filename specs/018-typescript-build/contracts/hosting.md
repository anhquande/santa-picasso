# Contract: hosting and deploy outputs

## Addresses that must keep working

| Address | Firebase Hosting | GitHub Pages | Offline laptop |
| --- | --- | --- | --- |
| `/` and `/index.html` with every query (`?join=`, `?room=&team=`, `?host=`, `?watch=`, `?album=`, `?admin=1`, `?mode=`, `?lan=`, `?ref=`) | ✅ | ✅ | ✅ |
| `/feedback` | ✅ (rewrite) | — (as today) | ✅ (rewrite) |
| `/feedback.html` (`?id=`) | ✅ | ✅ | ✅ |
| `/words/*.yaml`, `/img/**`, `/fonts/**`, `/assets/**`, `/phone.png` | ✅ | ✅ | ✅ (`assets/custom` from the game folder) |

## Cache headers (Firebase Hosting and the emulator)

| Files | Header |
| --- | --- |
| `**/*.html`, `/`, `build-info.json` | `Cache-Control: no-cache` |
| hashed `js/**`, `css/**` | `Cache-Control: public, max-age=31536000, immutable` |
| everything else (assets, words, vendor) | `Cache-Control: no-cache` (as today) |

GitHub Pages sets its own headers (short max-age); hashed names still guarantee fresh code.

## Deploy outputs of one run on `main`

| Output | Where | Same build? |
| --- | --- | --- |
| Hosting + database rules | https://santa-picasso.web.app | ✅ `build-info.json` commit = run commit |
| Pages | the repository's github.io address | ✅ same artifact |
| Offline package | release `offline-latest`, asset `santa-picasso-offline.zip` | ✅ same artifact |

If the build job fails, none of the three is updated. Without the secret `FIREBASE_SERVICE_ACCOUNT` the Firebase job warns and skips; Pages and the package still deploy.
