// Activity: draw a card, wrong and right guess, then the host ends the game.
import { test, expect } from '@playwright/test';
import { createRoom, draw, inkOf, joinSolo, Party, shot } from './helpers';

test(
  'Activity: a word is drawn and guessed, the guesser wins points',
  { tag: ['@005-FR-001', '@005-FR-005', '@005-FR-028', '@014-FR-007'] },
  async ({ browser }) => {
    const party = new Party(browser);
    const host = (await party.device('Hana')).page; // the host has a name, so the game does not ask for one
    const room = await createRoom(host, 'activity');
    const players = [await party.device('Anna'), await party.device('Ben')];
    for (const p of players) await joinSolo(p, room);
    await host.locator('#actHostPlay').uncheck();
    await host.locator('#actVoice').uncheck(); // drawing cards only
    await expect(host.locator('#btnStart')).toBeEnabled();
    await shot(host, 'activity-host-lobby');
    await host.locator('#btnStart').click();
    await expect(host.locator('#hostAct')).toBeVisible();

    // One of the two gets the card.
    const cardOf = (i: number) => players[i].page.locator('button.actPick').first();
    await expect
      .poll(async () => (await cardOf(0).count()) + (await cardOf(1).count()), { timeout: 20_000 })
      .toBeGreaterThan(0);
    const d = (await cardOf(0).count()) ? 0 : 1;
    const drawer = players[d].page;
    const guesser = players[1 - d].page;
    await cardOf(d).click();

    const wordBar = drawer.locator('#actWordBar');
    await expect(wordBar).toHaveText(/🃏/, { timeout: 20_000 });
    const word = (await wordBar.textContent())!
      .replace(/^🃏 /, '')
      .split(/ · | \(/)[0]
      .trim();
    await expect(drawer.locator('#pOverlay')).toBeHidden();
    await draw(drawer);
    await expect(guesser.locator('img.actLiveImg')).toBeVisible({ timeout: 20_000 });

    // Switching the language in the middle of a drawing keeps the drawing.
    const ink = await inkOf(drawer);
    expect(ink).toBeGreaterThan(0);
    await drawer.evaluate(() => (window as any).I18N.set('de'));
    expect(await inkOf(drawer)).toBe(ink);
    await drawer.evaluate(() => (window as any).I18N.set('en'));

    await guesser.locator('#gText').fill('zzz wrong');
    await guesser.locator('#gSendBtn').click();
    await expect(host.locator('#actLog')).toContainText('zzz wrong');
    await expect(host.locator('#actNext')).toBeHidden();
    await guesser.locator('#gText').fill(word);
    await guesser.locator('#gSendBtn').click();
    await expect(host.locator('#actNext')).toBeVisible({ timeout: 20_000 });

    await host.locator('#actEnd').click();
    await expect(host.locator('#actAgain')).toBeVisible({ timeout: 20_000 });
    await expect(host.locator('#actAlbum')).toBeVisible({ timeout: 20_000 });
    await expect(host.locator('#hostAct')).toContainText(players[1 - d].name);
    await shot(host, 'activity-host-final');
    await party.close();
  },
);
