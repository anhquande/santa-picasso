import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useLang } from '../../ui/useLang';
import { type ChatMessage } from './messages';
import { imgSrc } from '../browser';

type BubbleProps = {
  message: ChatMessage;
  className: string; // "in" (left) or "out" (right)
  voice: (message: ChatMessage) => ReactNode;
};

export function Bubble({ message, className, voice }: BubbleProps) {
  const lang = useLang();
  const { who, img, text, at } = message;
  return (
    <div className={`bub ${className}`}>
      {who && <b className="gName">{who}</b>}
      {img ? <img className="bImg" src={imgSrc(img)} alt="" /> : message.voice ? voice(message) : <span>{text}</span>}
      {at && (
        <span className="bTime">{new Date(at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}</span>
      )}
    </div>
  );
}

// Always scrolled to the newest message. "last" changes with it.
export function ChatLog({ id, last, children }: { id: string; last: unknown; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    ref.current!.scrollTop = ref.current!.scrollHeight;
  }, [last]);
  // The keyboard of a tablet makes the log smaller.
  useEffect(() => {
    const log = ref.current!;
    const observer = new ResizeObserver(() => (log.scrollTop = log.scrollHeight));
    observer.observe(log);
    return () => observer.disconnect();
  }, []);
  return (
    <div id={id} className="chatLog" ref={ref}>
      {children}
    </div>
  );
}
