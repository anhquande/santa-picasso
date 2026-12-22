// Pages next to the games: help, settings (pictures), admin.
import { expect, test, type Page } from '@playwright/test';
import { ADMIN_HASH } from '../src/config';
import { covers, appReady, createRoom, Party, shot } from './helpers';

// Logs in without the password: the page compares this hash only.
async function openAdmin(page: Page) {
  await page.goto('/');
  await appReady(page);
  await page.evaluate((hash) => sessionStorage.setItem('santa-admin', hash), ADMIN_HASH);
  await page.locator('#btnAdmin').click();
  await expect(page.locator('#admTable tbody .code').first()).toBeVisible({ timeout: 20_000 });
}

test('help: steps, keys, language, back', async ({ browser }) => {
  covers('001 FR-015', '014 US2 FR-006');
  const party = new Party(browser);
  const { page } = await party.device();
  await page.goto('/');
  await appReady(page);
  await page.locator('#btnHelp').click();
  await expect(page.locator('#helpNum')).toContainText('1');
  await expect(page.locator('#helpPrev')).toBeDisabled();
  await expect(page.locator('#helpImg')).toHaveAttribute('src', /home-en/);
  await expect(page.locator('#helpUl li b').first()).toBeVisible();
  await shot(page, 'help');
  await page.locator('#helpNext').click();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#helpDots .on')).toHaveAttribute('aria-label', '3');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#helpDots .on')).toHaveAttribute('aria-label', '2');
  await page.locator('#langSwitch [data-lang="fr"]').click();
  await expect(page.locator('#helpImg')).toHaveAttribute('src', /-fr/);
  await expect(page.locator('#helpDots .on')).toHaveAttribute('aria-label', '2');
  await page.locator('#langSwitch [data-lang="en"]').click();
  await page.locator('#helpDots button').last().click();
  await expect(page.locator('#helpNext')).toBeDisabled();
  await page.locator('#helpBack').click();
  await expect(page.locator('#btnCreate')).toBeVisible();
  await page.goForward();
  await expect(page.locator('#helpImg')).toBeVisible();
  await party.close();
});

test('settings: choosing pictures', async ({ browser }) => {
  const party = new Party(browser);
  const { page } = await party.device();
  await page.goto('/');
  await appReady(page);
  await page.locator('#btnSettings').click();
  const cards = page.locator('#poseGrid .poseCard');
  await expect(cards.first()).toBeVisible();
  const easy = await cards.count();
  await expect(cards.locator('svg').first()).toBeVisible();
  await shot(page, 'settings');
  const off = () => page.evaluate(() => JSON.parse(localStorage.getItem('santa-poses-off') || '[]') as unknown[]);

  await cards.first().locator('input').uncheck();
  expect(await off()).toEqual([0]);
  await expect(page.locator('#poseGrid .poseCard.off')).toHaveCount(1);
  const groups = page.locator('#grpTabs .grpTab');
  expect(
    await groups
      .first()
      .locator('input')
      .evaluate((e: HTMLInputElement) => e.indeterminate),
  ).toBe(true);

  await page.locator('#picNone').click(); // one picture always stays
  await expect(page.locator('#setSub')).toHaveClass(/\bwarn\b/);
  await expect(page.locator('#poseGrid .poseCard:not(.off)')).toHaveCount(1);
  await page.locator('#poseGrid .poseCard:not(.off) input').click();
  await expect(page.locator('#poseGrid .poseCard:not(.off)')).toHaveCount(1);
  await page.locator('#picAll').click();
  expect(await off()).toEqual([]);

  await groups.nth(1).locator('.gName').click();
  await expect(groups.nth(1)).toHaveClass(/\bon\b/);
  await expect(page.locator('#poseGrid')).toHaveClass(/grp-medium/);
  await groups.nth(0).locator('input').click(); // the whole group off
  await expect(page.locator('#poseGrid .poseCard.off')).toHaveCount(easy);

  // Own pictures: online they are kept in the database (a test database here)
  await groups.nth(2).locator('.gName').click();
  await expect(page.locator('#cuBar')).toBeVisible();
  await expect(page.locator('#poseGrid .cuEmpty')).toBeVisible();
  await page.locator('#cuUrlAdd').click();
  await expect(page.locator('#cuMsg')).toHaveClass(/\bbad\b/);
  await shot(page, 'settings-own-pictures');

  await page.locator('#langSwitch [data-lang="de"]').click();
  await expect(page.locator('#poseGrid .cuEmpty')).toBeVisible();
  await page.locator('#setBack').click();
  await expect(page.locator('#btnCreate')).toBeVisible();
  await page.locator('#btnSettings').click();
  await expect(page.locator('#poseGrid .poseCard.off')).toHaveCount(easy);
  await party.close();
});

