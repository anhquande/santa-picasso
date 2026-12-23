// specs/028-host-plays-everywhere: the host plays on the page of the big screen.
import { test, expect, type Page } from '@playwright/test';
import { covers, createRoom, draw, joinSolo, Party } from './helpers';

async function describe(page: Page, text: string) {
  await expect(page.locator('#gDone')).toBeEnabled({ timeout: 20_000 });
  await page.locator('#gText').fill(text);
  await page.locator('#gDone').click();
}
async function drawStep(page: Page) {
  await expect(page.locator('#bDone')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#pOverlay')).toBeHidden();
  await draw(page);
  await page.locator('#bDone').click();
}
const enter = async (page: Page, room: string, team: string, guide = false) => {
  await page.goto(`/?room=${room}&team=${team}${guide ? '&role=guide' : ''}&auto=1`);
  await expect(page.locator(guide ? '#guide' : '#player')).toBeVisible({ timeout: 20_000 });
};
// The picture of the round, its name, and the drawings of the teams
const secrets = (page: Page) => page.locator('#hostDraw, .model, #poseName, .gPoseName, .liveThumb');

test('Telephone: the host is one of three players', async ({ browser }) => {
  covers('004 FR-015');
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'chain', true);
  const [anna, ben] = [await party.device('Anna'), await party.device('Ben')];
  await joinSolo(anna, room);
  await expect(host.locator('#chainN')).toHaveText('2');
  await expect(host.locator('#btnStart')).toBeDisabled();
  await joinSolo(ben, room);
  const spectator = (await party.device()).page;
  await spectator.goto(`/?watch=${room}`);
  await expect(host.locator('#chainPlayers')).toContainText('(host)');
  await expect(host.locator('.hostSecret')).toBeVisible();
  await host.locator('#btnStart').click();

  // The own task; the spectator sees the progress. The buttons of the host stay.
  await expect(host.locator('#guide')).toBeVisible({ timeout: 20_000 });
  await expect(host.locator('#btnBack')).toHaveCount(1);
  await expect(spectator.locator('.chCard')).toHaveCount(3);
  await host.locator('#chPause').click();
  await expect(anna.page.locator('#gTimer')).toContainText('⏸');
  await expect(host.locator('#gDone')).toBeDisabled();
  await host.locator('#chPause').click();
  await describe(host, 'Idea of the host');
  await expect(host.locator('#hostChain .chCard.done')).toHaveCount(1);
  await expect(host.locator('#hostChain')).not.toContainText('Idea of the host');
  await Promise.all([describe(anna.page, 'Idea of Anna'), describe(ben.page, 'Idea of Ben')]);

  // The drawing survives loading the page again
  await expect(host.locator('#bDone')).toBeVisible({ timeout: 20_000 });
  await host.reload();
  await Promise.all([host, anna.page, ben.page].map(drawStep));
  await Promise.all([describe(host, 'Seen by the host'), describe(anna.page, 'By Anna'), describe(ben.page, 'By Ben')]);
  await expect(host.locator('#hostStory')).toBeVisible({ timeout: 20_000 });
  await host.locator('#stAll').click();
  await expect(host.locator('#stLog')).toContainText('Hana (host)');
  await expect(host.locator('#btnOtherGame')).toBeVisible();
  await host.locator('#stAgain').click();
  await expect(host.locator('#chainN')).toHaveText('3', { timeout: 20_000 });
  await party.close();
});

