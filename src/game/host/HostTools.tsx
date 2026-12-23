// The buttons of a host who plays, small in the top bar of the drawing board or the guide's screen
import { type ReactNode } from 'react';
import { useT, type TextKey } from '../texts';
import { togglePause } from './Countdown';
import { type HostGame } from './game';
import { saveGame } from './host-store';

type ToolProps = { id: string; text: TextKey; onClick: () => void };

export function HostTool({ id, text, onClick }: ToolProps) {
  const t = useT();
  const label = t(text);
  return (
    <button id={id} type="button" className="hostTool" title={label} aria-label={label} onClick={onClick}>
      {label.split(' ')[0]}
    </button>
  );
}

export const HostTools = ({ game, id, children }: { game: HostGame; id: string; children: ReactNode }) => (
  <span className="hostTools">
    <HostTool id={id} text={game.paused ? 'resume' : 'pause'} onClick={() => void saveGame(togglePause(game))} />
    {children}
  </span>
);
