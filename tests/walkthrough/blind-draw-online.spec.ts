// Walkthrough of specs/003-blind-draw-online: two teams, each with a drawer and a guide.
import { test, expect } from '@playwright/test';
import { createRoom, draw, fakeMicrophone, Party } from '../helpers';
import { Show } from './show';

test('Walkthrough 003: Blind Draw Online', async ({ browser }) => {
  test.setTimeout(180_000);
  const show = new Show('003-blind-draw-online', '003 Blind Draw Online');
  const party = new Party(browser);
  const hostDevice = await party.device();
  const host = hostDevice.page;
  await show.film(hostDevice, 'Host');
  const [anna, gina, ben, gus] = [
    await party.device('Anna'),
    await party.device('Gina'),
    await party.device('Ben'),
    await party.device('Gus'),
  ];
  const [drawer, guide, otherDrawer, otherGuide] = [anna.page, gina.page, ben.page, gus.page];
  await fakeMicrophone(guide);
  let room = '';

  await show.step('FR-008', 'The host opens a room with a link for every role of every team', async () => {
    room = await createRoom(host, 'online');
    await expect(host.locator('#glinkA')).toHaveAttribute('href', new RegExp(`room=${room}&team=A&role=guide`));
    await expect(host.locator('#glinkB')).toHaveAttribute('href', new RegExp(`room=${room}&team=B&role=guide`));
    await host.locator('#setRounds').fill('1');
  });

  await show.step('US1 · FR-001 FR-009', 'Start stays off until both teams have a drawer and a guide', async () => {
    await show.film(anna, 'Team A: Anna draws');
    await show.film(gina, 'Team A: Gina guides');
    await show.film(ben, 'Team B: Ben draws');
    await show.film(gus, 'Team B: Gus guides');
    await drawer.goto(`/?room=${room}&team=A&auto=1`);
    await otherDrawer.goto(`/?room=${room}&team=B&auto=1`);
    await guide.goto(`/?room=${room}&team=A&role=guide&auto=1`);
    for (const page of [drawer, otherDrawer]) await expect(page.locator('#player')).toBeVisible({ timeout: 20_000 });
    await expect(guide.locator('#guide')).toBeVisible({ timeout: 20_000 });
    await expect(host.locator('#gstA')).toContainText('Gina');
    await expect(host.locator('#btnStart')).toBeDisabled();
    await show.look();
    await otherGuide.goto(`/?room=${room}&team=B&role=guide&auto=1`);
    await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  });

  await show.step('FR-002 FR-010', 'A second guide may join team A, a second drawer may not', async () => {
    const second = (await party.device('Gil')).page;
    await second.goto(`/?room=${room}&team=A&role=guide&auto=1`);
    await expect(second.locator('#guide')).toBeVisible({ timeout: 20_000 });
    await expect(host.locator('#gstA')).toContainText('Gil');
    const intruder = (await party.device('Ida')).page;
    await intruder.goto(`/?room=${room}&team=A&auto=1`);
    await expect(intruder.locator('#teamBusy')).toBeVisible({ timeout: 20_000 });
    await expect(host.locator('#stA')).toContainText('Anna');
  });

  await show.step('US1 · FR-003 FR-004', 'The guides see the picture, the drawers do not', async () => {
    await host.locator('#btnStart').click();
    const name = guide.locator('.gPoseName');
    await expect(name).not.toBeEmpty({ timeout: 20_000 });
    await expect(otherGuide.locator('.gPoseName')).toHaveText((await name.textContent())!);
    for (const page of [drawer, otherDrawer]) {
      await expect(page.locator('#pOverlay')).toBeHidden({ timeout: 20_000 });
      await expect(page.locator('body')).not.toContainText((await name.textContent())!);
      await expect(page.locator('#gModel, .model')).toHaveCount(0);
    }
  });

  await show.step('US2 · FR-005 FR-007', 'Text and quick hints reach the own drawer only', async () => {
    await guide.locator('#gText').fill('A big hat and a long beard');
    await guide.locator('#gSendBtn').click();
    const quick = guide.locator('.qMsg').first();
    await quick.click();
    const log = drawer.locator('#pChatLog');
    await expect(log).toContainText('A big hat and a long beard');
    await expect(log).toContainText((await quick.textContent())!);
    await expect(log.locator('.bub')).toHaveCount(2);
    await expect(otherDrawer.locator('#pChatLog .bub')).toHaveCount(0);
  });

  await show.step('US1 · FR-004', 'The guide watches the drawing live', async () => {
    await expect(guide.locator('#gLive')).toBeVisible({ timeout: 10_000 });
    const before = await guide.locator('#gLive').getAttribute('src');
    await draw(drawer);
    await expect(guide.locator('#gLive')).not.toHaveAttribute('src', before!, { timeout: 10_000 });
    await draw(otherDrawer, 2);
  });

  await show.step('US2 · FR-006 FR-007', 'A voice hint is recorded, sent and can be played again', async () => {
    await guide.locator('#gMic').click();
    await expect(guide.locator('#gRecTime')).toHaveText(/^0:0[2-9]$/);
    await guide.locator('#gRecSend').click();
    const message = drawer.locator('#pChatLog .vPanel');
    await expect(message).toBeVisible();
    await message.locator('.vWave').click();
    await expect(message.locator('.vTime')).toHaveText(/^0:0\d$/);
  });

  await show.step('US2 · FR-011', 'Same reveal and scoring as in person', async () => {
    await host.locator('#btnStopEarly').click();
    for (const team of ['A', 'B']) {
      await expect(host.locator('#revTeam')).toHaveClass(`t${team}`, { timeout: 20_000 });
      await expect(host.locator('#revImg')).toBeVisible();
      if (!(await host.locator('#manualClaps').isVisible())) await host.locator('#btnMeasure').click();
      await host.locator('#manualClaps').fill('10');
      await host.locator('#btnManual').click();
      await show.look(900);
      await host.locator('#btnNextTeam').click();
    }
  });

  await show.step('FR-011 · 002 FR-011', 'All teams have the same score: a draw, nobody wins the round', async () => {
    await expect(host.locator('#resTitle')).toContainText('tie');
    await expect(host.locator('#tieLine')).toBeVisible();
    await expect(host.locator('#hostResult .vs-col.win')).toHaveCount(0);
    await expect(guide.locator('.gScores .me')).toContainText('0 ⭐');
    await show.look(2000);
  });

  await show.end();
  await party.close();
});
