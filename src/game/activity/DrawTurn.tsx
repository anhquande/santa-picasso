// Draws the word. The others see the picture live and guess.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Rich } from '../../ui/Rich';
import { useDrawing } from '../board/useDrawing';
import { BoardChat, useFolded } from '../chat/BoardChat';
import { newKey, type ChatMessage } from '../chat/messages';
import { useVoicePlayer } from '../chat/voice-player';
import { BoardScreen } from '../play/layout';
import { useT, useTexts, type Translate } from '../texts';
import { topicOf, wordFor, type ActivityLive, type Guess } from './game';
import { type TurnViewProps } from './MyTurn';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';
import { chAvName } from '../rules/people';
import { ACT_EMOS } from '../rules/cards';

const LIVE_EVERY = 700; // ms

type Props = TurnViewProps & {
  choice: ReactNode; // the card, before the word is chosen
  onDrawn: () => void; // the turn is over and the picture has been sent
};

export function DrawTurn(props: Props) {
  const { room, game, turn, guesses, who, embedded, word, question, onJudge, choice, onDrawn } = props;
  const t = useT();
  const { n, state, paused } = turn;
  const running = state === 'draw';
  const path = `act/t${n}`;

  const changed = useRef(false); // since the last live picture
  const mark = () => (changed.current = true);
  const drawing = useDrawing({ enabled: running && !paused, onChange: mark, onDraw: mark });
  const { finishSticker } = drawing;
  const { board } = drawing.refs;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      if (!changed.current || document.hidden) return;
      changed.current = false;
      net.set(room, 'stream/act', { img: board.current!.snapshot(), n, at: net.now() }).catch(() => {});
    }, LIVE_EVERY);
    return () => clearInterval(timer);
  }, [running, room, n, board]);

  // For the album; before the board goes away
  const drawn = useRef(onDrawn);
  useLayoutEffect(() => {
    drawn.current = onDrawn;
  });
  useLayoutEffect(() => {
    if (state !== 'done') return;
    finishSticker();
    if (!board.current!.isEmpty()) net.set(room, `${path}/img`, board.current!.exportImage()).catch(() => {});
    drawn.current();
  }, [state, room, path, board, finishSticker]);

  const [folded, setFolded, openChat] = useFolded();
  useEffect(() => openChat(), [openChat]);
  const player = useVoicePlayer();
  const messages = useMemo(() => guesses.map((guess) => messageOf(game, guess, t)), [guesses, game.names, t]);
  const onNew = useCallback(
    (fresh: ChatMessage[]) => {
      const answer = fresh.filter(({ voice }) => voice).pop();
      if (answer) player.play(answer);
    },
    [player],
  );

  const judge = (what: 'ok' | 'skip') => {
    finishSticker();
    onJudge(what);
  };
  const topic = turn.hint && turn.cat ? ` · 💡 ${topicOf(turn.cat)}` : '';
  return (
    <BoardScreen
      who={who}
      room={room}
      embedded={embedded}
      clock={{ running, paused, remain: turn.remain, endsAt: turn.endsAt }}
      banner={
        running && (
          <div id="actWordBar" className="actWordBar">
            {word && `🃏 ${wordFor(word)} · ${'⭐'.repeat(turn.pts || word.p)}${topic}`}
          </div>
        )
      }
      buttons={
        running && (
          <>
            <button id="bActOk" type="button" className="actOkBtn" onClick={() => judge('ok')}>
              {t('actOkBtn')}
            </button>
            <button id="bActSkip" type="button" className="actSkipBtn" onClick={() => judge('skip')}>
              {t('actSkipBtn')}
            </button>
          </>
        )
      }
      drawing={drawing}
      chat={!running ? 'none' : folded ? 'folded' : 'open'}
      cover={choice || question || (running && paused && <Rich text={t('pausedP')} />)}
    >
      {running && (
        <BoardChat
          title={t('actGuesses')}
          messages={messages}
          empty={t('actNoGuess')}
          player={player}
          folded={folded}
          onFold={setFolded}
          onNew={onNew}
        >
          <EmojiBar
            onSend={(emo) => {
              const at: number = net.now();
              net.set(room, `${path}/g/${newKey(at)}`, { by: DEVICE_ID, emo, at }).catch(() => {});
            }}
          />
        </BoardChat>
      )}
    </BoardScreen>
  );
}

function messageOf(
  game: ActivityLive,
  { k: key, by, at, text, voice, dur, emo, rec }: Guess,
  t: Translate,
): ChatMessage {
  const name: string = chAvName(game, by);
  if (voice) return { key, at, voice, dur, who: name };
  if (emo) return { key, at, text: `${t('actEmoMe')} ${emo}` };
  return { key, at, text: `${name}: ${rec ? `🎙️ ${t('actGuessRec')}` : text || ''}` };
}

const PAUSE = 1000; // ms between two emojis

// Emojis only: with text one could write the word.
function EmojiBar({ onSend }: { onSend: (emoji: string) => void }) {
  const t = useT();
  const names: Record<string, string> = useTexts().actEmos;
  const last = useRef(0);
  const [sent, setSent] = useState<{ emoji: string; at: number } | null>(null);
  return (
    <div id="pEmo" className="emoBar" title={t('actEmoHint')}>
      {(ACT_EMOS as string[]).map((emoji) => (
        <button
          key={sent?.emoji === emoji ? `${emoji}${sent.at}` : emoji} // a new key restarts the animation
          type="button"
          className={sent?.emoji === emoji ? 'sent' : ''}
          title={names[emoji]}
          onClick={() => {
            const at = Date.now();
            if (at - last.current < PAUSE) return;
            last.current = at;
            setSent({ emoji, at });
            onSend(emoji);
          }}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
