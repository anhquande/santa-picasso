// The home page and the ways into a room: code, link, recent rooms, name and avatar, closed rooms.
import { test, expect, type Page } from '@playwright/test';
import { covers, appReady, createRoom, Party, shot } from './helpers';

// Writes into the database of the running page.
const write = (page: Page, room: string, values: Record<string, unknown>) =>
  page.evaluate(
    async ([code, entries]) => {
      const { net } = (window as any).santa;
      for (const [path, value] of Object.entries(entries)) await net.set(code, path, value);
    },
    [room, values] as const,
  );

test('home: profile, room code, recent rooms, likes', async ({ browser }) => {
  covers('001 US1 US2 FR-001 FR-003 FR-004 FR-008 FR-012', '014 US1 FR-002 FR-011 FR-013');
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'hall');
  const { page } = await party.device('Anna <b>');
  await page.goto('/');
  await appReady(page);

  await expect(page.locator('#meLine')).toContainText('🐧 Anna <b>');
  await page.locator('#btnMe').click();
  await expect(page.locator('#chName')).toHaveValue('Anna <b>');
  await shot(page, 'profile');
  await page.locator('.chAvB[data-av="🦊"], .chAvB:has-text("🦊")').first().click();
  await page.locator('#chName').fill('');
  await page.locator('#chJoinBtn').click();
  await expect(page.locator('.pfErr')).not.toBeEmpty();
  await page.locator('#chName').fill('Bea');
  await page.locator('#chName').press('Enter');
  await expect(page.locator('#profileModal')).toBeHidden();
  await expect(page.locator('#meLine')).toContainText('🦊 Bea');

  await page.locator('#inCode').fill('a-b');
  await expect(page.locator('#inCode')).toHaveValue('AB');
  await page.locator('#btnCodeJoin').click();
  await expect(page.locator('#codeErr')).not.toBeEmpty();
  await page.locator('#inCode').fill('ZZZZZZ');
  await page.locator('#inCode').press('Enter');
  await expect(page.locator('#codeErr')).toContainText('ZZZZZZ');
  await page.locator('#inCode').fill(room.toLowerCase());
  await page.locator('#btnCodeJoin').click();
  await expect(page.locator('.chBtn')).toHaveCount(2);
  await expect(page).toHaveURL(new RegExp(`join=${room}`));
  await shot(page, 'choose-team');

  // Changing the name on the way in, then the board
  await page.locator('.chMe').click();
  await page.locator('#chName').fill('Cleo');
  await page.locator('#chJoinBtn').click();
  await expect(page.locator('.meHello')).toContainText('🦊 Cleo');
  await page.locator('.chBtn[data-t="B"], .chBtn >> nth=1').first().click();
  await expect(page.locator('#player')).toBeVisible({ timeout: 20_000 });

  // Another device sees that the place is taken
  const other = (await party.device('Dan')).page;
  await other.goto(`/?join=${room}`);
  await expect(other.locator('.chBtn').nth(1)).toBeDisabled();
  await expect(other.locator('.chBtn').nth(0)).toBeEnabled();

  // Home again: the room is in the list and can be forgotten
  await page.goto('/');
  await expect(page.locator('#recentBox .rcGo')).toContainText(room);
  await page.locator('#recentBox .rcGo').click();
  await expect(page.locator('.meHello')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#btnCreate')).toBeVisible();
  await page.locator('#recentBox .rcDel').click();
  await expect(page.locator('#recentBox .rcGo')).toHaveCount(0);

  await page.locator('#btnCreate').click();
  const like = page.locator('.gTile[data-p="chain"] .gLike');
  await like.click();
  await expect(like).toHaveClass(/\bon\b/);
  await expect(like).toHaveText(/❤️ [1-9]/);
  await like.click();
  await expect(like).not.toHaveClass(/\bon\b/);
  await page.locator('#btnGamesBack').click();
  await expect(page.locator('#btnCreate')).toBeVisible();
  await expect(page.locator('#gamesCard')).toBeHidden();

  // The host's device offers the room again
  await host.goto('/');
  await expect(host.locator('#btnResume')).toContainText(room);
  await shot(host, 'home-resume');
  await host.locator('#btnResume').click();
  await expect(host.locator('#hostLobby')).toBeVisible();
  await party.close();
});

test('links with a team, and the form without one', async ({ browser }) => {
  covers('001 US1 FR-003 FR-004 FR-017', '003 FR-010');
  const party = new Party(browser);
  const room = await createRoom((await party.device()).page, 'online');
  const { page } = await party.device('Anna');
  await page.goto(`/?room=${room}&team=B`);
  await expect(page.locator('#welcome')).toContainText(room);
  await expect(page.locator('#autoJoin b')).toHaveText(/^\d$/);
  await page.locator('#btnJoin').click();
  await expect(page.locator('#player')).toBeVisible({ timeout: 20_000 });

  // The team is taken by the first device
  const second = (await party.device('Ben')).page;
  await second.goto(`/?room=${room}&team=B&auto=1`);
  await expect(second.locator('#teamBusy')).toBeVisible();

  await second.goto(`/?room=${room}`);
  await expect(second.locator('#inRoom')).toHaveValue(room);
  await expect(second.locator('.rolePick')).toBeVisible();
  await shot(second, 'join-form');
  await second.locator('.teamPick label').nth(3).click();
  await second.locator('#btnJoin').click();
  await expect(second.locator('#joinErr')).not.toBeEmpty();
  await second.locator('.teamPick label').nth(0).click();
  await second.locator('.rolePick label').nth(1).click();
  await second.locator('#btnJoin').click();
  await expect(second.locator('#guide')).toBeVisible({ timeout: 20_000 });

  // Changing the room from the board
  const next = await createRoom((await party.device()).page, 'hall');
  await second.locator('#guide .roomChip').click();
  await expect(second.locator('#rmNow')).toContainText(room);
  await second.locator('#rmCode').fill(room);
  await second.locator('#rmGo').click();
  await expect(second.locator('#rmErr')).not.toBeEmpty();
  await shot(second, 'room-switch');
  await second.locator('#rmCode').fill(next);
  await second.locator('#rmCode').press('Enter');
  await expect(second).toHaveURL(new RegExp(`join=${next}`));
  await expect(second.locator('.chBtn')).toHaveCount(2);
  await party.close();
});

