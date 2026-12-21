// Ideas page (feedback.html): send, vote, search, filter, moderate, reject, delete, languages.
// The ideas of all tests share one list, so every test uses its own words in the titles.
import { createHash } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { Party, shot } from './helpers';

const PASSWORD = 'test-moderator';
let words = 0;
// The same words every time for the screenshots of scripts/compare.mjs, which starts with an empty database.
const word = () => `w${process.env.COMPARE ? 'compare' : Date.now().toString(36) + process.pid}n${++words}`;
const card = (page: Page, title: string) => page.locator('#tabList .item', { hasText: title });
const detail = (page: Page) => page.locator('.modalBox');

async function openIdeas(page: Page, query = '') {
  await page.goto('/feedback.html' + query);
  await expect(page.locator('#count')).toHaveText(/\d/, { timeout: 20_000 }); // the ideas have arrived
}

// Fills in the form and sends it; the page then opens the new idea by itself.
async function send(page: Page, type: string, title: string, body = '') {
  await page.locator('[data-tab="new"]').click();
  await page.locator(`.tp-${type}`).click();
  await page.locator('#fTitle').fill(title);
  await page.locator('#fBody').fill(body);
  await page.locator('#form button[type="submit"]').click();
  await expect(detail(page).locator('h2')).toHaveText(title.trim().replace(/\s+/g, ' '), { timeout: 10_000 });
}

test(
  'ideas page: send, find, vote and open an idea',
  { tag: ['@012-FR-001', '@012-FR-004', '@012-FR-007', '@012-FR-008'] },
  async ({ browser }) => {
    const party = new Party(browser);
    const { page: anna } = await party.device('Anna');
    const { page: ben } = await party.device('Ben');
    await openIdeas(anna);
    await openIdeas(ben);
    const w = word();

    await send(anna, 'feature', `  Đàn   tuần lộc ${w}`, 'More reindeer please');
    const title = `Đàn tuần lộc ${w}`;
    await expect(anna).toHaveURL(/[?&]id=/);
    await expect(detail(anna)).toContainText('by Anna');
    await expect(detail(anna).locator('.dBody')).toHaveText('More reindeer please');
    await expect(detail(anna).locator('.steps li.now')).toContainText('Submitted');
    const link = anna.url();
    await shot(anna, 'ideas-detail');
    await anna.keyboard.press('Escape');
    await expect(detail(anna)).toHaveCount(0);
    await expect(anna).not.toHaveURL(/[?&]id=/);

    // The other device sees it without a reload and votes; the vote button does not open the idea.
    await expect(card(ben, title)).toBeVisible();
    await card(ben, title).locator('.vote').click();
    await expect(card(ben, title).locator('.vote')).toHaveAttribute('aria-pressed', 'true');
    await expect(detail(ben)).toHaveCount(0);
    await expect(card(anna, title).locator('.vote b')).toHaveText('1');
    await expect(card(anna, title).locator('.vote')).toHaveAttribute('aria-pressed', 'false');
    await ben.reload();
    await expect(card(ben, title).locator('.vote')).toHaveAttribute('aria-pressed', 'true');

    // Search ignores accents and needs every word.
    await ben.locator('#q').fill(`TUAN loc ${w}`);
    await expect(ben.locator('#tabList .item')).toHaveCount(1);
    await expect(ben.locator('#count')).toHaveText('1 idea');
    await shot(ben, 'ideas-search');
    await ben.locator('#q').fill(`${w} nothing`);
    await expect(ben.locator('#tabList .empty')).toHaveText('Nothing found. Try other words or filters.');
    await ben.locator('#q').fill(w);

    // Filters: type, mine (sent or voted), status.
    const chip = (name: string) => ben.locator('.chip', { hasText: name });
    await chip('Bug').click();
    await expect(card(ben, title)).toHaveCount(0);
    await chip('Mine').click();
    await expect(card(ben, title)).toBeVisible();
    await ben.locator('#stSel').selectOption('done');
    await expect(card(ben, title)).toHaveCount(0);
    await ben.locator('#stSel').selectOption('submitted');
    await expect(card(ben, title)).toBeVisible();

    // Taking the vote back in the detail view; it was also the reason the idea was "mine".
    await card(ben, title).focus();
    await ben.keyboard.press('Enter');
    await expect(detail(ben)).toContainText('1 vote');
    await detail(ben).locator('.vote').click();
    await expect(detail(ben)).toContainText('0 votes');
    await detail(ben).locator('.xBtn').click();
    await expect(card(ben, title)).toHaveCount(0);
    await expect(card(anna, title).locator('.vote b')).toHaveText('0');

    // The link opens the idea; an unknown id opens nothing.
    await ben.goto(link);
    await expect(detail(ben).locator('h2')).toHaveText(title, { timeout: 20_000 });
    await openIdeas(ben, '?id=unknown');
    await expect(detail(ben)).toHaveCount(0);
    await expect(ben).not.toHaveURL(/[?&]id=/);
    await party.close();
  },
);

