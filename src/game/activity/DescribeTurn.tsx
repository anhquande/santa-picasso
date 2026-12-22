// Describes the word aloud. The others hear it live; the recordings can be played again.
import { Fragment, useEffect, useRef, useState } from 'react';
import { Rich } from '../../ui/Rich';
import { ChatLog } from '../chat/ChatLog';
import { Composer, type Message } from '../chat/Composer';
import { newKey } from '../chat/messages';
import { type LiveTarget } from '../chat/recorder';
import { clips } from '../ClipButton';
import { GuideScreen } from '../play/layout';
import { useT, useTexts } from '../texts';
import { topicOf, wordFor } from './game';
import { GuessBubble } from './GuessLog';
import { type TurnViewProps } from './MyTurn';
import { Equalizer, RecordingButton } from './Stage';
import { type Description } from './useDescription';
import { useAlive, useSpeaking } from './useVoiceRoom';
import { net } from '../session/connection';
import { micOk } from '../browser';

const JUST_NOW = 8000; // ms

export function DescribeTurn(props: TurnViewProps & { description: Description }) {
  const { room, game, turn, guesses, who, embedded, word, question, onJudge, description } = props;
  const { recordings } = description;
  const t = useT();
  const [recording, setRecording] = useState(false);
  const path = `act/t${turn.n}`;
  const alive = useAlive();
  const speaking = useSpeaking(room, `${path}/rec`, {});

  // Spoken answers play by themselves, but not into the microphone.
  const heard = useRef<Set<string> | null>(null);
  useEffect(() => {
    const answers = guesses.filter(({ voice }) => voice);
    heard.current ??= new Set(answers.filter(({ at }) => net.now() - (at || 0) > JUST_NOW).map(({ k }) => k));
    for (const { k, voice } of answers) {
      if (heard.current.has(k)) continue;
      heard.current.add(k);
      if (!recording) clips.add({ id: `g:${k}`, voice: voice! });
    }
  }, [guesses, recording]);

  const send = async (message: Message) => {
    if (!('voice' in message) || !alive.current) return false; // no text: it could be the word
    const at: number = net.now();
    await net.set(room, `${path}/v/${newKey(at)}`, {
      voice: message.voice,
      dur: message.dur || null,
      at,
      sid: message.sid || null,
    });
    return true;
  };
  const live = (): LiveTarget => {
    const at: number = net.now();
    const id = newKey(at);
    const put = (key: string, value: unknown) => net.set(room, `${path}/sc/${id}/${key}`, value).catch(() => {});
    put('at', at);
    return { id, push: (index, piece) => put(`p${index}`, piece), end: (pieces) => put('end', pieces) };
  };

  const log = [
    ...guesses.map((guess) => ({ at: guess.at, key: guess.k, bubble: <GuessBubble game={game} guess={guess} /> })),
    ...recordings.map((one, index) => ({
      at: one.at,
      key: one.k,
      bubble: (
        <div className="bub out">
          <RecordingButton recording={one} index={index} />
        </div>
      ),
    })),
  ].sort((a, b) => (a.at || 0) - (b.at || 0));

  return (
    <GuideScreen
      who={who}
      role={t('actRoleDesc')}
      room={room}
      embedded={embedded}
      className="act actDesc"
      clock={{ running: true, paused: turn.paused, remain: turn.remain, endsAt: turn.endsAt }}
      status={null}
      chatTitle={t('actGuesses')}
      mayTalk
      chat={
        <>
          <ChatLog id="gLog" last={log.length}>
            {log.length ? (
              log.map(({ key, bubble }) => <Fragment key={key}>{bubble}</Fragment>)
            ) : (
              <div className="chatEmpty">{t('actNoGuess')}</div>
            )}
          </ChatLog>
          <Composer
            disabled={false}
            placeholder={t('actGuessPh')}
            onSend={send}
            onRecording={(on) => {
              setRecording(on);
              speaking(on);
            }}
            live={live}
          />
        </>
      }
    >
      <div className="gPane">
        <div id="gModelLbl" className="gLbl">
          {t('actYourWord')}
        </div>
        <div id="gModel" className={`gBox${recording ? ' avRecOn' : ''}`}>
          {question ? (
            <div className="avAskBox">{question}</div>
          ) : turn.paused ? (
            <div className="chPrompt">
              <Rich text={t('pausedP')} />
            </div>
          ) : (
            <div className="avWord">
              <div className="avLive" aria-hidden="true">
                <span>🎙️</span>
                <Equalizer />
              </div>
              <div className={`avWordW lv${word?.p || 2}`}>{word ? wordFor(word) : '…'}</div>
              <div className="avWordS">
                {'⭐'.repeat(turn.pts || word?.p || 1)}
                {turn.hint && turn.cat ? ` · 💡 ${topicOf(turn.cat)}` : ''}
              </div>
              <div className="avTip">{t(micOk() ? 'actDescTip' : 'actDescNoMic')}</div>
              <Rules />
              <div className="actAsk avBtns">
                <button type="button" className="avOk" onClick={() => onJudge('ok')}>
                  {t('actOkV')}
                </button>
                <button type="button" className="avSkip" onClick={() => onJudge('skip')}>
                  {t('actSkipBtn')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </GuideScreen>
  );
}

// What one may and may not say
function Rules() {
  const { actDoT, actDoL, actDontT, actDontL } = useTexts();
  const list = (items: string[]) => (
    <ul>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
  return (
    <div className="avRules">
      <div className="avDo">
        <b>{actDoT}</b>
        {list(actDoL)}
      </div>
      <div className="avDont">
        <b>{actDontT}</b>
        {list(actDontL)}
      </div>
    </div>
  );
}
