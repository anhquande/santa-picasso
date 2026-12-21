// The frames of the two screens of a player: the drawing board, and the guide's screen with the chat
import { type CSSProperties, type ReactNode } from 'react';
import { LanguageSwitch } from '../../ui/LanguageSwitch';
import { DrawingBoard } from '../board/DrawingBoard';
import { DrawingTools } from '../board/DrawingTools';
import { type Drawing } from '../board/useDrawing';
import { useT } from '../texts';
import { leaveRoom } from './hooks';
import { FullscreenButton, HelpButton, HoldBackButton, ModeIcon, RoomChip, RoundTimer, type Clock } from './parts';

export type Who = { name: string; className?: string; style?: CSSProperties };

type BoardProps = {
  who: Who;
  room: string;
  clock: Clock;
  buttons?: ReactNode; // in the top bar
  drawing: Drawing;
  chat: 'none' | 'folded' | 'open';
  cover: ReactNode; // over the board while nobody may draw
  children?: ReactNode; // the chat
};

export function BoardScreen({ who, room, clock, buttons, drawing, chat, cover, children }: BoardProps) {
  const t = useT();
  return (
    <section id="player" className="screen">
      <div className="pTop">
        <HoldBackButton />
        <Label id="pTeam" {...who} />
        <ModeIcon />
        <RoomChip room={room} />
        <RoundTimer id="pTimer" {...clock} />
        <div className="tools">
          {buttons}
          {drawing.penSeen && (
            <label id="penOpt" className="pen" title={t('penOnlyHint')}>
              <input
                id="bPenOnly"
                type="checkbox"
                checked={drawing.penOnly}
                onChange={(event) => drawing.setPenOnly(event.target.checked)}
              />{' '}
              <span>{t('penOnly')}</span>
            </label>
          )}
          <LanguageSwitch />
          <FullscreenButton />
          <HelpButton id="pHelp" className="pHelpBtn" />
        </div>
      </div>
      <div className="pBody">
        <DrawingBoard drawing={drawing} chat={chat} cover={cover} />
        {children}
      </div>
      <DrawingTools drawing={drawing} />
    </section>
  );
}

type GuideProps = {
  who: Who;
  role: string;
  room: string;
  clock: Clock;
  className?: string;
  children: ReactNode; // the panes on the left
  status: ReactNode;
  answers?: ReactNode; // buttons below the status
  chat: ReactNode;
  chatTitle: string;
  mayTalk: boolean;
};

export function GuideScreen(props: GuideProps) {
  const { who, role, room, clock, className = '', children, status, answers, chat, chatTitle, mayTalk } = props;
  const t = useT();
  return (
    <section id="guide" className={`screen ${className}`}>
      <div className="pTop gTop">
        <button id="gBack" type="button" className="pBack" title={t('back')} aria-label="Back" onClick={leaveRoom}>
          ⬅
        </button>
        <Label id="gTeam" {...who} />
        <span id="gRole" className="gRole">
          {role}
        </span>
        <ModeIcon />
        <RoomChip room={room} />
        <RoundTimer id="gTimer" {...clock} />
        <HelpButton id="gHelp" />
        <LanguageSwitch />
      </div>
      <div className="gBody">
        <div className="gLeft">
          <div className="gMain">{children}</div>
          <div id="gStatus" className="gStatus">
            {status}
          </div>
          <div className="gAns">{answers}</div>
        </div>
        <aside id="gChat" className={`chatSide gChat${mayTalk ? '' : ' off'}`}>
          <div className="chatHead">
            <span className="chatIco">💬</span>
            <span className="chatTitle">{chatTitle}</span>
          </div>
          {chat}
        </aside>
      </div>
    </section>
  );
}

const Label = ({ id, name, className = '', style }: Who & { id: string }) => (
  <div id={id} className={`pTeam ${className}`} style={style}>
    {name}
  </div>
);
