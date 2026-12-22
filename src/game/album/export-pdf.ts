// Blind Draw: the PDF of a game and the poster of a team
import {
  cutText,
  drawCard,
  drawModel,
  drawPicture,
  fitText,
  FONT,
  GOLD,
  INK,
  newPage,
  roundedBox,
  TEAM_COLOR,
  toBlob,
  type Box,
} from './canvas';
import { fileName } from './export-zip';
import { makePdf, safeName, type PdfPage, type SavedFile } from './files';
import { clapsOf, resultText, roundOf, teamsIn, when, winnersOf, type HallGame } from './saved-games';
import { teamName, topTeams } from '../rules/teams';
import { drawQr } from '../qr';
import { SITE, SITE_URL } from '../browser';
import { Santa } from '../../santa';
import { I18N } from '../../i18n';

type Context = CanvasRenderingContext2D;
const WIDTH = 1684;
const HEIGHT = 1191;
const MEDALS = ['', '🥇', '🥈', '🥉', '4️⃣'];
const t = (key: string, params?: Record<string, unknown>): string => I18N.t(key, params);

const numbers = (count = 0) => Array.from({ length: count }, (_, index) => index + 1);
const clapsText = (game: HallGame, round: number, team: string, gap = ' ') => {
  const { res } = roundOf(game, round);
  return `${clapsOf(res, team)} 👏${winnersOf(res).includes(team) ? `${gap}🏆` : ''}`;
};

export async function buildPdf(room: string, game: HallGame, note?: string): Promise<SavedFile> {
  const teams = teamsIn(game);
  const pages: PdfPage[] = [];
  const addPage = async (draw: (context: Context) => void | Promise<void>) => {
    const context = newPage(WIDTH, HEIGHT);
    await draw(context);
    context.textBaseline = 'alphabetic';
    context.fillStyle = 'rgba(255,255,255,.85)';
    context.textAlign = 'right';
    context.font = `600 24px ${FONT}`;
    context.fillText('🎨 ' + SITE, WIDTH - 70, HEIGHT - 16);
    const blob = await toBlob(context.canvas, 'image/jpeg', 0.85);
    pages.push({ width: WIDTH, height: HEIGHT, jpeg: new Uint8Array(await blob.arrayBuffer()) });
  };

  await addPage((context) => drawCover(context, room, game, note));
  for (const round of numbers(game.rounds)) await addPage((context) => drawRound(context, game, round));
  for (const team of teams)
    for (const round of numbers(game.rounds))
      if (roundOf(game, round).img?.[team]) await addPage((context) => drawBigPicture(context, game, round, team));
  return { blob: makePdf(pages), name: fileName(room, game, 'pdf') };
}

