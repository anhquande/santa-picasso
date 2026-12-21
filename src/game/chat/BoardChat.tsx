// The chat next to the drawing board: the hints for the drawer. The newest message is big; the header folds it.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from '../texts';
import { Bubble, ChatLog } from './ChatLog';
import { useNewMessages, type ChatMessage } from './messages';
import { type VoicePlayer } from './voice-player';
import { VoiceMessage } from './VoiceMessage';

const FOLDED = 'santa-chat-min';

export function useFolded() {
  const [folded, setFolded] = useState(() => localStorage.getItem(FOLDED) === '1');
  return [
    folded,
    (next: boolean) => {
      setFolded(next);
      localStorage.setItem(FOLDED, next ? '1' : '');
    },
    useCallback(() => setFolded(false), []), // opens the chat for now, without changing the choice of the player
  ] as const;
}

type Props = {
  title: string;
  messages: ChatMessage[] | undefined;
  empty: string;
  player: VoicePlayer;
  folded: boolean;
  onFold: (folded: boolean) => void;
  onNew?: (fresh: ChatMessage[]) => void;
  children?: ReactNode; // below the messages
};

export function BoardChat({ title, messages, empty, player, folded, onFold, onNew, children }: Props) {
  const t = useT();
  const [unread, setUnread] = useState(0);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!folded) setUnread(0);
  }, [folded]);
  useNewMessages(messages, (fresh) => {
    if (folded) setUnread((count) => count + fresh.length);
    // Restarts the flash.
    const { classList } = panel.current!;
    classList.remove('ping');
    void panel.current!.offsetWidth;
    classList.add('ping');
    onNew?.(fresh);
  });
  return (
    <aside id="pChat" className={`chatSide pChat${folded ? ' min' : ''}`} ref={panel}>
      <button id="pChatHead" type="button" className="chatHead" title={t('chatFold')} onClick={() => onFold(!folded)}>
        <span className="chatIco">💬</span>
        <span className="chatTitle">{title}</span>
        {folded && unread > 0 && (
          <span id="pChatBadge" className="chatBadge">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
        <span className="chatFold" aria-hidden="true" />
      </button>
      <ChatLog id="pChatLog" last={folded ? 'folded' : messages}>
        {messages?.length ? (
          messages.map((message, index) => (
            <Bubble
              key={message.key}
              message={message}
              className={index === messages.length - 1 ? 'in last' : 'in'}
              voice={(voice) => <VoiceMessage message={voice} player={player} />}
            />
          ))
        ) : (
          <div className="chatEmpty">{empty}</div>
        )}
      </ChatLog>
      {children}
    </aside>
  );
}