test('waiting for the start: a name that is taken, and taking back a place', async ({ browser }) => {
  covers('004 FR-013', '010 US1 FR-005', '014 US3 FR-007 FR-008 FR-009');
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'chain');
  const anna = (await party.device('Anna')).page;
  await anna.goto(`/?join=${room}`);
  await expect(anna.locator('#wHi')).toContainText('Anna');
  await expect(anna.locator('.wP')).toHaveCount(1);
  await expect(anna.locator('#wStart')).toBeHidden();

  const second = (await party.device('Anna')).page;
  await second.goto(`/?join=${room}`);
  await expect(second.locator('.pfErr')).toContainText('Anna');
  await expect(second.locator('#chJoinBtn')).toBeVisible();
  await shot(second, 'name-taken');
  await second.locator('.rjMe').click(); // the first device still answers
  await expect(second.locator('.pfErr')).toContainText('Anna', { timeout: 10_000 });
  await second.locator('#chName').fill('Ben');
  await second.locator('#chJoinBtn').click();
  await expect(second.locator('#wHi')).toContainText('Ben');
  await expect(anna.locator('.wP')).toHaveCount(2);
  await expect(anna.locator('.wP.me')).toContainText('Anna');

  await anna.close(); // the device is gone: now the place can be taken back
  const third = (await party.device('Anna')).page;
  await third.goto(`/?join=${room}`);
  await third.locator('.rjMe').click();
  await expect(third.locator('#wHi')).toContainText('Anna', { timeout: 15_000 });
  await expect(third.locator('.wP')).toHaveCount(2);

  // Language, and the way back
  await third.locator('#wait [data-lang="de"]').click();
  await expect(third.locator('#wHi')).toContainText('Hallo');
  await third.locator('#wait [data-lang="en"]').click();
  await third.locator('#wBack').click();
  await expect(third.locator('#wait')).toBeHidden();

  // Without the host the players start by themselves
  await host.close();
  await expect(second.locator('#wStart')).toBeVisible({ timeout: 45_000 });
  await party.close();
});

const names = { p1: 'Anna', p2: 'Ben <i>', p3: 'Chi' };
const ring = Object.keys(names);
const results = [
  null,
  { winner: 'A', A: { claps: 9 }, B: { claps: 4 } },
  { winner: 'draw', A: { claps: 5 }, B: { claps: 5 } },
];
const CLOSED = {
  hall: {
    teams: { A: { name: 'Reds' }, B: { name: 'Blues' } },
    game: { phase: 'final', teamCount: 2, round: 2, totalRounds: 2, order: [0, 1], results, scores: { A: 1, B: 0 } },
  },
  activity: {
    'act/t1/res': {
      drawer: 'p1',
      word: 'cat',
      wx: { en: 'cat', de: 'Katze' },
      pts: 2,
      winner: 'p2',
      got: { text: 'Katze', lang: 'de' },
    },
    'act/t2/res': { drawer: 'p2', word: 'elf', pts: 1, skip: true, mode: 'voice' },
    game: { play: 'activity', phase: 'act', ring, names, goal: 10, pos: { p1: 1, p2: 3 }, turn: { n: 2 }, lang: 'en' },
  },
  chain: { game: { play: 'chain', phase: 'final', ring, names, steps: 3 } },
  lobby: { game: { phase: 'lobby', teamCount: 2 } },
};

test('closed rooms show their results and lead to another room', async ({ browser }) => {
  covers('001 US2 FR-010 FR-011');
  const party = new Party(browser);
  const next = await createRoom((await party.device()).page, 'hall');
  const { page } = await party.device('Anna');
  await page.goto('/');
  await appReady(page);
  const seen: Record<string, string> = {
    hall: 'Reds',
    activity: 'Ben <i>',
    chain: 'Chi',
    lobby: '',
  };
  for (const [kind, values] of Object.entries(CLOSED)) {
    const room = `CL${kind.slice(0, 3).toUpperCase()}`;
    await write(page, room, { ...values, closed: { at: 1 } });
    await page.goto(`/?join=${room}`);
    await expect(page.locator('.deadRoom.closed .drMsg')).toContainText(room);
    await expect(page.locator('.drRes .crLoad')).toHaveCount(0);
    await expect(page.locator('.drRes')).toContainText(seen[kind]);
    await expect(page.locator('.drRes .crRank li')).toHaveCount({ hall: 2, activity: 3 }[kind] ?? 0);
    await page.locator('.logoTitle').evaluate((title) => title.scrollIntoView({ block: 'center' }));
    await shot(page, `closed-${kind}`);
  }
  await page.goto('/?room=NOPE&team=A');
  await expect(page.locator('.deadRoom.gone')).toContainText('NOPE');
  await page.locator('#drCode').fill('CLHAL');
  await page.locator('#drGo').click();
  await expect(page.locator('#drErr')).toContainText('CLHAL');
  await page.locator('#drCode').fill(next);
  await page.locator('#drGo').click();
  await expect(page.locator('.chBtn')).toHaveCount(2);
  await party.close();
});