test('Blind Draw Online: the host draws, then guides', async ({ browser }) => {
  covers('003 FR-012');
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'online');
  const [anna, ben, gus] = [
    (await party.device('Anna')).page,
    (await party.device('Ben')).page,
    (await party.device('Gus')).page,
  ];
  await enter(anna, room, 'A', true);
  await enter(ben, room, 'B');
  await enter(gus, room, 'B', true);
  const seat = host.locator('#hostSeat');
  await expect(host.locator('#btnStart')).toBeDisabled();
  await expect(seat.locator('option[value="draw:B"]')).toHaveJSProperty('disabled', true);
  await seat.selectOption('draw:A');
  await expect(host.locator('#stA')).toContainText('Hana (host)');
  await expect(host.locator('.hostSecret')).toBeVisible();
  await expect(host.locator('#btnStart')).toBeEnabled();
  const spectator = (await party.device()).page;
  await spectator.goto(`/?watch=${room}`);
  await host.locator('#setRounds').fill('1');
  await host.locator('#btnStart').click();

  // ---- the host draws: no picture, not even while the page loads ----
  await expect(host.locator('#player')).toBeVisible({ timeout: 20_000 });
  await expect(host.locator('#btnBack')).toHaveCount(1);
  await expect(secrets(host)).toHaveCount(0);
  await expect(spectator.locator('#hostDraw')).toBeVisible();
  await host.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector('#hostDraw, #poseName')) sessionStorage.setItem('test-seen', '1');
    }).observe(document, { childList: true, subtree: true });
  });
  await host.reload();
  await expect(host.locator('#player')).toBeVisible({ timeout: 20_000 });
  expect(await host.evaluate(() => sessionStorage.getItem('test-seen'))).toBeNull();
  await anna.locator('#gText').fill('A big hat');
  await anna.locator('#gSendBtn').click();
  await expect(host.locator('#pChatLog')).toContainText('A big hat');
  await draw(host);
  await expect(anna.locator('#gLive')).toBeVisible({ timeout: 10_000 });
  await host.locator('#btnPause').click();
  await expect(anna.locator('#gTimer')).toContainText('⏸');
  await host.locator('#btnPause').click();
  await host.locator('#btnNewPic').click();
  await host.locator('#cfYes').click();
  await expect(anna.locator('#gLiveEmpty, #gLive')).toBeVisible();
  await draw(host);
  await host.locator('#btnStopEarly').click();

  // ---- the applause on the big screen again ----
  await expect(host.locator('#hostReveal')).toBeVisible({ timeout: 20_000 });
  for (const claps of ['20', '10']) {
    if (!(await host.locator('#manualClaps').isVisible())) await host.locator('#btnMeasure').click();
    await host.locator('#manualClaps').fill(claps);
    await host.locator('#btnManual').click();
    await host.locator('#btnNextTeam').click();
  }
  await expect(host.locator('#hostResult')).toBeVisible();
  await host.locator('#btnNextRound').click();

  // ---- once more, as a guide of the other team ----
  await expect(seat).toHaveValue('draw:A', { timeout: 20_000 });
  await seat.selectOption('guide:B');
  await expect(host.locator('#stA')).not.toContainText('Hana');
  await expect(host.locator('#gstB')).toContainText('Hana (host)');
  const dora = (await party.device('Dora')).page;
  await enter(dora, room, 'A');
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();
  await expect(host.locator('#guide .gPoseName')).toBeVisible({ timeout: 20_000 });
  await host.locator('#gText').fill('Red boots');
  await host.locator('#gSendBtn').click();
  await expect(ben.locator('#pChatLog')).toContainText('Red boots');
  await expect(dora.locator('#pChatLog')).not.toContainText('Red boots');
  await host.locator('#btnStopEarly').click();
  await expect(host.locator('#hostReveal')).toBeVisible({ timeout: 20_000 });
  await party.close();
});

test('Blind Draw in the room: the host describes for a team', async ({ browser }) => {
  covers('002 FR-014');
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'hall');
  const [anna, ben] = [(await party.device('Anna')).page, (await party.device('Ben')).page];
  await enter(anna, room, 'A');
  await enter(ben, room, 'B');
  const seat = host.locator('#hostSeat');
  await expect(seat.locator('option[value^="draw"]')).toHaveCount(0);
  await seat.selectOption('guide:B');
  await expect(host.locator('#gstB')).toContainText('Hana (host)');
  await host.locator('#btnStart').click();
  await expect(host.locator('#hostDraw #poseName')).toBeVisible();
  await host.reload();
  await expect(host.locator('#hostDraw')).toBeVisible({ timeout: 20_000 });
  const seated = () =>
    host.evaluate(async (id) => Object.values((await window.santa.net.get(id, 'teams/B/guides')) || {}), room);
  await expect.poll(seated).toEqual([true]);
  await host.locator('#btnStopEarly').click();
  await expect(host.locator('#hostReveal')).toBeVisible({ timeout: 20_000 });
  await party.close();
});

test('the place of the host is free again after another game or fewer teams', async ({ browser }) => {
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  await createRoom(host, 'online');
  const seat = host.locator('#hostSeat');
  await host.locator('#teamCount [data-n="3"]').click();
  await seat.selectOption('draw:C');
  await expect(host.locator('#stC')).toContainText('Hana');
  await host.locator('#teamCount [data-n="2"]').click();
  await expect(seat).toHaveValue('');
  await seat.selectOption('guide:A');
  await expect(host.locator('#gstA')).toContainText('Hana');
  await host.locator('#playSel').selectOption('hall');
  await expect(seat).toHaveValue('');
  await seat.selectOption('guide:A');
  await expect(host.locator('#gstA')).toContainText('Hana');
  await seat.selectOption('');
  await expect(host.locator('#gstA')).toHaveCount(0);
  await party.close();
});
