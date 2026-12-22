// Walkthrough of specs/004-telephone: three players pass three stories around, one description is spoken.
import { test, expect, type Page } from '@playwright/test';
import { createRoom, draw, fakeMicrophone, joinSolo, Party } from '../helpers';
import { Show } from './show';

const IDEAS = ['A snowman on a surfboard', 'A cat in Santa’s sleigh', 'spoken'];

test('Walkthrough 004: Telephone', async ({ browser }) => {
  test.setTimeout(180_000);
  const show = new Show('004-telephone', '004 Telephone');
  const party = new Party(browser);
  const hostDevice = await party.device();
  const host = hostDevice.page;
  await show.film(hostDevice, 'Host');
  const players = [await party.device('Anna'), await party.device('Ben'), await party.device('Chi')];
  const pages = players.map(({ page }) => page);
  await fakeMicrophone(pages[2]);
  let room = '';

  const write = async (page: Page, text: string) => {
    await expect(page.locator('#gDone')).toBeEnabled({ timeout: 20_000 });
    await page.locator('#gText').fill(text);
    await show.look(700);
    await page.locator('#gDone').click();
  };

  await show.step('FR-001 FR-005', '60 seconds per step; two players are not enough to start', async () => {
    room = await createRoom(host, 'chain');
    await expect(host.locator('#chDescT')).toHaveValue('60');
    await expect(host.locator('#chDrawT')).toHaveValue('60');
    for (const [index, player] of players.slice(0, 2).entries()) {
      await show.film(player, `Player ${index + 1}: ${player.name}`);
      await joinSolo(player, room);
    }
    await expect(host.locator('#chainN')).toHaveText('2');
    await expect(host.locator('#btnStart')).toBeDisabled();
  });

  await show.step('FR-001 FR-013', 'The third player joins with an own name and the game can start', async () => {
    await show.film(players[2], 'Player 3: Chi');
    await joinSolo(players[2], room);
    await expect(host.locator('#chainN')).toHaveText('3');
    await expect(host.locator('#btnStart')).toBeEnabled();
    await host.locator('#btnStart').click();
    await expect(host.locator('.chCard')).toHaveCount(3);
  });

  await show.step('US1 · FR-004 FR-006', 'Step 1: everybody describes an idea, Chi with the voice', async () => {
    await write(pages[0], IDEAS[0]);
    await expect(pages[0].locator('#pMsg')).toContainText('(1/3)', { timeout: 20_000 });
    await pages[2].locator('#gMic').click();
    await expect(pages[2].locator('#gRecTime')).toHaveText(/^0:0[2-9]$/);
    await pages[2].locator('#gRecSend').click();
    await expect(pages[2].locator('#gLog .vMsg')).toBeVisible();
  });

  await show.step('US3 · FR-007 FR-012', 'The host screen shows who is ready, but nothing of the stories', async () => {
    await expect(host.locator('#hostChain')).toBeVisible();
    await expect(host.locator('body')).not.toContainText(IDEAS[0]);
    await expect(host.locator('.chCard img')).toHaveCount(0);
    await expect(pages[1].locator('body')).not.toContainText(IDEAS[0]);
  });

  await show.step('US1 · FR-002 FR-003', 'Step 2: the next player in the circle draws what was described', async () => {
    await pages[2].locator('#gDone').click();
    await write(pages[1], IDEAS[1]);
    // Everybody gets the story of the player before: Anna the one of Chi, Ben that of Anna, Chi that of Ben.
    for (const page of pages) await expect(page.locator('#bDone')).toBeVisible({ timeout: 20_000 });
    await expect(pages[1].locator('#pChatLog')).toContainText(IDEAS[0]);
    await expect(pages[2].locator('#pChatLog')).toContainText(IDEAS[1]);
    await expect(pages[0].locator('#pChatLog .vPanel')).toBeVisible();
    await expect(pages[0].locator('#pChatLog')).not.toContainText(IDEAS[1]);
    for (const [index, page] of pages.entries()) {
      await expect(page.locator('#pOverlay')).toBeHidden();
      await draw(page, index);
    }
  });

  await show.step('FR-008', 'The host pauses the step and goes on', async () => {
    await host.locator('#chPause').click();
    for (const page of pages) await expect(page.locator('#pOverlay')).toBeVisible();
    await show.look(1200);
    await host.locator('#chPause').click();
    for (const page of pages) await expect(page.locator('#pOverlay')).toBeHidden();
    for (const page of pages) await page.locator('#bDone').click();
  });

  await show.step('US1 · FR-003', 'Step 3: the next player sees only the drawing and describes it', async () => {
    for (const page of pages) await expect(page.locator('#gModel img')).toBeVisible({ timeout: 20_000 });
    await expect(pages[2].locator('body')).not.toContainText(IDEAS[0]);
    await show.look(1200);
    for (const [index, page] of pages.entries())
      await write(page, `I think it is a zigzag, says ${players[index].name}`);
  });

  await show.step('US3 · FR-011', 'Every device plays the stories by itself, like a chat', async () => {
    for (const page of [host, ...pages]) await expect(page.locator('#hostStory')).toBeVisible({ timeout: 20_000 });
    await expect(host.locator('#stLog .typing')).toBeVisible();
    await expect(host.locator('#stLog')).toContainText(IDEAS[0], { timeout: 15_000 });
    await show.look(3000);
  });

  await show.step('US3 · FR-011', 'Anna pauses and opens another story; the other devices go on', async () => {
    await pages[0].locator('#stPause').click();
    await pages[0].locator('.stTab').nth(1).click();
    await expect(pages[0].locator('#stTitle')).toContainText('2/3');
    await expect(pages[1].locator('#stTitle')).toContainText('1/3');
    await pages[0].locator('#stAll').click();
    await expect(pages[0].locator('#stLog .stEnt')).toHaveCount(3);
  });

  await show.step('US2 · FR-008', 'Story 1 in order: idea by Anna, drawing by Ben, description by Chi', async () => {
    await host.locator('.stTab').first().click();
    if (await host.locator('#stAll').isVisible()) await host.locator('#stAll').click();
    const steps = host.locator('#stLog .stEnt');
    await expect(steps).toHaveCount(3);
    await expect(steps.nth(0)).toContainText('Anna');
    await expect(steps.nth(0)).toContainText(IDEAS[0]);
    await expect(steps.nth(1)).toContainText('Ben');
    await expect(steps.nth(1).locator('img.stImg')).toBeVisible();
    await expect(steps.nth(2)).toContainText('says Chi');
  });

  await show.step('US2 · FR-004', 'Story 3 has the spoken description', async () => {
    await host.locator('.stTab').nth(2).click();
    if (await host.locator('#stAll').isVisible()) await host.locator('#stAll').click();
    await expect(host.locator('#stLog .stEnt')).toHaveCount(3);
    await expect(host.locator('#stLog .stEnt').first().locator('.vMsg, .vPanel')).toBeVisible();
  });

  await show.step('FR-010', 'The finished stories are in the album', async () => {
    await expect(host.locator('#stAlbum')).toBeVisible({ timeout: 20_000 });
    await pages[1].goto(`/?album=${room}`);
    await expect(pages[1].locator('.albStory')).toHaveCount(3, { timeout: 20_000 });
    await show.look(1500);
  });

  await show.end();
  await party.close();
});
