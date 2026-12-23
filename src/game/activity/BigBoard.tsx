// The board of Activity: the map, the picture or what is happening now, the guesses. It is on the big screen of the
// host (with the buttons of the referee) and on the devices of the players between the turns.
import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useRoom } from '../../ui/room-store';
import { openAlbum } from '../album/open-album';
import { type ActivityGame, type Clip } from '../album/saved-games';
import { AnswerList, type Answer } from '../AnswerList';
import { ChatLog } from '../chat/ChatLog';
import { newKey } from '../chat/messages';
import { OtherGameButton } from '../host/OtherGameButton';
import { useLeads } from '../play/play-store';
import { useT } from '../texts';
import { CardScene, PointsFront } from './Cards';
import { fullName, type ActivityLive, type Guess, type LiveTurn } from './game';
import { EmojiRain, GuessBubble } from './GuessLog';
import { Hint } from './Hint';
import { useFreshCard, useNow } from './hooks';
import { JudgeButtons, RefereeButtons } from './Referee';
import { Road } from './Road';
import { VoiceStage } from './Stage';
import { FinalRanking, TurnResult } from './TurnResult';
import { type Description } from './useDescription';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';
import { curRef } from '../rules/referee';
import { chAv, chColor } from '../rules/people';
import { avList, fmt, imgSrc } from '../browser';

export type Role = 'player' | 'host' | 'watch';
type Props = {
  room: string;
  role: Role;
  game: ActivityLive;
  turn: LiveTurn;
  guesses: Guess[];
  blocked: unknown;
  description: Description;
};

const CANVAS_MARGIN = 40; // pixels

export function BigBoard({ room, role, game, turn, guesses, blocked, description }: Props) {
  const t = useT();
  const final = game.phase === 'final';
  const { n, state, drawer = '', mode, redraw = 0, buzz, pts } = turn;
  const running = !final && state === 'draw';
  const byVoice = running && mode === 'voice';
  const isHost = role === 'host';
  const stream = useRoom<{ n: number; img: string }>(room, 'stream/act');
  const picture: string = running && !byVoice && stream?.n === n ? imgSrc(stream!.img) : '';
  const fresh = useFreshCard(turn) && !final;
  const name = fullName(game, drawer);

  let message: ReactNode = null;
  if (final) message = <FinalRanking {...{ room, game }} player={role === 'player'} />;
  else if (state === 'card')
    message = (
      <>
        <CardScene key={`${n}:${redraw}`} {...{ room, turn }} mode="wait" reserve={CANVAS_MARGIN} />
        <div className="cdCap">{t('actPicking', { name })}</div>
      </>
    );
  else if (fresh)
    message = (
      <CardScene
        key={`${n}:reveal`}
        {...{ room, turn }}
        mode="reveal"
        front={<PointsFront points={pts || 1} />}
        reserve={CANVAS_MARGIN}
      />
    );
  else if (state === 'done') message = <TurnResult game={game} turn={turn} />;
  else if (byVoice) message = <VoiceStage {...{ game, turn, description }} />;
  else if (!picture) message = <div>{t('liveEmpty')}</div>;

  const look = [(state === 'done' || final) && 'over', byVoice && !fresh && 'voice', fresh && 'fx'];
  return (
    <section id="hostAct" className="screen">
      <div className="actLayout">
        <Road game={game} blocked={blocked} sound={isHost} />
        <div className="actMid">
          <div className="actHead">
            <span id="actWho" className="actWho">
              {final ? (
                t('actFinalTitle')
              ) : (
                <>
                  <Avatar game={game} id={drawer} /> {t(mode === 'voice' ? 'actDescribing' : 'actDrawing', { name })}
                </>
              )}
            </span>
            <span id="actPts" className="actPts">
              {!final && !!pts && t('actPtsL', { n: pts })}
            </span>
            {running && <Timer turn={turn} />}
          </div>
          {running && !!turn.hint && (
            <div id="actHint" className="actHint">
              <Hint turn={turn} />
            </div>
          )}
          {running && buzz && (
            <div id="actBuzz" className="actBuzz">
              <div className="bzWho">
                <Avatar game={game} id={buzz.by} /> {t('bzAnswering', { name: fullName(game, buzz.by) })}
              </div>
              {isHost && (
                <div className="bzBtns">
                  <button type="button" className="big green" onClick={() => curRef?.buzz(true)}>
                    {t('bzOk')}
                  </button>
                  <button type="button" className="big bzNo" onClick={() => curRef?.buzz(false)}>
                    {t('bzNo')}
                  </button>
                </div>
              )}
            </div>
          )}
          <div className="actCanvas">
            {picture && <img id="actImg" src={picture} alt="" />}
            <div id="actMsg" className={['actMsg', ...look].filter(Boolean).join(' ')}>
              {message}
            </div>
            {running && <EmojiRain guesses={guesses} />}
          </div>
          {final ? (
            <FinalButtons room={room} game={game} isHost={isHost} />
          ) : (
            isHost && <RefereeButtons {...{ room, game, turn }} />
          )}
        </div>
        <aside className="chatSide actSide">
          <div className="chatHead">
            <span className="chatIco">{final ? '📋' : '💬'}</span>
            <span className="chatTitle">{t(final ? 'actAnswers' : 'actGuesses')}</span>
          </div>
          {final ? (
            <Answers room={room} game={game} me={role === 'player' ? DEVICE_ID : undefined} />
          ) : (
            <ChatLog id="actLog" last={guesses}>
              {guesses.length ? (
                guesses.map((guess) => <GuessBubble key={guess.k} game={game} guess={guess} />)
              ) : (
                <div className="chatEmpty">{t('actNoGuess')}</div>
              )}
            </ChatLog>
          )}
          {isHost && running && drawer !== DEVICE_ID && game.ring?.includes(DEVICE_ID) && (
            <GuessForm room={room} turn={turn} />
          )}
          {isHost && running && <JudgeButtons game={game} turn={turn} />}
        </aside>
      </div>
    </section>
  );
}

