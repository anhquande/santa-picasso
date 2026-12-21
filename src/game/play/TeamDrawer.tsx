// Blind Draw: the board of a team. Online there is a chat with the hints, and the guides see the drawing live.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { LanguageSwitch } from '../../ui/LanguageSwitch';
import { Rich } from '../../ui/Rich';
import { useRoom } from '../../ui/room-store';
import { DrawingBoard } from '../board/DrawingBoard';
import { DrawingTools } from '../board/DrawingTools';
import { useDrawing } from '../board/useDrawing';
import { BoardChat, useFolded } from '../chat/BoardChat';
import { useMessages, type ChatMessage } from '../chat/messages';
import { useVoicePlayer } from '../chat/voice-player';
import { clapsOf, winnersOf } from '../album/saved-games';
import { useT } from '../texts';
import { isRunning, type RoomTeams, type TeamGame } from './game';
import { useBench, useLeaveGuard, useTimeUp } from './hooks';
import { AfterGame, FullscreenButton, HelpButton, HoldBackButton, ModeIcon, RoomChip, RoundTimer } from './parts';
import { type Play } from './play-store';

const LIVE_EVERY = 700; // ms

// The strokes of the round are kept in the browser: loading the page again must not lose the drawing.
const strokesOf = (room: string, team: string) => `santa-strokes:${room}:${team}:`;
function forgetStrokes(start: string, keep = '') {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(start) && key !== keep)
    .forEach((key) => localStorage.removeItem(key));
}
function saveStrokes(key: string, strokes: string) {
  try {
    localStorage.setItem(key, strokes);
  } catch {
    // storage full: the drawing is still on the board
  }
}

export function TeamDrawer({ room, team, stopPresence }: Play) {
  const t = useT();
  const loadedGame = useRoom<TeamGame>(room, 'game');
  const game = loadedGame || {};
  const teams = useRoom<RoomTeams>(room, 'teams') || {};
  const device = useRoom<string>(room, `teams/${team}/device`);
  const { phase, round = 0, gameId = '', restartId = 0, paused = false } = game;
  const online: boolean = isOnline(game);
  const { blocked, benched } = useBench(room, game);
  const name: string = teamName(teams, team);

  // Another device has taken this place: it stays that way until the page is loaded again.
  const [replaced, setReplaced] = useState(false);
  useEffect(() => {
    if (!device || device === DEVICE_ID) return;
    setReplaced(true);
    stopPresence();
  }, [device, stopPresence]);
  useLeaveGuard(replaced || phase === 'final' ? null : t('leaveBoard'));
  useEffect(() => {
    if (loadedGame && !followGame(room, 'team', loadedGame)) setHelpCtx(loadedGame, 'draw');
  }, [room, loadedGame]);

  const prefix = strokesOf(room, team);
  const key = `${prefix}${gameId}:${round}`;
  const [sent, setSent] = useState(''); // key of the round whose drawing was handed in
  const [sending, setSending] = useState(false);
  const mayDraw = phase === 'drawing' && sent !== key && !replaced && !benched;

  const changed = useRef(false); // since the last live picture
  const drawing = useDrawing({
    enabled: mayDraw && !paused,
    onChange: () => {
      changed.current = true;
      saveStrokes(key, board.current!.serialize());
    },
    onDraw: () => (changed.current = true),
  });
  const { board } = drawing.refs;

  // ---- the board of the round ----
  const opened = useRef({ key: '', restartId: 0 });
  useEffect(() => forgetOtherRooms(room), [room]);
  useEffect(() => {
    if (replaced || benched) return;
    if (phase === 'lobby') {
      opened.current.key = '';
      if (!board.current!.isEmpty()) board.current!.clear();
      forgetStrokes(prefix);
    }
    if (phase !== 'drawing' && phase !== 'collect') return;
    const again = opened.current.key === key;
    const restarted = again && phase === 'drawing' && opened.current.restartId !== restartId;
    if (again && !restarted) return;
    opened.current = { key, restartId };
    if (restarted) {
      localStorage.removeItem(key);
      setSent('');
    }
    forgetStrokes(prefix, key);
    board.current!.load(localStorage.getItem(key) || '[]');
    changed.current = true;
  }, [phase, key, prefix, restartId, replaced, benched, board]);

  // ---- handing in ----
  const handingIn = useRef('');
  const handIn = async () => {
    if (!round || handingIn.current === key || sent === key || replaced || benched) return;
    handingIn.current = key;
    drawing.finishSticker();
    setSent(key);
    const path = `drawings/${round}/${team}`;
    // Back after the drawing was handed in: the empty board must not replace it.
    if (!board.current!.isEmpty() || !(await net.get(room, path))) {
      setSending(true);
      await net.set(room, path, board.current!.exportImage());
      setSending(false);
    }
    handingIn.current = '';
  };
  const hand = useRef(handIn);
  useEffect(() => {
    hand.current = handIn;
  });
  useEffect(() => {
    if (phase === 'collect') void hand.current();
  }, [phase, key, benched, replaced]);
  useTimeUp(game.endsAt, mayDraw && !paused, () => void hand.current());

  // ---- the live picture for the guides ----
  const live = online && mayDraw;
  useEffect(() => {
    if (!live) return;
    changed.current = true;
    const timer = setInterval(() => {
      if (!changed.current || document.hidden) return;
      changed.current = false;
      net.set(room, `stream/${team}`, { img: board.current!.snapshot(), r: round, at: net.now() }).catch(() => {});
    }, LIVE_EVERY);
    return () => clearInterval(timer);
  }, [live, room, team, round, board]);

  const withChat = online && !replaced && !benched;
  const [folded, setFolded] = useFolded();
  return (
    <section id="player" className="screen">
      <div className="pTop">
        <HoldBackButton />
        <div id="pTeam" className={`pTeam ${team}`}>
          {name}
        </div>
        <ModeIcon />
        <RoomChip room={room} />
        <RoundTimer
          id="pTimer"
          running={phase === 'drawing' && !replaced && !benched}
          paused={paused}
          remain={game.remain}
          endsAt={game.endsAt}
        />
        <div className="tools">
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
        <DrawingBoard
          drawing={drawing}
          chat={!withChat ? 'none' : folded ? 'folded' : 'open'}
          cover={
            mayDraw && !paused ? null : (
              <Cover
                {...{ room, team, teams, game, blocked, benched, replaced, sending }}
                waiting={sent === key || phase === 'collect'}
              />
            )
          }
        />
        {withChat && (
          <Hints
            key={round}
            path={isRunning(game) ? `chat/${round}/${team}` : null}
            room={room}
            autoplay={phase === 'drawing'}
            folded={folded}
            onFold={setFolded}
          />
        )}
      </div>
      <DrawingTools drawing={drawing} />
    </section>
  );
}