test('ideas page: sorting by votes', { tag: ['@012-FR-004'] }, async ({ browser }) => {
  const party = new Party(browser);
  const { page: anna } = await party.device('Anna');
  const { page: ben } = await party.device('Ben');
  const w = word();
  await openIdeas(anna);
  await openIdeas(ben);
  await send(anna, 'improve', `Older ${w}`);
  await send(ben, 'general', `Newer ${w}`);
  await ben.locator('.modalBox .xBtn').click();
  await ben.locator('#q').fill(w);
  const titles = ben.locator('#tabList .item h3');
  await expect(titles).toHaveText([`Newer ${w}`, `Older ${w}`]);
  await card(ben, `Older ${w}`).locator('.vote').click();
  await ben.locator('#sortSel').selectOption('votes');
  await expect(titles).toHaveText([`Older ${w}`, `Newer ${w}`]);
  await party.close();
});

test('ideas page: form checks and similar ideas', { tag: ['@012-FR-002', '@012-FR-003'] }, async ({ browser }) => {
  const party = new Party(browser);
  const { page } = await party.device('Anna');
  const w = word();
  await openIdeas(page, '?tab=new');
  const message = page.locator('#form .msg');
  const submit = page.locator('#form button[type="submit"]');
  await expect(page.locator('#fName')).toHaveValue('Anna');
  await expect(page.locator('#typePick button').first()).toBeFocused();
  await submit.click();
  await expect(message).toHaveText('Pick what it is about first. ☝️');
  await page.locator('.tp-bug').click();
  await expect(message).toHaveText('');
  await expect(page.locator('#fTitle')).toBeFocused();
  await expect(page.locator('#fBody')).toHaveAttribute('placeholder', /What happened/);
  await page.locator('#fTitle').fill('ab');
  await submit.click();
  await expect(message).toHaveText('Please write a title (at least 3 letters).');
  await shot(page, 'ideas-form');
  await send(page, 'bug', `Crayon broken ${w}`);
  await page.keyboard.press('Escape');

  // A second idea right away has to wait; the first one is suggested instead.
  await page.locator('[data-tab="new"]').click();
  await expect(page).toHaveURL(/tab=new/);
  await expect(page.locator('#fTitle')).toHaveValue('');
  await expect(page.locator('.tp.on')).toHaveCount(0);
  await page.locator('.tp-bug').click();
  await page.locator('#fTitle').fill(`crayon ${w}`);
  await expect(page.locator('.similar .item h3').first()).toHaveText(`Crayon broken ${w}`);
  await submit.click();
  await expect(message).toHaveText('Please wait a moment before sending again.');
  await page.locator('.similar .item').first().locator('.vote').click();
  await expect(page.locator('.similar .item').first().locator('.vote b')).toHaveText('1');
  await expect(page.locator('#fTitle')).toHaveValue(`crayon ${w}`);
  await party.close();
});

