// Telephone and Activity: the waiting screen until the host presses "Start". Made to be fun for children: snow,
// a dancing Santa, a gag every few seconds, and avatars that do something silly when they are touched.
import { useEffect, useRef, useState } from 'react';
import { LanguageSwitch } from '../../ui/LanguageSwitch';
import { Rich } from '../../ui/Rich';
import { dialogs } from '../dialogs';
import { useLeads } from '../play/play-store';
import { type Players } from '../ProfileForm';
import { useT, useTexts } from '../texts';
import { isBlk, useBlockedMe } from '../session/blocked';
import { curRef } from '../rules/referee';
import { CH_COLORS, editorsIn } from '../rules/people';
import { isAct, isChain } from '../rules/kinds';
import { actCardsOk } from '../rules/cards';
import { Santa } from '../../santa';

type Waiting = {
  room: string;
  game: { play?: string; cfg?: { draw?: boolean; voice?: boolean } };
  players: Players;
  me: string;
  name: string;
  avatar?: string | null;
  min: number; // players needed for a start
  onBack: () => void;
};

const GAGS = ['dance', 'slip', 'melt', 'toot', 'gift', 'sneeze'] as const;
const MOVES = ['spin', 'jump', 'squash', 'shake', 'flip'];
const GAG_EVERY = 2600; // ms
const SNOWFLAKES = 34;

const pick = <Item,>(items: readonly Item[]) => items[Math.floor(Math.random() * items.length)];
// Plays a CSS animation from the start, also when it is still running.
function play(element: HTMLElement, name: string, others: string[] = []) {
  element.classList.remove(name, ...others);
  void element.offsetWidth;
  element.classList.add(name);
}

export function WaitRoom({ room, game, players, me, name, avatar, min, onBack }: Waiting) {
  const t = useT();
  const { waitGags, waitSilly } = useTexts();
  const [saying, setSaying] = useState<(typeof GAGS)[number] | 'hoho'>('dance');
  const stage = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const santa = useRef<HTMLButtonElement>(null);
  const crowd = useRef<HTMLDivElement>(null);
  const gag = useRef<(typeof GAGS)[number]>('dance');
  const answer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const playGag = (next = pick(GAGS.filter((other) => other !== gag.current))) => {
    if (!stage.current) return;
    gag.current = next;
    play(
      stage.current,
      `g-${next}`,
      GAGS.map((other) => `g-${other}`),
    );
    setSaying(next);
    play(bubble.current!, 'pop');
  };
  const poke = (player = pick([...(crowd.current?.children || [])])) => {
    if (!player) return;
    play(
      player as HTMLElement,
      `m-${pick(MOVES)}`,
      MOVES.map((move) => `m-${move}`),
    );
    const words = player.querySelector<HTMLElement>('.wPSay')!;
    words.textContent = pick(waitSilly);
    play(words, 'pop');
  };
  const live = useRef({ playGag, poke });
  useEffect(() => {
    live.current = { playGag, poke };
  });
  useEffect(() => {
    const start = setTimeout(() => live.current.playGag('dance'), 300);
    let count = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (++count % 2) live.current.playGag();
      else live.current.poke();
    }, GAG_EVERY);
    return () => {
      clearTimeout(start);
      clearTimeout(answer.current);
      clearInterval(timer);
    };
  }, []);

  // The form for name and avatar closes when the game starts or the player is blocked
  const blocked = useBlockedMe();
  useEffect(() => {
    if (blocked) dialogs.cancelPlayer();
  }, [blocked]);
  useEffect(() => () => queueMicrotask(dialogs.cancelPlayer), []); // not while React is drawing

  const [starting, setStarting] = useState(false);
  const known = useRef<Set<string> | null>(null); // who was here before: the others jump in
  const people = Object.entries(players)
    .filter(([id, player]) => player?.name && (player.online || id === me))
    .sort(([, a], [, b]) => (a.at || 0) - (b.at || 0));
  const allowed = people.filter(([id]) => !isBlk(id));
  const online = allowed.filter(([, player]) => player.online).length;
  // The host's device is away and this one is the referee: the players start by themselves (Quan)
  useLeads();
  const lead: boolean = !!curRef?.hostAway();
  const editors = editorsIn(players, isBlk);
  const missing = min - allowed.length;

  const start = async () => {
    if (!curRef?.hostAway()) return;
    setStarting(true);
    try {
      await (isChain(game) ? curRef?.startChain() : curRef?.startAct());
    } catch (problem) {
      console.warn('start', problem);
    }
    setStarting(false);
  };

  return (
    <section id="wait" className="screen">
      <Snow />
      <div className="wTop">
        <button id="wBack" type="button" className="pBack" aria-label="Back" onClick={onBack}>
          ⬅
        </button>
        <button
          id="wRoom"
          type="button"
          className="wRoom roomChip"
          title={t('roomSwTip')}
          onClick={() => void dialogs.switchRoom(room)}
        >
          <Rich text={t('waitRoom')} params={{ room }} /> <i className="rcSw">🔁</i>
        </button>
        <LanguageSwitch />
        <button
          id="wHelp"
          type="button"
          className="gHelpBtn"
          title={t('helpTitle')}
          aria-label="Help"
          onClick={() => void dialogs.gameInfo()}
        >
          ❓
        </button>
      </div>
      <div className="wMain">
        <div id="wHi" className="wHi">
          {t('waitHi', { name: (avatar ? `${avatar} ` : '') + name })}
        </div>
        {!isBlk(me) && (
          <button
            id="wEdit"
            type="button"
            className="wEdit"
            title={t('profTitle')}
            onClick={() => void dialogs.player({ room, name, avatar })}
          >
            {t('meEdit')}
          </button>
        )}
        {isBlk(me) && (
          <div id="wBlk" className="wBlk">
            {t('blkWait')}
          </div>
        )}
        <div id="wStage" className="wStage" ref={stage}>
          <div className="wGround" aria-hidden="true" />
          <div className="wProp wDeer" aria-hidden="true">
            <span>🦌</span>
            <i>💫</i>
          </div>
          <div className="wProp wMan" aria-hidden="true">
            <span>⛄</span>
            <i>💧</i>
          </div>
          <div className="wProp wGift" aria-hidden="true">
            <span>🎁</span>
            <i>💥</i>
          </div>
          <button
            id="wSanta"
            type="button"
            className="wSanta"
            aria-label="Santa"
            ref={(element) => {
              santa.current = element;
              if (element && !element.firstChild) element.innerHTML = Santa.logo();
            }}
            onClick={() => {
              play(santa.current!, 'boing');
              setSaying('hoho');
              play(bubble.current!, 'pop');
              clearTimeout(answer.current);
              answer.current = setTimeout(() => live.current.playGag(), 1400);
            }}
          />
          <div className="wProp wPuff" aria-hidden="true">
            💨
          </div>
          <div className="wProp wNotes" aria-hidden="true">
            <b>🎵</b>
            <b>🎶</b>
            <b>🎵</b>
          </div>
          <div id="wSay" className="wSay" ref={bubble}>
            {saying === 'hoho' ? t('waitHoHo') : waitGags[saying]}
          </div>
        </div>
        <div className="wWait">
          <span id="wWaitT">{t(lead ? 'waitNoHost' : 'waitHost')}</span>
          <i className="wDots">
            <b>.</b>
            <b>.</b>
            <b>.</b>
          </i>
        </div>
        <div id="wCount" className={`wCount${missing > 0 ? '' : ' ok'}`}>
          {t('waitCount', { n: allowed.length })} · {missing > 0 ? t('waitNeed', { k: missing }) : t('waitEnough')}
        </div>
        {editors.length > 0 && (
          <div id="wEditing" className="wCount">
            {t('waitEdit', { who: editors.join(', ') })}
          </div>
        )}
        {lead && (
          <button
            id="wStart"
            type="button"
            className="big green"
            disabled={starting || editors.length > 0 || online < min || (isAct(game) && !actCardsOk(game.cfg))}
            onClick={() => void start()}
          >
            {t('wStart')}
          </button>
        )}
        <div id="wPlayers" className="wPlayers" ref={crowd}>
          <Crowd people={people} me={me} known={known} onPoke={poke} />
        </div>
        <div className="wTip">{t('waitTap')}</div>
      </div>
    </section>
  );
}

