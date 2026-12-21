// Telephone: one story as a chat, describers on the left, drawers on the right
import { type ReactNode } from 'react';
import { stepAction, stepAuthor, type Message, type Story, type TelephoneGame } from './album/saved-games';
import { useT } from './texts';

type Props = {
  game: TelephoneGame;
  story: Story;
  index: number; // of the story
  underPicture?: (picture: string, step: number, author: string) => ReactNode;
};

export function StoryLog({ game, story, index, underPicture }: Props) {
  const t = useT();
  return Array.from({ length: game.steps || game.ring.length }, (_, step) => {
    const entry = story[`e${step}`];
    const author = stepAuthor(game, story, index, step);
    const name = chName(game, author);
    const picture = imgSrc(entry?.img);
    const messages: Message[] = entMsgs(entry);
    return (
      <div key={step} className={`stEnt ${step % 2 ? 'draw' : 'desc'}`}>
        <div className="stWho">
          <span className="stAv" style={{ background: chColor(game, author) }}>
            {chAv(game, author)}
          </span>
          <b>{name}</b> <span className="stAct">{t(stepAction(step))}</span>
        </div>
        <div className="stBody">
          {picture ? (
            <>
              <img className="stImg" src={picture} alt="" />
              {underPicture?.(picture, step, name)}
            </>
          ) : messages.length ? (
            messages.map((message) =>
              message.voice ? (
                <button key={message.k} type="button" className="vMsg stV" onClick={() => stPlay([message])}>
                  ▶ 🔊 {Math.round(message.dur || 1)}s
                </button>
              ) : (
                <div key={message.k} className="stTxt">
                  {message.text}
                </div>
              ),
            )
          ) : (
            <div className="stNone">{t('stNothing')}</div>
          )}
        </div>
      </div>
    );
  });
}