test(
  'ideas page: moderator answers, rejects and deletes',
  { tag: ['@012-FR-005', '@012-FR-006', '@012-FR-007', '@012-FR-009', '@012-FR-012'] },
  async ({ browser }) => {
    const party = new Party(browser);
    const { page: mod } = await party.device('Mod');
    const { page: anna } = await party.device('Anna');
    // The real admin password is not in the sources: this page gets the hash of a test password.
    const hash = createHash('sha256').update(PASSWORD).digest('hex');
    await mod.route(/\/js\/config[^/]*\.js/, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: `${await response.text()}\n;window.ADMIN_HASH = '${hash}';` });
    });
    const w = word();
    const title = `Moderated ${w}`;
    await openIdeas(anna);
    await send(anna, 'feature', title);
    await expect(anna.locator('.modBox')).toHaveCount(0);

    await openIdeas(mod);
    await expect(mod.locator('#modBar')).toBeHidden();
    await mod.locator('.modBtn').click();
    await mod.locator('.modal input').fill('wrong');
    await mod.locator('.modal button[type="submit"]').click();
    await expect(mod.locator('.modal .msg')).toHaveText('Wrong password');
    await mod.locator('.modal input').fill(PASSWORD);
    await mod.locator('.modal button[type="submit"]').click();
    await expect(mod.locator('.modal')).toHaveCount(0);
    await expect(mod.locator('#modBar')).toBeVisible();

    // Status and reply reach the open detail view of the other device.
    const save = async (status: string, reply: string) => {
      await mod.locator('#mStatus').selectOption(status);
      await mod.locator('#mReply').fill(reply);
      await mod.locator('.modBox button').first().click();
      await expect(mod.locator('.modBox .msg')).toHaveText('Saved ✓');
    };
    await card(mod, title).click();
    await save('done', 'It is in the game now');
    await expect(detail(anna).locator('.reply p')).toHaveText('It is in the game now');
    await expect(detail(anna).locator('.steps li.now')).toContainText('Done');
    await expect(detail(anna).locator('.hist li')).toHaveCount(2);
    await shot(mod, 'ideas-moderator');
    await anna.keyboard.press('Escape');
    await expect(anna.locator('#shipped .ship', { hasText: title })).toBeVisible();
    await anna.locator('[data-tab="map"]').click();
    await expect(anna.locator('#board .st-done .item', { hasText: title })).toBeVisible();
    await shot(anna, 'ideas-roadmap');

    // Rejected ideas are behind a button on the roadmap.
    await save('rejected', '');
    await expect(anna.locator('#board .item', { hasText: title })).toHaveCount(0);
    await expect(anna.locator('#rejList')).toBeHidden();
    await anna.locator('#rejToggle').click();
    await anna.locator('#rejList .item', { hasText: title }).click();
    await expect(detail(anna).locator('.rejNote')).toBeVisible();
    await expect(detail(anna).locator('.reply')).toHaveCount(0);

    // Deleting closes the idea on every device.
    await mod.locator('.modBox .danger').click(); // the confirm dialog is accepted
    await expect(detail(mod)).toHaveCount(0);
    await expect(detail(anna)).toHaveCount(0);
    await expect(card(mod, title)).toHaveCount(0);
    await mod.locator('#modOut').click();
    await expect(mod.locator('#modBar')).toBeHidden();
    await party.close();
  },
);

test('ideas page: four languages', { tag: ['@012-FR-011'] }, async ({ browser }) => {
  const party = new Party(browser);
  const { page } = await party.device('Anna');
  await openIdeas(page, '?tab=new&type=feature');
  await page.locator('#fTitle').fill('Kept while switching');
  const texts = {
    VI: ['vi', 'Góp ý & Lộ trình'],
    DE: ['de', 'Ideen & Fahrplan'],
    FR: ['fr', 'Idées & Feuille de route'],
    EN: ['en', 'Ideas & Roadmap'],
  };
  const seen = new Set<string>();
  for (const [button, [lang, title]] of Object.entries(texts)) {
    await page.locator('.langs button', { hasText: button }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1')).toContainText(title);
    await expect(page).toHaveTitle(`Santa Picasso · ${title}`);
    await expect(page.locator('#fTitle')).toHaveValue('Kept while switching');
    await expect(page.locator('.tp-feature')).toHaveClass(/\bon\b/);
    seen.add(await page.locator('main').innerText());
    await shot(page, `ideas-form-${lang}`);
  }
  expect(seen.size).toBe(4);
  await page.locator('.langs button', { hasText: 'DE' }).click();
  await page.reload();
  await expect(page.locator('h1')).toContainText('Ideen & Fahrplan');
  await party.close();
});
