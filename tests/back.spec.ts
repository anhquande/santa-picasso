// specs/029-consistent-back-button: ⬅ is at the same place on every screen; in a room it has to be held.
import { expect, test, type Page } from '@playwright/test';
import { appReady, createRoom, draw, holdBack, joinSolo, newContext, Party, watchErrors } from './helpers';

const SIZES = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1280, height: 720 },
];

// On all sizes of screens: one button, always at the same place, and nothing else to read or to press below it.
async function checkPlace(page: Page, screen: string) {
  const before = page.viewportSize()!;
  await expect(page.locator('#btnBack'), screen).toHaveCount(1);
  for (const size of SIZES) {
    await page.setViewportSize(size);
    const name = `${screen} ${size.width}x${size.height}`;
    expect(await page.locator('#btnBack').boundingBox(), name).toEqual({ x: 14, y: 10, width: 40, height: 40 });
    const covered = await page.evaluate(() => {
      const back = document.querySelector('#btnBack')!.getBoundingClientRect();
      return [...document.querySelectorAll('button, a, select, input, h1, h2, .pTeam, .pTimer, .watchBadge')]
        .filter((element) => !element.closest('.backBox') && element.checkVisibility())
        .filter((element) => {
          const box = element.getBoundingClientRect();
          return (
            box.width > 0 &&
            box.left < back.right &&
            box.right > back.left &&
            box.top < back.bottom &&
            box.bottom > back.top
          );
        })
        .map((element) => element.id || element.className || element.textContent);
    });
    expect(covered, name).toEqual([]);
    // The room that ⬅ takes must not push the languages out of the screen.
    const languages = page.locator('#langSwitch button, .langs button').last();
    const { x, width } = (await languages.boundingBox())!;
    expect(x + width, name).toBeLessThanOrEqual(size.width);
    const eraser = page.locator('#bEraser');
    if (screen === 'player') await expect(eraser, name).toBeInViewport({ ratio: 1 });
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
  }
  await page.setViewportSize(before);
}

test('outside a room one tap goes back', async ({ browser }) => {
  const ctx = await newContext(browser, 'en');
  const errors = watchErrors(ctx);
  const page = await ctx.newPage();
  await page.goto('/');
  await appReady(page);
  await expect(page.locator('#btnBack')).toHaveCount(0);

  const home = page.locator('#btnCreate');
  await home.click();
  await checkPlace(page, 'games');
  await page.locator('#btnBack').click();
  await expect(home).toBeVisible();

  await page.locator('#btnSettings').click();
  await checkPlace(page, 'settings');
  await page.locator('#btnHelp').click();
  await checkPlace(page, 'help');
  await page.locator('#btnBack').click();
  await expect(page.locator('#settings')).toBeVisible();
  await page.locator('#btnBack').click();
  await expect(home).toBeVisible();

  // Opened from a link: there is no screen before, so Back leads to the start page, also in the address
  for (const [link, screen] of [
    ['?join=ZZZZ', '.deadRoom'],
    ['?room=ZZZZ', '#btnJoin'],
    ['?album=ZZZZ', '#album'],
    ['feedback.html', '.tabs, h1'],
  ]) {
    await page.goto(`/${link}`);
    if (link.startsWith('?')) await appReady(page);
    await expect(page.locator(screen).first()).toBeVisible();
    await checkPlace(page, link.replace(/\W/g, ''));
    await page.locator('#btnBack').click();
    await expect(home).toBeVisible();
    expect(new URL(page.url()).search).toBe('');
  }
  await ctx.close();
  expect(errors).toEqual([]);
});

test('in a room ⬅ has to be held for 5 seconds', async ({ browser }) => {
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'chain');
  await checkPlace(host, 'hostLobby');
  const devices = [await party.device('Anna'), await party.device('Ben'), await party.device('Chi')];
  for (const device of devices) await joinSolo(device, room);
  const [anna, ben] = devices.map(({ page }) => page);
  await checkPlace(anna, 'wait');

  const questions: string[] = [];
  for (const page of [host, anna]) page.on('dialog', (dialog) => questions.push(dialog.message()));

  // Too short, or the finger slides off: still there, with a note
  await anna.locator('#btnBack').click();
  await expect(anna.locator('#backHint')).toHaveText('Hold ⬅ for 5 seconds to go back');
  await holdBack(anna, 3000);
  await expect(anna.locator('#wait')).toBeVisible();
  await anna.mouse.move(34, 30);
  await anna.mouse.down();
  await anna.mouse.move(200, 200);
  await expect(anna.locator('#btnBack')).not.toHaveClass(/holding/);
  await anna.mouse.up();
  await anna.locator('#btnBack').press('Enter');
  await expect(anna.locator('#wait')).toBeVisible();

  // A new screen ends the hold
  await anna.mouse.move(34, 30);
  await anna.mouse.down();
  await expect(anna.locator('#btnBack')).toHaveClass(/holding/);
  await host.locator('#btnStart').click();
  await expect(anna.locator('#guide')).toBeVisible({ timeout: 20_000 });
  await anna.waitForTimeout(5300);
  await expect(anna.locator('#guide')).toBeVisible();
  await anna.mouse.up();
  await checkPlace(anna, 'describe');
  await checkPlace(host, 'hostChain');

  // Held: leaves without a question, and the room goes on
  await holdBack(anna);
  await expect(anna.locator('#guide')).toBeHidden();
  await expect(ben.locator('#guide')).toBeVisible();
  await host.locator('#btnBack').click();
  await expect(host.locator('#hostChain')).toBeVisible();
  await holdBack(host);
  await expect(host.locator('#gamesCard')).toBeVisible(); // the screen before
  await host.locator('#btnBack').click();
  await expect(host.locator('#btnResume')).toContainText(room);
  expect(questions).toEqual([]);
  await party.close();
});

test('the screens of a round, and a spectator', async ({ browser }) => {
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'online');
  const [a, b, guide, guideB, fan] = await Promise.all(
    ['Anna', 'Ben', 'Gina', 'Gus', 'Fan'].map(async (name) => (await party.device(name)).page),
  );
  await fan.goto(`/?join=${room}`);
  await expect(fan.locator('.chRow').first()).toBeVisible();
  await checkPlace(fan, 'chooser');
  await a.goto(`/?room=${room}&team=A&auto=1`);
  await b.goto(`/?room=${room}&team=B&auto=1`);
  await guide.goto(`/?room=${room}&team=A&role=guide&auto=1`);
  await guideB.goto(`/?room=${room}&team=B&role=guide&auto=1`);
  await fan.goto(`/?watch=${room}`);
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();
  await expect(guide.locator('.gPoseName')).toBeVisible({ timeout: 20_000 });
  await expect(a.locator('#pOverlay')).toBeHidden();
  await draw(a);
  await checkPlace(a, 'player');
  await checkPlace(guide, 'guide');
  await checkPlace(host, 'hostDraw');
  await checkPlace(fan, 'watch');
  await fan.locator('#btnBack').click(); // only looks on: one tap
  await expect(fan.locator('#btnCreate')).toBeVisible();
  await party.close();
});
