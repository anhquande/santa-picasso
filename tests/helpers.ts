// Shared helpers of the Playwright tests: one browser context = one device (own storage, own player).
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { ADMIN_HASH } from '../src/config';

export type Lang = 'vi' | 'en' | 'de' | 'fr';
export type Game = 'hall' | 'online' | 'chain' | 'activity';

// The requirements of specs/ that a test checks, for tests/spec-report.ts: covers('005 US1 FR-001', '009 FR-003')
export const covers = (...ids: string[]) =>
  test.info().annotations.push(...ids.map((description) => ({ type: 'spec', description })));

// Files the app asks for that may be missing (it handles the 404 itself).
const MAY_BE_MISSING = [/\/assets\/custom\/manifest\.json$/, /\/build-info\.json$/];

// Collects page errors, console errors and failed requests of every page in a context.
export function watchErrors(ctx: BrowserContext) {
  const errors: string[] = [];
  const hook = (p: Page) => {
    p.on('pageerror', (e) => errors.push(`pageerror ${p.url()}: ${e.message}`));
    p.on('console', (m) => {
      // "Failed to load resource" names no file; failed requests are checked below with their URL.
      // "unload": the Firebase library, when a page is left soon after it was opened.
      const known = /^Failed to load resource|^Permissions policy violation: unload/;
      if (m.type() === 'error' && !known.test(m.text())) errors.push(`console ${p.url()}: ${m.text()}`);
    });
    p.on('response', (r) => {
      if (r.status() >= 400 && !MAY_BE_MISSING.some((x) => x.test(new URL(r.url()).pathname)))
        errors.push(`HTTP ${r.status()} ${r.url()}`);
    });
  };
  ctx.pages().forEach(hook);
  ctx.on('page', hook);
  return errors;
}

// Set by scripts/compare.mjs: take screenshots and make them repeatable.
const COMPARE = !!process.env.COMPARE;
// Numbers from the name of the test: they stay the same when tests are left out or repeated.
let numbers = { test: '', seed: 0 };
function nextSeed() {
  const { title } = test.info();
  if (numbers.test !== title)
    numbers = { test: title, seed: [...title].reduce((sum, c) => sum * 31 + c.charCodeAt(0), 7) >>> 0 };
  return ++numbers.seed;
}

