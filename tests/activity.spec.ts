// Activity: draw a card, wrong and right guess, then the host ends the game.
import { test, expect, type Page } from '@playwright/test';
import { createRoom, draw, fakeMicrophone, inkOf, joinSolo, Party, shot, type Device } from './helpers';

// While the card flies in and turns over, a click can hit its back.
const cardTurned = (page: Page) =>
  page.waitForFunction(() => {
    const card = document.querySelector('.cd-deal .cdMove');
    return card?.getAnimations({ subtree: true }).every(({ playState }) => playState === 'finished');
  });

test('Activity: a word is drawn and guessed, the guesser wins points', async ({ browser }) => {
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
  await cardTurned(drawer);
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
  await drawer.evaluate(() => (window as any).santa.I18N.set('de'));
  expect(await inkOf(drawer)).toBe(ink);
  await drawer.evaluate(() => (window as any).santa.I18N.set('en'));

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
});

// The player who got the card, and the other one
async function turnOf(players: Device[]) {
  const cards = (i: number) => players[i].page.locator('.cd-deal button.actPick');
  await expect.poll(async () => (await cards(0).count()) + (await cards(1).count()), { timeout: 30_000 }).toBe(3);
  const drawer = (await cards(0).count()) ? 0 : 1;
  return { drawer: players[drawer], guesser: players[1 - drawer] };
}
const pickWord = async (page: Page, index: number) => {
  await cardTurned(page);
  await page.locator('.cd-deal button.actPick').nth(index).click();
  await expect(page.locator('#actWordBar')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#actWordBar')).toHaveText(/🃏/, { timeout: 20_000 });
};

test('Activity: another card, judging by hand, cheating, skipping', async ({ browser }) => {
  test.setTimeout(120_000);
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'activity');
  const players = [await party.device('Anna'), await party.device('Ben <b>')];
  for (const p of players) await joinSolo(p, room);
  await host.locator('#actHostPlay').uncheck();
  await host.locator('#actVoice').uncheck();
  await expect(host.locator('#btnStart')).toBeEnabled();
  await host.locator('#btnStart').click();

  // ---- turn 1: another card, a guess that the player at the board accepts ----
  const first = await turnOf(players);
  const [drawer, guesser] = [first.drawer.page, first.guesser.page];
  await expect(guesser.locator('#hostAct .cd-wait')).toBeVisible();
  await expect(guesser.locator('#hostAct .hostOnly:visible')).toHaveCount(0);
  await expect(host.locator('#actMsg')).toContainText(`${first.drawer.name} is picking a card`);
  const words = await drawer.locator('.cd-deal .cdFront').textContent();
  await shot(drawer, 'activity-card');
  await drawer.locator('.cd-deal .cdDeck').click();
  await expect(drawer.locator('.cdMove .cdFront')).not.toHaveText(words!, { timeout: 20_000 });
  await expect(drawer.locator('.cdUsed b')).toHaveText('1');
  await guesser.locator('.cdUsed').click();
  await expect(guesser.locator('#pileModal')).toBeVisible();
  await expect(guesser.locator('.pileRow')).toHaveText(new RegExp(`Turn 1.*${first.drawer.name}.*Swapped`));
  await shot(guesser, 'activity-pile');
  await guesser.locator('#pileClose').click();
  await expect(guesser.locator('#pileModal')).toBeHidden();
  await pickWord(drawer, 1);
  await draw(drawer);
  await expect(guesser.locator('img.actLiveImg')).toBeVisible({ timeout: 20_000 });
  await guesser.locator('#gText').fill('almost');
  await guesser.locator('#gText').press('Enter');
  await expect(drawer.locator('#pChatLog')).toContainText(`${first.guesser.name}: almost`);
  await drawer.locator('#pEmo button').first().click();
  await expect(guesser.locator('#gLog .bEmo')).toHaveText('💩');
  await expect(drawer.locator('#pChatLog')).toContainText('You: 💩');
  await expect(host.locator('#actLog .bEmo')).toHaveText('💩');
  await shot(guesser, 'activity-guess');
  await host.locator('#actPause').click();
  await expect(drawer.locator('#pMsg')).toBeVisible();
  await expect(guesser.locator('#gText')).toBeDisabled();
  await host.locator('#actPause').click();
  await expect(drawer.locator('#pOverlay')).toBeHidden();
  const word = (await drawer.locator('#actWordBar').textContent())!
    .replace(/^🃏 /, '')
    .split(/ · | \(/)[0]
    .trim();
  await host.locator('#actPeek').hover();
  await host.mouse.down();
  await expect(host.locator('#actPeekBox')).toContainText(word);
  await host.mouse.up();
  await expect(host.locator('#actPeekBox')).toBeHidden();
  await drawer.locator('#bActOk').click();
  await expect(drawer.locator('.actAskWho')).toContainText('almost');
  await shot(drawer, 'activity-ask');
  await drawer.locator('.actAskNo').click();
  await expect(drawer.locator('#pOverlay')).toBeHidden();
  await drawer.locator('#bActOk').click();
  await drawer.locator('.actAskWho').click();
  await expect(host.locator('#actMsg')).toContainText(`${first.guesser.name} got it!`, { timeout: 20_000 });
  await expect(host.locator('#actMsg')).toContainText(word);
  await expect(drawer.locator('#hostAct #actMsg')).toContainText(word);
  await expect(guesser.locator('#hostAct .actNextIn')).toContainText('Next turn in');
  // ---- the referee takes the points back ----
  await host.locator('#actCheat').click();
  await expect(host.locator('#actMsg')).toContainText('cheating');
  await expect(host.locator('#actLegend')).toContainText(`${first.drawer.name}0/15`);
  await host.locator('#actNext').click();

  // ---- turn 2: skipped by the player at the board ----
  const second = await turnOf(players);
  expect(second.drawer.name).toBe(first.guesser.name);
  await pickWord(second.drawer.page, 0);
  await second.drawer.page.locator('#bActSkip').click();
  await second.drawer.page.locator('.actAskSkip').click();
  await expect(host.locator('#actMsg')).toContainText('skipped this word', { timeout: 20_000 });
  await host.locator('#actNext').click();

  // ---- turn 3: the host judges ----
  const third = await turnOf(players);
  await pickWord(third.drawer.page, 2);
  await draw(third.drawer.page);
  await host.locator('#actMark button').click();
  await expect(host.locator('#actMsg')).toContainText(`${third.guesser.name} got it!`, { timeout: 20_000 });
  await expect(host.locator('#actLegend')).toContainText(`${third.guesser.name}3/15`, { timeout: 10_000 });

  await host.locator('#actEnd').click();
  const board = third.guesser.page.locator('#hostAct');
  await expect(board).toContainText('🏆', { timeout: 20_000 });
  await expect(board.locator('.actAns')).toHaveCount(3);
  await expect(board.locator('#actAlbum')).toBeVisible({ timeout: 20_000 });
  await expect(board.locator('#actAgain')).toBeHidden();
  await expect(board.locator('.actAns img')).toHaveCount(2);
  await shot(third.guesser.page, 'activity-player-final');
  await party.close();
});

test('Activity: words are described by voice, and the host plays too', async ({ browser }) => {
  test.setTimeout(120_000);
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  await fakeMicrophone(host);
  const room = await createRoom(host, 'activity');
  const anna = await party.device('Anna');
  await fakeMicrophone(anna.page);
  await joinSolo(anna, room);
  const player = anna.page;
  await host.locator('#actCardDraw').uncheck(); // describing cards only
  await host.locator('#actSay').check();
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();

  // ---- the host describes: the big screen shows the card, then the word ----
  const cards = host.locator('.cd-deal button.actPick');
  await expect(cards).toHaveCount(3, { timeout: 20_000 });
  await expect(player.locator('#hostAct')).toBeVisible();
  await cardTurned(host);
  await cards.first().click();
  await expect(host.locator('#guide .avWordW')).toBeVisible({ timeout: 20_000 });
  await expect(host.locator('#guide .avRules li').first()).toBeVisible();
  await expect(player.locator('#gModel .avCap')).toContainText('Waiting for', { timeout: 20_000 });
  await shot(host, 'activity-describe');
  await host.locator('#gMic').click();
  await expect(host.locator('#gRecTime')).toHaveText(/^0:0[1-9]$/);
  await expect(player.locator('.avStage')).toHaveClass(/rec/);
  await host.locator('#gRecSend').click();
  await expect(player.locator('#gModel .avClip')).toHaveText(/1 · \ds/);
  await expect(host.locator('#gLog .avClip')).toHaveText(/1 · \ds/);
  await expect(player.locator('.avStage')).not.toHaveClass(/rec/);

  // ---- the answer can be spoken ----
  await expect(player.locator('#gTypeGo')).toBeVisible();
  await player.locator('#gBuzz').click();
  await expect(player.locator('#gRecTime')).toHaveText(/^0:0[1-9]$/);
  await expect(host.locator('#gLog .gRec')).toContainText('is talking');
  await expect(player.locator('#gBuzz')).toBeDisabled();
  await player.locator('#gRecSend').click();
  await expect(host.locator('#gLog .gAv')).toBeVisible();
  await expect(host.locator('#gLog .gRec')).toHaveCount(0);
  await expect(player.locator('#gLog .gAv')).toBeVisible();
  await expect(player.locator('#gBuzz')).toBeEnabled();
  await host.locator('.avOk').click();
  await expect(host.locator('.actAskWho')).toContainText('said it');
  await host.locator('.actAskWho').click();
  await expect(host.locator('#hostAct #actMsg')).toContainText('Anna got it!', { timeout: 20_000 });
  await host.locator('#actNext').click();

  // ---- the host guesses on the big screen ----
  const card = player.locator('.cd-deal button.actPick');
  await expect(card).toHaveCount(3, { timeout: 20_000 });
  await cardTurned(player);
  await card.nth(1).click();
  await expect(player.locator('#guide .avWordW')).toBeVisible({ timeout: 20_000 });
  const word = (await player.locator('.avWordW').textContent())!.split(' (')[0].trim();
  await expect(host.locator('#actPeek')).toBeHidden();
  await host.locator('#actGuessIn').fill('no idea');
  await host.locator('#actGuessGo').click();
  await expect(player.locator('#gLog')).toContainText('no idea');
  await player.locator('#gMic').click();
  await expect(player.locator('#gRecTime')).toHaveText(/^0:0[1-9]$/);
  await player.locator('#gRecSend').click();
  await expect(host.locator('#actMsg .avClip')).toBeVisible();
  await host.locator('#actGuessIn').fill(word);
  await host.locator('#actGuessGo').click();
  await expect(host.locator('#actMsg')).toContainText('Hana (host) got it!', { timeout: 20_000 });
  await expect(player.locator('#hostAct #actMsg')).toContainText('Hana (host) typed');
  await host.locator('#actEnd').click();
  await expect(host.locator('.actAns .avClip')).toHaveCount(2, { timeout: 20_000 });
  await party.close();
});

test('Activity: the host draws, a player loads the page again, and everybody plays once more', async ({ browser }) => {
  test.setTimeout(120_000);
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'activity');
  const anna = await party.device('Anna');
  await joinSolo(anna, room);
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();

  // ---- the host draws on the page of the big screen ----
  await expect(host.locator('.cd-deal button.actPick')).toHaveCount(3, { timeout: 20_000 });
  await expect(host.locator('.actModes button.on')).toHaveCount(1); // draw or describe
  await expect(host.locator('#btnBack')).toHaveCount(1);
  await pickWord(host, 0);
  await draw(host);
  const word = (await host.locator('#actWordBar').textContent())!
    .replace(/^🃏 /, '')
    .split(/ · | \(/)[0]
    .trim();
  await expect(anna.page.locator('img.actLiveImg')).toBeVisible({ timeout: 20_000 });
  await anna.page.reload();
  await expect(anna.page.locator('img.actLiveImg')).toBeVisible({ timeout: 20_000 });
  await anna.page.locator('#gText').fill(word);
  await anna.page.locator('#gText').press('Enter');
  await expect(host.locator('#hostAct #actMsg')).toContainText('Anna got it!', { timeout: 20_000 });
  await expect(host.locator('#langSwitch')).toHaveCount(1);
  await host.locator('#actNext').click();
  await expect(anna.page.locator('.cd-deal button.actPick')).toHaveCount(3, { timeout: 20_000 });
  await host.locator('#actEnd').click();
  await expect(host.locator('.actAns img')).toHaveCount(1, { timeout: 20_000 });

  // ---- once more: the waiting room again ----
  await host.locator('#actAgain').click();
  await expect(host.locator('#hostLobby')).toBeVisible({ timeout: 20_000 });
  await expect(anna.page.locator('#wait')).toBeVisible();
  await expect(host.locator('#btnStart')).toBeEnabled();
  await host.locator('#btnStart').click();
  await expect(anna.page.locator('#hostAct')).toBeVisible({ timeout: 20_000 });
  await expect(host.locator('.cd-deal button.actPick')).toHaveCount(3, { timeout: 20_000 });
  await party.close();
});
