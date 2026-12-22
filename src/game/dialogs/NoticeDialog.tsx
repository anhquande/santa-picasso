// 📣 The host writes a message to every device in the room -> rooms/<room>/notice = {id, text, at, seen}
import { useEffect, useRef, useState } from 'react';
import { Dialog } from '../../ui/Dialog';
import { useRoom } from '../../ui/room-store';
import { useT, useTexts } from '../texts';
import { NT_MAX } from '../session/notice';
import { net } from '../session/connection';
import { isMobile } from '../browser';

type Notice = { id: string; text: string; at: number; seen?: Record<string, true> };

const clock = (time: number) => new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export function NoticeDialog({ room, onClose }: { room: string; onClose: () => void }) {
  const t = useT();
  const { ntQuick } = useTexts();
  const last = useRoom<Notice>(room, 'notice');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!isMobile()) textRef.current?.focus(); // no keyboard over the quick messages on a phone
  }, []);

  const send = async () => {
    const words = text.trim();
    if (!words) return textRef.current?.focus();
    setSending(true);
    try {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      await net.set(room, 'notice', { id, text: words, at: net.now() } satisfies Notice);
      onClose();
    } catch (error) {
      alert((error as Error).message);
      setSending(false);
    }
  };

  return (
    <Dialog easyClose={false} labelledBy="ntHead" onClose={onClose}>
      <div className="modalBox ntBox">
        <h2 id="ntHead">{t('ntHead')}</h2>
        <p className="ntHint">{t('ntHint')}</p>
        <div id="ntQuick" className="ntQuick">
          {ntQuick.map((message) => (
            <button
              key={message}
              type="button"
              className="qMsg"
              onClick={() => {
                setText(message);
                textRef.current?.focus();
              }}
            >
              {message}
            </button>
          ))}
        </div>
        <textarea
          ref={textRef}
          id="ntText"
          maxLength={NT_MAX}
          rows={3}
          placeholder={t('ntPh')}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void send();
          }}
        />
        <p id="ntLast" className="ntLast">
          {last?.text && t('ntLast', { time: clock(last.at), n: Object.keys(last.seen || {}).length, text: last.text })}
        </p>
        <div className="hostBtns">
          <button id="ntSend" type="button" className="big" disabled={sending} onClick={() => void send()}>
            {t('ntSend')}
          </button>
          <button id="ntClose" type="button" className="big secondary" onClick={onClose}>
            {t('fbClose')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
