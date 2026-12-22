// The card scene: a hand takes a card from the pile of new cards, the card flies to the middle and turns over. Next to
// it lies the pile of used cards; a touch shows what was on them.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { closeLayer, openLayer } from '../../ui/layers';
import { Dialog } from '../../ui/Dialog';
import { useRoom } from '../../ui/room-store';
import { useT } from '../texts';
import { WordIn } from '../WordIn';
import { translations, type ActivityLive, type CardWord, type LiveTurn } from './game';
import { chAvName } from '../rules/people';
import { ageGrp, ageHi } from '../rules/ages';
import { Santa } from '../../santa';

type UsedCard = {
  n: number; // turn
  by?: string;
  st: 'skip' | 'play';
  pick?: number;
  mode?: 'voice';
  miss?: boolean; // nobody guessed it
  c: CardWord[];
  at?: number;
};

function useUsedCards(room: string) {
  const stored = useRoom<Record<string, UsedCard>>(room, 'act/pile') || {};
  return Object.values(stored)
    .filter((card) => Array.isArray(card?.c))
    .sort((a, b) => (a.at || 0) - (b.at || 0));
}

type SceneProps = {
  room: string;
  mode: 'deal' | 'wait' | 'reveal'; // for the player with the card, for the others, and after the choice
  turn: LiveTurn;
  front?: ReactNode;
  old?: ReactNode; // the card that was swapped, on the device of its player
  className?: string;
  reserve?: number; // pixels around the scene that must stay free
  onSwap?: () => void;
};

export function CardScene({ room, mode, turn, front, old, className = '', reserve, onSwap }: SceneProps) {
  const t = useT();
  const used = useUsedCards(room);
  const scene = useRef<HTMLDivElement>(null);
  const { redraw = 0, left } = turn;

  // Smaller on phones and low screens
  useLayoutEffect(() => {
    if (reserve === undefined) return;
    const element = scene.current!;
    const box = element.closest<HTMLElement>('.actCanvas, .gBox')!;
    const scale = Math.min(
      1,
      (box.clientHeight - reserve - (box.querySelector<HTMLElement>('.cdCap')?.offsetHeight || 0)) /
        element.offsetHeight,
      (box.clientWidth - 24) / element.offsetWidth,
    );
    if (scale < 1) element.style.zoom = Math.max(0.3, scale).toFixed(3);
  }, [reserve]);

  return (
    <div ref={scene} className={`cd cd-${mode} fromL ${redraw ? 'redo' : ''} ${className}`}>
      <div className="cdDecks">
        <div
          className={`cdDeck${className === 'more' ? ' tapped' : ''}`}
          role={onSwap && 'button'}
          title={onSwap && t('actRedrawTip')}
          onClick={onSwap}
        >
          <i className="cdPat" />
          <i className="cdPat" />
          <i className="cdPat">
            <b className="cdLogo">
              <Logo />
            </b>
          </i>
          <span className="cdLbl">
            {t('pileNew')}
            {left != null && (
              <>
                {' '}
                <b>{left}</b>
              </>
            )}
          </span>
        </div>
        <div
          className={`cdUsed${used.length ? '' : ' empty'}`}
          role="button"
          title={t('pileTip')}
          onClick={() => void openLayer('usedCards', () => <UsedCardsDialog room={room} />)}
        >
          <div className="cdUsedIn">
            {used.length ? (
              used
                .slice(-3)
                .map((card, index, shown) => (
                  <SmallCard key={card.at || index} card={card} index={index - shown.length + 3} />
                ))
            ) : (
              <i className="cdPf none" />
            )}
          </div>
          <span className="cdLbl">
            {t('pileUsed')} <b>{used.length}</b>
          </span>
        </div>
      </div>
      {redraw > 0 && <div className={`cdOut${old ? ' big' : ''}`}>{old || <SmallCard index={0} />}</div>}
      <div className="cdMove">
        <div className="cdCard">
          <div className="cdIn">
            <div className="cdFace cdBack cdPat">
              <span className="cdLogo">
                <Logo />
              </span>
            </div>
            <div className="cdFace cdFront">{front}</div>
          </div>
        </div>
        <div className="cdHand" aria-hidden="true">
          🤚
        </div>
      </div>
    </div>
  );
}

// The game's Santa, drawn by src/santa.ts
function Logo() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    ref.current!.innerHTML = Santa.logo();
  }, []);
  return <span ref={ref} style={{ display: 'contents' }} />;
}

