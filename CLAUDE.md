# CLAUDE.md

Project notes for Claude. Read them before working on this repo.

## Project
Santa Picasso is a Christmas party drawing game for 2 teams. One player per team draws on an iPad without seeing the picture. Their teammates look at the model on the host screen ("device C", a laptop on a projector) and describe it in words. The room claps for each drawing, and the host measures the applause with the microphone.

- Plain static HTML/CSS/JavaScript. No build step, no framework, no Hugo, no npm dependencies for the app itself.
- Online it is hosted on GitHub Pages. Firebase Realtime Database links the devices.
- UI languages: VI / EN / DE (`js/i18n.js`). The language comes from `localStorage` `santa-lang`, else the browser language.

## Files
- `index.html`: all screens (home, host lobby/draw/reveal/result, player board, help, settings, admin).
- `css/style.css`: styles.
- `js/config.js`: `FIREBASE_CONFIG` (public web keys) and `EMULATOR` (`port`, `lanHost`).
- `js/net.js`: sync layer. `FirebaseNet` (real Firebase or emulator) and `LocalNet` (localStorage, test mode when `FIREBASE_CONFIG` is null). Exposes `Net.create()`, `Net.fbMode`, `Net.shareUrl(query)`.
- `js/app.js`: game flow for the host (C) and players (A/B), admin page, settings.
- `js/santa.js` (Santa SVG poses), `js/board.js` (drawing canvas), `js/applause.js` (Web Audio applause meter), `js/fireworks.js`, `js/qrcode.js`.
- `js/vendor/`: Firebase JS SDK 13.4.0 compat builds. `fonts/`: Baloo 2 woff2 + `fonts.css`. Both vendored so the page works without internet.
- `database.rules.json`: RTDB rules (`rooms/$room` readable/writable, room code `^[A-Z0-9]{4,6}$`).
- `firebase.json`, `.firebaserc`: emulator config (Database 9000, Hosting 5000, UI 4000, host `0.0.0.0`, project `santa-picasso`).
- `start-local.sh` (macOS/Linux), `start-local.bat` + `start-local.ps1` (Windows): one-command offline start.
- `img/help/`: help screenshots per language.

## Online vs offline (emulator) mode
Decided in `js/net.js` from the page address:
- Real domain (GitHub Pages) -> real Firebase.
- `localhost`, `127.x`, private IPs (`10.x`, `192.168.x`, `172.16-31.x`), `*.local`, or a dotless hostname -> `db.useEmulator(location.hostname, 9000)`.
- `?mode=online` / `?mode=emulator` forces a mode. It is kept in `sessionStorage` (`santaMode`) and added to shared links.
- `?lan=<IP>` sets the laptop's LAN IP (`sessionStorage` `santaLan`, overrides `EMULATOR.lanHost`). When the host page runs on `localhost`, QR and viewer links use this IP so iPads can reach the laptop.
- The host must open `http://localhost:5000` in offline mode: browsers only allow the microphone on HTTPS or localhost.
- Admin room list uses REST: online `<databaseURL>/rooms.json?shallow=true`, emulator `http://<host>:9000/rooms.json?shallow=true&ns=santa-picasso-default-rtdb`.
- A small mode icon (`.modeIcon`) sits next to the team name on the player board and next to the room code on the host lobby: 🌐 online, 🏠 offline (emulator). Tooltip keys `modeOnline` / `modeOffline`. No big banner (Quan asked for it to stay small).
- Online behaviour must stay unchanged when changing this logic.

## start-local scripts
- Check Node (20+), Java (JDK 21+), firebase-tools (fall back to `npx firebase-tools`).
- Detect the LAN IP, print URLs, start `firebase emulators:start --project santa-picasso --export-on-exit ./emulator-data` (plus `--import` when the folder exists), and open `http://localhost:5000/?lan=<IP>` once port 5000 answers.
- Console messages are in English by default. Keep them English.
- `start-local.bat` must keep CRLF line endings. `start-local.ps1` is UTF-8 with BOM (Windows PowerShell 5.1).
- `emulator-data/` and emulator `*-debug.log` files are git-ignored.

