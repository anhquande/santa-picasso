// The map with the pawns, and below it the ranking
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { beep } from '../beep';
import { useT } from '../texts';
import { type ActivityLive } from './game';
import { RoadMap, type Walk } from './road-map';
import { isBlk } from '../session/blocked';
import { chAv, chColor, chName } from '../rules/people';

const MEDALS = ['🥇', '🥈', '🥉'];

type Props = { game: ActivityLive; blocked: unknown; sound: boolean };

export function Road({ game, blocked, sound }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<RoadMap>(null);
  const [walk, setWalk] = useState<Walk | null>(null);
  useLayoutEffect(() => {
    map.current = new RoadMap(box.current!, { onWalk: setWalk, beep: sound ? beep : () => {} });
    return () => map.current!.dispose();
  }, [sound]);
  useEffect(() => {
    map.current!.update(game);
  }, [game, blocked, sound]);
  return (
    <div id="actBoardBox" className="actBoardBox">
      <div className="rmWrap">
        <div id="actTrack" className="rmMap" ref={box} />
      </div>
      <div id="actLegend" className="rmLegend">
        {walk && <Ranking game={game} walk={walk} />}
      </div>
    </div>
  );
}

function Ranking({ game, walk: { shown, walking } }: { game: ActivityLive; walk: Walk }) {
  const t = useT();
  const { ring = [], goal = 15, host } = game;
  const points = (id: string) => shown[id] || 0;
  const order = [...ring].sort((a, b) => points(b) - points(a) || ring.indexOf(a) - ring.indexOf(b));
  return order.map((id) => {
    const own = points(id);
    const rank = ring.filter((other) => points(other) > own).length; // 0 is the best
    const blocked: boolean = isBlk(id);
    const classes = [own > 0 && !rank && 'top', walking.has(id) && 'on', blocked && 'blk'].filter(Boolean);
    const share = Math.min(100, (own / goal) * 100).toFixed(0);
    return (
      <span
        key={id}
        className={['rmRow', ...classes].join(' ')}
        style={{ '--pc': chColor(game, id), '--p': `${share}%` } as React.CSSProperties}
      >
        <b className="rmRk">{(own > 0 && MEDALS[rank]) || rank + 1}</b>
        <i>{chAv(game, id)}</i>
        <span className="rmRN">
          <b>
            {chName(game, id)}
            {host === id && (
              <>
                {' '}
                <small className="hostTag">({t('hostTag')})</small>
              </>
            )}
            {blocked && (
              <>
                {' '}
                <span className="blkTag" title={t('plStBlocked')}>
                  🚫
                </span>
              </>
            )}
          </b>
          <em>
            {own >= goal && '🏰 '}
            {own}/{goal}
          </em>
        </span>
        <u />
      </span>
    );
  });
}
