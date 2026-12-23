// Rules of Activity that need the clock (specs/005-activity): the word that is picked by itself, time-up, a game
// without its host, and fewer points for a late guess.
import { test, expect } from '@playwright/test';
import { covers, createRoom, joinSolo, Party, pickCard } from './helpers';

test('Activity goes on without the host: a word is picked after 30 seconds, nobody guesses it', async ({ browser }) => {
  covers('005 US1 US4 FR-003 FR-016 FR-027');
  test.setTimeout(150_000);
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'activity');
  const players = [await party.device('Anna'), await party.device('Ben')];
  for (const p of players) await joinSolo(p, room);
  await host.locator('#actHostPlay').uncheck();
  await host.locator('.cardSeg input[value=draw]').check();
  await host.locator('#actDrawT').fill('15');
  await host.locator('#actDrawT').blur();
  await expect(host.locator('#btnStart')).toBeEnabled();
  await host.locator('#btnStart').click();
  const cards = players.map(({ page }) => page.locator('.cd-deal button.actPick'));
  await expect.poll(async () => (await cards[0].count()) + (await cards[1].count()), { timeout: 20_000 }).toBe(3);
  await host.close();

  const drawer = (await cards[0].count()) ? 0 : 1;
  const medium = (await cards[drawer].nth(1).locator('.wdMain, b, strong').first().textContent())!.trim();
  await expect(players[drawer].page.locator('#actWordBar')).toContainText(medium, { timeout: 60_000 });
  const board = players[1 - drawer].page.locator('#hostAct');
  await expect(board.locator('#actMsg')).toContainText('Nobody got it', { timeout: 40_000 });
  await expect(board.locator('#actLegend em')).toHaveText(['0/15', '0/15']);
  // The next turn starts by itself.
  await expect(cards[1 - drawer]).toHaveCount(3, { timeout: 30_000 });
  await party.close();
});

test('Activity: a guess in the last seconds gets one point, the player at the board all of them', async ({
  browser,
}) => {
  covers('005 US4 FR-004 FR-021');
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'activity');
  const players = [await party.device('Anna'), await party.device('Ben')];
  for (const p of players) await joinSolo(p, room);
  await host.locator('#actHostPlay').uncheck();
  await host.locator('.cardSeg input[value=draw]').check();
  await host.locator('#actHints').uncheck();
  await host.locator('#actDrawT').fill('30');
  await host.locator('#actDrawT').blur();
  await expect(host.locator('#btnStart')).toBeEnabled();
  await host.locator('#btnStart').click();
  const cards = players.map(({ page }) => page.locator('.cd-deal button.actPick'));
  await expect.poll(async () => (await cards[0].count()) + (await cards[1].count()), { timeout: 20_000 }).toBe(3);
  const d = (await cards[0].count()) ? 0 : 1;
  await pickCard(players[d].page, 2);
  const bar = players[d].page.locator('#actWordBar');
  await expect(bar).toHaveText(/🃏/, { timeout: 20_000 });
  const word = (await bar.textContent())!
    .replace(/^🃏 /, '')
    .split(/ · | \(/)[0]
    .trim();
  await expect(host.locator('#actTimer')).toHaveText(/0?0:0[1-4]$/, { timeout: 40_000 });
  await expect(host.locator('#actHint')).toHaveCount(0);
  await players[1 - d].page.locator('#gText').fill(word);
  await players[1 - d].page.locator('#gText').press('Enter');
  const place = (name: string) => host.locator('#actLegend .rmRow', { hasText: name }).locator('em');
  await expect(place(players[1 - d].name)).toHaveText('1/15', { timeout: 20_000 });
  await expect(place(players[d].name)).toHaveText('3/15', { timeout: 10_000 });
  await party.close();
});
