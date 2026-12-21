// Smoke test (specs/018-typescript-build, SC-001): the main flows work on the page that is served,
// with no page errors and no console errors. Runs against the Firebase emulator (localhost = emulator mode).
import { test, expect, type Page, type BrowserContext } from '@playwright/test';

const GAMES = ['hall', 'online', 'chain', 'activity'] as const;
const LANGS = ['vi', 'en', 'de', 'fr'] as const;

// Files the app asks for that may be missing (it handles the 404 itself).
const MAY_BE_MISSING = [/\/assets\/custom\/manifest\.json$/, /\/build-info\.json$/];

// Collects page errors, console errors and failed requests of every page in a context.
function watchErrors(ctx: BrowserContext) {
  const errors: string[] = [];
  const hook = (p: Page) => {
    p.on('pageerror', (e) => errors.push(`pageerror ${p.url()}: ${e.message}`));
    p.on('console', (m) => {
      // "Failed to load resource" names no file; failed requests are checked below with their URL.
      if (m.type() === 'error' && !m.text().startsWith('Failed to load resource'))
        errors.push(`console ${p.url()}: ${m.text()}`);
    });
    p.on('response', (r) => {
      if (r.status() >= 400 && !MAY_BE_MISSING.some((x) => x.test(new URL(r.url()).pathname)))
        errors.push(`HTTP ${r.status()} ${r.url()}`);
    });
  };
  ctx.pages().forEach(hook);
  ctx.on('page', hook);
  return errors;
}

async function newContext(browser: import('@playwright/test').Browser, lang: string, name?: string) {
  const ctx = await browser.newContext();
  await ctx.addInitScript(
    ([l, n]) => {
      try {
        // about:blank has no localStorage
        localStorage.setItem('santa-lang', l);
        if (n) {
          localStorage.setItem('santa-name', n);
          localStorage.setItem('santa-av', '🐧');
        }
      } catch (e) {
        /* ignore */
      }
    },
    [lang, name || ''] as const,
  );
  return ctx;
}

// The app parts load after the page (js/app/loader.js); wait until the last one has run.
const appReady = (page: Page) =>
  page.waitForFunction(() => typeof (window as any).renderGames === 'function', null, { timeout: 20_000 });

async function createRoom(page: Page, game: string): Promise<string> {
  await page.goto('/');
  await appReady(page);
  await page.locator('#btnCreate').click();
  await page.locator(`.gTile[data-p="${game}"]`).click();
  await page.locator('#pinIn').fill('1234');
  await page.locator('#pinOk').click();
  const code = page.locator('#roomCode');
  await expect(code).toHaveText(/^[A-Z0-9]{4,6}$/, { timeout: 20_000 });
  return (await code.textContent())!.trim();
}

for (const lang of LANGS) {
  test(`home screen in ${lang}`, async ({ browser }) => {
    const ctx = await newContext(browser, lang);
    const errors = watchErrors(ctx);
    const page = await ctx.newPage();
    await page.goto('/');
    await appReady(page);
    await expect(page.locator('#btnCreate')).toBeVisible();
    await expect(page.locator('#btnCreate b')).not.toHaveText('');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await page.locator('#btnCreate').click();
    await expect(page.locator('.gTile')).toHaveCount(GAMES.length);
    expect(errors).toEqual([]);
    await ctx.close();
  });
}

for (const game of GAMES) {
  test(`create a ${game} room and join it`, async ({ browser }) => {
    const host = await newContext(browser, 'en');
    const player = await newContext(browser, 'en', `Smoke ${game}`);
    const errors = [...watchErrors(host), ...watchErrors(player)];
    const errs = () => [...errors];
    const hp = await host.newPage();
    const code = await createRoom(hp, game);
    const pp = await player.newPage();
    if (game === 'hall' || game === 'online') {
      await pp.goto(`/?room=${code}&team=A`);
      await expect(pp.locator('#player')).toBeVisible({ timeout: 20_000 });
    } else {
      await pp.goto(`/?join=${code}`);
      await expect(pp.locator('#wait')).toBeVisible({ timeout: 20_000 });
    }
    await expect(hp.locator('#hostLobby')).toBeVisible();
    expect(errs()).toEqual([]);
    await host.close();
    await player.close();
  });
}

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
