# Santa Picasso Baseline

**Status**: Shared project context, 2026-12-20

This document records product-wide and runtime context. Current app and operations behavior is documented in the as-built feature specifications listed in [specs/README.md](../README.md). These specifications describe the existing application; they are not proposals to change it.

## Product overview

Santa Picasso is a browser-based party drawing game. A host runs a room on a shared screen, while guests join from their own devices. The product currently includes in-person Blind Draw, online Blind Draw, Telephone (Tam sao thất bản), and Activity.

## Shared project context

- The app is a static HTML, CSS, and JavaScript project (moving to TypeScript, specs/018-typescript-build). One build (`npm run build`, Vite) minifies it into `dist/` with content-hashed file names; browsers load only the build and nothing from npm or a CDN.
- The game can use a hosted online service, an offline local network, or a same-browser local test mode. See [Online, Offline, and Local Test Modes](../015-connection-modes/spec.md).
- The interface supports Vietnamese, English, German, and French.
- The host and participant screens share one room and selected game. Individual game rules and role behavior are captured in their feature specifications.
- The project includes a standalone feedback and roadmap page, an administration view, a reusable game archive, and host controls; links to their specifications are in [the catalog](../README.md).
- The app is served through GitHub Pages and Firebase Hosting. Offline parties use the local start scripts and Firebase Emulator configuration described in [README.md](../../README.md).

## Project conventions

- Keep user-visible text available in all four supported languages.
- Keep runtime assets local to the repository so the prepared offline setup does not require external CDNs.
- Keep online and offline behavior aligned when changing shared room or game flows.
- Preserve the lightweight browser experience and the current static deployment model.
- Host screens use a compact top navigation; the player drawing board keeps a side palette for drawing tools. The language switch remains available on every screen.
- Microphone checks use a small host navigation control where microphone scoring is available; manual applause scoring remains a fallback.
- Keep documented layout decisions and drawing-tool behavior aligned with [the drawing board spec](../006-drawing-board/spec.md) and [in-person game spec](../002-blind-draw-in-person/spec.md).

## Code and operations map

- `index.html` contains the game screens; `js/app/` (classic scripts loaded in order by `js/app/loader.js`) coordinates rooms, game flows, host actions, administration, and archives.
- `js/board.js` contains the drawing board; `js/custom.js` manages custom reference pictures; `js/wordlist.js` reads Activity word decks.
- `js/net.js` selects and synchronizes the connection mode; `js/i18n.js` provides the main game's translations; `src/feedback/` (React) is the standalone ideas page.
- `database.rules.json` contains database rules; `firebase.json` and the platform start scripts support local hosting; the deployment workflow publishes the hosted game.

## How to use this baseline

- Read this file for shared project context and constraints.
- Read the feature spec for the user flow being changed; the catalog lists each current feature.
- Read [implementation-notes.md](implementation-notes.md) when planning a change: it keeps the element ids, database paths, i18n keys, constants and Quan's reasons that the specs leave out.
- A new behavior change still follows the Spec Kit workflow in the project constitution and gets its own feature directory and planning artifacts.
- When a change alters current behavior, update the relevant as-built spec in the same change so it continues to describe the product accurately.
