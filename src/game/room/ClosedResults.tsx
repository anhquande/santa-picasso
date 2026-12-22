import { useEffect, useState } from 'react';
import { clapsOf, winnersOf, type Result } from '../album/saved-games';
import { AnswerList } from '../AnswerList';
import { useT } from '../texts';
import { readClosedResults, type ClosedResults as Results } from './closed-results';
import { teamName, topTeams } from '../rules/teams';
import { chAvName } from '../rules/people';
import { Santa } from '../../santa';

type TeamResults = Extract<Results, { kind: 'teams' }>;
type ActivityResults = Extract<Results, { kind: 'activity' }>;

export function ClosedResults({ room }: { room: string }) {
  const t = useT();
  const [results, setResults] = useState<Results | null | undefined>();
  useEffect(() => {
    let active = true;
    readClosedResults(room).then(
      (loaded) => active && setResults(loaded),
      () => active && setResults(null),
    );
    return () => {
      active = false;
    };
  }, [room]);

  if (results === null) return <section className="drRes" />;
  if (!results || results.kind === 'none')
    return (
      <section className="drRes">
        <p className={results ? 'crNone' : 'crLoad'}>{t(results ? 'crNone' : 'crLoad')}</p>
      </section>
    );
  return (
    <section className="drRes">
      <h4>{t(results.done ? 'crHead' : 'crHeadMid')}</h4>
      {!results.done && <p className="crMid">{t('crMid')}</p>}
      {results.kind === 'teams' ? (
        <Teams {...results} />
      ) : results.kind === 'activity' ? (
        <Activity {...results} />
      ) : (
        <>
          <div className="crGame">{t('playChain')}</div>
          <h5>{t('crPlayers')}</h5>
          <ul className="crPl">
            {results.game.ring.map((id) => (
              <li key={id}>{chAvName(results.game, id)}</li>
            ))}
          </ul>
          <p className="crMid">{t('crStories', { n: results.game.ring.length })}</p>
        </>
      )}
      <p className="crRO">{t('crRO')}</p>
    </section>
  );
}

function Winner({ names, text }: { names: string[]; text: 'crWin' | 'crWinTeam' | 'crLead' }) {
  const t = useT();
  if (!names.length) return <div className="crWin none">{t('crNoWin')}</div>;
  return <div className="crWin">{t(text, { who: names.join(' & ') })}</div>;
}

type Rank = { id: string; points: number; name: string; className?: string; text: string; note?: string };

// Best first; the same points give the same place.
function Ranking({ ranks }: { ranks: Rank[] }) {
  return (
    <ol className="crRank">
      {ranks.map(({ id, points, name, className = '', text, note }) => {
        const place = ranks.findIndex((rank) => rank.points === points);
        return (
          <li key={id} className={place ? '' : 'top'}>
            <span className="crMd">{['🥇', '🥈', '🥉'][place] || `${place + 1}.`}</span>
            <span className={`crNm ${className}`}>{name}</span>
            <span className="crSc">
              {text}
              {note && <small>{note}</small>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function Teams({ done, online, letters, teams, scores, rounds }: TeamResults) {
  const t = useT();
  const won = (letter: string) => scores[letter] || 0;
  const claps = (letter: string) => rounds.reduce((sum, { result }) => sum + clapsOf(result, letter), 0);
  const nameOf = (letter: string): string => teamName(teams, letter);
  const best: string[] = topTeams(letters, won);
  const cell = (result: Result, letter: string) => {
    const winner = winnersOf(result).includes(letter);
    return (
      <td key={letter} className={winner ? 'win' : ''}>
        {clapsOf(result, letter)} 👏{winner && ' 🏆'}
      </td>
    );
  };
  return (
    <>
      <div className="crGame">{t(online ? 'playOnline' : 'playHall')}</div>
      <Winner names={best.map(nameOf)} text={done ? 'crWinTeam' : 'crLead'} />
      <h5>{t('crRank')}</h5>
      <Ranking
        ranks={[...letters]
          .sort((a, b) => won(b) - won(a) || claps(b) - claps(a))
          .map((letter) => ({
            id: letter,
            points: won(letter),
            name: nameOf(letter),
            className: `c${letter}`,
            text: t('crWonN', { n: won(letter) }),
            note: `${claps(letter)} 👏`,
          }))}
      />
      {rounds.length > 0 && (
        <>
          <h5>{t('crRounds')}</h5>
          <div className="crTblW">
            <table className="crTbl">
              <thead>
                <tr>
                  <th>{t('crRoundCol')}</th>
                  {letters.map((letter) => (
                    <th key={letter} className={`c${letter}`}>
                      {nameOf(letter)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rounds.map(({ number, pose, result }) => (
                  <tr key={number}>
                    <td>
                      {number}
                      {result.winner === 'draw' && ` · 🤝 ${t('crDraw')}`}
                      {pose != null && <small>{Santa.name(pose)}</small>}
                    </td>
                    {letters.map((letter) => cell(result, letter))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function Activity({ done, game, answers }: ActivityResults) {
  const t = useT();
  const steps = (id: string) => game.pos?.[id] || 0;
  const best: string[] = done ? game.champ || [] : topTeams(game.ring, steps);
  return (
    <>
      <div className="crGame">
        {t('playAct')}
        {!!game.ended && ` · ${t('actEnded')}`}
      </div>
      <Winner names={best.map((id) => chAvName(game, id))} text={done ? 'crWin' : 'crLead'} />
      <h5>{t('crRank')}</h5>
      <Ranking
        ranks={[...game.ring]
          .sort((a, b) => steps(b) - steps(a))
          .map((id) => ({
            id,
            points: steps(id),
            name: chAvName(game, id),
            text: t('crPos', { n: steps(id), goal: game.goal || '?' }),
          }))}
      />
      {answers.length > 0 && (
        <>
          <h5>{t('crTurns')}</h5>
          <div className="crTurns">
            <AnswerList game={game} answers={answers.map((answer) => ({ ...answer, voice: undefined }))} />
          </div>
        </>
      )}
    </>
  );
}
