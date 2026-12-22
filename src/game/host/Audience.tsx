// A spectator claps too: with the microphone of this device (needs HTTPS), or by tapping a button.
import { useEffect, useRef, useState } from 'react';
import { useRoom } from '../../ui/room-store';
import { useT } from '../texts';
import { kept, type Live, type Message } from './applause';
import { type HostGame } from './game';
import { getMeter } from './host-store';
import { DEVICE_ID } from '../session/device';
import { net } from '../session/connection';

const PER_TAP = 2; // claps
const FASTEST = 80; // ms between two taps
const SEND_EVERY = 400; // ms

export function Audience({ room, game }: { room: string; game: HostGame }) {
  const t = useT();
  const live = useRoom<Live>(room, 'live');
  const { round = 1, revealTeam: team, measure: seconds = 8 } = game;
  const [mode, setMode] = useState(kept.fan);
  const [joining, setJoining] = useState(false);
  const [message, setMessage] = useState<Message | null>(null); // while something is measured
  const [tapping, setTapping] = useState(false);
  const busy = useRef(false);
  const heard = useRef<number | undefined>(live?.at); // the last start that this device has answered
  const tap = useRef(() => {});
  const lastTap = useRef(0);

  const join = async () => {
    setJoining(true);
    busy.current = true;
    try {
      await getMeter().init();
      setMessage({ key: 'fanQuiet' });
      await getMeter().calibrate(1200);
      kept.fan = 'mic';
    } catch {
      kept.fan = 'tap';
    }
    heard.current = live?.at; // not in the middle of a measurement
    busy.current = false;
    setMode(kept.fan);
    setMessage(null);
    setJoining(false);
  };

  const listen = async () => {
    busy.current = true;
    setMessage({ key: 'fanQuiet' });
    await getMeter()
      .calibrate(1400)
      .catch(() => {});
    busy.current = false;
    setMessage(null);
  };

  const clap = async () => {
    busy.current = true;
    const path = `fans/${round}/${team}/${DEVICE_ID}`;
    let sent = 0;
    const put = (claps: number) => {
      setMessage({ key: 'fanMine', params: { n: claps } });
      if (Date.now() - sent <= SEND_EVERY) return;
      sent = Date.now();
      net.set(room, path, claps).catch(() => {});
    };
    let claps = 0;
    try {
      if (mode === 'mic') claps = (await getMeter().measure(seconds * 1000, (now) => put(now.claps))).claps;
      else {
        tap.current = () => {
          claps += PER_TAP;
          put(claps);
        };
        put(0);
        setTapping(true);
        await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
        tap.current = () => {};
        setTapping(false);
      }
      sent = 0;
      put(claps);
    } catch {
      // the microphone is gone: nothing is added
    }
    busy.current = false;
  };

  useEffect(() => {
    if (!mode || busy.current || !live || live.r !== round || live.t !== team) return;
    if (live.k === 'quiet' && mode === 'mic') void listen();
    else if (live.k === 'clapNow' && live.at !== heard.current) {
      heard.current = live.at;
      void clap();
    }
  }, [live]);
  useEffect(() => {
    if (!busy.current) setMessage(null);
  }, [round, team]);

  const waiting: Message | null = mode && { key: mode === 'mic' ? 'fanMic' : 'fanTap' };
  const shown = message || waiting;
  return (
    <div id="fanBox" className="fanBox">
      {!mode && (
        <button id="btnFanJoin" type="button" className="big" disabled={joining} onClick={() => void join()}>
          {t('fanJoin')}
        </button>
      )}
      <div id="fanMsg" className="fanMsg">
        {shown && t(shown.key, shown.params)}
      </div>
      {tapping && (
        <button
          id="btnFanTap"
          type="button"
          className="fanTap"
          onPointerDown={(event) => {
            event.preventDefault();
            const now = performance.now();
            if (now - lastTap.current < FASTEST) return;
            lastTap.current = now;
            tap.current();
          }}
        >
          {t('fanTapBtn')}
        </button>
      )}
    </div>
  );
}
