// Telephone: draws what the player before has described
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Rich } from '../../ui/Rich';
import { type Story } from '../album/saved-games';
import { useDrawing } from '../board/useDrawing';
import { BoardChat, useFolded } from '../chat/BoardChat';
import { type ChatMessage } from '../chat/messages';
import { useVoicePlayer } from '../chat/voice-player';
import { BoardScreen, type Who } from '../play/layout';
import { forgetStrokes, savedStrokes, saveStrokes } from '../play/strokes';
import { useT } from '../texts';
import { messagesOf, strokesOf, type LiveTelephone, type Step } from './game';
import { useStepEnd } from './useStepEnd';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';
import { chInput } from '../rules/telephone';

type Props = {
  room: string;
  game: LiveTelephone;
  who: Who;
  step: Step | null; // null while there is nothing to draw
  story: Story | null | undefined;
  cover: ReactNode; // instead of the drawing
  counting: boolean; // the clock runs
  onDone: (key: string) => void;
  hostTools?: ReactNode; // on the page of the host
};

export function DrawStep({ room, game, who, step, story, cover, counting, onDone, hostTools }: Props) {
  const t = useT();
  const { paused } = game;
  const [sending, setSending] = useState(false);
  const player = useVoicePlayer();
  const [folded, setFolded, openChat] = useFolded();
  const key = step?.key;
  const stored = strokesOf(room) + key;

  const drawing = useDrawing({
    enabled: !!step && !paused && !sending,
    onChange: () => {
      if (step) saveStrokes(stored, board.current!.serialize());
    },
  });
  const { finishSticker, resetTools } = drawing;
  const { board } = drawing.refs;

  const description = useMemo((): ChatMessage[] => {
    if (!step) return [];
    const input = chInput(story, step.number)?.e;
    if (!input) return [{ key: 'none', text: t('chDrawEmpty') }];
    return input.img ? [{ key: 'img', img: input.img }] : messagesOf(input);
  }, [step?.key, story, t]);

  const opened = useRef('');
  useEffect(() => {
    if (!key || opened.current === key) return;
    opened.current = key;
    resetTools();
    forgetStrokes(strokesOf(room), stored);
    board.current!.load(savedStrokes(stored));
    openChat();
    const voice = description.find((message) => message.voice);
    if (voice) player.play(voice);
  }, [key, stored, room, board, resetTools, openChat, description, player]);

  const handIn = async () => {
    if (!step || sending) return;
    finishSticker();
    setSending(true);
    try {
      const img: string = board.current!.exportImage();
      await net.set(room, step.path, { by: DEVICE_ID, img, done: true, at: net.now() });
      onDone(step.key);
    } catch (problem) {
      console.warn('drawing', problem); // the button is there again
    }
    setSending(false);
  };
  useStepEnd(game, !!step, () => void handIn());

  return (
    <BoardScreen
      who={who}
      room={room}
      hostTools={hostTools}
      clock={{ running: counting, paused, remain: game.remain, endsAt: game.endsAt }}
      buttons={
        step && (
          <button id="bDone" type="button" className="doneBtn" onClick={() => void handIn()}>
            {t('chDone')}
          </button>
        )
      }
      drawing={drawing}
      chat={!step ? 'none' : folded ? 'folded' : 'open'}
      cover={cover || (sending ? t('sending') : paused ? <Rich text={t('pausedP')} /> : null)}
    >
      {step && (
        <BoardChat
          key={step.key}
          title={t('chToDraw')}
          messages={description}
          empty=""
          player={player}
          folded={folded}
          onFold={setFolded}
        />
      )}
    </BoardScreen>
  );
}
