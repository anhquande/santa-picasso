// Telephone: describes the picture of the player before, or in the first step a picture of one's own idea
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Rich } from '../../ui/Rich';
import { type Story, type StoryStep } from '../album/saved-games';
import { Bubble, ChatLog } from '../chat/ChatLog';
import { Composer, type ComposerHandle, type Message } from '../chat/Composer';
import { newKey, type ChatMessage } from '../chat/messages';
import { useVoicePlayer } from '../chat/voice-player';
import { VoiceButton } from '../chat/VoiceMessage';
import { GuideScreen, type Who } from '../play/layout';
import { useT } from '../texts';
import { messagesOf, type LiveTelephone, type Step } from './game';
import { useStepEnd } from './useStepEnd';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';
import { chInput } from '../rules/telephone';
import { imgSrc } from '../browser';

type Props = {
  room: string;
  game: LiveTelephone;
  step: Step;
  story: Story | null;
  who: Who;
  onDone: () => void;
  hostTools?: ReactNode; // on the page of the host
};

export function DescribeStep({ room, game, step, story, who, onDone, hostTools }: Props) {
  const t = useT();
  const { paused } = game;
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState('');
  const composer = useRef<ComposerHandle>(null);
  const player = useVoicePlayer();
  const first = step.number === 0;
  const input: StoryStep | undefined = first ? undefined : chInput(story, step.number)?.e;
  const own = story?.[`e${step.number}`];
  const mine = useMemo(() => messagesOf(own), [own]);
  const mayTalk = !paused && !finishing;

  const send = async (message: Message) => {
    const at: number = net.now();
    await net.update(room, step.path, { by: DEVICE_ID, [`msgs/${newKey(at)}`]: { ...message, at } });
    return true;
  };
  const finish = async () => {
    if (finishing) return;
    setFinishing(true);
    setError('');
    try {
      await composer.current!.flush();
      await net.update(room, step.path, { by: DEVICE_ID, done: true });
      onDone();
    } catch (problem) {
      setError((problem as Error).message);
      setFinishing(false);
    }
  };
  useStepEnd(game, true, () => void finish());

  const voice = (message: ChatMessage) => <VoiceButton message={message} onClick={() => player.play(message)} />;
  return (
    <GuideScreen
      who={who}
      role={t('chRoleDesc')}
      room={room}
      hostTools={hostTools}
      clock={{ running: true, paused, remain: game.remain, endsAt: game.endsAt }}
      status={<Rich text={t(paused ? 'pausedP' : first ? 'chIdeaHelp' : 'chSeeHelp')} />}
      chatTitle={t('chMyDesc')}
      mayTalk={mayTalk}
      chat={
        <>
          <ChatLog id="gLog" last={mine}>
            {mine.length ? (
              mine.map((message) => <Bubble key={message.key} message={message} className="out" voice={voice} />)
            ) : (
              <div className="chatEmpty">{t('chLogEmpty')}</div>
            )}
          </ChatLog>
          <Composer handle={composer} disabled={!mayTalk} placeholder={t('chDescPh')} onSend={send} />
          {error && <p className="gMicMsg bad">{error}</p>}
          <button id="gDone" type="button" className="doneBtn" disabled={!mayTalk} onClick={() => void finish()}>
            {t('chDone')}
          </button>
        </>
      }
    >
      <div className="gPane">
        <div id="gModelLbl" className="gLbl">
          {t(first ? 'chIdeaLbl' : input && !input.img ? 'chRetellLbl' : 'chSeeLbl')}
        </div>
        <div id="gModel" className="gBox">
          {input?.img ? (
            <img src={imgSrc(input.img)} alt="" />
          ) : input ? (
            <div className="chatLog chRetell">
              {messagesOf(input).map((message) => (
                <Bubble key={message.key} message={message} className="in" voice={voice} />
              ))}
            </div>
          ) : (
            <div className="chPrompt">
              <Rich text={t(first ? 'chIdeaPrompt' : 'chNoPic')} />
            </div>
          )}
        </div>
      </div>
    </GuideScreen>
  );
}
