// "✏️ Change" on the waiting screen (specs/030-edit-profile-while-waiting)
import { expect, test } from '@playwright/test';
import { covers, createRoom, joinSolo, Party, type Game } from './helpers';

for (const [game, list] of [
  ['activity', '#hostLobby'],
  ['chain', '#chainPlayers'],
] as [Game, string][])
  test(`change name and avatar while waiting: ${game}`, async ({ browser }) => {
    covers(game === 'chain' ? '004 FR-017' : '005 FR-032', '014 FR-015');
    const party = new Party(browser);
    const host = (await party.device('Hana')).page;
    const room = await createRoom(host, game);
    const [anna, ben] = [await party.device('Anna'), await party.device('Ben')];
    for (const player of [anna, ben]) await joinSolo(player, room);
    const { page } = anna;
    await expect(page.locator('#wPlayers')).toContainText('Ben');
    const count = await page.locator('#wPlayers .wP').count();
    const order = () => page.locator('#wPlayers .wP').evaluateAll((all) => all.findIndex((p) => p.matches('.me')));
    const place = await order();

    // Without saving nothing changes
    await page.locator('#wEdit').click();
    await expect(page.locator('#chName')).toHaveValue('Anna');
    await page.locator('#chName').fill('Nobody');
    await page.locator('.pfCancel').click();
    await expect(page.locator('#wHi')).toContainText('Anna');

    // The name and the avatar of another player are refused, no name too
    await page.locator('#wEdit').click();
    await expect(page.locator('.chAvB.taken').first()).toBeDisabled();
    await page.locator('#chName').fill(' ben ');
    await page.locator('#chJoinBtn').click();
    await expect(page.locator('.pfErr')).toContainText('ben 2');
    await expect(page.locator('.rjMe')).toBeHidden();
    await page.locator('#chName').fill('');
    await page.locator('#chJoinBtn').click();
    await expect(page.locator('.pfErr')).not.toBeEmpty();

    // A new name and avatar: everybody sees them, the player is there once and at the same place
    await page.locator('#chName').fill('Zoe');
    const free = page.locator('.chAvB:not(.taken):not(.on)').first();
    const avatar = (await free.textContent())!;
    await free.click();
    await page.locator('#chJoinBtn').click();
    await expect(page.locator('#chName')).toBeHidden();
    await expect(page.locator('#wHi')).toContainText(`${avatar} Zoe`);
    await expect(ben.page.locator('#wPlayers')).toContainText('Zoe');
    await expect(ben.page.locator('#wPlayers')).not.toContainText('Anna');
    await expect(host.locator(list)).toContainText('Zoe');
    await expect(page.locator('#wPlayers .wP')).toHaveCount(count);
    expect(await order()).toBe(place);
    expect(await page.evaluate(() => [localStorage['santa-name'], localStorage['santa-av']])).toEqual(['Zoe', avatar]);

    // A blocked player has no button, and an open form closes
    await page.locator('#wEdit').click();
    await host.locator('#btnPlayers').click();
    await host.locator('.plRow', { hasText: 'Zoe' }).locator('.plBtn').click();
    await expect(page.locator('#blkOk')).toBeVisible();
    await expect(page.locator('#chName')).toBeHidden();
    await page.locator('#blkOk').click();
    await expect(page.locator('#wEdit')).toBeHidden();
    await host.locator('.plRow', { hasText: 'Zoe' }).locator('.plBtn').click();
    await page.locator('#blkOk').click();
    await expect(page.locator('#wEdit')).toBeVisible();
    await host.locator('#plClose').click();

    // The game cannot start while somebody has the form open
    if (game === 'chain') await joinSolo(await party.device('Chi'), room);
    await expect(host.locator('#btnStart')).toBeEnabled();
    await page.locator('#wEdit').click();
    await expect(host.locator('#btnStart')).toBeDisabled();
    await expect(host.locator('#lobbyEdit')).toContainText('Zoe');
    await expect(ben.page.locator('#wEditing')).toContainText('Zoe');
    // A device that is loaded again does not hold up the others
    await page.reload();
    await expect(page.locator('#wait')).toBeVisible({ timeout: 20_000 });
    await expect(host.locator('#btnStart')).toBeEnabled();
    await page.locator('#wEdit').click();
    await expect(host.locator('#btnStart')).toBeDisabled();
    await page.locator('#chName').fill('Mia');
    await page.locator('#chJoinBtn').click();
    await expect(host.locator('#lobbyEdit')).toBeHidden();
    await host.locator('#btnStart').click();
    await expect(page.locator('#wait')).toBeHidden({ timeout: 20_000 });
    const names = await page.evaluate((r) => (window as any).santa.net.get(r, 'game/names'), room);
    expect(Object.values(names)).toContain('Mia');
    expect(Object.values(names)).not.toContain('Zoe');
    await party.close();
  });

test('change the name without a connection: the form stays open and nothing changes', async ({ browser }) => {
  const party = new Party(browser);
  const room = await createRoom((await party.device('Hana')).page, 'chain');
  const { page } = await party.device('Anna');
  await joinSolo({ page, name: 'Anna' }, room);
  await page.locator('#wEdit').click();
  await page.locator('#chName').fill('Zoe');
  await page.evaluate(() => {
    const { net } = (window as any).santa;
    net.update = () => new Promise(() => {});
  });
  await page.locator('#chJoinBtn').click();
  await expect(page.locator('#chNoteBox .err')).toContainText('Could not save', { timeout: 15_000 });
  await expect(page.locator('#chName')).toHaveValue('Zoe');
  await expect(page.locator('#chJoinBtn')).toBeEnabled();
  expect(await page.evaluate(() => localStorage['santa-name'])).toBe('Anna');
  await party.close();
});

test('a forgotten form closes after a minute, and the game can start', async ({ browser }) => {
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'activity');
  const anna = await party.device('Anna');
  await anna.page.clock.install();
  await joinSolo(anna, room);
  await anna.page.locator('#wEdit').click();
  await expect(host.locator('#btnStart')).toBeDisabled();
  await anna.page.clock.runFor(40_000);
  await anna.page.locator('#chName').fill('Zoe');
  await anna.page.clock.runFor(40_000);
  await expect(anna.page.locator('#chName')).toBeVisible();
  await anna.page.clock.runFor(25_000);
  await expect(anna.page.locator('#chName')).toBeHidden();
  await expect(anna.page.locator('#wHi')).toContainText('Anna');
  await expect(host.locator('#btnStart')).toBeEnabled();
  await party.close();
});
