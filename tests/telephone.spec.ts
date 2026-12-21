// Telephone: three players, all steps (idea, drawing, description), then the stories.
import { test, expect, type Page } from '@playwright/test';
import { createRoom, draw, joinSolo, Party, shot } from './helpers';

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

test(
  'Telephone: three players finish their stories',
  { tag: ['@004-FR-003', '@004-FR-006', '@004-FR-011', '@014-FR-007'] },
  async ({ browser }) => {
    const party = new Party(browser);
    const host = (await party.device()).page;
    const room = await createRoom(host, 'chain');
    const players = [await party.device('Anna'), await party.device('Ben <b>'), await party.device('Chi & Co')];
    for (const p of players) await joinSolo(p, room);
    await expect(host.locator('#chainN')).toHaveText('3');
    for (const p of players) await expect(host.locator('#chainPlayers')).toContainText(p.name);
    await expect(host.locator('#btnStart')).toBeEnabled();
    await shot(host, 'telephone-host-lobby');
    await shot(players[0].page, 'telephone-waiting');
    await host.locator('#btnStart').click();
    await expect(host.locator('#hostChain')).toBeVisible();

    await Promise.all(players.map((p, i) => describe(p.page, `Idea number ${i + 1}`)));
    await Promise.all(players.map((p, i) => drawStep(p.page, i)));
    await Promise.all(players.map((p, i) => describe(p.page, `Looks like ${i + 1}`)));

    await expect(host.locator('#hostStory')).toBeVisible({ timeout: 20_000 });
    await host.locator('#stAll').click();
    const story = host.locator('#stLog');
    await expect(story).toContainText('Idea number 1');
    await expect(story).toContainText('Looks like');
    await expect(story.locator('img[src^="data:image/"]')).toHaveCount(1);
    for (const p of players) await expect(p.page.locator('#hostStory')).toBeVisible();
    await expect(host.locator('#stAlbum')).toBeVisible({ timeout: 20_000 });
    // The log scrolls down smoothly; a screenshot during the last pixels would differ from run to run.
    await story.evaluate((e) => e.scrollTo({ top: e.scrollHeight, behavior: 'instant' }));
    await shot(host, 'telephone-host-story');
    await party.close();
  },
);
