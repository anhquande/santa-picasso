// A player who reloads the page in the middle of a game gets the place back.
import { test, expect } from '@playwright/test';
import { covers, createRoom, draw, inkOf, joinSolo, Party } from './helpers';

test('Blind Draw: the drawing is still there after a reload', async ({ browser }) => {
  covers('014 FR-003');
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'hall');
  const [a, b] = [(await party.device('Anna')).page, (await party.device('Ben')).page];
  await a.goto(`/?room=${room}&team=A&auto=1`);
  await b.goto(`/?room=${room}&team=B&auto=1`);
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();
  await expect(a.locator('#pOverlay')).toBeHidden({ timeout: 20_000 });
  await draw(a);
  const ink = await inkOf(a);
  expect(ink).toBeGreaterThan(0);
  await a.reload();
  if (!(await a.locator('#player').isVisible())) await a.locator('#btnJoin').click(); // or wait 10 s for the countdown
  await expect(a.locator('#player')).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => inkOf(a)).toBeGreaterThan(ink * 0.9);
  await party.close();
});

test('Telephone: a player who reloads is still the same player', async ({ browser }) => {
  covers('014 FR-003');
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'chain');
  const players = [await party.device('Anna'), await party.device('Ben'), await party.device('Chi')];
  for (const p of players) await joinSolo(p, room);
  await expect(host.locator('#chainN')).toHaveText('3');
  await host.locator('#btnStart').click();
  await expect(players[0].page.locator('#guide')).toBeVisible({ timeout: 20_000 });
  await players[0].page.reload();
  await expect(players[0].page.locator('#gDone')).toBeEnabled({ timeout: 20_000 });
  await expect(host.locator('.chCard')).toHaveCount(3);
  await party.close();
});