test('admin: rooms, keep, saved games, notes, delete', async ({ browser }) => {
  covers('009 FR-010', '011 US1 US2 FR-001 FR-002 FR-003 FR-004 FR-009 FR-010');
  const party = new Party(browser);
  const host = (await party.device()).page;
  const admin = (await party.device()).page;
  const room = await createRoom(host, 'hall');
  const other = await createRoom((await party.device()).page, 'online');
  // A saved game, as the end of a game writes it
  await host.evaluate(async (code) => {
    const { net } = (window as any).santa;
    const at = net.now();
    const teams = { A: { name: 'Red <b>' }, B: { name: 'Blue' } };
    const game = { at, teamCount: 2, rounds: 1, scores: { A: 1, B: 0 }, teams };
    await net.set(code, 'history/g1', { ...game, r: { r1: { pose: 0, res: { A: { claps: 5 } } } } });
    await net.set(code, 'historyIdx/g1', game);
  }, room);
  await host.evaluate(() => (window as any).santa.net.set('ODDS', 'game', { phase: 'lobby' })); // a room with nothing in it
  await openAdmin(admin);
  const row = (code: string) => admin.locator('#admTable tbody tr', { hasText: code });
  await expect(row(room).first()).toHaveClass(/\bactive\b/);
  await expect(row(room).locator('a[href*="watch="]')).toHaveAttribute('href', `?watch=${room}`);

  await row(room).locator('.keepBtn').click();
  await expect(row(room).locator('.keepBtn')).toHaveClass(/\bon\b/);
  await admin.locator('#admRefresh').click();
  await expect(row(room).locator('.keepBtn')).toHaveClass(/\bon\b/);
  await row(room).locator('.keepBtn').click();
  await expect(row(room).locator('.keepLeft')).toBeVisible();

  await row(room).locator('.albToggle').click();
  await expect(admin.locator('.histItem .hInfo')).toContainText('Red <b> 1⭐');
  await admin.locator('.admNote').fill('Nice "game"');
  await admin.locator('.admNote').press('Enter');
  await expect(admin.locator('.admNote')).toHaveClass(/\bsaved\b/);
  await admin.reload();
  await row(room).locator('.albToggle').click();
  await expect(admin.locator('.admNote')).toHaveValue('Nice "game"');
  const download = admin.waitForEvent('download');
  await admin.locator('.admDl[data-kind="zip"], .admDl.zip').click();
  expect((await download).suggestedFilename()).toMatch(/\.zip$/);

  // The admin opens a host screen without the PIN
  const opened = admin.context().waitForEvent('page');
  await row(room).locator('a[href*="host="]').click();
  await expect((await opened).locator('#hostLobby')).toBeVisible({ timeout: 20_000 });
  await (await opened).close();

  await row(other).locator('.admChk').check();
  await expect(admin.locator('#admDelSel')).toContainText('1');
  await admin.locator('#admDelSel').click();
  await expect(admin.locator('#cfText')).toContainText(other);
  await admin.locator('#cfNo').click();
  await expect(row(other)).toHaveCount(1);
  await row(other).locator('.admDel').click();
  await admin.locator('#cfYes').click();
  await expect(row(other)).toHaveCount(0);
  await admin.locator('#admBack').click();
  await expect(admin.locator('#btnCreate')).toBeVisible();
  await party.close();
});