type CrowdProps = {
  people: [string, Players[string]][];
  me: string;
  known: React.RefObject<Set<string> | null>;
  onPoke: (player: Element) => void;
};

function Crowd({ people, me, known, onPoke }: CrowdProps) {
  const t = useT();
  const before = known.current;
  useEffect(() => {
    known.current = new Set(people.map(([id]) => id));
  });
  return people.map(([id, { name = '', av, host }], index) => {
    const blocked: boolean = isBlk(id);
    const tags = [host && t('hostTag'), id === me && t('waitMe')].filter(Boolean);
    return (
      <Person
        key={id}
        isNew={!!before && !before.has(id)}
        className={`${id === me ? ' me' : ''}${blocked ? ' blk' : ''}`}
        style={
          {
            '--c': CH_COLORS[index % CH_COLORS.length],
            '--d': `${((index * 0.23) % 1.4).toFixed(2)}s`,
          } as React.CSSProperties
        }
        onPoke={onPoke}
      >
        <span className="wPAv">{av || [...name][0] || '?'}</span>
        <b>
          {name}
          {blocked && ' 🚫'}
        </b>
        {tags.length > 0 && <i className="wTag">{tags.join(' · ')}</i>}
      </Person>
    );
  });
}

type PersonProps = {
  isNew: boolean;
  className: string;
  style: React.CSSProperties;
  onPoke: (player: Element) => void;
  children: React.ReactNode;
};

function Person({ isNew, className, style, onPoke, children }: PersonProps) {
  const [arrived] = useState(isNew);
  return (
    <button
      type="button"
      className={`wP${className}${arrived ? ' new' : ''}`}
      style={style}
      onClick={(event) => onPoke(event.currentTarget)}
    >
      <span className="wPSay" />
      {children}
    </button>
  );
}

function Snow() {
  const [flakes] = useState(() =>
    Array.from({ length: SNOWFLAKES }, () => {
      const upTo = (max: number, digits = 1) => (Math.random() * max).toFixed(digits);
      return {
        left: `${upTo(100)}%`,
        fontSize: `${10 + Number(upTo(18, 0))}px`,
        animationDuration: `${6 + Number(upTo(8))}s,${2 + Number(upTo(3))}s`,
        animationDelay: `-${upTo(12)}s,-${upTo(3)}s`,
      };
    }),
  );
  return (
    <div className="wSnow" aria-hidden="true">
      {flakes.map((style, index) => (
        <i key={index} style={style}>
          ❄
        </i>
      ))}
    </div>
  );
}
