// Telephone: three players, all steps (idea, drawing, description), then the stories.
import { test, expect, type Page } from '@playwright/test';
import { covers, createRoom, draw, inkOf, joinSolo, Party, shot } from './helpers';

async function describe(page: Page, text: string) {
  await expect(page.locator('#guide')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#gDone')).toBeEnabled();
  await page.locator('#gText').fill(text);
  await page.locator('#gDone').click();
}

async function drawStep(page: Page, shift: number) {
  await expect(page.locator('#bDone')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#pOverlay')).toBeHidden();
  await draw(page, shift);
  await page.locator('#bDone').click();
}

test('Telephone: three players finish their stories', async ({ browser }) => {
  covers('004 US1 US2 US3 FR-001 FR-002 FR-003 FR-004 FR-008 FR-010 FR-011');
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'chain');
  const players = [await party.device('Anna'), await party.device('Ben <b>'), await party.device('Chi & Co')];
  for (const p of players) await joinSolo(p, room);
  await expect(host.locator('#chainN')).toHaveText('3');
  for (const p of players) await expect(host.locator('#chainPlayers')).toContainText(p.name);
  await expect(host.locator('#btnStart')).toBeEnabled();
  await shot(host, 'telephone-host-lobby');
  await expect(players[0].page.locator('#wait #langSwitch')).toBeVisible();
  await shot(players[0].page, 'telephone-waiting');
  await host.locator('#btnStart').click();
  await expect(host.locator('#hostChain')).toBeVisible();

  const first = players[0].page;
  await expect(first.locator('#gDone')).toBeEnabled({ timeout: 20_000 });
  await shot(first, 'telephone-idea');
  // A message that is sent before "Done" stays in the list.
  await first.locator('#gText').fill('A first message');
  await first.locator('#gText').press('Enter');
  await expect(first.locator('#gLog .bub')).toHaveText(/A first message/);
  await host.locator('#chPause').click();
  await expect(first.locator('#gDone')).toBeDisabled();
  await expect(first.locator('#gTimer')).toContainText('⏸');
  await host.locator('#chPause').click();

  await describe(first, 'Idea number 1');
  await expect(first.locator('#pMsg')).toContainText('(1/3)', { timeout: 20_000 });
  await Promise.all(players.slice(1).map((p, i) => describe(p.page, `Idea number ${i + 2}`)));
  await expect(first.locator('#bDone')).toBeVisible({ timeout: 20_000 });
  await expect(first.locator('#pChatLog')).toContainText('Idea number 3');
  await expect(players[1].page.locator('#pChatLog .bub')).toHaveCount(2); // both messages of the first player
  await draw(first, 0);
  await shot(first, 'telephone-draw');
  // The drawing of the step survives loading the page again.
  await first.reload();
  await expect(first.locator('#bDone')).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => inkOf(first)).toBeGreaterThan(0);
  await first.locator('#bDone').click();
  await Promise.all(players.slice(1).map((p, i) => drawStep(p.page, i + 1)));
  await expect(first.locator('#gModel img')).toBeVisible({ timeout: 20_000 });
  await expect(first.locator('#gDone')).toBeEnabled();
  await shot(first, 'telephone-describe');
  await Promise.all(players.map((p, i) => describe(p.page, `Looks like ${i + 1}`)));

  await expect(host.locator('#hostStory')).toBeVisible({ timeout: 20_000 });
  await host.locator('#stAll').click();
  const story = host.locator('#stLog');
  await expect(story).toContainText('Idea number 1');
  await expect(story).toContainText('Looks like');
  await expect(story.locator('img[src^="data:image/"]')).toHaveCount(1);
  for (const p of players) await expect(p.page.locator('#hostStory')).toBeVisible();
  // Every device plays the stories by itself: pause, another story, the whole story at once.
  await first.locator('#stPause').click();
  await first.locator('.stTab').nth(1).click();
  await expect(first.locator('#stTitle')).toContainText('2/3');
  await first.locator('#stAll').click();
  await expect(first.locator('#stLog .stEnt')).toHaveCount(3);
  await expect(first.locator('#stLog')).toContainText('Idea number 2');
  await expect(first.locator('#stAll')).toBeHidden();
  await first.locator('#langSwitch [data-lang="de"]').click();
  await expect(first.locator('#stTitle')).toContainText('Geschichte');
  await first.locator('#langSwitch [data-lang="en"]').click();
  await expect(first.locator('#stAgain')).toBeHidden();
  await expect(first.locator('#stAlbum')).toBeVisible({ timeout: 20_000 });
  await expect(first.locator('#stLog')).toContainText('Looks like 1'); // typed letter by letter
  await first.locator('#stLog').evaluate((e) => e.scrollTo({ top: e.scrollHeight, behavior: 'instant' }));
  await shot(first, 'telephone-player-story');
  await expect(host.locator('#stAlbum')).toBeVisible({ timeout: 20_000 });
  // The log scrolls down smoothly; a screenshot during the last pixels would differ from run to run.
  await story.evaluate((e) => e.scrollTo({ top: e.scrollHeight, behavior: 'instant' }));
  await shot(host, 'telephone-host-story');
  await party.close();
});

test('Telephone: the stories play by themselves, and a step ends when its time is over', async ({ browser }) => {
  covers('004 US1 US3 FR-006 FR-008 FR-011');
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'chain');
  const players = [await party.device('Anna'), await party.device('Ben'), await party.device('Chi')];
  for (const p of players) await joinSolo(p, room);
  await expect(host.locator('#btnStart')).toBeEnabled();
  await host.locator('#btnStart').click();
  const first = players[0].page;
  await expect(first.locator('#gDone')).toBeEnabled({ timeout: 20_000 });
  await first.locator('#gText').fill('Not finished');
  await host.locator('#chSkip').click(); // the time is over: what is typed is sent
  await expect(players[1].page.locator('#pChatLog')).toContainText('Not finished', { timeout: 20_000 });
  await expect(first.locator('#pChatLog')).toContainText('No description');
  await draw(players[1].page);
  await host.locator('#chSkip').click();
  await expect(players[2].page.locator('#gModel img')).toBeVisible({ timeout: 30_000 });
  await host.locator('#chSkip').click();
  await expect(first.locator('#hostStory')).toBeVisible({ timeout: 30_000 });
  await expect(first.locator('#stLog .typing')).toBeVisible();
  await expect(first.locator('#stLog')).toContainText('Not finished', { timeout: 10_000 });
  await expect(first.locator('#stLog img')).toBeVisible({ timeout: 15_000 });
  await party.close();
});
