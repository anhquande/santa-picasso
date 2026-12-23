// The on-screen keyboard of an iPad or a phone: the picture and the text box stay above it.
import { test, expect, type Page } from '@playwright/test';
import { covers, createRoom, draw, joinSolo, Party, pickCard, setKeyboard } from './helpers';

const SIZES = [
  { name: 'ipad-landscape', width: 1180, height: 746, keyboard: 420, picture: 170 },
  { name: 'ipad-portrait', width: 820, height: 1106, keyboard: 330, picture: 300 },
  { name: 'phone-portrait', width: 390, height: 664, keyboard: 336, picture: 80 },
  { name: 'phone-landscape', width: 844, height: 340, keyboard: 200, picture: 80 },
];

async function expectFit(page: Page, others: string[] = [], model = '#gModel img', smallest = Infinity) {
  const picture = page.locator(model);
  for (const { name, width, height, keyboard, picture: least } of SIZES)
    await test.step(name, async () => {
      await page.setViewportSize({ width, height });
      await setKeyboard(page, 0);
      await expect(page.locator('#guide')).not.toHaveClass(/typing/);
      const before = (await page.locator('#guide').boundingBox())!;
      const top = 40; // Safari has moved the page
      await setKeyboard(page, keyboard, top);
      await expect(page.locator('#guide')).toHaveClass(/typing/);
      const end = top + height - keyboard;
      for (const part of [picture, page.locator('#gText'), ...others.map((other) => page.locator(other))]) {
        const box = (await part.boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(top);
        expect(box.y + box.height).toBeLessThanOrEqual(end);
      }
      expect((await picture.boundingBox())!.height).toBeGreaterThan(Math.min(least, smallest));
      await setKeyboard(page, 0);
      await expect(page.locator('#guide')).not.toHaveClass(/typing/);
      expect(await page.locator('#guide').boundingBox()).toEqual(before);
    });
}

test('Keyboard: the drawing of Activity stays visible while typing', async ({ browser }) => {
  covers('005 FR-031');
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'activity');
  const players = [(await party.device('Anna')).page, (await party.device('Ben')).page];
  for (const page of players) await joinSolo({ page, name: '' }, room);
  await host.locator('#actHostPlay').uncheck();
  await host.locator('.cardSeg input[value=draw]').check();
  await expect(host.locator('#btnStart')).toBeEnabled();
  await host.locator('#btnStart').click();
  const cards = (page: Page) => page.locator('.cd-deal button.actPick');
  await expect
    .poll(async () => (await cards(players[0]).count()) + (await cards(players[1]).count()), { timeout: 30_000 })
    .toBe(3);
  const [drawer, guesser] = (await cards(players[0]).count()) ? players : [...players].reverse();
  await pickCard(drawer, 0);
  await expect(drawer.locator('#actWordBar')).toHaveText(/🃏/, { timeout: 20_000 });
  await expect(drawer.locator('#pOverlay')).toBeHidden();
  await draw(drawer);
  await expect(guesser.locator('img.actLiveImg')).toBeVisible({ timeout: 20_000 });
  for (const text of ['a snowman', 'a tree', 'a reindeer', 'a sleigh']) {
    await guesser.locator('#gText').fill(text);
    await guesser.locator('#gText').press('Enter');
  }
  await expect(guesser.locator('#gLog .bub')).toHaveCount(4);
  await expectFit(guesser);

  // The newest guess stays in view when the log gets smaller.
  await setKeyboard(guesser, 200);
  await expect(guesser.locator('#gLog .bub').last()).toBeInViewport();
  await party.close();
});

test('Keyboard: the picture of Telephone stays visible while typing', async ({ browser }) => {
  covers('004 FR-016');
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'chain');
  const players = [
    (await party.device('Anna')).page,
    (await party.device('Ben')).page,
    (await party.device('Chi')).page,
  ];
  for (const page of players) await joinSolo({ page, name: '' }, room);
  await expect(host.locator('#btnStart')).toBeEnabled();
  await host.locator('#btnStart').click();
  for (const page of players) {
    await expect(page.locator('#gDone')).toBeEnabled({ timeout: 20_000 });
    await page.locator('#gText').fill('A snowman');
    await page.locator('#gDone').click();
  }
  for (const page of players) {
    await expect(page.locator('#bDone')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('#pOverlay')).toBeHidden();
    await draw(page);
    await page.locator('#bDone').click();
  }
  await expect(players[0].locator('#gModel img')).toBeVisible({ timeout: 20_000 });
  await expectFit(players[0], ['#gDone']);
  await party.close();
});

test('Keyboard: both pictures of Blind Draw Online stay visible while typing', async ({ browser }) => {
  covers('003 FR-013');
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'online');
  const [drawer, guide, ...others] = await Promise.all(
    ['Anna', 'Gina', 'Ben', 'Gus'].map(async (name) => (await party.device(name)).page),
  );
  for (const [i, page] of [drawer, guide, ...others].entries())
    await page.goto(`/?room=${room}&team=${i < 2 ? 'A' : 'B'}${i % 2 ? '&role=guide' : ''}&auto=1`);
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();
  await expect(guide.locator('.gPoseName')).toBeVisible({ timeout: 20_000 });
  await expect(drawer.locator('#pOverlay')).toBeHidden();
  await draw(drawer);
  await expect(guide.locator('#gLive')).toBeVisible({ timeout: 20_000 });
  await expectFit(guide, ['#gLive'], '#gModel .gPicture > *', 40);
  if (process.env.SHOTS)
    for (const { name, width, height, keyboard } of SIZES) {
      await guide.setViewportSize({ width, height });
      await setKeyboard(guide, keyboard);
      await guide.screenshot({ path: `${process.env.SHOTS}/kb-${name}.png` });
    }
  await party.close();
});
