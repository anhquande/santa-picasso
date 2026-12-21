// The drawing board of Blind Draw Online: tools, stickers, chat, live picture, loading the page again.
import { test, expect, type Locator, type Page } from '@playwright/test';
import { createRoom, draw, inkOf, Party, shot } from './helpers';

// Hash of the pixels of the board; equal drawings have the same
const pixels = (page: Page) =>
  page.locator('#board').evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    return data.reduce((hash, value) => (hash * 31 + value) | 0, 7);
  });

async function drag(page: Page, from: Locator, dx: number, dy: number) {
  const box = (await from.boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 });
  await page.mouse.move(x + dx, y + dy, { steps: 4 });
  await page.mouse.up();
}

test('the drawing board: tools, stickers and hints', async ({ browser }) => {
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'online');
  const [drawer, other, guide, otherGuide] = [
    (await party.device('Anna')).page,
    (await party.device('Ben')).page,
    (await party.device('Gina')).page,
    (await party.device('Gus')).page,
  ];
  await drawer.goto(`/?room=${room}&team=A&auto=1`);
  await other.goto(`/?room=${room}&team=B&auto=1`);
  await guide.goto(`/?room=${room}&team=A&role=guide&auto=1`);
  await otherGuide.goto(`/?room=${room}&team=B&role=guide&auto=1`);
  await expect(drawer.locator('#pOverlay')).toBeVisible({ timeout: 20_000 });
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();
  await expect(drawer.locator('#pOverlay')).toBeHidden({ timeout: 20_000 });

  const empty = await pixels(drawer);
  await draw(drawer);
  const line = await pixels(drawer);
  expect(line).not.toBe(empty);

  // Colour, fill, chalk, eraser: each changes the picture, undo takes it back
  await drawer.locator('.swatch[data-c="#e53935"]').click();
  await drawer.locator('#bFill').click();
  await drawer.locator('#board').click({ position: { x: 40, y: 40 } });
  const filled = await pixels(drawer);
  expect(filled).not.toBe(line);
  await drawer.locator('#brushCol .brush').nth(4).click();
  await expect(drawer.locator('#bFill')).not.toHaveClass(/\bon\b/);
  await draw(drawer, 1);
  await drawer.locator('#bEraser').click();
  await draw(drawer, 2);
  await shot(drawer, 'board-tools');
  await drawer.locator('#bUndo').click();
  await drawer.locator('#bUndo').click();
  expect(await pixels(drawer)).toBe(filled);

  // A sticker: put on the board, moved, turned, resized, glued down by a touch next to it
  const frame = drawer.locator('#stickerSel');
  await drawer.locator('.swatch[data-c="#ffc83d"]').click();
  await drawer.locator('#bSticker').click();
  await shot(drawer, 'board-stickers');
  await drawer.locator('.stk[data-k="star"]').click();
  await expect(frame).toBeVisible();
  await expect(drawer.locator('#stickerTray')).toBeHidden();
  const start = (await frame.boundingBox())!;
  await drag(drawer, frame, 80, 30);
  const moved = (await frame.boundingBox())!;
  expect(Math.round(moved.x - start.x)).toBeCloseTo(80, -1);
  await drag(drawer, frame.locator('.stkResize'), 40, 40);
  expect((await frame.boundingBox())!.width).toBeGreaterThan(moved.width + 40);
  await drag(drawer, frame.locator('.stkRot'), 60, 30);
  await expect(frame).toHaveAttribute('style', /rotate\((?!0rad)/);
  await shot(drawer, 'board-sticker');
  await drawer.locator('#board').click({ position: { x: 15, y: 15 } });
  await expect(frame).toBeHidden();
  const glued = await pixels(drawer);
  expect(glued).not.toBe(filled);

  // 👆 picks it up again; undo puts it back as it was; ✖ removes it
  const center = async () => {
    const box = (await drawer.locator('#board').boundingBox())!;
    const point = { x: moved.x + moved.width / 2 - box.x, y: moved.y + moved.height / 2 - box.y };
    await drawer.locator('#board').click({ position: point });
  };
  await drawer.locator('#bSelect').click();
  await center();
  await expect(frame).toBeVisible();
  await drag(drawer, frame, -60, 0);
  await drawer.locator('#bUndo').click();
  await expect(frame).toBeHidden();
  expect(await pixels(drawer)).toBe(glued);
  await center();
  await frame.locator('.stkDel').click();
  await expect(frame).toBeHidden();
  expect(await pixels(drawer)).toBe(filled);

  // A sticker can also be dragged out of the tray
  await drawer.locator('#bSticker').click();
  await drag(drawer, drawer.locator('.stk[data-k="tree"]'), 300, 0);
  await expect(frame).toBeVisible();
  await expect(drawer.locator('.stkGhost')).toHaveCount(0);
  await drawer.locator('#brushCol .brush').nth(1).click();
  await expect(frame).toBeHidden();
  const ink = await inkOf(drawer);

  // Loading the page again keeps the drawing
  await drawer.reload();
  await drawer.locator('#btnJoin').click();
  await expect(drawer.locator('#player')).toBeVisible({ timeout: 20_000 });
  await expect(drawer.locator('#pOverlay')).toBeHidden();
  const kept = await pixels(drawer); // the points are saved rounded, so not every pixel is the same
  expect(Math.abs((await inkOf(drawer)) / ink - 1)).toBeLessThan(0.05);
  await expect(guide.locator('#gLive')).toBeVisible();

  // Hints: a folded chat counts them
  await drawer.locator('#pChatHead').click();
  await expect(drawer.locator('#pChat')).toHaveClass(/\bmin\b/);
  await guide.locator('.qMsg').first().click();
  await guide.locator('.qMsg').nth(1).click();
  await expect(drawer.locator('#pChatBadge')).toHaveText('2');
  await drawer.locator('#pChatHead').click();
  await expect(drawer.locator('#pChatBadge')).toBeHidden();
  await expect(drawer.locator('#pChatLog .bub')).toHaveCount(2);

  // Clear needs two clicks
  await drawer.locator('#bClear').click();
  expect(await pixels(drawer)).toBe(kept);
  await drawer.locator('#bClear').click();
  expect(await pixels(drawer)).toBe(empty);

  // ⬅ has to be held
  await drawer.locator('#pBack').click();
  await expect(drawer.locator('#pBackHint')).toBeVisible();
  await expect(drawer.locator('#player')).toBeVisible();
  await party.close();
});