export async function newContext(browser: Browser, lang: Lang, name?: string) {
  const ctx = await browser.newContext(COMPARE ? { reducedMotion: 'reduce' } : {});
  // Repeatable "random" team names, pictures, words and ids; another row of numbers for every device and page load.
  if (COMPARE)
    await ctx.addInitScript((s) => {
      let n = 0;
      try {
        n = +(sessionStorage.getItem('test-loads') || 0) + 1;
        sessionStorage.setItem('test-loads', String(n));
      } catch (e) {
        /* about:blank */
      }
      const start = (s * 7919 + n * 104729) >>> 0;
      let x = start;
      // The libraries take random numbers while they load; the game starts later and gets the same ones every time.
      document.addEventListener('DOMContentLoaded', () => (x = start));
      Math.random = () => {
        x = (x + 0x6d2b79f5) >>> 0;
        let t = Math.imul(x ^ (x >>> 15), x | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }, nextSeed());
  await ctx.addInitScript(
    ([l, n]) => {
      try {
        // Only the first time: a test may switch the language and reload.
        if (!localStorage.getItem('santa-lang')) localStorage.setItem('santa-lang', l);
        if (n && !localStorage.getItem('santa-name')) {
          localStorage.setItem('santa-name', n);
          localStorage.setItem('santa-av', '🐧');
        }
      } catch (e) {
        /* about:blank has no localStorage */
      }
    },
    [lang, name || ''] as const,
  );
  return ctx;
}

// The page is shown before the database is connected.
export const appReady = (page: Page) =>
  page.waitForFunction(() => document.body.dataset.ready, null, { timeout: 20_000 });

// The real admin password is not in the sources: this page gets the hash of a test password.
export const setAdminPassword = (page: Page, password: string) =>
  page.route(/\/js\/[^/]*\.js/, async (route) => {
    const response = await route.fetch();
    const hash = createHash('sha256').update(password).digest('hex');
    await route.fulfill({ response, body: (await response.text()).replaceAll(ADMIN_HASH, hash) });
  });

// Telephone: the host only watches unless "hostPlays" is set.
export async function createRoom(page: Page, game: Game, hostPlays = game !== 'chain'): Promise<string> {
  await page.goto('/');
  await appReady(page);
  if (!hostPlays) await page.evaluate(() => localStorage.setItem('santa-host-play', '0'));
  await page.locator('#btnCreate').click();
  await page.locator(`.gTile[data-p="${game}"]`).click();
  await page.locator('#pinIn').fill('1234');
  await page.locator('#pinOk').click();
  const code = page.locator('#roomCode');
  await expect(code).toHaveText(/^[A-Z0-9]{4,6}$/, { timeout: 20_000 });
  return (await code.textContent())!.trim();
}

// Screenshot for scripts/compare.mjs; does nothing in a normal test run. Moving decoration is hidden (not masked:
// the snow covers the whole screen, a mask would hide everything), clocks and dates are masked.
const HIDE =
  '.snow, .wSnow, #wStage, #wSay, #clapRain, canvas:not(#board):not(.brush canvas) { visibility: hidden !important; }';

export async function shot(page: Page, name: string) {
  if (!COMPARE) return;
  await page.addStyleTag({ content: HIDE });
  await expect.soft(page).toHaveScreenshot(`${name}.png`, {
    animations: 'disabled',
    maxDiffPixelRatio: 0.002,
    mask: [page.locator('.timer, .pTimer, .actTimer, #albInfo')],
  });
}

export type Device = { page: Page; name: string };

// The devices of one test. Dialogs (leave the room?, no microphone) are accepted.
export class Party {
  private contexts: BrowserContext[] = [];
  private errors: string[][] = [];

  constructor(
    private browser: Browser,
    private lang: Lang = 'en',
  ) {}

  async device(name = ''): Promise<Device> {
    const ctx = await newContext(this.browser, this.lang, name);
    this.contexts.push(ctx);
    this.errors.push(watchErrors(ctx));
    const page = await ctx.newPage();
    page.on('dialog', (d) => d.accept());
    return { page, name };
  }

  async close() {
    const all = this.errors.flat();
    await Promise.all(this.contexts.map((c) => c.close()));
    expect(all).toEqual([]);
  }
}

// Joins Telephone or Activity.
export async function joinSolo(device: Device, room: string) {
  await device.page.goto(`/?join=${room}`);
  await expect(device.page.locator('#wait')).toBeVisible({ timeout: 20_000 });
}

// Activity: chooses a word of the card. While the card still flies, the button can move away between press and release.
export async function pickCard(page: Page, index: number) {
  await expect(page.locator('.cd-deal button.actPick')).toHaveCount(3, { timeout: 20_000 });
  await page.locator('.cd-deal').evaluate(async (scene) => {
    const moves = scene.getAnimations({ subtree: true }).filter((a) => a.effect?.getTiming().iterations !== Infinity);
    await Promise.all(moves.map((a) => a.finished.catch(() => {})));
  });
  await page.locator('.cd-deal button.actPick').nth(index).click();
}

// Draws a zigzag on the board, starting a little further right for every "shift".
export async function draw(page: Page, shift = 0) {
  const box = (await page.locator('#board').boundingBox())!;
  const at = (x: number, y: number) => [box.x + box.width * x, box.y + box.height * y] as const;
  const x0 = 0.25 + shift * 0.1;
  await page.mouse.move(...at(x0, 0.3));
  await page.mouse.down();
  await page.mouse.move(...at(x0 + 0.2, 0.6), { steps: 5 });
  await page.mouse.move(...at(x0 + 0.3, 0.3), { steps: 5 });
  await page.mouse.up();
}

// Number of drawn pixels on the board (0 = empty).
export const inkOf = (page: Page) =>
  page.locator('#board').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 0 && d[i] + d[i + 1] + d[i + 2] < 700) n++;
    return n;
  });

// Like shot(), for a downloaded file: scripts/compare.mjs compares its bytes. Returns the name of the file.
export async function downloaded(page: Page, click: () => Promise<void>) {
  const waiting = page.waitForEvent('download');
  await click();
  const download = await waiting;
  const name = download.suggestedFilename();
  if (COMPARE) expect.soft(fs.readFileSync(await download.path())).toMatchSnapshot(name);
  return name;
}

// A tone in place of the microphone. Call it before the page is opened.
export const fakeMicrophone = (page: Page) =>
  page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const context = new AudioContext();
      const tone = context.createOscillator();
      const target = context.createMediaStreamDestination();
      tone.connect(target);
      tone.start();
      return target.stream;
    };
  });

// ⬅ in a room: held long enough to leave.
export async function holdBack(page: Page, ms = 5300) {
  const { x, y, width, height } = (await page.locator('#btnBack').boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
}

// Playwright has no on-screen keyboard: the visual viewport gets smaller, as in Safari on an iPad. 0 closes it.
export const setKeyboard = (page: Page, height: number, top = 0) =>
  page.evaluate(
    async ([covered, offset]) => {
      const view = window.visualViewport!;
      Object.defineProperty(view, 'height', { configurable: true, get: () => window.innerHeight - covered });
      Object.defineProperty(view, 'offsetTop', { configurable: true, get: () => offset });
      view.dispatchEvent(new Event('resize'));
      // A keyboard never opens and closes within one frame.
      for (let frame = 0; frame < 2; frame++) await new Promise(requestAnimationFrame);
    },
    [height, top] as const,
  );
