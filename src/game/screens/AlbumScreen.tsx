// Album of a room (?album=<room>&s=<game>): its saved games, with all pictures to look at and download
import { useEffect, useState } from 'react';
import { useLang } from '../../ui/useLang';
import { buildPdf, buildPoster } from '../album/export-pdf';
import { buildZip } from '../album/export-zip';
import { safeName, savePicture } from '../album/files';
import {
  clapsOf,
  loadGame,
  resultText,
  roundOf,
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
  type SavedGame,
  type TelephoneGame,
} from '../album/saved-games';
import { ExportButton } from '../ExportButton';
import { SantaPicture } from '../SantaPicture';
import { StoryLog } from '../StoryLog';
import { useT } from '../texts';
import { VoiceClips } from '../VoiceClips';
import { net } from '../session/connection';
import { teamName } from '../rules/teams';
import { chAvName, chName } from '../rules/people';
import { LANG_FLAG } from '../rules/answers';
import { navBack, navSet } from '../navigation';
import { imgSrc } from '../browser';
import { Santa } from '../../santa';
import { I18N } from '../../i18n';

type Entry = SavedGame & { id: string };
type ViewProps<Game> = { room: string; id: string; game: Game; note?: string; onError: (error: Error) => void };

function readAddress() {
  const query = new URLSearchParams(location.search);
  return { room: (query.get('album') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''), wanted: query.get('s') };
}

export function AlbumScreen() {
  const t = useT();
  const [{ room, wanted }] = useState(readAddress);
  const [list, setList] = useState<Entry[] | null>(null);
  const [id, setId] = useState('');
  const [game, setGame] = useState<AnyGame | null>(null);
  const [error, setError] = useState<string | null>(null); // '' = not found

  useEffect(() => {
    let active = true;
    net.get(room, 'historyIdx').then(
      (index: Record<string, SavedGame> | null) => {
        if (!active) return;
        const entries = Object.entries(index || {})
          .map(([key, entry]) => ({ ...entry, id: key }))
          .sort((a, b) => (b.at || 0) - (a.at || 0));
        setList(entries);
        if (entries.length) setId(entries.some((entry) => entry.id === wanted) ? wanted! : entries[0].id);
      },
      (problem: Error) => active && setError(problem.message),
    );
    return () => {
      active = false;
    };
  }, [room, wanted]);

  useEffect(() => {
    if (!id) return;
    let active = true;
    navSet('album', `?album=${room}&s=${id}`);
    setGame(null);
    setError(null);
    loadGame(room, id).then(
      (saved) => {
        if (!active) return;
        if (!saved) return setError('');
        setGame(saved);
      },
      (problem: Error) => active && setError(problem.message),
    );
    return () => {
      active = false;
    };
  }, [room, id]);

  const note = list?.find((entry) => entry.id === id)?.note;
  const props = { room, id, note, onError: (problem: Error) => setError(problem.message) };
  const optionText = ({ play, at, players, rounds, note: text }: Entry) => {
    const date = when(at);
    const label = play
      ? t(play === 'chain' ? 'albumOptChain' : 'albumOptAct', { date, n: players || 0 })
      : t('albumOpt', { date, n: rounds || 0 });
    return label + (text ? ` · ${text.slice(0, 40)}` : '');
  };

  return (
    <section id="album" className="screen">
      <div className="adminWrap">
        <div className="adminBar">
          <h1>{t('albumTitle')}</h1>
          <div className="adminActions">
            {!!list?.length && (
              <select id="albSel" value={id} onChange={(event) => setId(event.target.value)}>
                {list.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {optionText(entry)}
                  </option>
                ))}
              </select>
            )}
            <button id="albBack" type="button" className="ghost" onClick={() => navBack()}>
              {t('back')}
            </button>
          </div>
        </div>
        <div id="albInfo" className="admSummary">
          {list && !list.length ? t('albumEmpty', { room }) : game ? infoText(room, game) : error === null && '…'}
        </div>
        {note && (
          <div id="albNote" className="albNote">
            📝 {note}
          </div>
        )}
        <p id="albErr" className="err">
          {error !== null && t('albumErr') + (error && ` (${error})`)}
        </p>
        <div id="albBody" className="albList">
          {game &&
            (game.play === 'chain' ? (
              <TelephoneAlbum key={id} {...props} game={game} />
            ) : game.play === 'activity' ? (
              <ActivityAlbum key={id} {...props} game={game} />
            ) : (
              <HallAlbum key={id} {...props} game={game} />
            ))}
        </div>
      </div>
    </section>
  );
}

function infoText(room: string, game: AnyGame): string {
  const date = when(game.at);
  if (game.play === 'chain') return I18N.t('albChainInfo', { room, date, n: game.ring.length });
  if (game.play === 'activity') {
    const { ring, pos = {}, champ = [], goal, ended } = game;
    const ranking = [...ring]
      .sort((a, b) => (pos[b] || 0) - (pos[a] || 0))
      .map((id) => `${champ.includes(id) ? '🏆 ' : ''}${chAvName(game, id)} ${pos[id] || 0}/${goal}`);
    const info: string = I18N.t('albActInfo', { room, date, n: ring.length });
    return [info, ...ranking, ...(ended ? [I18N.t('actEnded')] : [])].join(' · ');
  }
  const scores = teamsIn(game).map((team) => `${teamName(game.teams, team)} ${game.scores?.[team] || 0} ⭐`);
  return I18N.t('albumInfo', { room, date, list: scores.join(' · ') });
}