// Room, date, note, champion, and a table with the claps of every round
function drawCover(context: Context, room: string, game: HallGame, note?: string) {
  const { teams: names, rounds = 0 } = game;
  const teams = teamsIn(game);
  const score = (team: string) => game.scores?.[team] || 0;
  context.fillStyle = '#fff';
  context.textAlign = 'center';
  context.font = `800 96px ${FONT}`;
  context.fillText('🎅 Santa Picasso 🎨', WIDTH / 2, 140);
  context.font = `600 40px ${FONT}`;
  const date = `🔑 ${room} · ${when(game.at)}`;
  const one = I18N.lang === 'de' ? t('round') : t('round').toLowerCase();
  const subtitle = rounds === 1 ? `${date} · 1 ${one}` : t('albumOpt', { date, n: rounds });
  context.fillText(cutText(context, subtitle, WIDTH - 160), WIDTH / 2, 205);
  let y = 250;
  if (note) {
    context.font = `700 38px ${FONT}`;
    context.fillText(cutText(context, `📝 ${note}`, WIDTH - 160), WIDTH / 2, y + 20);
    y += 60;
  }
  const best: string[] = topTeams(teams, score);
  const champion = best.length
    ? t(best.length > 1 ? 'champions' : 'champion', { team: best.map((team) => teamName(names, team)).join(' & ') })
    : t('drawAll');
  context.fillText(fitText(context, champion, WIDTH - 160, 44, 28, 600), WIDTH / 2, y + 60);

  // The table: a row with the teams, one per round, two with the sums; the card is as high as its rows.
  y += 120;
  const [headHeight, sumHeight, gap] = [100, 70, 30];
  const space = HEIGHT - y - 50;
  const rowHeight = Math.max(34, Math.min(80, (space - headHeight - 2 * sumHeight - 3 * gap) / Math.max(1, rounds)));
  const boxHeight = Math.min(space, headHeight + rounds * rowHeight + 2 * sumHeight + 3 * gap);
  const top = y + (space - boxHeight) / 2;
  drawCard(context, [80, top, WIDTH - 160, boxHeight], 30);
  const ranked = [...teams].sort((a, b) => score(b) - score(a) || teams.indexOf(a) - teams.indexOf(b));
  const labelWidth = 340;
  const columnWidth = (WIDTH - 160 - 40 - labelWidth) / teams.length;
  const columnX = (index: number) => 100 + labelWidth + index * columnWidth + columnWidth / 2;
  const drawLine = (at: number) => {
    context.fillStyle = '#e4e0f5';
    context.fillRect(110, at, WIDTH - 220, 3);
  };
  context.textBaseline = 'middle';
  ranked.forEach((team, index) => {
    const rank = 1 + teams.filter((other) => score(other) > score(team)).length;
    context.fillStyle = TEAM_COLOR[team];
    context.textAlign = 'center';
    const text = fitText(context, `${MEDALS[rank]} ${teamName(names, team)}`, columnWidth - 16, 36, 16);
    context.fillText(text, columnX(index), top + headHeight / 2 + 10);
  });

  let rowY = top + headHeight + gap / 2;
  drawLine(rowY - 8);
  for (const round of numbers(rounds)) {
    context.font = `600 ${Math.round(Math.min(34, rowHeight * 0.6))}px ${FONT}`;
    context.fillStyle = INK;
    context.textAlign = 'left';
    context.fillText(cutText(context, `${t('round')} ${round}`, labelWidth - 50), 120, rowY + rowHeight / 2);
    context.textAlign = 'center';
    ranked.forEach((team, index) =>
      context.fillText(clapsText(game, round, team), columnX(index), rowY + rowHeight / 2),
    );
    rowY += rowHeight;
  }
  rowY += gap / 2;
  drawLine(rowY);
  rowY += gap / 2;
  const drawSums = (label: string, textOf: (team: string) => string, weight: number) => {
    context.fillStyle = INK;
    context.textAlign = 'left';
    context.font = `${weight} 32px ${FONT}`;
    context.fillText(label, 120, rowY + sumHeight / 2);
    context.textAlign = 'center';
    ranked.forEach((team, index) => {
      const text = textOf(team);
      if (text)
        context.fillText(
          fitText(context, text, columnWidth - 24, 32, 18, weight),
          columnX(index),
          rowY + sumHeight / 2,
        );
    });
    rowY += sumHeight;
  };
  // A team without a win gets no "0 rounds won" (Quan).
  const winsText = (won: number) => (won ? t(won === 1 ? 'roundWon1' : 'roundsWon', { n: won }) : '');
  drawSums('⭐', (team) => winsText(score(team)), 500);
  const allClaps = (team: string) =>
    Object.values(game.r || {}).reduce((sum, round) => sum + clapsOf(round?.res, team), 0);
  drawSums('👏', (team) => t('clapsTotal', { n: allClaps(team) }), 600);
}

// The model on the left, the pictures of the teams on the right
async function drawRound(context: Context, game: HallGame, round: number) {
  const { pose, res, img } = roundOf(game, round);
  const teams = teamsIn(game);
  context.fillStyle = '#fff';
  context.textAlign = 'left';
  context.font = `800 56px ${FONT}`;
  context.fillText(`${t('round')} ${round}`, 70, 90);
  context.font = `600 34px ${FONT}`;
  context.fillText(cutText(context, Santa.name(pose), WIDTH - 420), 330, 88);
  context.textAlign = 'right';
  context.font = `800 36px ${FONT}`;
  context.fillText(resultText(game, round), WIDTH - 70, 150);

  const top = 180;
  const modelWidth = 520;
  const left = 70 + modelWidth + 30;
  const width = WIDTH - left - 70;
  const height = HEIGHT - top - 50;
  drawCard(context, [70, top, modelWidth, height], 26);
  context.fillStyle = INK;
  context.textAlign = 'center';
  context.font = `800 34px ${FONT}`;
  context.fillText(t('model'), 70 + modelWidth / 2, top + 50);
  await drawModel(context, pose, [90, top + 70, modelWidth - 40, height - 100]);

  const gap = 24;
  const columns = teams.length > 2 ? 2 : teams.length;
  const rows = Math.ceil(teams.length / columns);
  const cardWidth = (width - (columns - 1) * gap) / columns;
  const cardHeight = (height - (rows - 1) * gap) / rows;
  for (const [index, team] of teams.entries()) {
    const x = left + (index % columns) * (cardWidth + gap);
    const y = top + Math.floor(index / columns) * (cardHeight + gap);
    drawCard(context, [x, y, cardWidth, cardHeight], 26, winnersOf(res).includes(team) ? 8 : 0);
    const claps = clapsText(game, round, team);
    context.font = `800 32px ${FONT}`;
    const clapsWidth = context.measureText(claps).width;
    context.fillStyle = INK;
    context.textAlign = 'right';
    context.fillText(claps, x + cardWidth - 24, y + 48);
    context.fillStyle = TEAM_COLOR[team];
    context.textAlign = 'left';
    const name = fitText(context, teamName(game.teams, team), cardWidth - 72 - clapsWidth, 32, 20);
    context.fillText(name, x + 24, y + 48);
    const box: Box = [x + 20, y + 66, cardWidth - 40, cardHeight - 86];
    if (img?.[team]) await drawPicture(context, img[team], box);
    else {
      context.fillStyle = '#999';
      context.textAlign = 'center';
      context.font = `600 30px ${FONT}`;
      context.fillText(t('noImg'), x + cardWidth / 2, box[1] + box[3] / 2);
    }
  }
}

