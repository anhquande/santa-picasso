// Albums of the three kinds of games, with every download. The saved games are written like src/game/album/archive.ts does.
import { test, expect, type Page } from '@playwright/test';
import { covers, appReady, downloaded, Party, shot } from './helpers';

const AT = Date.UTC(2025, 11, 24, 18, 30);

async function saveGames(page: Page, room: string) {
  await page.goto('/');
  await appReady(page);
  await page.evaluate(
    async ([code, at]) => {
      const { net } = (window as any).santa;
      const picture = (color: string, type = 'image/png') => {
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 300;
        const context = canvas.getContext('2d')!;
        context.fillStyle = color;
        context.fillRect(60, 40, 200, 150);
        return canvas.toDataURL(type);
      };
      const voice = `data:audio/webm;base64,${btoa('not really a sound')}`;
      const save = async (id: string, game: object, short: object) => {
        await net.set(code, `history/${id}`, { at, ...game });
        await net.set(code, `historyIdx/${id}`, { at, ...short });
      };

      const hall = {
        teamCount: 3,
        rounds: 2,
        scores: { A: 1, B: 0, C: 1 },
        teams: { A: { name: 'Red <b> & a very long team name that needs a smaller font' }, B: { nameIdx: 2 }, C: {} },
      };
      const rounds = {
        r1: {
          pose: 0,
          res: { winner: 'A', A: { claps: 30 }, B: { claps: 12 }, C: { claps: 3 } },
          img: { A: picture('red'), B: picture('blue', 'image/jpeg') },
        },
        r2: { pose: 9, res: { winner: 'AC', A: { claps: 7 }, C: { claps: 7 } }, img: { C: picture('green') } },
      };
      await save('hall', { ...hall, r: rounds }, { ...hall, note: 'Office "party" 🎄' });

      const names = { p1: 'Anna', p2: 'Đức <i>', p3: 'Chi & Co' };
      const ring = Object.keys(names);
      const text = (at: number, words: string) => ({ at, text: words });
      const chain = {
        s0: {
          e0: { by: 'p1', msgs: { b: text(2, 'with a <hat>'), a: text(1, 'A cat') } },
          e1: { by: 'p2', img: picture('orange') },
          e2: { by: 'p3', msgs: { a: { at: 1, voice, dur: 4.4 }, b: text(2, 'A dog') } },
        },
        s1: { e0: { msgs: { a: text(1, 'Snow') } } },
      };
      const story = { play: 'chain', ring, names, avs: { p1: '🐧' }, steps: 3, chain };
      await save('chain', { ...story, at: at - 86400e3 }, { play: 'chain', players: 3, rounds: 0, at: at - 86400e3 });

      const turns = {
        t2: { drawer: 'p2', word: 'Weihnachtsbaum', card: 3, skip: true, mode: 'voice', voice: [{ voice, dur: 7 }] },
        t1: {
          drawer: 'p1',
          word: 'cat',
          card: 2,
          pts: 2,
          dp: 1,
          winner: 'p3',
          got: { text: 'mèo', lang: 'vi' },
          img: picture('purple'),
        },
        t3: { drawer: 'p3', word: 'ski', pts: 1, cheat: true },
        t4: { drawer: 'p1', word: 'elf', pts: 1 },
      };
      const activity = { ring, names, avs: { p1: '🐧' }, host: 'p2', goal: 10, pos: { p1: 1, p3: 2 }, champ: ['p3'] };
      const short = { play: 'activity', players: 3, rounds: 4, at: at - 2 * 86400e3 };
      await save('act', { play: 'activity', ...activity, ended: true, turns, at: at - 2 * 86400e3 }, short);
    },
    [room, AT] as const,
  );
}

test('album: the pictures, texts and downloads of every kind of game', async ({ browser }) => {
  covers('009 US1 US2 FR-003 FR-004 FR-005 FR-006 FR-007 FR-008 FR-009');
  const party = new Party(browser);
  const { page } = await party.device();
  await page.clock.setFixedTime(AT); // the ZIP files contain the time
  await saveGames(page, 'ALBUM');
  await page.goto('/?album=album');
  const body = page.locator('#albBody');
  const button = (selector: string) => () => body.locator(selector).first().click();

  // The newest game first
  await expect(page.locator('#albSel option')).toHaveCount(3);
  await expect(page.locator('#albNote')).toContainText('Office "party"');
  await expect(body.locator('.albRound')).toHaveCount(2);
  await expect(body.locator('.albRound').first().locator('.albCell.win figcaption')).toContainText('Red <b>');
  await expect(body.locator('.albCell:not(.model) img')).toHaveCount(3);
  await expect(page).toHaveURL(/album=ALBUM&s=hall/);
  await shot(page, 'album-hall');
  expect(await downloaded(page, button('.albPdf'))).toBe('santa-picasso-ALBUM-2025-12-24.pdf');
  expect(await downloaded(page, button('.albZip'))).toBe('santa-picasso-ALBUM-2025-12-24.zip');
  expect(await downloaded(page, button('.albPoster.tA'))).toMatch(/^santa-picasso-ALBUM-poster-Red-b-.*\.jpg$/);
  expect(await downloaded(page, button('.albDl'))).toMatch(/^santa-picasso-ALBUM-r1-Red-b-.*\.png$/);

  await page.locator('#albSel').selectOption('chain');
  await expect(body.locator('.albStory')).toHaveCount(3);
  await expect(body.locator('.stTxt').nth(1)).toHaveText('with a <hat>');
  await expect(body.locator('.vMsg')).toHaveText('▶ 🔊 4s');
  await expect(page.locator('#albNote')).toBeHidden();
  await shot(page, 'album-telephone');
  expect(await downloaded(page, button('.albZip'))).toMatch(/\.zip$/);
  expect(await downloaded(page, button('.albDl'))).toBe('santa-picasso-ALBUM-story1-2-duc-i.png');

  await page.locator('#albSel').selectOption('act');
  await expect(body.locator('.albCell')).toHaveCount(4);
  await expect(body.locator('.albCell').first()).toContainText('mèo');
  await expect(body.locator('.avClip')).toContainText('1 · 7s');
  await shot(page, 'album-activity');
  expect(await downloaded(page, button('.albZip'))).toMatch(/\.zip$/);
  expect(await downloaded(page, button('.albDl'))).toBe('santa-picasso-ALBUM-1-cat-Anna.png');

  // The address opens the same game again; the language changes the texts
  await page.reload();
  await expect(body.locator('.actAlb')).toBeVisible();
  await page.evaluate(() => (window as any).santa.I18N.set('de'));
  await expect(body.locator('.albZip')).toContainText('Alle');

  await page.goto('/?album=EMPTY');
  await expect(page.locator('#albInfo')).toContainText('EMPTY');
  await party.close();
});
