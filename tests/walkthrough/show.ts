// Films a walkthrough: one video per device and a caption for every step. "npm run record" sets RECORD=1 and joins
// them to one MP4 per game (scripts/record.mjs). In a normal test run nothing is filmed and nobody waits.
import fs from 'node:fs';
import path from 'node:path';
import { test, type Page } from '@playwright/test';
import { type Device } from '../helpers';

export const RECORD = !!process.env.RECORD;
export const RAW = path.resolve('recordings/.raw');

type Film = { file: string; label: string; from: number; page: Page };
type Cue = { at: number; ids: string; text: string };

export class Show {
  private films: Film[] = [];
  private cues: Cue[] = [];
  private readonly dir: string;
  private readonly spec: string;

  constructor(
    name: string,
    private readonly title: string,
  ) {
    this.dir = path.join(RAW, name); // the name starts with the number of the spec
    this.spec = name.slice(0, 3);
    if (!RECORD) return;
    fs.rmSync(this.dir, { recursive: true, force: true });
    fs.mkdirSync(this.dir, { recursive: true });
  }

  // The first device is the big screen. At most four others fit next to it.
  async film({ page }: Device, label: string) {
    const big = !this.films.length;
    await page.setViewportSize(big ? { width: 1280, height: 720 } : { width: 1024, height: 576 });
    const film = { file: `${this.films.length}.webm`, label, from: 0, page };
    this.films.push(film);
    if (!RECORD) return;
    await page.screencast.start({
      path: path.join(this.dir, film.file),
      size: big ? { width: 1280, height: 720 } : { width: 640, height: 360 },
    });
    film.from = Date.now();
  }

  // One behaviour of the spec; "ids" are its user stories and requirements.
  async step(ids: string, text: string, play: () => Promise<void>) {
    this.cues.push({ at: Date.now(), ids, text });
    test.info().annotations.push({ type: 'spec', description: `${this.spec} ${ids}` });
    await test.step(`${ids}: ${text}`, play);
    await this.look();
  }

  // Time for the viewer
  async look(ms = 1800) {
    if (RECORD) await new Promise((resolve) => setTimeout(resolve, ms));
  }

  async end() {
    if (!RECORD) return;
    await this.look();
    const to = Date.now();
    await Promise.all(this.films.map(({ page }) => page.screencast.stop()));
    const films = this.films.map(({ file, label, from }) => ({ file, label, from }));
    fs.writeFileSync(
      path.join(this.dir, 'show.json'),
      JSON.stringify({ title: this.title, films, cues: this.cues, to }, null, 2),
    );
  }
}
