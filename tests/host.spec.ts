// The screens of the host: settings in the lobby, rounds with a spectator, and a game that goes on without the host.
import { test, expect, type Page } from '@playwright/test';
import { covers, appReady, createRoom, draw, fakeMicrophone, joinSolo, Party, shot } from './helpers';

const joinTeam = async (page: Page, room: string, team: string) => {
  await page.goto(`/?room=${room}&team=${team}&auto=1`);
  await expect(page.locator('#player')).toBeVisible({ timeout: 20_000 });
};

test('Lobby of Blind Draw: team names, number of teams, players, spectator', async ({ browser }) => {
  covers('001 FR-002 FR-005 FR-013', '002 US3 FR-001', '003 FR-008 FR-009', '010 US1 FR-001 FR-008', '014 FR-009');
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'hall');
  const chip = host.locator('#pinChip');
  await chip.click();
  await expect(chip).toContainText('1234');
  await chip.click();
  await expect(chip).not.toContainText('1234');

  // Names: typed, cancelled, random
  await host.locator('#nmA').click();
  await host.locator('#nmA input').fill('Elves <b>&');
  await host.locator('#nmA input').press('Enter');
  await expect(host.locator('#nmA')).toHaveText('Elves <b>&');
  await host.locator('#nmA').click();
  await host.locator('#nmA input').fill('Nobody');
  await host.locator('#nmA input').press('Escape');
  await expect(host.locator('#nmA')).toHaveText('Elves <b>&');
  const before = await host.locator('#nmB').textContent();
  await host.locator('.dice[data-team="B"]').click();
  await expect(host.locator('#nmB')).not.toHaveText(before!);

  const spectator = (await party.device()).page;
  await spectator.goto(`/?watch=${room}`);
  await expect(spectator.locator('#hostLobby')).toBeVisible({ timeout: 20_000 });
  await expect(spectator.locator('#btnStart')).toBeHidden();
  await expect(spectator.locator('#btnInvite')).toBeHidden();
  await expect(spectator.locator('#watchBadge')).toBeVisible();
  await expect(spectator).toHaveTitle(new RegExp(`👀.*${room}`));

  await host.locator('#teamCount [data-n="3"]').click();
  await expect(spectator.locator('.joinCol:visible')).toHaveCount(3);
  await shot(host, 'lobby-hall-3');
  await shot(spectator, 'lobby-hall-spectator');
  await spectator.locator('#nmA').click();
  await expect(spectator.locator('#nmA input')).toHaveCount(0);

  // Another game: every team also gets a guide
  await host.locator('#playSel').selectOption('online');
  await host.locator('#teamCount [data-n="4"]').click();
  await expect(host.locator('#gqrD')).toBeVisible();
  await expect(host.locator('#glinkD')).toHaveAttribute('href', new RegExp(`room=${room}&team=D&role=guide`));
  await shot(host, 'lobby-online-4');
  const copy = host.locator('.copyTeam[data-team="A"]');
  const label = await copy.textContent();
  await copy.click();
  await expect(copy).not.toHaveText(label!);
  await expect(copy).toHaveText(label!, { timeout: 5000 });
  await host.locator('#btnGameInfo').click();
  await expect(host.locator('#giTitle')).toContainText('Online');
  await host.locator('#giClose').click();
  await host.locator('#teamCount [data-n="2"]').click();
  await expect(host.locator('.joinCol:visible')).toHaveCount(2);

  const anna = (await party.device('Anna')).page;
  await joinTeam(anna, room, 'A');
  const gina = (await party.device('Gina')).page;
  await gina.goto(`/?room=${room}&team=A&role=guide&auto=1`);
  await expect(host.locator('#stA')).toContainText('Anna');
  await expect(host.locator('#gstA')).toContainText('Gina');
  await expect(host.locator('#btnStart')).toBeDisabled();

  await host.locator('#btnRejoin').click();
  await expect(host.locator('.rjRow')).toHaveCount(2);
  await shot(host, 'lobby-rejoin');
  await host.locator('.rjRow').first().click();
  await expect(host.locator('#qrModalLink')).toHaveAttribute('href', /team=A&auto=1&swap=\w+/);
  await host.locator('#qrModalClose').click();
  await expect(host.locator('.rjRow').first()).toBeHidden();

  await host.locator('#btnPlayers').click();
  await expect(host.locator('.plRow')).toHaveCount(2);
  await shot(host, 'lobby-players');
  await host.locator('.plBtn').first().click();
  await expect(host.locator('.plRow.blk')).toHaveCount(1);
  await expect(host.locator('#stA')).toContainText('Blocked');
  await host.locator('.plBtn').first().click();
  await expect(host.locator('.plRow.blk')).toHaveCount(0);
  await host.locator('#plClose').click();

  await host.locator('#langSwitch [data-lang="de"]').click();
  await expect(host.locator('#btnStart')).toContainText('starten');
  await expect(host.locator('label', { has: host.locator('#setRounds') })).toContainText('Runden');
  await expect(host).toHaveTitle(new RegExp(room));
  await party.close();
});

