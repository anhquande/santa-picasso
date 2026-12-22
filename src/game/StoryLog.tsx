// Telephone: one story as a chat, describers on the left, drawers on the right
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  stepAction,
  stepAuthor,
  type Message,
  type Story,
  type StoryStep,
  type TelephoneGame,
} from './album/saved-games';
import { playVoices } from './story-voice';
import { useT } from './texts';
import { entChars, entMsgs, stTypeOut } from './rules/telephone';
import { chAv, chColor, chName, hostTagT } from './rules/people';
import { imgSrc } from './browser';

type Props = {
  game: TelephoneGame;
  story: Story;
  index: number; // of the story
  shown?: number; // steps, all without it
  fresh?: number; // the step that has just arrived: its text is typed letter by letter
  typing?: boolean; // the player of the next step is busy
  onGrow?: () => void; // the log got longer
  underPicture?: (picture: string, step: number, author: string) => ReactNode;
};

export function StoryLog({ game, story, index, shown = Infinity, fresh, typing, onGrow, underPicture }: Props) {
  const t = useT();
  const steps = game.steps || game.ring.length;
  const count = Math.min(shown, steps);
  const entries = Array.from({ length: count }, (_, step) => {
    const entry = story[`e${step}`];
    const author = stepAuthor(game, story, index, step);
    const picture: string = imgSrc(entry?.img);
    return (
      <Entry
        key={step}
        game={game}
        author={author}
        step={step}
        action={t(stepAction(step))}
        className={step === fresh ? 'new' : ''}
      >
        {picture ? (
          <>
            <img className="stImg" src={picture} alt="" />
            {underPicture?.(picture, step, chName(game, author))}
          </>
        ) : (
          <Messages entry={entry} typed={step === fresh} onGrow={onGrow} />
        )}
      </Entry>
    );
  });
  if (!typing || count >= steps) return entries;
  const messages: Message[] = entMsgs(story[`e${count}`]);
  const speaks = messages.length > 0 && messages.every(({ voice }) => voice);
  return [
    ...entries,
    <Entry
      key="typing"
      game={game}
      author={stepAuthor(game, story, index, count)}
      step={count}
      action={t(count % 2 ? 'stDrawingNow' : speaks ? 'stRecNow' : 'stTypingNow')}
      className="typing new"
    >
      <div className="stDots">
        <i />
        <i />
        <i />
      </div>
    </Entry>,
  ];
}

type EntryProps = {
  game: TelephoneGame;
  author: string;
  step: number;
  action: string;
  className: string;
  children: ReactNode;
};

const Entry = ({ game, author, step, action, className, children }: EntryProps) => (
  <div className={`stEnt ${step % 2 ? 'draw' : 'desc'} ${className}`}>
    <div className="stWho">
      <span className="stAv" style={{ background: chColor(game, author) }}>
        {chAv(game, author)}
      </span>
      <b>{chName(game, author) + hostTagT(game, author)}</b> <span className="stAct">{action}</span>
    </div>
    <div className="stBody">{children}</div>
  </div>
);

type MessagesProps = { entry?: StoryStep; typed: boolean; onGrow?: () => void };

function Messages({ entry, typed, onGrow }: MessagesProps) {
  const t = useT();
  const messages: Message[] = entMsgs(entry);
  const visible = useTyping(entChars(entry), typed, onGrow);
  if (!messages.length) return <div className="stNone">{t('stNothing')}</div>;
  let start = 0; // of the message, in letters of the whole entry
  return messages.map((message) => {
    if (message.voice)
      return (
        <button key={message.k} type="button" className="vMsg stV" onClick={() => playVoices([message])}>
          ▶ 🔊 {Math.round(message.dur || 1)}s
        </button>
      );
    const letters = [...(message.text || '')];
    const left = visible - start;
    const first = start === 0;
    start += letters.length;
    if (left <= 0 && !first && letters.length) return null;
    return (
      <div key={message.k} className={`stTxt${left < letters.length ? ' typingNow' : ''}`}>
        {left < letters.length ? letters.slice(0, left).join('') : message.text}
      </div>
    );
  });
}

const GROW_EVERY = 12; // letters

// Number of letters that can be read so far
function useTyping(total: number, active: boolean, onGrow?: () => void) {
  const [count, setCount] = useState(active ? 0 : Infinity);
  const grow = useRef(onGrow);
  useEffect(() => {
    grow.current = onGrow;
  });
  useEffect(() => {
    if (!active || !total) return setCount(Infinity);
    const letter = stTypeOut(total) / total; // ms
    const start = performance.now();
    const timer = setInterval(() => {
      const next = Math.floor((performance.now() - start) / letter);
      setCount(next < total ? next : Infinity);
      if (next >= total) clearInterval(timer);
    }, letter);
    return () => clearInterval(timer);
  }, [active, total]);
  const mark = Math.floor(count / GROW_EVERY);
  useEffect(() => {
    if (active && mark) grow.current?.();
  }, [active, mark]);
  return count;
}
