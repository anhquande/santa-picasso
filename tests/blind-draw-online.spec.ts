// Blind Draw Online: a drawer and a guide per team; hints by chat, live drawing on the guide's device.
import { test, expect } from '@playwright/test';
import { createRoom, draw, Party, shot } from './helpers';

test(
  'Blind Draw Online: hints, live drawing, end of the round',
  { tag: ['@002-FR-005', '@002-FR-011', '@003-FR-001', '@003-FR-004', '@003-FR-005', '@003-FR-007', '@003-FR-011'] },
  async ({ browser }) => {
    const party = new Party(browser);
    const host = (await party.device()).page;
    const room = await createRoom(host, 'online');
    const drawers = { A: (await party.device('Anna')).page, B: (await party.device('Ben')).page };
    for (const [t, page] of Object.entries(drawers)) {
      await page.goto(`/?room=${room}&team=${t}&auto=1`);
      await expect(page.locator('#player')).toBeVisible({ timeout: 20_000 });
    }
    const guide = (await party.device('Gina')).page;
    await guide.goto(`/?room=${room}&team=A&role=guide&auto=1`);
    await expect(guide.locator('#guide')).toBeVisible({ timeout: 20_000 });
    const guideB = (await party.device('Gus')).page;
    await guideB.goto(`/?room=${room}&team=B&role=guide&auto=1`);
    await expect(guideB.locator('#guide')).toBeVisible({ timeout: 20_000 });

    await host.locator('#setRounds').fill('1');
    await expect(host.locator('#btnStart')).toBeEnabled();
    await host.locator('#btnStart').click();

    // Only the guide sees the model; the hint reaches the own team only.
    await expect(guide.locator('.gPoseName')).toBeVisible();
    await guide.locator('#gText').fill('A <b>big</b> hat & a beard');
    await guide.locator('#gSendBtn').click();
    await expect(drawers.A.locator('#pChatLog')).toContainText('A <b>big</b> hat & a beard');
    await expect(drawers.B.locator('#pChatLog')).not.toContainText('beard');

    await shot(guide, 'online-guide-hint');
    await draw(drawers.A);
    await expect(guide.locator('#gLive')).toBeVisible({ timeout: 10_000 });

    await host.locator('#btnStopEarly').click();
    await expect(host.locator('#hostReveal')).toBeVisible({ timeout: 20_000 });
    for (let i = 0; i < 2; i++) {
      if (!(await host.locator('#manualClaps').isVisible())) await host.locator('#btnMeasure').click();
      await host.locator('#manualClaps').fill('10');
      await host.locator('#btnManual').click();
      const before = await host.locator('#revTeam').getAttribute('class');
      await host.locator('#btnNextTeam').click();
      if (!i) await expect(host.locator('#revTeam')).not.toHaveClass(before!);
    }
    // Same number of claps for both teams: a tie, nobody gets the point.
    await expect(host.locator('#tieLine')).toBeVisible();
    await expect(host.locator('#hostResult .vs-col.win')).toHaveCount(0);
    await expect(guide.locator('.gScores .me')).toContainText('0 ⭐');
    await shot(host, 'online-host-result');
    await shot(guide, 'online-guide-result');
    await party.close();
  },
);