test('Lobby of Activity: the host plays, ages, word lists', async ({ browser }) => {
  covers('005 FR-011 FR-012 FR-022', '008 US1 US2 FR-002 FR-003 FR-006 FR-008');
  const party = new Party(browser);
  const host = (await party.device('Hana')).page;
  const room = await createRoom(host, 'hall');
  await host.locator('#playSel').selectOption('activity');
  await expect(host.locator('#actMe')).toContainText('Hana');
  await expect(host.locator('#chainPlayers')).toContainText('Hana');
  await host.locator('#actMe button').click();
  await host.locator('#chName').fill('Hana 2');
  await host.locator('#chJoinBtn').click();
  await expect(host.locator('#actMe')).toContainText('Hana 2');
  await host.locator('#actHostPlay').uncheck();
  await expect(host.locator('#actMe')).toBeEmpty();
  await expect(host.locator('#chainN')).toHaveText('0');
  await host.locator('#actHostPlay').check();
  await expect(host.locator('#chainN')).toHaveText('1');

  const [anna, ben] = [await party.device('Anna'), await party.device('Ben')];
  for (const player of [anna, ben]) await joinSolo(player, room);
  await expect(host.locator('#btnStart')).toBeEnabled();
  // One kind of card is always chosen: both at first, and a tap on the chosen one does not switch it off.
  const kind = (value: string) => host.locator(`.cardSeg input[value=${value}]`);
  await expect(kind('both')).toBeChecked();
  for (const value of ['voice', 'draw']) {
    await kind(value).click();
    await kind(value).click();
    await expect(kind(value)).toBeChecked();
    await expect(host.locator('.cardSeg input:checked')).toHaveCount(1);
    await expect(host.locator('#btnStart')).toBeEnabled();
  }

  // Ages
  await host.locator('#ageBtn').click();
  await expect(host.locator('.ageOpt input:checked')).toHaveCount(6);
  await host.locator('.ageOpt input').first().uncheck();
  await expect(host.locator('.ageOpt input:checked')).toHaveCount(0);
  await host.locator('.ageOpt input').nth(1).check();
  await host.locator('.ageOpt input').nth(2).check();
  await expect(host.locator('.ageChip')).toHaveCount(2);
  await expect(host.locator('#ageStatus')).toContainText('🧒');
  await shot(host, 'lobby-activity-ages');
  await host.keyboard.press('Escape');
  await expect(host.locator('.ageOpt').first()).toBeHidden();
  await expect(host.locator('#ageBtn')).toBeFocused();

  // Word lists: ready-made, mixed, a file, an address
  const status = host.locator('#wlStatus');
  await host.locator('#wlSel').selectOption('p:cat-food');
  await expect(status).toContainText('✅', { timeout: 10_000 });
  await host.locator('#wlSel').selectOption('mix');
  await host.locator('.wlChip').nth(3).click();
  await expect(host.locator('.wlChip.on')).toHaveCount(1);
  await host.locator('.wlChip').nth(4).click();
  await expect(host.locator('.wlChip.on')).toHaveCount(2);
  await expect(status).toContainText('✅', { timeout: 10_000 });
  await shot(host, 'lobby-activity-mix');
  await host.locator('#wlSel').selectOption('url');
  await host.locator('#wlFileIn').setInputFiles({
    name: 'family.yaml',
    mimeType: 'text/yaml',
    buffer: Buffer.from('sled:\n  level: 1\n  en: Slides on snow\nstar:\n  level: 2\n  en: Shines at night\n'),
  });
  await expect(status).toContainText('family', { timeout: 10_000 });
  await host
    .locator('#wlFileIn')
    .setInputFiles({ name: 'x.yaml', mimeType: 'text/yaml', buffer: Buffer.from('nothing') });
  await expect(status).toHaveClass(/\bbad\b/);

  // The settings are still there after loading the page again.
  await host.locator('#actGoal').fill('9');
  await host.locator('#actGoal').blur();
  await host.locator('#actSay').check();
  await host.reload();
  await expect(host.locator('#actGoal')).toHaveValue('9', { timeout: 20_000 });
  await expect(host.locator('#actSay')).toBeChecked();
  await expect(kind('draw')).toBeChecked();
  await expect(host.locator('.ageChip')).toHaveCount(2);
  await expect(host.locator('#wlSel')).toHaveValue('url');
  await expect(status).toContainText('family');
  await expect(host.locator('#actMe')).toContainText('Hana 2');

  // A room from before, with both kinds switched off
  await host.evaluate(async (code) => {
    const { net } = (window as any).santa;
    const cfg = await net.get(code, 'game/cfg');
    await net.set(code, 'game/cfg', { ...cfg, draw: false, voice: false });
  }, room);
  await host.reload();
  await expect(kind('both')).toBeChecked({ timeout: 20_000 });
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });

  // Someone who is gone can be removed.
  await ben.page.close();
  await host.locator('.chP', { hasText: 'Ben' }).locator('.chRm').click({ timeout: 20_000 });
  await expect(host.locator('#chainPlayers')).not.toContainText('Ben');
  await expect(host.locator('#chainN')).toHaveText('2');
  await host.locator('#chainPlayers .chBlk').click();
  await expect(host.locator('#btnStart')).toBeDisabled();
  await party.close();
});

