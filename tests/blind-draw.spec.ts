// Blind Draw in person: two teams, one round, claps typed in by hand (the test devices have no microphone).
import { test, expect, type Page } from '@playwright/test';
import { createRoom, draw, inkOf, Party, shot } from './helpers';

async function judge(host: Page, claps: number) {
  await expect(host.locator('#hostReveal')).toBeVisible({ timeout: 20_000 });
  if (!(await host.locator('#manualClaps').isVisible())) await host.locator('#btnMeasure').click(); // no microphone: shows the manual field
  await host.locator('#manualClaps').fill(String(claps));
  await host.locator('#btnManual').click();
  await expect(host.locator('#clapNum')).toHaveText(String(claps));
  await host.locator('#btnNextTeam').click();
}

test(
  'Blind Draw: two teams play one round to the result',
  { tag: ['@002-FR-004', '@002-FR-005', '@002-FR-009', '@006-FR-010', '@009-FR-001', '@009-FR-003'] },
  async ({ browser }) => {
    const party = new Party(browser);
    const host = (await party.device()).page;
    const room = await createRoom(host, 'hall');
    const teams = { A: (await party.device('Anna')).page, B: (await party.device('Ben')).page };
    for (const [t, page] of Object.entries(teams)) {
      await page.goto(`/?room=${room}&team=${t}&auto=1`);
      await expect(page.locator('#player')).toBeVisible({ timeout: 20_000 });
    }
    await host.locator('#setRounds').fill('1');
    await expect(host.locator('#btnStart')).toBeEnabled();
    await shot(host, 'hall-host-lobby');
    await host.locator('#btnStart').click();
    await expect(host.locator('#modelSvg svg, #modelSvg img').first()).toBeVisible();

    await expect(teams.A.locator('#pOverlay')).toBeHidden();
    await draw(teams.A);
    await expect(teams.B.locator('#pOverlay')).toBeHidden();
    await draw(teams.B, 2);
    expect(await inkOf(teams.A)).toBeGreaterThan(0);

    await shot(teams.A, 'hall-board');
    await shot(host, 'hall-host-drawing');

    await host.locator('#btnPause').click();
    await expect(teams.A.locator('#pOverlay')).toBeVisible();
    await host.locator('#btnPause').click();
    await expect(teams.A.locator('#pOverlay')).toBeHidden();

    await host.locator('#btnStopEarly').click();
    // Team A gets more claps, whichever team is shown first.
    for (let i = 0; i < 2; i++) {
      await expect(host.locator('#revTeam')).toHaveClass(/t[AB]/, { timeout: 20_000 });
      await expect(host.locator('#revImg')).toBeVisible();
      const isA = /tA/.test((await host.locator('#revTeam').getAttribute('class'))!);
      await judge(host, isA ? 30 : 12);
      if (!i) await expect(host.locator('#revTeam')).toHaveClass(isA ? /tB/ : /tA/);
    }

    await expect(host.locator('#hostResult')).toBeVisible();
    await expect(host.locator('#resA')).toHaveClass(/win/);
    await expect(host.locator('#resB')).not.toHaveClass(/win/);
    await expect(teams.A.locator('.pScores .me')).toContainText('1 ⭐ (30 👏)');
    await expect(teams.B.locator('.pScores .me')).toContainText('0 ⭐ (12 👏)');

    await expect(host.locator('#btnAlbum')).toBeVisible({ timeout: 20_000 });
    const visitor = (await party.device()).page;
    await visitor.goto(`/?album=${room}`);
    await expect(visitor.locator('#albBody .albCell:not(.model) img')).toHaveCount(2, { timeout: 20_000 });
    await shot(teams.A, 'hall-player-result');
    await shot(visitor, 'hall-album');
    await party.close();
  },
);
