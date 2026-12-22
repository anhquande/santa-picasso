// All pictures and voice messages of a saved game in one ZIP, with the results as text
import { modelFile } from './canvas';
import { dataUrlToBlob, safeName, Zip, type SavedFile } from './files';
import {
  clapsOf,
  roundOf,
  stepAction,
  stepAuthor,
  storyOf,
  teamsIn,
  turnResult,
  turnsOf,
  turnTitle,
  when,
  winnersOf,
  type ActivityGame,
  type AnyGame,
  type HallGame,
  type Message,
  type TelephoneGame,
} from './saved-games';
import { entMsgs } from '../rules/telephone';
import { teamName } from '../rules/teams';
import { chName } from '../rules/people';
import { imgSrc } from '../browser';
import { Santa } from '../../santa';
import { I18N } from '../../i18n';

export const fileName = (room: string, { at }: AnyGame, extension: string) =>
  `santa-picasso-${room}-${new Date(at || Date.now()).toISOString().slice(0, 10)}.${extension}`;

const isAudio = (url?: string): url is string => /^data:audio\//.test(url || '');

export async function buildZip(room: string, game: AnyGame, note?: string): Promise<SavedFile> {
  const zip = new Zip();
  const title = (...more: string[]) => [
    ['Santa Picasso', room, when(game.at), ...more].join(' · '),
    ...(note ? [`📝 ${note}`] : []),
    '',
  ];
  if (game.play === 'chain') await addTelephone(zip, game, title(I18N.t('playChain')));
  else if (game.play === 'activity') await addActivity(zip, game, title(I18N.t('playAct')));
  else await addHall(zip, game, title());
  return { blob: zip.toBlob(), name: fileName(room, game, 'zip') };
}

async function addHall(zip: Zip, game: HallGame, lines: string[]) {
  const teams = teamsIn(game);
  for (let round = 1; round <= (game.rounds || 0); round++) {
    const { pose, res, img } = roundOf(game, round);
    lines.push(`${I18N.t('round')} ${round}: ${Santa.name(pose)}`);
    const model = await modelFile(pose).catch(() => null);
    if (model) await zip.addBlob(`r${round}-0-model-${safeName(Santa.name(pose))}`, model);
    for (const team of teams) {
      const name = teamName(game.teams, team);
      lines.push(`  ${name}: ${clapsOf(res, team)} 👏${winnersOf(res).includes(team) ? ' 🏆' : ''}`);
      if (img?.[team]) await zip.addBlob(`r${round}-${team}-${safeName(name)}`, dataUrlToBlob(img[team]));
    }
    lines.push('');
  }
  lines.push(teams.map((team) => `${teamName(game.teams, team)}: ${game.scores?.[team] || 0} ⭐`).join(' · '));
  zip.addText('results.txt', lines);
}

// stories.txt says who described and who drew what.
async function addTelephone(zip: Zip, game: TelephoneGame, lines: string[]) {
  const count = game.ring.length;
  for (let index = 0; index < count; index++) {
    const story = storyOf(game, index);
    lines.push(I18N.t('stTitle', { i: index + 1, n: count, name: chName(game, game.ring[index]) }));
    for (let step = 0; step < (game.steps || count); step++) {
      const entry = story[`e${step}`];
      const name = chName(game, stepAuthor(game, story, index, step));
      const base = `story${index + 1}-${step + 1}-${safeName(name)}`;
      const say = (what: string) => lines.push(`  ${step + 1}. ${name} ${I18N.t(stepAction(step))}: ${what}`);
      const picture = imgSrc(entry?.img);
      const messages: Message[] = entMsgs(entry);
      if (picture) say(`🖼️ ${await zip.addBlob(base, dataUrlToBlob(picture))}`);
      else if (!messages.length) say(I18N.t('stNothing'));
      else {
        let voices = 0;
        for (const { voice, text } of messages)
          if (isAudio(voice)) say(`🔊 ${await zip.addBlob(`${base}-voice${++voices}`, dataUrlToBlob(voice))}`);
          else say(text || '');
      }
    }
    lines.push('');
  }
  zip.addText('stories.txt', lines);
}

async function addActivity(zip: Zip, game: ActivityGame, lines: string[]) {
  const languages: Record<string, string> = I18N.texts().langNames;
  for (const turn of turnsOf(game)) {
    const name = safeName(chName(game, turn.drawer));
    const base = `${String(turn.n).padStart(2, '0')}-${safeName(turn.word)}-${name}`;
    const picture = imgSrc(turn.img);
    if (picture) await zip.addBlob(base, dataUrlToBlob(picture));
    let voices = 0;
    for (const { voice } of turn.voice || [])
      if (isAudio(voice)) await zip.addBlob(`${base}-voice${++voices}`, dataUrlToBlob(voice));
    const result = turnResult(game, turn, (lang) => ` (${languages[lang] || lang})`);
    lines.push(`${turn.n}. ${turnTitle(game, turn)} · ${result}`);
  }
  lines.push('', game.ring.map((id) => `${chName(game, id)}: ${game.pos?.[id] || 0}/${game.goal}`).join(' · '));
  if (game.ended) lines.push(I18N.t('actEnded'));
  zip.addText('results.txt', lines);
}