function forgetOtherRooms(room: string) {
  purgeStale('santa-strokes:', `santa-strokes:${room}:`);
}

type HintsProps = {
  room: string;
  path: string | null;
  autoplay: boolean;
  folded: boolean;
  onFold: (folded: boolean) => void;
};

function Hints({ room, path, autoplay, folded, onFold }: HintsProps) {
  const t = useT();
  const player = useVoicePlayer();
  const messages = useMessages(useRoom<Record<string, ChatMessage>>(room, path));
  const onNew = useCallback(
    (fresh: ChatMessage[]) => {
      const voice = fresh.filter((message) => message.voice).pop();
      if (voice && autoplay) player.play(voice);
    },
    [autoplay, player],
  );
  return (
    <BoardChat
      title={t('chatTitle')}
      messages={messages}
      empty={t('pChatEmpty')}
      player={player}
      folded={folded}
      onFold={onFold}
      onNew={onNew}
    />
  );
}

type CoverProps = {
  room: string;
  team: string;
  teams: RoomTeams;
  game: TeamGame;
  blocked: boolean;
  benched: boolean;
  replaced: boolean;
  sending: boolean;
  waiting: boolean; // for the other teams
};

// What lies over the board while nobody may draw
function Cover({ room, team, teams, game, blocked, benched, replaced, sending, waiting }: CoverProps): ReactNode {
  const t = useT();
  const { phase, round = 0, scores = {} } = game;
  if (replaced) return <Rich text={t('replaced')} />;
  if (benched) return <Rich text={t(blocked ? 'blkSpect' : 'blkNext')} />;
  if (sending) return t('sending');
  if (!phase || phase === 'lobby')
    return (
      <Rich text={t(isOnline(game) ? 'waitStartOnline' : 'waitStart')} params={{ team: teamName(teams, team), room }} />
    );
  if (phase === 'drawing' || phase === 'collect') return <Rich text={t(waiting ? 'waitOthers' : 'pausedP')} />;
  if (phase === 'reveal') return <Rich text={t(game.revealTeam === team ? 'judgingYou' : 'judgingOther')} />;

  const letters: string[] = teamsOf(game);
  if (phase === 'roundEnd')
    return (
      <>
        <RoundResult game={game} team={team} />
        <Scores
          {...{ letters, team, teams }}
          points={(letter) => clapsOf(game.results?.[round] || {}, letter)}
          icon="👏"
        />
      </>
    );
  const claps = (letter: string) => totalClaps(game.results, letter) as number;
  const points = (letter: string) => scores[letter] || 0;
  return (
    <>
      <FinalResult letters={letters} team={team} points={points} />
      <Scores {...{ letters, team, teams, points, claps }} icon="⭐" />
      {game.archive && <br />}
      <AfterGame room={room} archive={game.archive} />
    </>
  );
}

export function RoundResult({ game, team }: { game: TeamGame; team: string }) {
  const t = useT();
  const { round = 0, results } = game;
  const result = results?.[round] || {};
  const winners = result.winner ? winnersOf(result) : [];
  const text = winners.includes(team)
    ? winners.length > 1
      ? 'youTieRound'
      : 'youWinRound'
    : result.winner === 'draw'
      ? 'roundDrawP'
      : 'loseRound';
  return <Rich text={t(text, { r: round })} />;
}

type FinalProps = { letters: string[]; team: string; points: (letter: string) => number };

export function FinalResult({ letters, team, points }: FinalProps) {
  const t = useT();
  const best: string[] = topTeams(letters, points);
  return <Rich text={t(best.includes(team) ? 'youChamp' : best.length ? 'otherChamp' : 'drawP')} />;
}

type ScoresProps = {
  letters: string[];
  team: string;
  teams: RoomTeams;
  points: (letter: string) => number;
  claps?: (letter: string) => number; // decides between teams with the same points
  icon: string;
};

function Scores({ letters, team, teams, points, claps, icon }: ScoresProps) {
  const ranking = [...letters].sort((a, b) => points(b) - points(a) || (claps ? claps(b) - claps(a) : 0));
  return (
    <div className="pScores">
      {ranking.map((letter) => (
        <span key={letter} className={letter === team ? 'me' : ''}>
          {teamName(teams, letter)}: {points(letter)} {icon}
          {claps && ` (${claps(letter)} 👏)`}
        </span>
      ))}
    </div>
  );
}
