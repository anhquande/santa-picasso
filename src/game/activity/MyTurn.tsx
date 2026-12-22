// The turn of this device: choose a word on the card, then draw it or describe it aloud, and judge the answers.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRoom } from '../../ui/room-store';
import { type Who } from '../play/layout';
import { CardChoice } from './CardChoice';
import { DescribeTurn } from './DescribeTurn';
import { DrawTurn } from './DrawTurn';
import { type ActivityLive, type Card, type CardWord, type Guess, type LiveTurn } from './game';
import { BuzzQuestion, JudgeQuestion, type Command } from './Judge';
import { type Description } from './useDescription';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';
import { actForms, actMatch } from '../rules/answers';

const REFEREE_FIRST = 1500; // ms

export type MyTurnProps = {
  room: string;
  game: ActivityLive;
  turn: LiveTurn;
  guesses: Guess[];
  who: Who;
  embedded: boolean; // on the page of the host
};
export type TurnViewProps = MyTurnProps & {
  word: CardWord | null;
  question: ReactNode; // instead of the board or the word
  onJudge: (question: 'ok' | 'skip') => void;
};
type Props = MyTurnProps & { description: Description; onDrawn: () => void };

export function MyTurn({ description, onDrawn, ...props }: Props) {
  const { room, game, turn, guesses } = props;
  const { n, state, pick, buzz } = turn;
  const card = useRoom<Card>(room, `act/t${n}/w`);
  const word = (pick != null && card?.c?.[pick]) || null;
  const [asking, setAsking] = useState<'ok' | 'skip' | null>(null);
  const running = state === 'draw';

  const send = (command: Command) => {
    setAsking(null);
    net.set(room, `act/t${n}/cmd`, { ...command, at: net.now() }).catch(() => {});
  };

  // The referee ends the turn when a typed word is right. If it does not answer, this device does it.
  const winner = useMemo(() => {
    if (!running || !word) return null;
    const right = ({ by, text }: Guess) =>
      by !== DEVICE_ID && game.ring?.includes(by) && !!text && actMatch(text, actForms(word));
    return guesses.find(right)?.by || null;
  }, [running, word, guesses, game.ring]);
  useEffect(() => {
    if (!winner) return;
    const timer = setTimeout(() => {
      net.set(room, `act/t${n}/cmd`, { k: 'ok', by: winner, at: net.now(), auto: true }).catch(() => {});
    }, REFEREE_FIRST);
    return () => clearTimeout(timer);
  }, [winner, room, n]);

  let question: ReactNode = null;
  if (running && buzz) question = <BuzzQuestion game={game} by={buzz.by} onSend={send} />;
  else if (running && asking)
    question = (
      <JudgeQuestion question={asking} {...{ game, turn, guesses }} onSend={send} onCancel={() => setAsking(null)} />
    );
  const view = { ...props, word, question, onJudge: setAsking };
  if (running && turn.mode === 'voice') return <DescribeTurn {...view} description={description} />;
  return (
    <DrawTurn
      {...view}
      choice={state === 'card' && (card ? <CardChoice {...{ room, game, turn, card }} /> : '⏳')}
      onDrawn={onDrawn}
    />
  );
}
