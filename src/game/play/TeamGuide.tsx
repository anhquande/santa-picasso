// Blind Draw Online: the guide sees the picture and the live drawing, and sends hints by text or voice.
import { Fragment, useEffect, useMemo, type ReactNode } from 'react';
import { LanguageSwitch } from '../../ui/LanguageSwitch';
import { Rich } from '../../ui/Rich';
import { useRoom } from '../../ui/room-store';
import { clapsOf } from '../album/saved-games';
import { Bubble, ChatLog } from '../chat/ChatLog';
import { Composer, type Message } from '../chat/Composer';
import { newKey, useMessages, type ChatMessage } from '../chat/messages';
import { useVoicePlayer } from '../chat/voice-player';
import { VoiceButton } from '../chat/VoiceMessage';
import { SantaPicture } from '../SantaPicture';
import { useT, useTexts } from '../texts';
import { isRunning, type RoomTeams, type TeamGame } from './game';
import { useBench, useLeaveGuard } from './hooks';
import { HelpButton, ModeIcon, RoomChip, RoundTimer, AfterGame } from './parts';
import { type Play } from './play-store';
import { FinalResult, RoundResult } from './TeamDrawer';

export function TeamGuide({ room, team }: Play) {
  const t = useT();
  const { quickMsgs } = useTexts();
  const loadedGame = useRoom<TeamGame>(room, 'game');
  const game = loadedGame || {};
  const teams = useRoom<RoomTeams>(room, 'teams') || {};
  const { phase, round = 0, order, paused = false } = game;
  const running = isRunning(game);
  const stream = useRoom<{ r: number; img: string }>(room, `stream/${team}`);
  const handedIn = useRoom<string>(room, running ? `drawings/${round}/${team}` : null);
  const { blocked, benched } = useBench(room, game);
  const chat = `chat/${round}/${team}`;
  const messages = useMessages(useRoom<Record<string, ChatMessage>>(room, running ? chat : null));
  const player = useVoicePlayer();

  useLeaveGuard(running && phase !== 'final' ? t('leaveGuide') : null);
  useEffect(() => {
    if (loadedGame && !followGame(room, 'team', loadedGame)) setHelpCtx(loadedGame, 'guide');
  }, [room, loadedGame]);
  useMemo(() => Santa.learn(game.custom), [game.custom]);

  const picture = running && order ? order[(round - 1) % order.length] : null;
  const live = picture != null && stream?.r === round ? stream.img : null;
  const drawing = (phase !== 'drawing' && handedIn) || live;
  const mayTalk = isOnline(game) && phase === 'drawing' && !paused && !benched;

  const send = async (message: Message) => {
    if (!mayTalk) return false;
    const at: number = net.now();
    await net.set(room, `${chat}/${newKey(at)}`, { ...message, at });
    return true;
  };

  return (
    <section id="guide" className="screen">
      <div className="pTop gTop">
        <button
          id="gBack"
          type="button"
          className="pBack"
          title={t('back')}
          aria-label="Back"
          onClick={() => {
            if (leaveGuard && !leaveGuard()) return;
            leaveGuard = null;
            navBack();
          }}
        >
          ⬅
        </button>
        <div id="gTeam" className={`pTeam ${team}`}>
          {teamName(teams, team)}
        </div>
        <span id="gRole" className="gRole">
          {t('guideLbl')}
        </span>
        <ModeIcon />
        <RoomChip room={room} />
        <RoundTimer
          id="gTimer"
          running={phase === 'drawing'}
          paused={paused}
          remain={game.remain}
          endsAt={game.endsAt}
        />
        <HelpButton id="gHelp" />
        <LanguageSwitch />
      </div>
      <div className="gBody">
        <div className="gLeft">
          <div className="gMain">
            <div className="gPane">
              <div id="gModelLbl" className="gLbl">
                {t('model')}
              </div>
              <div id="gModel" className="gBox">
                {picture == null ? (
                  <div className="gEmpty">{t('gModelLater')}</div>
                ) : (
                  <>
                    <SantaPicture id={picture} className="gPicture" />
                    <div className="gPoseName">{Santa.name(picture)}</div>
                  </>
                )}
              </div>
            </div>
            <div className="gPane gLivePane">
              <div className="gLbl">
                <span>{t('liveDrawing')}</span>{' '}
                {phase === 'drawing' && drawing && !paused && (
                  <span id="gLiveDot" className="liveDot">
                    LIVE
                  </span>
                )}
              </div>
              <div className="gBox">
                {drawing ? (
                  <img id="gLive" src={imgSrc(drawing)} alt="" />
                ) : (
                  <div id="gLiveEmpty" className="gEmpty">
                    {t(picture == null ? 'gModelLater' : 'liveEmpty')}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div id="gStatus" className="gStatus">
            <Status {...{ room, team, teams, game, blocked, benched }} />
          </div>
          <div className="gAns" />
        </div>
        <aside id="gChat" className={`chatSide gChat${mayTalk ? '' : ' off'}`}>
          <div className="chatHead">
            <span className="chatIco">💬</span>
            <span className="chatTitle">{t('gChatTitle')}</span>
          </div>
          <ChatLog id="gLog" last={messages}>
            {messages?.length ? (
              messages.map((message) => (
                <Bubble
                  key={message.key}
                  message={message}
                  className="out"
                  voice={(voice) => <VoiceButton message={voice} onClick={() => player.play(voice)} />}
                />
              ))
            ) : (
              <div className="chatEmpty">{t('gLogEmpty')}</div>
            )}
          </ChatLog>
          <div id="gQuick" className="gQuick">
            {quickMsgs.map((text) => (
              <button key={text} type="button" className="qMsg" disabled={!mayTalk} onClick={() => void send({ text })}>
                {text}
              </button>
            ))}
          </div>
          <Composer disabled={!mayTalk} placeholder={t('chatPh')} onSend={send} />
        </aside>
      </div>
    </section>
  );
}

type StatusProps = {
  room: string;
  team: string;
  teams: RoomTeams;
  game: TeamGame;
  blocked: boolean;
  benched: boolean;
};

function Status({ room, team, teams, game, blocked, benched }: StatusProps): ReactNode {
  const t = useT();
  const { phase, round = 0, scores = {} } = game;
  const letters: string[] = teamsOf(game);
  const line = (points: (letter: string) => number, icon: string) => (
    <div className="gScores">
      {letters.map((letter, index) => (
        <Fragment key={letter}>
          {index > 0 && ' · '}
          <span className={letter === team ? 'me' : ''}>
            {teamName(teams, letter)}: {points(letter)} {icon}
          </span>
        </Fragment>
      ))}
    </div>
  );
  if (!isOnline(game)) return <Rich text={t('gHallMode')} />;
  if (!phase || phase === 'lobby')
    return <Rich text={t('gWaitStart')} params={{ team: teamName(teams, team), room }} />;
  if (phase === 'drawing') {
    const text = benched ? (blocked ? 'blkSpect' : 'blkNext') : game.paused ? 'pausedP' : 'gDescribe';
    return <Rich text={t(text)} />;
  }
  if (phase === 'collect') return <Rich text={t('timeUp')} />;
  if (phase === 'reveal') return <Rich text={t(game.revealTeam === team ? 'gJudgingYou' : 'judgingOther')} />;
  if (phase === 'roundEnd')
    return (
      <>
        <RoundResult game={game} team={team} />
        {line((letter) => clapsOf(game.results?.[round] || {}, letter), '👏')}
      </>
    );
  const points = (letter: string) => scores[letter] || 0;
  return (
    <>
      <FinalResult letters={letters} team={team} points={points} />
      {line(points, '⭐')}
      <AfterGame room={room} archive={game.archive} />
    </>
  );
}