test('a voice hint is recorded, sent and played', async ({ browser }) => {
  const party = new Party(browser);
  const host = (await party.device()).page;
  const room = await createRoom(host, 'online');
  const drawer = (await party.device('Anna')).page;
  const guide = (await party.device('Gina')).page;
  // A tone in place of the microphone
  await guide.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const tone = context.createOscillator();
      const target = context.createMediaStreamDestination();
      tone.connect(target);
      tone.start();
      return target.stream;
    };
  });
  const others = [(await party.device('Ben')).page, (await party.device('Gus')).page];
  await drawer.goto(`/?room=${room}&team=A&auto=1`);
  await guide.goto(`/?room=${room}&team=A&role=guide&auto=1`);
  await others[0].goto(`/?room=${room}&team=B&auto=1`);
  await others[1].goto(`/?room=${room}&team=B&role=guide&auto=1`);
  await expect(host.locator('#btnStart')).toBeEnabled({ timeout: 20_000 });
  await host.locator('#btnStart').click();
  await expect(guide.locator('#gMic')).toBeEnabled({ timeout: 20_000 });

  await guide.locator('#gMic').click();
  await expect(guide.locator('#gRecTime')).toHaveText('0:01');
  await guide.locator('#gRecCancel').click();
  await expect(guide.locator('#gRecPanel')).toBeHidden();
  await expect(guide.locator('#gLog .bub')).toHaveCount(0);

  await guide.locator('#gMic').click();
  await expect(guide.locator('#gRecTime')).toHaveText('0:01');
  await guide.locator('#gRecPause').click();
  await expect(guide.locator('#gRecPanel')).toHaveClass(/paused/);
  await guide.locator('#gRecPause').click();
  await expect(guide.locator('#gRecTime')).toHaveText('0:02');
  await guide.locator('#gRecSend').click();
  await expect(guide.locator('#gLog .vMsg')).toHaveText(/▶ 🔊 [23]s/);
  await expect(guide.locator('#gMicMsg')).not.toBeEmpty();

  // Opens by itself on the board, with the time and a wave
  const message = drawer.locator('#pChatLog .vPanel');
  await expect(message).toBeVisible();
  await expect(message.locator('.vBars:not(.vDone) i')).toHaveCount(28);
  await message.locator('.vWave').click();
  await expect(message.locator('.vTime')).toHaveText(/^0:0\d$/);

  // The end of the round sends what is being recorded
  await guide.locator('#gMic').click();
  await expect(guide.locator('#gRecTime')).toHaveText('0:01');
  await host.locator('#btnStopEarly').click();
  await expect(guide.locator('#gRecPanel')).toBeHidden();
  await party.close();
});
