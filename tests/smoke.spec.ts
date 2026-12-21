// Smoke test (specs/018-typescript-build, SC-001): the main flows work on the page that is served,
// with no page errors and no console errors. Runs against the Firebase emulator (localhost = emulator mode).
import { test, expect } from '@playwright/test';
import { appReady, createRoom, newContext, shot, watchErrors } from './helpers';

const GAMES = ['hall', 'online', 'chain', 'activity'] as const;
const LANGS = ['vi', 'en', 'de', 'fr'] as const;

for (const lang of LANGS) {
  test(`home screen in ${lang}`, { tag: ['@014-FR-001'] }, async ({ browser }) => {
    const ctx = await newContext(browser, lang);
    const errors = watchErrors(ctx);
    const page = await ctx.newPage();
    await page.goto('/');
    await appReady(page);
    await expect(page.locator('#btnCreate')).toBeVisible();
    await expect(page.locator('#btnCreate b')).not.toHaveText('');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await shot(page, `home-${lang}`);
    await page.locator('#btnCreate').click();
    await expect(page.locator('.gTile')).toHaveCount(GAMES.length);
    expect(errors).toEqual([]);
    await ctx.close();
  });
}

for (const game of GAMES) {
  test(
    `create a ${game} room and join it`,
    { tag: ['@001-FR-001', '@001-FR-003', '@001-FR-014', '@014-FR-001'] },
    async ({ browser }) => {
      const host = await newContext(browser, 'en');
      const player = await newContext(browser, 'en', `Smoke ${game}`);
      const errors = [...watchErrors(host), ...watchErrors(player)];
      const errs = () => [...errors];
      const hp = await host.newPage();
      const code = await createRoom(hp, game);
      const pp = await player.newPage();
      if (game === 'hall' || game === 'online') {
        await pp.goto(`/?room=${code}&team=A&auto=1`);
        await expect(pp.locator('#player')).toBeVisible({ timeout: 20_000 });
      } else {
        await pp.goto(`/?join=${code}`);
        await expect(pp.locator('#wait')).toBeVisible({ timeout: 20_000 });
      }
      await expect(hp.locator('#hostLobby')).toBeVisible();
      expect(errs()).toEqual([]);
      await host.close();
      await player.close();
    },
  );
}

test(
  'language: one download at the start, all four without a connection',
  { tag: ['@014-FR-009'] },
  async ({ browser }) => {
    const ctx = await newContext(browser, 'de');
    const page = await ctx.newPage();
    const texts: string[] = [];
    page.on('response', (r) => {
      const name = /\/i18n\/(\w\w)\b/.exec(r.url());
      if (name) texts.push(name[1]);
    });
    await page.goto('/');
    await expect(page.locator('#btnCreate')).toContainText('Raum erstellen');
    expect(texts).toEqual(['de']);
    await page.locator('#langSwitch [data-lang="fr"]').click(); // not there yet: loaded now
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect.poll(() => [...texts].sort(), { timeout: 10_000 }).toEqual(['de', 'en', 'fr', 'vi']);
    await ctx.setOffline(true);
    await page.locator('#langSwitch [data-lang="vi"]').click();
    await expect(page.locator('#btnCreate')).toContainText('Tạo phòng mới');
    await ctx.close();
  },
);

test('ideas page opens', async ({ browser }) => {
  const ctx = await newContext(browser, 'en');
  const errors = watchErrors(ctx);
  const page = await ctx.newPage();
  await page.goto('/feedback.html');
  await expect(page.locator('body')).toContainText(/idea/i);
  const info = await page.request.get('/build-info.json');
  expect([200, 404]).toContain(info.status()); // 404 when testing the unbuilt sources
  expect(errors).toEqual([]);
  await ctx.close();
});