// Too small to read: three lines in the colours of the levels
const SmallCard = ({ card, index }: { card?: UsedCard; index: number }) => (
  <i className={`cdPf${card?.st === 'play' ? ' play' : ''}`} style={{ '--i': index } as React.CSSProperties}>
    <em>🎄</em>
    {[1, 2, 3].map((level) => (
      <u key={level} className={`lv${level}${card?.pick != null && card.c[card.pick]?.p === level ? ' on' : ''}`} />
    ))}
  </i>
);

export function AgeTag({ from, to }: { from?: number; to?: number }) {
  const t = useT();
  if (!from) return null;
  const low: number = ageGrp(+from);
  const high: number | null = to ? ageHi(ageGrp(+to)) : null;
  return (
    <i className="agTag" title={high ? t('ageTipR', { a: low, b: high }) : t('ageTip', { a: low })}>
      {high ? `${low}–${high}` : `${low}+`}
    </i>
  );
}

type FrontProps = {
  words: CardWord[];
  game: ActivityLive;
  picked?: number | null;
  disabled?: boolean;
  onPick?: (index: number) => void; // without it the card is only shown
};

export function CardFront({ words, game, picked = null, disabled, onPick }: FrontProps) {
  return (
    <>
      <div className="cdHead">🎄 ACTIVITY 🎄</div>
      <div className="actCard">
        {words.map((word, index) => {
          const choice = picked === null ? '' : picked === index ? ' picked' : ' faded';
          const look = {
            className: `actPick lv${word.p}${choice}`,
            style: { '--k': index } as React.CSSProperties,
          };
          const content = (
            <>
              <em>
                {'⭐'.repeat(word.p)}
                <AgeTag from={word.a} to={word.b} />
              </em>
              <WordIn words={translations(word, game.lang)} fallback={game.lang} others="small" />
              <span>+{word.p}</span>
            </>
          );
          return onPick ? (
            <button key={index} type="button" {...look} disabled={disabled} onClick={() => onPick(index)}>
              {content}
            </button>
          ) : (
            <div key={index} {...look}>
              {content}
            </div>
          );
        })}
      </div>
      <div className="cdFoot">❄️ ⛄ 🍬 🎁 ❄️</div>
    </>
  );
}

export function PointsFront({ points }: { points: number }) {
  const t = useT();
  return (
    <div className={`cdPtsFace lv${points}`}>
      <div className="cdStars">{'⭐'.repeat(points)}</div>
      <b>+{points}</b>
      <small>{t('actPtsL', { n: points })}</small>
    </div>
  );
}

function UsedCardsDialog({ room }: { room: string }) {
  const t = useT();
  const game = useRoom<ActivityLive>(room, 'game');
  const used = useUsedCards(room).reverse();
  const close = () => closeLayer('usedCards');
  const label = ({ st, mode, miss }: UsedCard) =>
    st === 'skip'
      ? t('pileSkip')
      : mode === 'voice'
        ? t(miss ? 'pileVoiceMiss' : 'pileVoice')
        : t(miss ? 'pileMiss' : 'pilePlay');
  return (
    <Dialog id="pileModal" labelledBy="pileTitle" onClose={close}>
      <div className="modalBox pileBox">
        <h2 id="pileTitle">{t('pileTitle')}</h2>
        <p className="pileNote">{t('pileNote')}</p>
        <div id="pileList" className="pileList">
          {used.length ? (
            used.map((card) => (
              <div key={`${card.n}-${card.at}`} className={`pileRow ${card.st}`}>
                <div className="pileH">
                  <b>{t('pileTurn', { n: card.n })}</b>
                  {card.by && game?.names && ` · ${chAvName(game, card.by)}`}
                  <span>{label(card)}</span>
                </div>
                <div className="pileW">
                  {card.c.map((word, index) => (
                    <span
                      key={index}
                      className={`lv${word.p}${card.st === 'play' && index === card.pick ? ' on' : ''}`}
                    >
                      <em>{'⭐'.repeat(word.p)}</em>
                      {word.w.split('|')[0]}
                      <AgeTag from={word.a} to={word.b} />
                    </span>
                  ))}
                </div>
              </div>
            ))
          ) : (
            <p className="pileEmpty">{t('pileEmpty')}</p>
          )}
        </div>
        <button id="pileClose" type="button" className="big green" onClick={close}>
          OK 👍
        </button>
      </div>
    </Dialog>
  );
}