function ZipButton({ room, id, game, note, onError }: ViewProps<AnyGame>) {
  const t = useT();
  return (
    <ExportButton
      className="albZip"
      cacheKey={`${room}/${id}/zip/${useLang()}`}
      label={t('downloadAll')}
      make={() => buildZip(room, game, note)}
      onError={onError}
    />
  );
}

function DownloadButton({ picture, name }: { picture: string; name: string }) {
  const t = useT();
  return (
    <button type="button" className="small albDl" onClick={() => savePicture(picture, `santa-picasso-${name}`)}>
      {t('download')}
    </button>
  );
}

function HallAlbum(props: ViewProps<HallGame>) {
  const { room, id, game, note, onError } = props;
  const t = useT();
  const lang = useLang();
  const teams = teamsIn(game);
  return (
    <>
      <div className="albPosters">
        <ExportButton
          className="albPdf"
          cacheKey={`${room}/${id}/pdf/${lang}`}
          label={t('downloadPdf')}
          make={() => buildPdf(room, game, note)}
          onError={onError}
        />
        <ZipButton {...props} />
        {teams.map((letter) => {
          const team = teamName(game.teams, letter);
          return (
            <ExportButton
              key={letter}
              className={`albPoster t${letter}`}
              cacheKey={`${room}/${id}/poster${letter}/${lang}`}
              label={t('posterBtn', { team })}
              readyLabel={t('posterReady', { team })}
              make={() => buildPoster(room, game, letter)}
              onError={onError}
            />
          );
        })}
      </div>
      {Array.from({ length: game.rounds || 0 }, (_, index) => {
        const round = index + 1;
        const { pose, res, img } = roundOf(game, round);
        return (
          <section key={round} className="albRound">
            <h2>
              {t('round')} {round}
              <span className="albPose">{Santa.name(pose)}</span>
              <span className="albRes">{resultText(game, round)}</span>
            </h2>
            <div className="albGrid">
              <figure className="albCell model">
                <figcaption>{t('model')}</figcaption>
                {pose == null ? <div className="albModel" /> : <SantaPicture id={pose} className="albModel" />}
              </figure>
              {teams.map((team) => {
                const picture = img?.[team];
                const won = winnersOf(res).includes(team);
                const name = teamName(game.teams, team);
                return (
                  <figure key={team} className={`albCell${won ? ' win' : ''}`}>
                    <figcaption className={`t${team}`}>{name}</figcaption>
                    {picture ? <img src={picture} alt="" /> : <div className="albNo">{t('noImg')}</div>}
                    <div className="albMeta">
                      <span>
                        {clapsOf(res, team)} 👏{won && ' 🏆'}
                      </span>
                      {picture && <DownloadButton picture={picture} name={`${room}-r${round}-${safeName(name)}`} />}
                    </div>
                  </figure>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}

function TelephoneAlbum(props: ViewProps<TelephoneGame>) {
  const { room, game } = props;
  const t = useT();
  return (
    <>
      <div className="albPosters">
        <ZipButton {...props} />
      </div>
      {game.ring.map((owner, index) => (
        <section key={owner} className="albRound albStory">
          <h2>{t('stTitle', { i: index + 1, n: game.ring.length, name: chName(game, owner) })}</h2>
          <div className="stLog albStLog">
            <StoryLog
              game={game}
              story={storyOf(game, index)}
              index={index}
              underPicture={(picture, step, author) => (
                <DownloadButton picture={picture} name={`${room}-story${index + 1}-${step + 1}-${safeName(author)}`} />
              )}
            />
          </div>
        </section>
      ))}
    </>
  );
}

function ActivityAlbum(props: ViewProps<ActivityGame>) {
  const { room, game } = props;
  const t = useT();
  return (
    <>
      <div className="albPosters">
        <ZipButton {...props} />
      </div>
      <div className="albGrid actAlb">
        {turnsOf(game).map((turn) => {
          const picture = imgSrc(turn.img);
          const name = `${room}-${turn.n}-${safeName(turn.word)}-${safeName(chName(game, turn.drawer))}`;
          return (
            <figure key={turn.n} className={`albCell${turn.winner ? ' win' : ''}`}>
              <figcaption>{turnTitle(game, turn)}</figcaption>
              {picture ? (
                <img src={picture} alt="" />
              ) : turn.mode === 'voice' ? (
                <div className="albNo albVoice">
                  <span>🎤</span>
                  <VoiceClips prefix={`h${turn.n}`} clips={turn.voice} />
                </div>
              ) : (
                <div className="albNo">{t('noImg')}</div>
              )}
              <div className="albMeta">
                <span>{turnResult(game, turn, (lang) => ` ${LANG_FLAG[lang] || ''}`)}</span>
                {picture && <DownloadButton picture={picture} name={name} />}
              </div>
            </figure>
          );
        })}
      </div>
    </>
  );
}
