// Walkthrough of specs/002-blind-draw-in-person: three teams, three rounds, a spectator.
import { test, expect, type Page } from '@playwright/test';
import { createRoom, draw, Party } from '../helpers';
import { Show } from './show';

// A steady tone (no claps) until the test takes the microphone away
const microphoneUntilTaken = (page: Page) =>
  page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      if (localStorage.getItem('test-no-mic')) throw new Error('no microphone');
      const context = new AudioContext();
      const tone = context.createOscillator();
      const target = context.createMediaStreamDestination();
      tone.connect(target);
      tone.start();
      return target.stream;
    };
  });

test('Walkthrough 002: Blind Draw in person', async ({ browser }) => {
  test.setTimeout(300_000);
  const show = new Show('002-blind-draw', '002 Blind Draw in person');
  const party = new Party(browser);
  const hostDevice = await party.device();
  const host = hostDevice.page;
  await microphoneUntilTaken(host);
  await show.film(hostDevice, 'Host (shared screen)');
  const teams: Record<string, Page> = {};
  let room = '';
  const shown = host.locator('#revTeam');

  // Types the applause for the team on the screen and goes on.
  const judge = async (claps: Record<string, number>, order: string[]) => {
    for (const team of order) {
      await expect(shown).toHaveClass(`t${team}`, { timeout: 20_000 });
      if (!(await host.locator('#manualClaps').isVisible())) await host.locator('#btnMeasure').click();
      await host.locator('#manualClaps').fill(String(claps[team]));
      await host.locator('#btnManual').click();
      await expect(host.locator('#clapNum')).toHaveText(String(claps[team]));
      await show.look(900);
      await host.locator('#btnNextTeam').click();
    }
  };
  const drawAll = async () => {
    await Promise.all(
      Object.values(teams).map(async (page, index) => {
        await expect(page.locator('#pOverlay')).toBeHidden({ timeout: 20_000 });
        await draw(page, index);
      }),
    );
  };
  // A round takes 15 seconds: on a slow machine it can be over before the click, and the button is gone.
  const stopDrawing = async () => {
    await host
      .locator('#btnStopEarly')
      .click({ timeout: 15_000 })
      .catch(() => {});
    await expect(host.locator('#hostReveal')).toBeVisible({ timeout: 20_000 });
  };

  await show.step('FR-001', 'The host chooses 3 teams, 15 seconds, 3 rounds and 3 seconds of applause', async () => {
    room = await createRoom(host, 'hall');
    await host.locator('#teamCount [data-n="3"]').click();
    await expect(host.locator('.joinCol:visible')).toHaveCount(3);
    await host.locator('#setDur').fill('0.25');
    await host.locator('#setRounds').fill('3');
    await host.locator('#setMeasure').fill('3');
    await expect(host.locator('#btnStart')).toBeDisabled();
  });

  const watcher = await party.device();
  const spectator = watcher.page;
  await show.step(
    'FR-003 · US3',
    'One drawing device per team joins, and a spectator without host controls',
    async () => {
      for (const [team, name] of [
        ['A', 'Anna'],
        ['B', 'Ben'],
        ['C', 'Chi'],
      ]) {
        const device = await party.device(name);
        teams[team] = device.page;
        await show.film(device, `Team ${team}: ${name}`);
        await device.page.goto(`/?room=${room}&team=${team}&auto=1`);
        await expect(device.page.locator('#player')).toBeVisible({ timeout: 20_000 });
      }
      await show.film(watcher, 'Spectator');
      await spectator.goto(`/?watch=${room}`);
      await expect(spectator.locator('#hostLobby')).toBeVisible({ timeout: 20_000 });
      await expect(spectator.locator('#btnStart')).toBeHidden();
      await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
    },
  );

  await show.step('US1 · FR-002', 'The host shows the picture; the drawing devices do not have it', async () => {
    await host.locator('#btnStart').click();
    await expect(host.locator('.model svg, .model img').first()).toBeVisible();
    const name = (await host.locator('#poseName').textContent())!.trim();
    expect(name).not.toBe('');
    for (const page of Object.values(teams)) {
      await expect(page.locator('#pOverlay')).toBeHidden({ timeout: 20_000 });
      await expect(page.locator('body')).not.toContainText(name);
      await expect(page.locator('.model')).toHaveCount(0);
    }
    await drawAll();
  });

  await show.step('US1 · FR-004', 'The time runs out: every drawing is handed in and shown', async () => {
    await expect(host.locator('#hostReveal')).toBeVisible({ timeout: 30_000 });
    await expect(shown).toHaveClass('tA');
    await expect(host.locator('#revImg')).toBeVisible();
    await expect(spectator.locator('#revImg')).toBeVisible();
    await expect(spectator.locator('#btnMeasure')).toHaveCount(0);
  });

  await show.step(
    'US2 · FR-005 FR-006 FR-007',
    'Applause over the measured noise; the spectator claps too',
    async () => {
      await spectator.locator('#btnFanJoin').click();
      await expect(spectator.locator('#btnFanJoin')).toBeHidden();
      const tap = spectator.locator('#btnFanTap');
      for (const team of ['A', 'B', 'C']) {
        await expect(shown).toHaveClass(`t${team}`);
        await host.locator('#btnMeasure').click();
        await expect(host.locator('#meterMsg')).toHaveClass(/\bgo\b/, { timeout: 15_000 }); // the countdown after the noise
        if (team !== 'C') {
          await expect(tap).toBeVisible({ timeout: 15_000 });
          for (let i = 0; i < 5; i++) {
            await tap.dispatchEvent('pointerdown');
            await spectator.waitForTimeout(120);
          }
        }
        await expect(host.locator('#btnRemeasure')).toBeVisible({ timeout: 20_000 });
        await expect(host.locator('#clapNum')).toHaveText(team === 'C' ? '0' : '10');
        await host.locator('#btnNextTeam').click();
      }
    },
  );

  await show.step('FR-009 FR-011 FR-013', 'Round 1: two teams tie at the top and both win the round', async () => {
    await expect(host.locator('#hostResult')).toBeVisible();
    await expect(host.locator('#resA')).toHaveClass(/win/);
    await expect(host.locator('#resB')).toHaveClass(/win/);
    await expect(host.locator('#resC')).not.toHaveClass(/win/);
    await expect(host.locator('#tieLine')).toContainText('10');
    await expect(teams.A.locator('.pScores .me')).toContainText('10 👏');
    await expect(teams.C.locator('.pScores .me')).toContainText('0 👏');
  });

  await show.step(
    'FR-005 FR-008',
    'Round 2: no microphone, the host types the claps; team B is shown first',
    async () => {
      await host.evaluate(() => localStorage.setItem('test-no-mic', '1'));
      await host.reload();
      await host.locator('#btnNextRound').click({ timeout: 20_000 });
      await drawAll();
      await stopDrawing();
      await judge({ A: 5, B: 5, C: 90 }, ['B', 'C', 'A']);
      await expect(host.locator('#resC')).toHaveClass(/win/);
      await expect(host.locator('#hostResult .vs-col.win')).toHaveCount(1);
    },
  );

  await show.step('US2 · edge case', 'Round 3: team B draws nothing and still gets a score', async () => {
    await host.locator('#btnNextRound').click();
    await expect(teams.A.locator('#pOverlay')).toBeHidden({ timeout: 20_000 });
    await draw(teams.A);
    await draw(teams.C, 2);
    await teams.B.goto('about:blank');
    await stopDrawing();
    await expect(shown).toHaveClass('tC', { timeout: 20_000 });
    await judge({ C: 10 }, ['C']);
    await judge({ A: 12 }, ['A']);
    await expect(shown).toHaveClass('tB');
    await expect(host.locator('#revMissing')).toBeVisible();
    await judge({ B: 11 }, ['B']);
  });

  await show.step(
    'FR-010 FR-012',
    'Champion by rounds won: A has 2 rounds and 27 claps, C 1 round and 100',
    async () => {
      await expect(host.locator('#resTitle')).toContainText('🏆');
      await expect(host.locator('#resA')).toHaveClass(/win/);
      await expect(host.locator('#hostResult .vs-col.win')).toHaveCount(1);
      await expect(host.locator('#resA')).toContainText('27');
      await expect(host.locator('#resC')).toContainText('100');
      await expect(teams.A.locator('.pScores .me')).toContainText('2 ⭐ (27 👏)');
      await expect(teams.C.locator('.pScores .me')).toContainText('1 ⭐ (100 👏)');
      await show.look(2500);
    },
  );

  await show.step('US3 · FR-007', 'Spectator applause switched off: nothing to clap with', async () => {
    await host.locator('#btnNextRound').click();
    await expect(host.locator('#hostLobby')).toBeVisible();
    await teams.B.goto(`/?room=${room}&team=B&auto=1`);
    await host.locator('#setFans').uncheck();
    await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
    await host.locator('#btnStart').click();
    await expect(teams.A.locator('#pOverlay')).toBeHidden({ timeout: 20_000 });
    await stopDrawing();
    await expect(spectator.locator('#hostReveal')).toBeVisible({ timeout: 20_000 });
    await expect(spectator.locator('#clapNum')).toBeVisible();
    await expect(spectator.locator('#fanBox')).toHaveCount(0);
  });

  await show.end();
  await party.close();
});
