// Walkthrough of specs/005-activity: a drawn word with hints, a spoken word, and the way to the castle.
import { test, expect, type Page } from '@playwright/test';
import { createRoom, draw, fakeMicrophone, joinSolo, Party, pickCard, type Device } from '../helpers';
import { Show } from './show';

const GOAL = 8;

test('Walkthrough 005: Activity', async ({ browser }) => {
  test.setTimeout(240_000);
  const show = new Show('005-activity', '005 Activity');
  const party = new Party(browser);
  const hostDevice = await party.device('Hana');
  const host = hostDevice.page;
  await show.film(hostDevice, 'Host (referee, does not play)');
  const players = [await party.device('Anna'), await party.device('Ben')];
  for (const { page } of players) await fakeMicrophone(page);
  let room = '';

  const cards = (page: Page) => page.locator('.cd-deal button.actPick');
  const wordOf = async (page: Page) =>
    (await page.locator('#actWordBar').textContent())!
      .replace(/^🃏 /, '')
      .split(/ · | \(/)[0]
      .trim();
  const guess = async ({ page }: Device, text: string) => {
    await page.locator('#gText').fill(text);
    await show.look(700);
    await page.locator('#gSendBtn').click();
  };
  const place = (name: string) => host.locator('#actLegend .rmRow', { hasText: name }).locator('em');

  await show.step(
    'FR-004 FR-011 FR-022',
    'The host only watches; 24 seconds, goal 8, drawing and describing',
    async () => {
      room = await createRoom(host, 'activity');
      await host.locator('#actHostPlay').uncheck();
      await host.locator('#actDrawT').fill('24');
      await host.locator('#actGoal').fill(String(GOAL));
      await host.locator('#actGoal').blur();
      await host.locator('#actSay').check();
      await expect(host.locator('.cardSeg input[value=both]')).toBeChecked();
      await expect(host.locator('#actHints')).toBeChecked();
      await expect(host.locator('#btnStart')).toBeDisabled();
    },
  );

  await show.step('US1 · FR-001', 'Two players join and the game starts', async () => {
    for (const player of players) {
      await show.film(player, `Player: ${player.name}`);
      await joinSolo(player, room);
    }
    await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
    await host.locator('#btnStart').click();
    await expect(host.locator('#hostAct')).toBeVisible();
  });

  const count = async (index: number) => cards(players[index].page).count();
  await expect.poll(async () => (await count(0)) + (await count(1)), { timeout: 30_000 }).toBe(3);
  const [first, second] = (await count(0)) ? players : [...players].reverse();
  const drawer = first.page;
  const guesser = second.page;

  await show.step('US3 · FR-002 FR-017', 'Three words for 1, 2 and 3 points; only the drawer sees them', async () => {
    await expect(cards(drawer).nth(0)).toContainText('+1');
    await expect(cards(drawer).nth(1)).toContainText('+2');
    await expect(cards(drawer).nth(2)).toContainText('+3');
    await expect(guesser.locator('#hostAct .cd-wait')).toBeVisible();
    await expect(guesser.locator('.actPick')).toHaveCount(0);
    await expect(host.locator('.actPick')).toHaveCount(0);
  });

  await show.step('US3 · FR-017', 'The drawer swaps the card; everybody can look at the used one', async () => {
    const before = await drawer.locator('.cd-deal .cdFront').textContent();
    await drawer.locator('.cd-deal .cdDeck').click();
    await expect(drawer.locator('.cdMove .cdFront')).not.toHaveText(before!, { timeout: 20_000 });
    await expect(guesser.locator('.cdUsed b')).toHaveText('1');
    await guesser.locator('.cdUsed').click();
    await expect(guesser.locator('.pileRow')).toHaveCount(1);
    await show.look();
    await guesser.locator('#pileClose').click();
  });

  const late = await party.device('Dora');
  await show.step('FR-014', 'Dora comes after the start and watches', async () => {
    await show.film(late, 'Late: Dora');
    await late.page.goto(`/?join=${room}`);
    await expect(late.page.locator('#hostAct')).toBeVisible({ timeout: 20_000 });
    await expect(host.locator('#actLegend')).not.toContainText('Dora');
    await expect(host.locator('#actLegend .rmRow')).toHaveCount(2);
  });

  let german = '';
  await show.step(
    'US1 · FR-005 FR-006',
    'A 3-point word is drawn live; a wrong guess does not end the turn',
    async () => {
      const card = cards(drawer).nth(2);
      german = / ?DE\s*(.+?)\s*(?:·|\+|$)/.exec(await card.innerText())?.[1] || '';
      await pickCard(drawer, 2);
      await expect(drawer.locator('#actWordBar')).toHaveText(/🃏/, { timeout: 20_000 });
      await expect(drawer.locator('#pOverlay')).toBeHidden();
      await draw(drawer);
      await expect(guesser.locator('img.actLiveImg')).toBeVisible({ timeout: 20_000 });
      await expect(host.locator('#actPts')).toContainText('3');
      await guess(second, 'zzz wrong');
      await expect(host.locator('#actLog')).toContainText('zzz wrong');
    },
  );

  await show.step('US6 · FR-026', 'The drawer sends an emoji', async () => {
    await drawer.locator('#pEmo button').nth(3).click();
    await expect(guesser.locator('#gLog .bEmo')).toHaveCount(1);
    await expect(host.locator('#actLog .bEmo')).toHaveCount(1);
  });

  await show.step(
    'US4 · FR-020',
    'Hints: the topic after 8 seconds, a clue after 16, one point less each',
    async () => {
      const hint = guesser.locator('.actHint');
      await expect(hint).toBeVisible({ timeout: 12_000 });
      await expect(host.locator('#actPts')).toContainText('2');
      await expect(hint.locator('.actTip')).toBeVisible({ timeout: 12_000 });
      await expect(host.locator('#actPts')).toContainText('1');
      await expect(guesser.locator('body')).not.toContainText(await wordOf(drawer));
    },
  );

  await show.step(
    'US3 US5 · FR-019 FR-021 FR-024',
    'A German guess counts: guesser +1, drawer the full 3',
    async () => {
      expect(german).not.toBe('');
      await guess(second, german);
      await expect(host.locator('#actMsg')).toContainText(`${second.name} got it!`, { timeout: 20_000 });
      for (const page of [host, drawer, guesser]) await expect(page.locator('#actMsg .actGot')).toContainText(german);
      await expect(place(first.name)).toHaveText(`3/${GOAL}`, { timeout: 10_000 });
      await expect(place(second.name)).toHaveText(`1/${GOAL}`, { timeout: 10_000 });
    },
  );

  await show.step('US6 · FR-027 FR-029', 'The same countdown on all devices; the host goes on earlier', async () => {
    const seconds = async (page: Page) => Number(/\d+/.exec((await page.locator('.actNextIn').textContent())!)![0]);
    const [a, b] = await Promise.all([seconds(drawer), seconds(guesser)]);
    expect(Math.abs(a - b)).toBeLessThanOrEqual(1);
    await host.locator('#actNext').click();
    await expect(cards(guesser)).toHaveCount(3, { timeout: 20_000 });
  });

  await show.step('US2 · FR-009 FR-022', 'The next player describes the word aloud instead of drawing', async () => {
    await guesser.locator('.actModes button').nth(1).click();
    await pickCard(guesser, 2);
    await expect(guesser.locator('#guide .avWordW')).toBeVisible({ timeout: 20_000 });
    await expect(drawer.locator('#gModel .avCap')).toBeVisible({ timeout: 20_000 });
    await guesser.locator('#gMic').click();
    await expect(guesser.locator('#gRecTime')).toHaveText(/^0:0[2-9]$/);
    await expect(drawer.locator('.avStage')).toHaveClass(/rec/);
    await guesser.locator('#gRecSend').click();
    await expect(drawer.locator('#gModel .avClip')).toBeVisible();
  });

  await show.step('US2 US5 · FR-009 FR-023', 'A spoken answer, accepted by the player who describes', async () => {
    await drawer.locator('#gBuzz').click();
    await expect(drawer.locator('#gRecTime')).toHaveText(/^0:0[1-9]$/);
    await drawer.locator('#gRecSend').click();
    await expect(guesser.locator('#gLog .gAv')).toBeVisible();
    await guesser.locator('.avOk').click();
    await guesser.locator('.actAskWho').click();
    await expect(host.locator('#actMsg')).toContainText(`${first.name} got it!`, { timeout: 20_000 });
    await expect(place(second.name)).toHaveText(`4/${GOAL}`, { timeout: 10_000 });
  });

  await show.step('US5 · FR-010', 'The referee holds the button to see the word', async () => {
    await host.locator('#actNext').click();
    await expect(cards(drawer)).toHaveCount(3, { timeout: 20_000 });
    await pickCard(drawer, 2);
    await expect(drawer.locator('#actWordBar')).toHaveText(/🃏/, { timeout: 20_000 });
    await expect(drawer.locator('#pOverlay')).toBeHidden();
    await draw(drawer, 1);
    await host.locator('#actPeek').hover();
    await host.mouse.down();
    await expect(host.locator('#actPeekBox')).toContainText(await wordOf(drawer));
    await show.look(1200);
    await host.mouse.up();
    await expect(host.locator('#actPeekBox')).toBeHidden();
  });

  await show.step(
    'US1 US5 · FR-007 FR-019',
    'A sentence that contains the word is right and ends the turn',
    async () => {
      await expect(guesser.locator('#gText')).toBeEnabled();
      await guess(second, `maybe ${await wordOf(drawer)} there`);
      await expect(host.locator('#actMsg')).toContainText(`${second.name} got it!`, { timeout: 20_000 });
      await expect(place(first.name)).toContainText(`${GOAL}/${GOAL}`, { timeout: 15_000 });
    },
  );

  await show.step('US1 · FR-013', 'The first player at the castle wins the game', async () => {
    await host.locator('#actNext').click();
    for (const page of [host, drawer, guesser, late.page])
      await expect(page.locator('#actMsg')).toContainText(`🏆`, { timeout: 20_000 });
    await expect(host.locator('#actMsg .actBig')).toContainText(first.name);
    await expect(host.locator('#actMsg .actBig')).not.toContainText(second.name);
    await show.look(2500);
  });

  await show.step('FR-015', 'All turns with drawings and recordings are in the album', async () => {
    await expect(host.locator('.actAns')).toHaveCount(3);
    await expect(host.locator('#actAlbum')).toBeVisible({ timeout: 20_000 });
    await late.page.goto(`/?album=${room}`);
    await expect(late.page.locator('#albBody .albCell')).toHaveCount(3, { timeout: 20_000 });
    await show.look(1500);
  });

  await show.end();
  await party.close();
});
