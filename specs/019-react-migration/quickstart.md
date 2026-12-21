# Quickstart: check a step of the move

## 1. Automatic (every pull request)

```
npm ci
npm run typecheck
npm run lint
npm run build
npm run test:smoke
```

Expected: all green. From step 2 on, the tests play all four games to the final result.

## 2. Compare with the version before

```
npm run test:compare -- <commit before the step>
```

Expected: no difference in the screenshots, or each one explained in the pull request.

## 3. Old and new devices in one room

Start a room on the live site before the merge, reload half of the devices after the deploy, and finish the game.

## 4. On real devices (Quan)

- iPad: draw fast with finger and Pencil for three minutes, use undo, fill and stickers, turn the iPad, switch the language in the middle of a drawing.
- Three games in a row without reloading.
- Microphone: applause meter and voice messages on the live site.

## 5. Offline laptop (Quan)

`start-local update` while online, disconnect the internet, start as usual, and play a round of each game with two iPads.

## If something is wrong after a merge

Revert that pull request on GitHub. The deploy brings the previous version back; rooms and albums stay valid because the data does not change.