// One picture on the whole page, with the model small in the bottom right corner (Quan)
async function drawBigPicture(context: Context, game: HallGame, round: number, team: string) {
  const { pose, res, img } = roundOf(game, round);
  const [x, y, width, height]: Box = [70, 130, WIDTH - 140, HEIGHT - 180];
  context.textAlign = 'left';
  context.fillStyle = '#fff';
  context.fillText(fitText(context, teamName(game.teams, team), WIDTH - 700, 56, 30), 70, 90);
  context.textAlign = 'right';
  context.font = `600 38px ${FONT}`;
  context.fillText(`${t('round')} ${round} · ${clapsText(game, round, team)}`, WIDTH - 70, 88);
  drawCard(context, [x, y, width, height], 30, winnersOf(res).includes(team) ? 10 : 0);
  await drawPicture(context, img![team], [x + 30, y + 30, width - 60, height - 60]);

  const small: Box = [x + width - 340 - 24, y + height - 260 - 24, 340, 260];
  const [smallX, smallY] = small;
  context.save();
  context.shadowColor = 'rgba(0,0,0,.25)';
  context.shadowBlur = 18;
  drawCard(context, small, 18);
  context.restore();
  context.strokeStyle = TEAM_COLOR[team];
  context.lineWidth = 4;
  roundedBox(context, small, 18);
  context.stroke();
  context.fillStyle = INK;
  context.textAlign = 'center';
  context.font = `700 22px ${FONT}`;
  context.fillText(t('model'), smallX + 170, smallY + 28);
  await drawModel(context, pose, [smallX + 12, smallY + 38, 316, 210]);
}

// One row per round: the model and the picture of the team
export async function buildPoster(room: string, game: HallGame, team: string): Promise<SavedFile> {
  const rounds = game.rounds || 0;
  const [width, headHeight, rowHeight, footHeight] = [1600, 170, 560, 150];
  const height = headHeight + rounds * rowHeight + 30 + footHeight;
  const context = newPage(width, height);
  const name = teamName(game.teams, team);
  context.fillStyle = '#fff';
  context.textAlign = 'center';
  context.font = `800 64px ${FONT}`;
  context.fillText(name, width / 2, 80);
  context.font = `600 32px ${FONT}`;
  const won = t('roundsWon', { n: game.scores?.[team] || 0 });
  context.fillText(`Santa Picasso · ${room} · ${when(game.at)} · ${won}`, width / 2, 132);

  for (const round of numbers(rounds)) {
    const { pose, img } = roundOf(game, round);
    const y = headHeight + (round - 1) * rowHeight;
    drawCard(context, [40, y, width - 80, rowHeight - 30], 28);
    context.fillStyle = INK;
    context.textAlign = 'left';
    context.font = `800 34px ${FONT}`;
    const model = typeof pose === 'number' || pose ? ` · ${Santa.name(pose)}` : '';
    context.fillText(`${t('round')} ${round}${model}`.slice(0, 80), 70, y + 50);
    context.textAlign = 'right';
    context.fillText(clapsText(game, round, team, '  '), width - 70, y + 50);
    await drawModel(context, pose, [70, y + 70, 700, 440]);
    const box: Box = [width - 770, y + 70, 700, 440];
    context.strokeStyle = GOLD;
    context.lineWidth = 6;
    context.strokeRect(...box);
    if (img?.[team]) await drawPicture(context, img[team], box);
    else {
      context.textAlign = 'center';
      context.font = `600 30px ${FONT}`;
      context.fillText(t('noImg'), box[0] + 350, box[1] + 220);
    }
  }

  // Address and QR code: who sees the poster knows where to play.
  const footY = height - footHeight;
  drawQr(context, `${SITE_URL}?ref=poster`, width - 180, footY + 10, 110);
  context.fillStyle = '#fff';
  context.textAlign = 'right';
  context.font = `800 40px ${FONT}`;
  context.fillText('🎨 ' + SITE, width - 200, footY + 60);
  context.font = `600 28px ${FONT}`;
  context.fillText(t('wmLine'), width - 200, footY + 102);
  return {
    blob: await toBlob(context.canvas, 'image/jpeg', 0.9),
    name: `santa-picasso-${room}-poster-${safeName(name)}.jpg`,
  };
}
