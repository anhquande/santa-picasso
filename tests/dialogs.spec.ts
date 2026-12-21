// The small dialogs of the game page: invitation, how to play, notices, feedback, password, PIN, closed room.
import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { appReady, createRoom, joinSolo, Party, shot } from './helpers';

test(
  'dialogs of a room: invitation, how to play, notice, block, close',
  { tag: ['@001-FR-002', '@001-FR-009', '@010-FR-006', '@010-FR-007', '@010-FR-008', '@014-FR-005', '@014-FR-007'] },
  async ({ browser }) => {
    const party = new Party(browser);
    const host = (await party.device()).page;
    const room = await createRoom(host, 'chain');
    const anna = await party.device('Anna <b>');
    await joinSolo(anna, room);
    await expect(host.locator('#chainN')).toHaveText('1');

    // Invitation: QR code, link, copy
    await host.locator('#btnInvite').click();
    await expect(host.locator('#qrModalTitle')).toBeVisible();
    await expect(host.locator('#qrModalHint')).toContainText(room);
    await expect(host.locator('#qrModalCode :is(img, svg)')).toBeVisible();
    await expect(host.locator('#qrModalLink')).toHaveAttribute('href', new RegExp(`join=${room}`));
    await shot(host, 'dialog-invitation');
    await host.locator('#qrCopy').click();
    await expect(host.locator('#qrCopied')).not.toBeEmpty();
    await host.locator('#qrModalClose').click();
    await expect(host.locator('#qrModalTitle')).toBeHidden();
    await host.locator('.watchBtn').first().click();
    await expect(host.locator('#qrModalLink')).toHaveAttribute('href', new RegExp(`watch=${room}`));
    await expect(host.locator('#qrCopy')).toBeHidden();
    await host.locator('#qrModalClose').click();

    // How to play: the player's own part, bold words are bold, the language changes while it is open
    await anna.page.locator('#wHelp').click();
    await expect(anna.page.locator('#giTitle')).toContainText('Telephone');
    await expect(anna.page.locator('#giYou li').first()).toContainText('Describe turn');
    await expect(anna.page.locator('#giYou li b').first()).toHaveText('Describe');
    await expect(anna.page.locator('#giClose')).toBeFocused();
    await shot(anna.page, 'dialog-how-to-play');
    await anna.page.evaluate(() => (window as any).I18N.set('de'));
    await expect(anna.page.locator('#giYou li b').first()).toHaveText('Beschreiben');
    await anna.page.evaluate(() => (window as any).I18N.set('en'));
    await anna.page.keyboard.press('Escape');
    await expect(anna.page.locator('#giTitle')).toBeHidden();

    // The host sends a notice; the player confirms it once
    await host.locator('#btnNotice').click();
    await host.locator('#ntQuick button').first().click();
    await expect(host.locator('#ntText')).not.toHaveValue('');
    await host.locator('#ntText').fill('Cake & <i>tea</i>');
    await shot(host, 'dialog-notice');
    await host.locator('#ntSend').click();
    await expect(host.locator('#ntText')).toBeHidden();
    await expect(anna.page.locator('#ntMsg')).toHaveText('Cake & <i>tea</i>');
    await shot(anna.page, 'notice');
    await anna.page.locator('#ntOk').click();
    await expect(anna.page.locator('#ntMsg')).toBeHidden();
    await host.locator('#btnNotice').click();
    await expect(host.locator('#ntLast')).toContainText('Cake & <i>tea</i>');
    await expect(host.locator('#ntLast')).toContainText('seen on 1');
    await host.locator('#ntClose').click();
    await anna.page.reload();
    await expect(anna.page.locator('#wait')).toBeVisible({ timeout: 20_000 });
    await expect(anna.page.locator('#ntMsg')).toBeHidden();

    // Blocked and unblocked
    await host.locator('#btnPlayers').click();
    await host.locator('.plBtn').click();
    await expect(anna.page.locator('#blkTitle')).toBeVisible();
    const blocked = await anna.page.locator('#blkMsg').textContent();
    await anna.page.locator('#blkOk').click();
    await expect(anna.page.locator('#blkTitle')).toBeHidden();
    await host.locator('.plBtn').click();
    await expect(anna.page.locator('#blkTitle')).toBeVisible();
    expect(await anna.page.locator('#blkMsg').textContent()).not.toBe(blocked);
    await anna.page.locator('#blkOk').click();
    await host.locator('#plClose').click();

    // Closing the room also closes the dialog a player has open
    await anna.page.locator('#wHelp').click();
    await host.locator('#btnCloseRoom').click();
    for (const p of [host, anna.page]) {
      await expect(p.locator('#closedHead')).toBeVisible();
      await expect(p.locator('#closedMsg')).toContainText(room);
      await expect(p.locator('#closedAlbum')).toBeHidden();
    }
    await expect(anna.page.locator('#giTitle')).toBeHidden();
    await shot(anna.page, 'dialog-closed');
    await anna.page.locator('#closedHome').click();
    await expect(anna.page.locator('#btnCreate')).toBeVisible();
    await party.close();
  },
);

