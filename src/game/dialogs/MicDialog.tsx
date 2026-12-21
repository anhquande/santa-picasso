// 🎤 Microphone test of the host: a quiet moment, then 5 seconds of clapping
import { useState } from 'react';
import { Dialog } from '../../ui/Dialog';
import { useT, type TextKey } from '../texts';

type Clapping = { claps: number; above: number; remain: number };
export type Meter = {
  init(): Promise<void>;
  calibrate(ms: number): Promise<unknown>;
  measure(ms: number, onProgress: (now: Clapping) => void): Promise<{ claps: number; peak: number }>;
};
type Message = { key: TextKey; params?: Record<string, string | number>; result?: 'ok' | 'bad' };

export function MicDialog({ meter, onClose }: { meter: Meter; onClose: () => void }) {
  const t = useT();
  const [testing, setTesting] = useState(false);
  const [level, setLevel] = useState(0); // %
  const [message, setMessage] = useState<Message>({ key: 'micHint' });

  const test = async () => {
    setTesting(true);
    try {
      await meter.init();
      setMessage({ key: 'quiet' });
      await meter.calibrate(1200);
      setMessage({ key: 'micClapNow' });
      const { claps, peak } = await meter.measure(5000, (now) => {
        setLevel(Math.min(100, (now.above / 35) * 100));
        setMessage({ key: 'micLive', params: { n: now.claps, s: Math.ceil(now.remain / 1000) } });
      });
      setMessage(peak >= 6 ? { key: 'micOk', params: { n: claps }, result: 'ok' } : { key: 'micQuiet', result: 'bad' });
    } catch (error) {
      setMessage({ key: 'micBad', params: { err: (error as Error).message }, result: 'bad' });
    }
    setLevel(0);
    setTesting(false);
  };

  return (
    <Dialog easyClose={false} labelledBy="micHead" onClose={onClose}>
      <div className="modalBox micBox">
        <h2 id="micHead">{t('micTest')}</h2>
        <div id="micMsg" className={`micMsg ${message.result || ''}`}>
          {t(message.key, message.params)}
        </div>
        <div className="micBar">
          <div id="micFill" style={{ width: `${level}%` }} />
        </div>
        <div className="hostBtns">
          <button id="btnMicTest" type="button" className="big" disabled={testing} onClick={() => void test()}>
            {t('micTest')}
          </button>
          <button
            id="micClose"
            type="button"
            className="big secondary"
            onClick={() => {
              if (!testing) onClose();
            }}
          >
            OK 👍
          </button>
        </div>
      </div>
    </Dialog>
  );
}
