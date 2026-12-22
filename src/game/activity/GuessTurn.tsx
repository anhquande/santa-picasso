// Guesses what somebody draws or describes: by typing, or by saying the answer
import { useRef, useState, type ReactNode } from 'react';
import { Rich } from '../../ui/Rich';
import { useRoom } from '../../ui/room-store';
import { ChatLog } from '../chat/ChatLog';
import { Composer, type ComposerHandle, type Message } from '../chat/Composer';
import { newKey } from '../chat/messages';
import { clips } from '../ClipButton';
import { GuideScreen, type Who } from '../play/layout';
import { useT } from '../texts';
import { CardScene, PointsFront } from './Cards';
import { fullName, type ActivityLive, type Guess, type LiveTurn } from './game';
import { EmojiRain, GuessBubble } from './GuessLog';
import { Hint } from './Hint';
import { useFreshCard, useNow } from './hooks';
import { VoiceStage } from './Stage';
import { type Description } from './useDescription';
import { useAlive, useSpeaking } from './useVoiceRoom';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';
import { chAvName } from '../rules/people';
import { imgSrc, micOk } from '../browser';

const REFEREE_ANSWERS = 4000; // ms

type Props = {
  room: string;
  game: ActivityLive;
  turn: LiveTurn;
  guesses: Guess[];
  who: Who;
  description: Description;
};

export function GuessTurn({ room, game, turn, guesses, who, description }: Props) {
  const t = useT();
  const { n, drawer = '', mode, paused = false, buzz, hint, redraw = 0 } = turn;
  const stream = useRoom<{ n: number; img: string }>(room, 'stream/act');
  const picture: string = stream?.n === n ? imgSrc(stream!.img) : '';
  const name = fullName(game, drawer);
  const path = `act/t${n}`;
  const byVoice = mode === 'voice';
  const fresh = useFreshCard(turn);
  const [recording, setRecording] = useState(false);
  const composer = useRef<ComposerHandle>(null);
  const alive = useAlive();
  const speaking = useSpeaking(room, `${path}/g/r_${DEVICE_ID}`, { by: DEVICE_ID, rec: true });

  const send = async (message: Message) => {
    if (!alive.current) return false;
    const at: number = net.now();
    const content = 'voice' in message ? { voice: message.voice, dur: message.dur || null } : { text: message.text };
    await net.set(room, `${path}/g/${newKey(at)}`, { by: DEVICE_ID, ...content, at });
    return true;
  };

  let view: ReactNode;
  if (fresh)
    view = (
      <CardScene
        key={redraw}
        {...{ room, turn }}
        mode="reveal"
        front={<PointsFront points={turn.pts || 1} />}
        reserve={16}
      />
    );
  else if (byVoice) view = <VoiceStage {...{ game, turn, description }} />;
  else if (picture) view = <img className="actLiveImg" src={picture} alt="" />;
  else view = <div className="chPrompt">{t('liveEmpty')}</div>;

  const log = guesses.filter(({ by, rec }) => !(rec && by === DEVICE_ID)); // the own recording has its panel
  const answering = buzz?.by === DEVICE_ID;
  return (
    <GuideScreen
      who={who}
      role={t('actRoleGuess')}
      room={room}
      className="act"
      clock={{ running: true, paused, remain: turn.remain, endsAt: turn.endsAt }}
      status={
        <>
          {buzz ? (
            <b className={`bzSt${answering ? ' me' : ''}`}>
              🙋 {answering ? t('bzYou') : t('bzAnswering', { name: chAvName(game, buzz.by) })}
            </b>
          ) : paused ? (
            <Rich text={t('pausedP')} />
          ) : (
            t(byVoice ? 'actDescHelp' : 'actGuessHelp', { name, n: turn.pts || 0 })
          )}
          {!!hint && (
            <div className="actHint">
              <Hint turn={turn} />
            </div>
          )}
        </>
      }
      answers={
        <>
          {byVoice && (
            <button
              id="gTypeGo"
              type="button"
              className="gTypeGo"
              disabled={paused || !!buzz}
              onClick={() => composer.current!.focus()}
            >
              {t('actTypeGo')}
            </button>
          )}
          {game.say === true && (
            <SayButton room={room} turn={turn} recording={recording} onRecord={() => composer.current!.record()} />
          )}
        </>
      }
      chatTitle={t('actGuesses')}
      mayTalk={!paused}
      chat={
        <>
          <ChatLog id="gLog" last={guesses}>
            {log.length ? (
              log.map((guess) => <GuessBubble key={guess.k} game={game} guess={guess} own={guess.by === DEVICE_ID} />)
            ) : (
              <div className="chatEmpty">{t('actNoGuess')}</div>
            )}
          </ChatLog>
          <Composer
            handle={composer}
            disabled={paused}
            placeholder={t('actGuessPh')}
            onSend={send}
            onRecording={(on) => {
              setRecording(on);
              speaking(on);
            }}
          />
        </>
      }
    >
      <div className="gPane">
        <div id="gModelLbl" className="gLbl">
          {t(byVoice ? 'actDescribing' : 'actDrawing', { name })}
        </div>
        <div id="gModel" className={`gBox${recording ? ' avRecOn' : ''}`}>
          {view}
        </div>
        <EmojiRain guesses={guesses} />
      </div>
    </GuideScreen>
  );
}

type SayProps = { room: string; turn: LiveTurn; recording: boolean; onRecord: () => void };

// For children who cannot type yet. Records the answer; a device that cannot record stops the game instead, and the
// child says the answer to the room. After a wrong answer one has to wait (ACT_BZ_BAN).
function SayButton({ room, turn, recording, onRecord }: SayProps) {
  const t = useT();
  const { n, paused, buzz, bzBan, bzLast, pickAt } = turn;
  const [sentAt, setSentAt] = useState(0);
  const now = useNow(true, 500);
  const wait = Math.max(0, (bzBan?.[DEVICE_ID] || 0) - now);
  const asked = !buzz && sentAt > (bzLast || pickAt || 0) && now - sentAt < REFEREE_ANSWERS;
  const say = () => {
    clips.stop();
    if (micOk()) return onRecord();
    const at: number = net.now();
    setSentAt(at);
    net.set(room, `act/t${n}/bz/${newKey(at)}`, { by: DEVICE_ID, at }).catch(() => {});
  };
  return (
    <button
      id="gBuzz"
      type="button"
      className={`gBuzz${recording ? ' recOn' : ''}`}
      disabled={paused || wait > 0 || asked || recording}
      onClick={say}
    >
      {recording ? t('bzRecOn') : wait > 0 ? `⏳ ${t('bzWait', { n: Math.ceil(wait / 1000) })}` : t('bzBtn')}
    </button>
  );
}