test(
  'dialogs of the home page: feedback, admin password',
  { tag: ['@011-FR-011', '@013-FR-002', '@013-FR-003', '@013-FR-005', '@013-FR-006'] },
  async ({ browser }) => {
    const party = new Party(browser);
    const { page } = await party.device();
    const hash = createHash('sha256').update('test-admin').digest('hex');
    await page.route(/\/js\/config[^/]*\.js/, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: `${await response.text()}\n;window.ADMIN_HASH = '${hash}';` });
    });
    await page.goto('/');
    await appReady(page);

    await page.locator('#btnFeedback').click();
    await page.locator('#fbSend').click();
    await expect(page.locator('#fbMsg')).toHaveClass(/\bbad\b/);
    await page.locator('#fbStars button').nth(3).click();
    await expect(page.locator('#fbStars button.on')).toHaveCount(4);
    await page.locator('#fbAgain button').first().click();
    await expect(page.locator('#fbAgain button.on')).toHaveCount(1);
    await page.locator('#fbText').fill('Nice <b>game</b>');
    await shot(page, 'dialog-feedback');
    await page.locator('#fbSend').click();
    await expect(page.locator('#fbMsg')).toHaveClass(/\bok\b/);
    await expect(page.locator('#fbText')).toBeHidden({ timeout: 5000 });
    await page.locator('#btnFeedback').click();
    await expect(page.locator('#fbText')).toHaveValue('');
    await expect(page.locator('#fbStars button.on')).toHaveCount(0);
    await page.locator('#fbClose').click();

    await page.locator('#btnAdmin').click();
    await expect(page.locator('#pwIn')).toBeFocused();
    await page.locator('#pwIn').fill('wrong');
    await page.keyboard.press('Enter');
    await expect(page.locator('#pwErr')).not.toBeEmpty();
    await shot(page, 'dialog-password');
    await page.locator('#pwCancel').click();
    await expect(page.locator('#pwIn')).toBeHidden();
    await page.locator('#btnAdmin').click();
    await page.locator('#pwIn').fill('test-admin');
    await page.locator('#pwOk').click();
    await expect(page.locator('#admin')).toBeVisible();
    await expect(page.locator('#admFeedback')).toContainText('Nice <b>game</b>');
    await party.close();
  },
);

test(
  'PIN: another device needs it to open the host screen',
  { tag: ['@001-FR-006', '@001-FR-007'] },
  async ({ browser }) => {
    const party = new Party(browser);
    const host = (await party.device()).page;
    await host.goto('/');
    await appReady(host);
    await host.locator('#btnCreate').click();
    await host.locator('.gTile[data-p="hall"]').click();
    await expect(host.locator('#pinIn')).toBeFocused();
    await host.locator('#pinIn').fill('12a');
    await expect(host.locator('#pinIn')).toHaveValue('12');
    await host.locator('#pinOk').click();
    await expect(host.locator('#pinErr')).not.toBeEmpty();
    await shot(host, 'dialog-pin-set');
    await host.keyboard.press('Escape');
    await expect(host.locator('#pinIn')).toBeHidden();
    const room = await createRoom((await party.device()).page, 'hall');

    const other = (await party.device()).page;
    await other.goto(`/?host=${room}`);
    await expect(other.locator('#pinMsg b')).toHaveText(room, { timeout: 20_000 });
    await expect(other.locator('#pinIn')).toHaveAttribute('type', 'password');
    for (let i = 0; i < 5; i++) {
      await other.locator('#pinIn').fill('9999');
      await other.locator('#pinIn').press('Enter');
      await expect(other.locator('#pinErr')).not.toBeEmpty();
      await expect(other.locator('#pinIn')).toHaveValue('');
    }
    await expect(other.locator('#pinErr')).toContainText('Wait 30 seconds');
    await other.locator('#pinIn').fill('1234'); // right, but too many wrong ones before
    await other.locator('#pinOk').click();
    await expect(other.locator('#pinErr')).toContainText(/Wait (30|2\d) seconds/); // the time left: the clock is running
    await other.evaluate(() => sessionStorage.removeItem('santa-pin-fail'));
    await other.locator('#pinOk').click();
    await expect(other.locator('#hostLobby')).toBeVisible();

    const player = (await party.device('Anna')).page;
    await player.goto(`/?host=${room}`);
    await player.locator('#pinPlay').click();
    await expect(player.locator('#joinCard')).toBeVisible();
    await party.close();
  },
);