## Conventions
- Layout: on every screen except the player board, the menu (`.appSide`: viewer button, help, settings, admin, language) is a compact top nav (Quan asked to save space on device C). The player board keeps the left sidebar because it holds the colour palette. The microphone test is a small 🎤 nav button (host screens except reveal, not for spectators) that opens `#micModal`; no full mic bar on the lobby.
- Player board palette: one column of crayon SVGs (`.palette.crayons`, built in `js/app.js`); the active colour is bigger and sticks out towards the canvas; the paint bucket (`#bFill.fillTool`, paint shows the current colour) and then the eraser (`#bEraser.eraserTool`) sit at the bottom of that column, not in the top toolbar (Quan's design). Tapping a crayon while the eraser or bucket is active switches back to the last brush (the bucket icon just takes the new colour). The ⭐ sticker button and the open sticker tray also take the current colour. The language switcher is hidden on the player board. Stroke width comes from the brush column on the right (`#brushCol .brush[data-w][data-brush]`: textured pencil 4, marker 8, crayon 14, big brush 24, chalk 18; each button has a small canvas preview drawn with `Board.preview` in the current colour). Textured brushes (`stroke.brush` = `pencil` / `chalk`) use seeded randomness in `js/board.js` so undo/redraw reproduces them exactly; each segment is drawn exactly once (`stroke.drawn`); there are no Thin/Medium/Thick buttons in the top toolbar.
- Stickers: ⭐ button (`#bSticker`) above the paint bucket opens `#stickerTray`; drag a sticker onto the board (tap = centre). Sticker shapes live in `js/board.js` (`STICKERS`, 100x100 Path2D, filled with the current colour + dark outline — Quan chose current colour). A placed sticker is a stroke `{sticker, x, y, size, color}`; plus `rot` (radians); while selected (`#stickerSel`) it can be moved, resized (corner handle), rotated (top ⟳ handle, or two-finger pinch/rotate on iPad) or deleted (✖); tapping outside or picking another tool fixes it; Undo removes it. With the 👆 select tool (`#bSelect.selectTool`, below the ⭐ button; `board.selectMode`, which never draws) tapping a placed sticker selects it again (`Board.hitSticker` hit-tests the real shape, `Board.editSticker` keeps its layer: it snapshots the strokes below and replays the strokes above on each move, `paintSticker`); then it can be moved, resized, rotated, recoloured with a crayon or deleted, layered forward/backward (`.stkFwd` / `.stkBack` on the left of the selection; `Board.layerSticker` skips strokes that don't touch the sticker so each tap shows a change), and Undo puts it back as it was, layer included (`stkOrig`). With any other tool, drawing over stickers works normally (Quan). Tapping a crayon recolours the selected sticker (if any), fixes it, and switches to the last brush so the next touch draws (Quan).
- Teams: 2–4 teams (A, B, C, D; one iPad each). The count is `game.teamCount` (default 2), picked in the lobby (`#teamCount` buttons, only in the lobby phase). Helpers in `js/app.js`: `ALL_TEAMS`, `nTeams(game)`, `teamsOf(game)`, `zeroScores(n)`, `revealSeq(game, round)` (applause order rotates each round), `topTeams`. New rooms give all 4 teams distinct `nameIdx`. Lobby cards, draw status rows and result cards exist in `index.html` for A–D and are hidden when unused. Round winner is the team(s) with the most claps: `results/<r>/winner` = `'A'`, `'AC'` (tie at the top, each gets a point) or `'draw'` (all equal). With 3–4 teams the lobby puts the settings in a row below the QR cards (`.lobbyMain.many`), the draw screen is compacted (`.drawLayout.many`) and results are a ranked grid with medals (`.versus.many`). Team colours: `--A` blue, `--B` orange, `--C` green, `--D` purple.
- Result screen shows the numbers behind every win (Quan, after play-testing: kids thought a tie was a bug). Round: each card shows its claps. Final: each card shows rounds won and `Total: N 👏` (`.clapSub`, sum over all rounds via `totalClaps(results, t)`). When teams share the top, `#tieLine` says so (`tieClaps` / `tieRounds`), and `#hostResult.dense` shrinks the pictures so everything fits. Player iPads (`roundEnd` / `final` overlay) list every team's claps or rounds (`scoreBox`, own team underlined). The champion is still decided by rounds won only; totals do not break ties.
- One drawing device per team (Quan's rule): each browser tab has an id (`sessionStorage` `santa-device`, kept on reload; a duplicated tab gets a new id via a `BroadcastChannel` check); joining writes `teams/<t>/device`. If the team is `online` with another device id, the join card shows `#teamBusy` (no takeover button on the iPad). Only the host can hand the slot to a new device: the 📱 Rejoin button on device C writes a one-time token `teams/<t>/swap` and its QR link carries `&swap=<token>`; a join with the matching token replaces the device and clears the token (Quan's choice, to stop a second device grabbing a team on purpose). A device that is not online (closed/broken iPad) can join without a token, and the same tab can always rejoin. The replaced device watches `teams/<t>/device`, stops its presence (`net.presence` returns a stop function), never submits, and tells the user to ask the host.
- When a team is online, its lobby card gets `.joined`: the QR is blurred and the link hidden (Quan: nobody else should scan it). It comes back if that device disconnects.
- Custom pictures ("⭐ Ảnh của bạn", `js/custom.js`): offline / emulator / test mode write files into the laptop's `assets/custom/` folder (File System Access API, Chrome/Edge) with `manifest.json`; ids `c:<file>` / `u:<url>`. Online (real Firebase, not emulator) they are stored in RTDB `pics/<lib>/<key>` = `{name, data (shrunk data URL, < 1M chars) | url, t}`; `<lib>` is a random key kept in `localStorage` `santa-lib`; ids `f:<lib>/<key>`. The room's `game.custom` carries `fb:pics/...` instead of the image, and other devices load it via `Santa.picLoader` (set in `js/app.js`). Rules for `pics` are in `database.rules.json`.
- Album (`#album` screen, `?album=<room>&s=<id>`, code in `js/app.js` "Album" section): when a game reaches `final`, device C copies poses, results, scores, team names and drawings to `rooms/<room>/history/<id>` plus a small summary in `historyIdx/<id>`, and sets `game.archive = id`. "Play again" clears `drawings` but not `history`. Online and emulator keep every game (Quan's choice; deleting the room on the admin page removes its history too); test mode (localStorage) keeps the 2 newest. The final screen has a `#btnAlbum` button that opens a QR to the album; the player overlay at `final` links to it; the admin table has a "📸 Saved games" column (count from `historyIdx`, loaded by `listRooms`) linking to the album, where a dropdown picks the game. Each drawing has a download button (share sheet on iPad/phones, file download on computers) and each team has a JPEG poster with all rounds (model next to the drawing); On the admin page the 📸 button expands the room's saved games, each with an editable note (`historyIdx/<id>/note`, saved on change/Enter; auto-refresh pauses while typing); the album shows the note under the info line, in the game dropdown and in `results.txt`. "📦 Download all" builds a store-only .zip (`makeZip`, no library) with every drawing plus `results.txt`. "📄 Results PDF" (`buildPdf` + `makePdf`, no library) draws A4-landscape pages on canvas (cover with note, ranking and a claps table; then one page per round: model + every team's drawing, claps, winner) and embeds them as JPEG. The admin's saved-games list has the same 📄 PDF and 📦 Images (.zip) buttons. Spectators reach the album from the final screen's album button.
- When changing JS/CSS, bump the `?v=` cache-busting stamp on the script/style tags in `index.html`.
- No external CDN assets: everything must load offline.
- README is in Vietnamese (setup for online and offline modes).

## About the owner (Quan)
- Chats in Vietnamese; reply in Vietnamese.
- Prefers English as the default for console/script text.
- Local clone: `D:\projects\santa-picasso` on a Windows laptop.
- Offline setup: the laptop runs the emulator and drives the projector; a Wi-Fi router without internet connects the laptop and the iPads.