test('Blind Draw: three teams, two rounds, a spectator claps, once more', async ({ browser }) => {
  covers(
    '001 FR-005',
    '002 US1 US2 US3 FR-001 FR-003 FR-005 FR-006 FR-007 FR-008 FR-009',
    '009 FR-003 FR-004',
    '010 US1 FR-001',
  );
  test.setTimeout(150_000); // six measurements
  const party = new Party(browser);
  const host = (await party.device()).page;
  await fakeMicrophone(host); // a steady tone: no claps
  const room = await createRoom(host, 'hall');
  await host.locator('#teamCount [data-n="3"]').click();
  const teams: Page[] = [];
  for (const [team, name] of [
    ['A', 'Anna'],
    ['B', 'Ben'],
    ['C', 'Chi'],
  ]) {
    const { page } = await party.device(name);
    await joinTeam(page, room, team);
    teams.push(page);
  }
  const spectator = (await party.device()).page;
  await spectator.goto(`/?watch=${room}`);
  await expect(spectator.locator('#hostLobby')).toBeVisible({ timeout: 20_000 });
  await host.locator('#setRounds').fill('2');
  await host.locator('#setMeasure').fill('3');
  await host.locator('#btnStart').click();

  // Another picture, a pause, the host loads the page again
  const picture = host.locator('#poseName');
  await expect(picture).not.toBeEmpty();
  const first = await picture.textContent();
  await host.locator('#btnNewPic').click();
  await host.locator('#cfYes').click();
  await expect(picture).not.toHaveText(first!);
  await host.locator('#btnPause').click();
  await expect(host.locator('#timer')).toContainText('⏸');
  await expect(spectator.locator('#timer')).toContainText('⏸');
  await expect(host).toHaveTitle(/1\/2/);
  await shot(spectator, 'hall-spectator-drawing');
  await host.reload();
  await expect(host.locator('#timer')).toContainText('⏸', { timeout: 20_000 });
  await host.locator('#btnPause').click();
  for (const [i, page] of teams.entries()) {
    await expect(page.locator('#pOverlay')).toBeHidden();
    await draw(page, i);
  }
  await host.locator('#dC ~ .qrBtn').click();
  await expect(host.locator('#qrModalLink')).toHaveAttribute('href', /team=C&auto=1&swap=\w+/);
  await host.locator('#qrModalClose').click();
  await teams[2].close(); // hands in nothing
  await host.locator('#btnStopEarly').click();
  await expect(host.locator('#timer')).not.toContainText(':');

  // Measured with the microphone; the spectator has none and taps.
  const shown = host.locator('#revTeam');
  await expect(shown).toHaveClass('tA', { timeout: 20_000 });
  await spectator.locator('#btnFanJoin').click();
  await expect(spectator.locator('#btnFanJoin')).toBeHidden();
  await host.locator('#btnMeasure').click();
  const tap = spectator.locator('#btnFanTap');
  await expect(tap).toBeVisible({ timeout: 15_000 });
  for (let i = 0; i < 5; i++) {
    await tap.dispatchEvent('pointerdown');
    await spectator.waitForTimeout(120);
  }
  await expect(host.locator('#btnRemeasure')).toBeVisible({ timeout: 20_000 });
  await expect(host.locator('#clapNum')).toHaveText('10');
  await expect(host.locator('#btnMeasure')).toBeHidden();
  await expect(spectator.locator('#clapNum')).toHaveText('10');
  await expect(spectator.locator('#btnNextTeam')).toBeHidden();
  await shot(host, 'hall-host-reveal');
  await shot(spectator, 'hall-spectator-reveal');
  await host.locator('#btnNextTeam').click();
  await expect(shown).toHaveClass('tB');
  await expect(host.locator('#clapNum')).toHaveText('0');
  await host.locator('#btnMeasure').click();
  await host.locator('#btnNextTeam').click({ timeout: 20_000 });
  await expect(shown).toHaveClass('tC');
  await expect(host.locator('#revMissing')).toBeVisible();
  await host.locator('#btnMeasure').click();
  await host.locator('#btnNextTeam').click({ timeout: 20_000 });

  await expect(host.locator('#hostResult')).toBeVisible();
  await expect(host.locator('#resA')).toHaveClass(/win/);
  await expect(spectator.locator('#resA .claps')).toContainText('10');
  await expect(spectator.locator('#btnNextRound')).toBeHidden();
  await shot(host, 'hall-host-round');
  await host.locator('#btnNextRound').click();
  await expect(host.locator('#hostDraw .rNum')).toHaveText('2/2');
  await host.locator('#btnStopEarly').click();
  // The second round starts with another team; nobody gets a clap.
  await expect(shown).toHaveClass('tB', { timeout: 20_000 });
  for (const team of ['tB', 'tC', 'tA']) {
    await expect(shown).toHaveClass(team);
    await host.locator('#btnMeasure').click();
    await host.locator('#btnNextTeam').click({ timeout: 20_000 });
  }
  await expect(host.locator('#resTitle')).toContainText('🏆');
  await expect(host.locator('#resA')).toHaveClass(/win/);
  await expect(host.locator('#btnAlbum')).toBeVisible({ timeout: 20_000 });
  await expect(host).toHaveTitle(/Final/);
  await shot(host, 'hall-host-final');
  await host.locator('#btnAlbum').click();
  await expect(host.locator('#qrModalLink')).toHaveAttribute('href', new RegExp(`album=${room}&s=`));
  await host.locator('#qrModalClose').click();
  await host.locator('#btnNextRound').click();
  await expect(host.locator('#hostLobby')).toBeVisible();
  await expect(host.locator('.joinCol:visible')).toHaveCount(3);
  await expect(host.locator('#setRounds')).toHaveValue('4'); // loading the page again has reset it
  await party.close();
});

