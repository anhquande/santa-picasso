# Quickstart: validating each step

Run these after every step PR (plan "Steps"). Commands: [contracts/commands.md](./contracts/commands.md); addresses and headers: [contracts/hosting.md](./contracts/hosting.md).

## 1. Build and checks (developer machine or cloud session)

```text
npm ci
npm run typecheck      # expect: no errors
npm run build          # expect: dist/ with hashed js/css, build-info.json
npm run test:smoke     # expect: all steps pass, 0 console errors
```

Before the first step, run the smoke test against the current `main` (no build) once and keep its screenshots as the reference for SC-001.

## 2. Size check (SC-002)

Measure the JavaScript that `index.html` loads (raw and gzip) on `dist/` and compare with the baseline in [research.md](./research.md) (~998 KB raw / ~314 KB gzip). Write the numbers in the PR description. Target at the end of step 6: at least −40%.

## 3. Emulator session (developer)

`npm run dev`, then on `http://localhost:5000` plus a second browser profile as the player: create a room for each of the four games, join, play one round, open album, admin, settings and help, switch VI / EN / DE / FR. Expect the same screens and buttons as the reference, no console errors.

## 4. Offline laptop (Quan, Windows, from step 1 on)

1. Online: `start-local.bat update` → prints the version and commit of the latest deploy.
2. Disconnect from the internet. `start-local.bat` → prints `Serving offline build …`, opens the host page.
3. Two iPads on the party router join with the QR code and play a round.
4. Add a custom picture (⭐ Your pictures) and check it is saved in the game folder's `assets/custom/` and shows on the iPads.
5. Delete `offline/` and run `start-local.bat` offline → clear English message about `update`.

Expect: start to host page in under 2 minutes (SC-005).

## 5. After the deploy (live)

1. On an iPad that opened the old site, reload once → new build loaded (check `build-info.json` commit in the browser, SC-003).
2. Firebase Hosting, the github.io address and the `offline-latest` package show the same commit (SC-007).
3. A room started before the deploy keeps working after devices reload (Story 1, scenario 3).

## 6. PR check (once, step 1)

Open a draft PR with a deliberate type error → CI red; fix → green (SC-004). Then close it.