const Avatar = ({ game, id }: { game: ActivityLive; id: string }) => (
  <span className="stAv" style={{ background: chColor(game, id) }}>
    {chAv(game, id)}
  </span>
);

const LAST_SECONDS = 10_000; // ms

function Timer({ turn: { paused, remain, endsAt = 0 } }: { turn: LiveTurn }) {
  const left = endsAt - useNow(!paused);
  return (
    <span id="actTimer" className={`actTimer${!paused && left < LAST_SECONDS ? ' warn' : ''}`}>
      {paused ? `⏸ ${fmt(remain)}` : `⏱ ${fmt(left)}`}
    </span>
  );
}

// The host plays too and guesses on the big screen.
function GuessForm({ room, turn: { n, paused = false } }: { room: string; turn: LiveTurn }) {
  const t = useT();
  const [text, setText] = useState('');
  const send = (event: FormEvent) => {
    event.preventDefault();
    const guess = text.trim();
    if (!guess || paused) return;
    setText('');
    const at: number = net.now();
    net.set(room, `act/t${n}/g/${newKey(at)}`, { by: DEVICE_ID, text: guess, at }).catch(() => {});
  };
  return (
    <form id="actGuess" className="actGuess" autoComplete="off" onSubmit={send}>
      <input
        id="actGuessIn"
        maxLength={60}
        placeholder={t('actGuessPh')}
        disabled={paused}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <button id="actGuessGo" className="green" type="submit" disabled={paused}>
        ➤
      </button>
    </form>
  );
}

function FinalButtons({ room, game, isHost }: { room: string; game: ActivityLive; isHost: boolean }) {
  const t = useT();
  const leads = useLeads(); // the device of the host is away
  return (
    <div className="hostBtns">
      {(isHost || leads) && (
        <button id="actAgain" type="button" className="big" onClick={() => curRef?.again()}>
          {t('playAgain')}
        </button>
      )}
      {isHost && <OtherGameButton room={room} play="activity" />}
      {game.archive && (
        <button id="actAlbum" type="button" className="big secondary" onClick={() => openAlbum(room, game.archive)}>
          {t('albumBtn')}
        </button>
      )}
    </div>
  );
}

type SavedTurn = { res?: Omit<Answer, 'n' | 'img' | 'voice'>; img?: string; v?: Record<string, Clip> };

function Answers({ room, game, me }: { room: string; game: ActivityLive; me?: string }) {
  const turns = useRoom<Record<string, SavedTurn>>(room, 'act');
  const answers = useMemo(
    () =>
      Object.entries(turns || {})
        .filter(([, turn]) => turn?.res)
        .map(([key, { res, img, v }]): Answer => ({
          ...res!,
          n: Number(key.slice(1)),
          img: imgSrc(img) || undefined,
          voice: v ? avList(v) : undefined,
        }))
        .sort((a, b) => a.n - b.n),
    [turns],
  );
  return (
    <div id="actLog" className="chatLog ans">
      {turns !== undefined && <AnswerList game={game as ActivityGame} answers={answers} pictures me={me} />}
    </div>
  );
}
