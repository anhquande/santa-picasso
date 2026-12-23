// specs/027-keep-room-code: another game in the same room, from the final screen and from the list of games.
import { test, expect, type Page } from '@playwright/test';
import { covers, appReady, createRoom, holdBack, joinSolo, Party } from './helpers';

type Santa = { santa: { net: { get: (room: string, path: string) => Promise<unknown>; update: Update } } };
type Update = (room: string, path: string, change: object) => Promise<void>;

const read = (page: Page, room: string, path: string) =>
  page.evaluate(([r, p]) => (window as unknown as Santa).santa.net.get(r, p), [room, path] as const);
// Ends the running game at once
const finish = (page: Page, room: string) =>
  page.evaluate((r) => (window as unknown as Santa).santa.net.update(r, 'game', { phase: 'final' }), room);
const savedGames = async (page: Page, room: string) =>
  Object.values(((await read(page, room, 'historyIdx')) || {}) as Record<string, { play?: string }>).map(
    ({ play }) => play || 'hall',
  );

async function otherGame(host: Page, room: string, kind: string) {
  await host.locator('#btnOtherGame').click();
  await expect(host.locator('.ogGame')).toHaveCount(3);
  await host.locator(`.ogGame[data-p="${kind}"]`).click();
  await expect(host.locator('#hostLobby')).toBeVisible({ timeout: 20_000 });
  await expect(host.locator('#roomCode')).toHaveText(room);
  await expect(host.locator('#playSel')).toHaveValue(kind);
}

test('all games one after the other in one room, from the final screens', async ({ browser }) => {
  covers('001 FR-018');
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'activity');
  const [anna, ben, chi] = [await party.device('Anna'), await party.device('Ben'), await party.device('Chi')];
  const players = [anna, ben, chi];
  for (const player of players) await joinSolo(player, room);
  const spectator = (await party.device()).page;
  await spectator.goto(`/?watch=${room}`);
  await host.locator('#actGoal').fill('9');
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();
  await expect(host.locator('.cd-deal')).toBeVisible({ timeout: 20_000 }); // the host plays too and draws first
  await expect(host.locator('#btnOtherGame')).toHaveCount(0);
  await finish(host, room);

  // Only the host may choose; Cancel changes nothing.
  await host.locator('#btnOtherGame').click();
  await expect(host.locator('.ogGame[data-p="activity"]')).toHaveCount(0);
  await host.locator('#ogNo').click();
  await expect(host.locator('#hostAct')).toBeVisible();
  await expect(anna.page.locator('#hostAct')).toBeVisible();
  await expect(spectator.locator('#hostAct')).toBeVisible();
  for (const page of [anna.page, spectator]) await expect(page.locator('#btnOtherGame')).toHaveCount(0);

  // A second device that saves the same game (the referee changes at its end) does not put it into the album twice.
  const saved = () => read(host, room, 'game/archive');
  await expect.poll(saved, { timeout: 20_000 }).toBeTruthy();
  const first = await saved();
  await host.evaluate((r) => (window as unknown as Santa).santa.net.update(r, 'game', { archive: null }), room);
  await expect.poll(saved, { timeout: 20_000 }).toBe(first);
  expect(await savedGames(host, room)).toEqual(['activity']);

  // ---- Telephone: everybody follows, the host plays here too ----
  await otherGame(host, room, 'chain');
  expect(await savedGames(host, room)).toEqual(['activity']);
  await expect(host.locator('#chainN')).toHaveText('4', { timeout: 20_000 });
  await expect(host.locator('#chainPlayers')).toContainText('Hana');
  for (const { page, name } of players) {
    await expect(page.locator('#wait #wHi')).toContainText(name);
    expect(page.url()).toContain(`join=${room}`);
  }
  await expect(spectator.locator('#hostLobby #chainN')).toHaveText('4');
  await host.locator('#btnStart').click();
  await expect(anna.page.locator('#guide')).toBeVisible({ timeout: 20_000 });
  await finish(host, room);
  await expect(anna.page.locator('#hostStory')).toBeVisible();
  await expect(anna.page.locator('#btnOtherGame')).toHaveCount(0);

  // ---- Blind Draw: teams instead of players ----
  await otherGame(host, room, 'hall');
  for (const [i, { page }] of [anna, ben].entries()) {
    await expect(page.locator('.chRow')).toHaveCount(2, { timeout: 20_000 });
    await page.locator('.chRow').nth(i).locator('.chBtn').first().click();
    await expect(page.locator('#player')).toBeVisible({ timeout: 20_000 });
  }
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();
  await expect(host.locator('#hostDraw')).toBeVisible();
  await finish(host, room);

  // ---- back to Activity with its settings ----
  await otherGame(host, room, 'activity');
  expect((await savedGames(host, room)).sort()).toEqual(['activity', 'chain', 'hall']);
  for (const { page, name } of [anna, ben]) await expect(page.locator('#wait #wHi')).toContainText(name);
  expect(await read(host, room, 'game/cfg/goal')).toBe(9);
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await party.close();
});

test('the list of games goes on in the room while somebody is there', async ({ browser }) => {
  covers('001 FR-019');
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'activity');
  const anna = await party.device('Anna');
  await joinSolo(anna, room);
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();
  await expect(host.locator('.cd-deal')).toBeVisible({ timeout: 20_000 });

  // In the middle of a game: a new room, as always
  await host.goBack();
  await expect(host.locator('.gTile')).toHaveCount(4);
  await appReady(host);
  await expect(host.locator('.gPlays').first()).not.toBeEmpty(); // the data has arrived
  await expect(host.locator('#stayBox')).toHaveCount(0);
  await finish(host, room);

  // After the game: the same room, without a PIN
  const box = host.locator('#stayBox');
  await expect(box).toContainText(room);
  await host.locator('#btnStay').click();
  await host.locator('.gTile[data-p="chain"]').click();
  await expect(host.locator('#pinIn')).toBeVisible(); // a new room after all
  await host.locator('#pinNo').click();
  await host.locator('#btnStay').click();
  await host.locator('.gTile[data-p="chain"]').click();
  await expect(host.locator('#playSel')).toHaveValue('chain', { timeout: 20_000 });
  await expect(host.locator('#roomCode')).toHaveText(room);
  await expect(anna.page.locator('#wait #wHi')).toContainText('Anna', { timeout: 20_000 });
  await expect(host.locator('#chainN')).toHaveText('2');
  await expect(host.locator('#chainPlayers')).toContainText('Hana');
  await host.locator('#actHostPlay').uncheck();
  await expect(host.locator('#chainN')).toHaveText('1');
  await expect(host.locator('#chainPlayers')).not.toContainText('Hana');
  expect(await savedGames(host, room)).toEqual(['activity']);

  // Nobody is there any more: a new room
  await holdBack(host);
  await expect(box).toContainText(room);
  await anna.page.close();
  await expect(box).toHaveCount(0, { timeout: 20_000 });
  await host.locator('.gTile[data-p="chain"]').click();
  await host.locator('#pinIn').fill('1234');
  await host.locator('#pinOk').click();
  await expect(host.locator('#roomCode')).toHaveText(/^[A-Z0-9]{4,6}$/, { timeout: 20_000 });
  await expect(host.locator('#roomCode')).not.toHaveText(room);
  await party.close();
});
