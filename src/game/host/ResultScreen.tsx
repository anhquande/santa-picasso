// Blind Draw: who has won the round, or the game
import { useEffect, useRef, useState } from 'react';
import { useRoom } from '../../ui/room-store';
import { openAlbum } from '../album/open-album';
import { winnersOf } from '../album/saved-games';
import { useT, useTexts } from '../texts';
import { resultOf } from './applause';
import { Confetti } from './Confetti';
import { type HostGame, type HostTeams } from './game';
import { saveGame } from './host-store';
import { OtherGameButton } from './OtherGameButton';
import { backToLobby } from './start';
import { net } from '../session/connection';
import { teamName, teamsOf, topTeams, totalClaps, zeroScores } from '../rules/teams';
import { imgSrc } from '../browser';
import { archiveGame } from '../album/archive';
import { Fireworks } from '../../fireworks';

type Props = { room: string; watch: boolean; game: HostGame; teams: HostTeams };

const MEDALS = ['🥇', '🥈', '🥉', '4️⃣'];
const FIREWORKS = { round: 6000, final: 10_000 }; // ms
const CONFETTI = 40;

export function ResultScreen({ room, watch, game, teams }: Props) {
  const t = useT();
  const { round = 1, results, archive, duration = 0 } = game;
  const drawings = useRoom<Record<string, string>>(room, `drawings/${round}`);
  const letters: string[] = teamsOf(game);
  const many = letters.length > 2;
  const final = game.phase === 'final';
  const scores: Record<string, number> = { ...zeroScores(letters.length), ...game.scores };
  const total = (team: string) => totalClaps(results, team) as number;
  const points = (team: string) => (final ? scores[team] || 0 : resultOf(game, team)?.claps || 0);
  const winners: string[] = final ? topTeams(letters, points) : winnersOf(results?.[round]);

  // With the same number of won rounds the order follows the applause; the medal is the same.
  const order = [...letters].sort((a, b) => points(b) - points(a) || (final ? total(b) - total(a) : 0));
  const rankOf = (team: string) => letters.filter((other) => points(other) > points(team)).length;
  const best = Math.max(...letters.map(points));
  const top = letters.filter((team) => points(team) === best);

  useEffect(() => {
    if (final && !archive && !watch) saveToAlbum(room, game, teams);
  }, [final, archive]);

  const namesOf = (some: string[]) => some.map((team) => teamName(teams, team)).join(' & ');
  const list = order.map((team) => `${teamName(teams, team)} ${scores[team] || 0}`);
  const team = namesOf(winners);
  let title;
  if (final) title = winners.length ? t(winners.length > 1 ? 'champions' : 'champion', { team }) : t('drawAll');
  else if (winners.length) title = t(winners.length > 1 ? 'roundWinN' : 'roundWin', { r: round, team });
  else title = t('roundDraw', { r: round });

  const next = () =>
    final
      ? backToLobby(room, game)
      : saveGame({ phase: 'drawing', round: round + 1, endsAt: net.now() + duration * 1000, paused: false });
  return (
    <section id="hostResult" className={`screen${final || top.length > 1 ? ' dense' : ''}`}>
      <h1 id="resTitle">{title}</h1>
      <div className={`versus${many ? ' many' : ''}`} data-n={letters.length}>
        {(many ? order : letters).map((letter, index) => (
          <TeamResult
            key={letter}
            team={letter}
            name={teamName(teams, letter)}
            medal={many ? `${MEDALS[rankOf(letter)]} ` : ''}
            versus={!many && index === 0}
            picture={imgSrc(drawings?.[letter])}
            points={
              final
                ? t(points(letter) === 1 ? 'roundWon1' : 'roundsWon', { n: points(letter) })
                : `${points(letter)} 👏`
            }
            claps={final ? t('clapsTotal', { n: total(letter) }) : ''}
            won={winners.includes(letter)}
            final={final}
          />
        ))}
      </div>
      {top.length > 1 && (
        <div id="tieLine" className="tieLine">
          {t(final ? 'tieRounds' : 'tieClaps', { team: namesOf(top), n: best })}
        </div>
      )}
      <div id="scoreLine" className="scoreLine">
        {final ? t('finalScore', { list: list.map((line) => `${line} ⭐`).join(' · ') }) : `⭐ ${list.join(' · ')} ⭐`}
      </div>
      <div className="hostBtns">
        {!watch && (
          <button id="btnNextRound" type="button" className="big" onClick={() => void next()}>
            {final ? t('playAgain') : t('nextRound', { r: round + 1 })}
          </button>
        )}
        {final && !watch && <OtherGameButton room={room} play={game.play} />}
        {final && archive && (
          <button id="btnAlbum" type="button" className="big secondary" onClick={() => openAlbum(room, archive)}>
            {t('albumBtn')}
          </button>
        )}
      </div>
      {final && winners.length > 0 && <Confetti count={CONFETTI} />}
    </section>
  );
}

let saving = false;
async function saveToAlbum(room: string, game: HostGame, teams: HostTeams) {
  if (saving) return;
  saving = true;
  try {
    await saveGame({ archive: await archiveGame(room, game, teams) });
  } catch (error) {
    console.warn('archive', error);
  }
  saving = false;
}

type TeamProps = {
  team: string;
  name: string;
  medal: string;
  versus: boolean; // "VS" follows
  picture: string;
  points: string;
  claps: string;
  won: boolean;
  final: boolean;
};

function TeamResult({ team, name, medal, versus, picture, points, claps, won, final }: TeamProps) {
  const t = useT();
  const { congrats } = useTexts();
  const [wish] = useState(() => Math.floor(Math.random() * congrats.length));
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!won) return;
    const element = box.current!;
    Fireworks.start(element, final ? FIREWORKS.final : FIREWORKS.round);
    return () => Fireworks.stop(element);
  }, [won, final]);
  return (
    <>
      <div className={`vs-col${won ? ' win' : ''}`} id={`res${team}`} ref={box}>
        <h2 className={`t${team}`}>
          <span className="rank">{medal}</span>
          <span>{name}</span>
        </h2>
        <div className="imgWrap">
          <img src={picture || emptyPicture(t('noImg'))} alt="" />
          {won && <div className="congrats">{final ? t('congratsChamp') : congrats[wish]}</div>}
        </div>
        <div className="claps">{points}</div>
        {claps && <div className="clapSub">{claps}</div>}
      </div>
      {versus && <div className="vs-mid">VS</div>}
    </>
  );
}

const emptyPicture = (text: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><text x="200" y="160" text-anchor="middle" font-size="24">${escapeXml(text)}</text></svg>`,
  )}`;

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeXml = (text: string) => text.replace(/[&<>"]/g, (character) => ENTITIES[character]);