test('Telephone goes on without the host: a player leads and starts again', async ({ browser }) => {
  covers('004 US2 FR-005 FR-006 FR-009 FR-014', '014 FR-013');
  test.setTimeout(150_000); // three steps of 15 seconds run out
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'chain');
  await host.locator('#chDescT').fill('15');
  await host.locator('#chDescT').blur();
  await host.locator('#chDrawT').fill('15');
  await host.locator('#chDrawT').blur();
  const players = [await party.device('Anna'), await party.device('Ben'), await party.device('Chi')];
  for (const player of players) await joinSolo(player, room);
  await expect(host.locator('#btnStart')).toBeEnabled();
  await host.locator('#btnStart').click();
  await expect(host.locator('.chCard')).toHaveCount(3);
  await expect(host.locator('.chDot')).toHaveCount(3);
  await shot(host, 'telephone-host-step');
  await host.close();
  // Nobody does anything: the time of all three steps runs out.
  const first = players[0].page;
  await expect(first.locator('#hostStory')).toBeVisible({ timeout: 120_000 });
  const again = players.map(({ page }) => page.locator('#stAgain'));
  await expect
    .poll(async () => (await Promise.all(again.map((button) => button.isVisible()))).filter(Boolean).length)
    .toBe(1);
  for (const button of again) if (await button.isVisible()) await button.click();
  for (const { page } of players) await expect(page.locator('#wait')).toBeVisible({ timeout: 20_000 });

  // The host is back and leads again.
  const back = await host.context().newPage();
  await back.goto('/');
  await appReady(back);
  await back.locator('#btnResume').click();
  await expect(back.locator('#chainN')).toHaveText('3', { timeout: 20_000 });
  await expect(back.locator('#chDescT')).toHaveValue('15');
  await expect(back.locator('#btnStart')).toBeEnabled();
  await back.locator('#btnStart').click();
  await expect(first.locator('#guide')).toBeVisible({ timeout: 20_000 });
  await party.close();
});
