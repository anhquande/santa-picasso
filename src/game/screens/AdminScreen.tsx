// Admin page: all rooms (jump in, keep, delete), their saved games, and the feedback from the 💬 dialog
import { useEffect, useRef, useState } from 'react';
import { LOCALE, useLang } from '../../ui/useLang';
import { dialogs } from '../dialogs';
import { buildPdf } from '../album/export-pdf';
import { buildZip } from '../album/export-zip';
import { loadGame, when, type SavedGame, type Team as SavedTeam } from '../album/saved-games';
import { ExportButton, forgetFiles } from '../ExportButton';
import { useT, type TextKey } from '../texts';
import { savePin } from '../session/host-pin';
import { net } from '../session/connection';
import { ALL_TEAMS, teamName, teamsOf } from '../rules/teams';
import { navBack } from '../navigation';
import { KEEP_HOURS, cleanupRooms, expiresAt, isActive, isJunk } from '../admin';
import { I18N } from '../../i18n';

type Team = SavedTeam & { online?: boolean };
// As net.listRooms() returns it: null for every part that is missing or could not be read
type Parts = {
  created: number;
  seen: number;
  phase: string;
  round: number;
  totalRounds: number;
  teamCount: number;
  teams: Record<string, Team>;
  host: { online?: boolean };
  hist: Record<string, SavedGame>;
  keep: boolean;
  closed: unknown;
  ref: string;
};
type Room = { code: string } & { [Part in keyof Parts]?: Parts[Part] | null };

const REFRESH = 10_000; // ms
const lastSaved = (room: Room) => Math.max(0, ...Object.values(room.hist || {}).map(({ at }) => at || 0));

function useDate() {
  const locale = LOCALE[useLang()];
  return (time?: number | null) =>
    time ? new Date(time).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' }) : '–';
}

const toggled = (set: Set<string>, code: string, on = !set.has(code)) => {
  const next = new Set(set);
  if (on) next.add(code);
  else next.delete(code);
  return next;
};

export function AdminScreen() {
  const t = useT();
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<Set<string>>(new Set()); // rooms that show their saved games
  const [error, setError] = useState<{ key: TextKey; text: string } | null>(null);
  const [cleaned, setCleaned] = useState<string[]>([]);
  const [loads, setLoads] = useState(0);
  const fail = (key: TextKey) => (problem: unknown) => setError({ key, text: (problem as Error).message });

  const changes = useRef(0);
  const load = async () => {
    const before = changes.current;
    let list: Room[];
    try {
      list = await net.listRooms();
      setError(null);
    } catch (problem) {
      return fail('admLoadErr')(problem);
    }
    try {
      const gone: string[] = await cleanupRooms(list);
      if (gone.length) {
        list = list.filter(({ code }) => !gone.includes(code));
        setCleaned(gone);
      }
    } catch (problem) {
      fail('admDelErr')(problem);
    }
    if (changes.current !== before) return; // read before the change, so it may show the old state
    list.sort((a, b) => Number(isActive(b)) - Number(isActive(a)) || (b.created || 0) - (a.created || 0));
    setRooms(list);
    setSelected((now) => new Set([...now].filter((code) => list.some((room) => room.code === code))));
    setLoads((now) => now + 1);
  };
  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), REFRESH);
    return () => clearInterval(timer);
  }, []);

  const change = (code: string, patch: Partial<Room>) => {
    changes.current++;
    setRooms((now) => now && now.map((room) => (room.code === code ? { ...room, ...patch } : room)));
  };

  const toggleKeep = async ({ code, keep }: Room) => {
    try {
      await net.set(code, 'keep', keep ? null : true);
      change(code, { keep: !keep });
      if (!keep) return;
      // Not kept any more: the full time until it is deleted starts now.
      const seen = net.now();
      change(code, { seen });
      await net.set(code, 'seen', seen);
    } catch (problem) {
      fail('noteErr')(problem);
    }
  };

  const remove = async (codes: string[]) => {
    const active = (rooms || []).filter((room) => codes.includes(room.code) && isActive(room)).length;
    const yes = await dialogs.confirm({
      title: () => I18N.t('admDelTitle', { n: codes.length }),
      text: () =>
        I18N.t('admDelText', { rooms: codes.join(', ') }) + (active ? ' ' + I18N.t('admDelActive', { n: active }) : ''),
      danger: true,
    });
    if (!yes) return;
    try {
      await Promise.all(codes.map((code) => net.removeRoom(code)));
    } catch (problem) {
      return fail('admDelErr')(problem);
    }
    await load();
  };

  const list = rooms || [];
  const junk = list.filter(isJunk);
  // Where the hosts come from (?ref= when the room was created)
  const sources = new Map<string, number>();
  for (const { ref } of list) if (ref) sources.set(ref, (sources.get(ref) || 0) + 1);

  return (
    <section id="admin" className="screen">
      <div className="adminWrap">
        <div className="adminBar">
          <h1>{t('adminTitle')}</h1>
          <div className="adminActions">
            <label className="selAll">
              <input
                type="checkbox"
                id="admAll"
                checked={list.length > 0 && selected.size === list.length}
                onChange={(event) => setSelected(new Set(event.target.checked ? list.map(({ code }) => code) : []))}
              />{' '}
              <span>{t('selectAll')}</span>
            </label>
            <button
              id="admJunk"
              type="button"
              className="ghost"
              title={t('selectJunkTip')}
              disabled={!junk.length}
              onClick={() => setSelected(new Set(junk.map(({ code }) => code)))}
            >
              {t('selectJunk', { n: junk.length })}
            </button>
            <button
              id="admDelSel"
              type="button"
              className="danger"
              disabled={!selected.size}
              onClick={() => void remove([...selected])}
            >
              {t('deleteSelected', { n: selected.size })}
            </button>
            <button id="admRefresh" type="button" className="ghost" onClick={() => void load()}>
              {t('refresh')}
            </button>
            <button id="admBack" type="button" className="ghost" onClick={() => navBack()}>
              {t('back')}
            </button>
          </div>
        </div>
        <div id="admSummary" className="admSummary">
          {rooms &&
            `${t('admSummary', { n: list.length, a: list.filter(isActive).length })} · ${t('admKeepInfo', { h: KEEP_HOURS })}`}
        </div>
        <div id="admRefs" className="admRefs">
          {sources.size > 0 &&
            `${t('admRefs')} ${[...sources]
              .sort((a, b) => b[1] - a[1])
              .map(([name, count]) => `${name} ${count}`)
              .join(' · ')}`}
        </div>
        <p id="admErr" className="err">
          {error && `${t(error.key)} (${error.text})`}
        </p>
        <p id="admCleaned" className="admCleaned">
          {cleaned.length > 0 && t('admCleaned', { n: cleaned.length, rooms: cleaned.join(', ') })}
        </p>
        <div className="admList">
          <table id="admTable">
            <thead>
              <tr>
                <th />
                <th>{t('admRoom')}</th>
                <th>{t('admStatus')}</th>
                <th>{t('admWho')}</th>
                <th>{t('admPhase')}</th>
                <th>{t('admCreated')}</th>
                <th>{t('admJump')}</th>
                <th>{t('admAlbums')}</th>
                <th>{t('admKeep')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {list.map((room) => (
                <RoomRows
                  key={room.code}
                  room={room}
                  selected={selected.has(room.code)}
                  open={open.has(room.code)}
                  onSelect={(on) => setSelected((now) => toggled(now, room.code, on))}
                  onOpen={() => setOpen((now) => toggled(now, room.code))}
                  onKeep={() => toggleKeep(room)}
                  onRemove={() => void remove([room.code])}
                  onError={fail}
                />
              ))}
              {rooms && !rooms.length && (
                <tr>
                  <td colSpan={10} className="empty">
                    {t('admEmpty')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <h2 className="admFbH">{t('fbAdmin')}</h2>
        <a className="ideasLink admIdeas" href="feedback.html?tab=map" target="_blank" rel="noopener">
          {t('ideasAdm')}
        </a>
        <FeedbackList loads={loads} />
      </div>
    </section>
  );
}

// 🖥️ An admin needs no PIN: the PIN of the room is saved on this device before its host screen opens.
async function openHost(code: string) {
  const tab = window.open('', '_blank'); // now, a browser blocks it after the waiting time
  try {
    const hash = await net.get(code, 'pin');
    if (typeof hash === 'string' && hash) savePin(code, hash);
  } catch {
    // the host screen will ask for the PIN
  }
  (tab || window).location.href = `?host=${code}`;
}

type RowProps = {
  room: Room;
  selected: boolean;
  open: boolean;
  onSelect: (on: boolean) => void;
  onOpen: () => void;
  onKeep: () => Promise<void>;
  onRemove: () => void;
  onError: (key: TextKey) => (problem: unknown) => void;
};

function RoomRows({ room, selected, open, onSelect, onOpen, onKeep, onRemove, onError }: RowProps) {
  const t = useT();
  const date = useDate();
  const [keeping, setKeeping] = useState(false);
  const { code, phase, keep } = room;
  const teams = room.teams || {};
  const active = isActive(room);
  const names: string[] = teamsOf(room);
  const saved = Object.keys(room.hist || {}).length;
  const dot = (online: boolean | undefined, label: string) => (
    <span key={label} className={`dot${online ? ' on' : ''}`}>
      {label}
    </span>
  );
  const round = room.round && room.totalRounds && phase !== 'lobby' ? ` (${room.round}/${room.totalRounds})` : '';

  return (
    <>
      <tr className={active ? 'active' : ''}>
        <td>
          <input
            type="checkbox"
            className="admChk"
            checked={selected}
            onChange={(event) => onSelect(event.target.checked)}
          />
        </td>
        <td className="code">{code}</td>
        <td>
          <span className={`badge ${active ? 'on' : 'off'}`}>{t(active ? 'admActive' : 'admIdle')}</span>
        </td>
        <td className="who">
          {dot(room.host?.online, '🖥️')}
          {names.map((name) => dot(teams[name]?.online, name))}
        </td>
        <td>{room.closed ? t('ph_closed') : phase ? t(`ph_${phase}` as TextKey) + round : '–'}</td>
        <td>{date(room.created)}</td>
        <td className="jump">
          <a
            className="jumpBtn"
            target="_blank"
            href={`?host=${code}`}
            title={t('admOpenHost')}
            onClick={(event) => {
              event.preventDefault();
              void openHost(code);
            }}
          >
            🖥️ C
          </a>
          {names.map((name) => (
            <a key={name} className={`jumpBtn t${name}`} target="_blank" href={`?room=${code}&team=${name}&auto=1`}>
              ✏️ {name}
            </a>
          ))}
          <a className="jumpBtn" target="_blank" href={`?watch=${code}`}>
            👀
          </a>
        </td>
        <td className="albCol">
          {saved ? (
            <button
              type="button"
              className={`jumpBtn albToggle${open ? ' open' : ''}`}
              title={t('admAlbumTip', { n: saved, date: date(lastSaved(room)) })}
              onClick={onOpen}
            >
              📸 {saved} {open ? '▴' : '▾'}
            </button>
          ) : (
            '–'
          )}
        </td>
        <td className="keepCol">
          <button
            type="button"
            className={`keepBtn${keep ? ' on' : ''}`}
            title={t(keep ? 'keepOffTip' : 'keepTip', { h: KEEP_HOURS })}
            disabled={keeping}
            onClick={async () => {
              setKeeping(true);
              await onKeep();
              setKeeping(false);
            }}
          >
            📌 {t(keep ? 'kept' : 'keepBtn')}
          </button>
          {!keep && (
            <div className="keepLeft">
              {active
                ? t('keepActive')
                : t('keepLeft', { h: Math.max(0, Math.ceil((expiresAt(room) - net.now()) / 3600e3)) })}
            </div>
          )}
        </td>
        <td>
          <button type="button" className="danger small admDel" onClick={onRemove}>
            🗑️ {t('delete')}
          </button>
        </td>
      </tr>
      {open && saved > 0 && (
        <tr className="histRow">
          <td />
          <td colSpan={9}>
            <div className="histList">
              {Object.entries(room.hist!)
                .sort(([, a], [, b]) => (b.at || 0) - (a.at || 0))
                .map(([id, game]) => (
                  <SavedGameLine key={id} code={code} id={id} game={game} onError={onError} />
                ))}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

type SavedProps = { code: string; id: string; game: SavedGame; onError: RowProps['onError'] };

function SavedGameLine({ code, id, game, onError }: SavedProps) {
  const t = useT();
  const lang = useLang();
  const [note, setNote] = useState(game.note || '');
  const [noteState, setNoteState] = useState<'' | 'saved' | 'fail'>('');
  const stored = useRef(note);
  useEffect(() => {
    if (noteState !== 'saved') return;
    const timer = setTimeout(() => setNoteState(''), 1500);
    return () => clearTimeout(timer);
  }, [noteState]);

  const saveNote = async () => {
    const text = note.trim().slice(0, 300);
    if (text === stored.current) return;
    setNoteState('');
    try {
      await net.set(code, `historyIdx/${id}/note`, text || null);
      stored.current = text;
      // The note is printed in the files
      forgetFiles(`${code}/${id}/`);
      setNoteState('saved');
    } catch (problem) {
      setNoteState('fail');
      onError('noteErr')(problem);
    }
  };
  const file = (kind: 'pdf' | 'zip', label: string) => (
    <ExportButton
      className={`jumpBtn admDl ${kind}`}
      cacheKey={`${code}/${id}/${kind}/${lang}`}
      label={label}
      onError={onError('albumErr')}
      make={async () => {
        const data = await loadGame(code, id);
        if (!data) throw new Error('404');
        const text = stored.current || undefined;
        // Only Blind Draw has a PDF button.
        return kind === 'pdf' && !data.play ? buildPdf(code, data, text) : buildZip(code, data, text);
      }}
    />
  );

  // The texts start with a separator after the date, which is shown on its own here.
  const plain = (text: string) => text.replace(/^\s*·\s*/, '');
  const { play, scores = {} } = game;
  const names: string[] = ALL_TEAMS.slice(0, game.teamCount || 2);
  return (
    <div className="histItem">
      <span className="hDate">{when(game.at)}</span>
      <span className="hInfo">
        {play
          ? plain(t(play === 'activity' ? 'albumOptAct' : 'albumOptChain', { date: '', n: game.players || 0 }))
          : `${plain(t('albumOpt', { date: '', n: game.rounds || 0 }))} · ${names
              .map((name) => `${teamName(game.teams, name)} ${scores[name] || 0}⭐`)
              .join(' · ')}`}
      </span>
      <input
        className={`admNote ${noteState}`}
        maxLength={300}
        placeholder={t('notePh')}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        onBlur={() => void saveNote()}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
      />
      <span className="hBtns">
        <a className="jumpBtn" target="_blank" href={`?album=${code}&s=${id}`}>
          📸 {t('admView')}
        </a>
        {!play && file('pdf', '📄 PDF')}
        {file('zip', `📦 ${t('images')}`)}
      </span>
    </div>
  );
}

type Feedback = {
  k: string;
  t?: number;
  stars?: number;
  again?: 'yes' | 'maybe' | 'no';
  text?: string;
  lang?: string;
  scr?: string;
  room?: string;
  ref?: string;
  mob?: boolean;
};
const AGAIN = { yes: '👍', maybe: '🤔', no: '👎' };

// "loads" counts the refreshes of the page
function FeedbackList({ loads }: { loads: number }) {
  const t = useT();
  const date = useDate();
  const [list, setList] = useState<Feedback[]>([]);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const all: Feedback[] = await net.listFeedback();
      setList(all.sort((a, b) => (b.t || 0) - (a.t || 0)));
      setError('');
    } catch (problem) {
      setError((problem as Error).message);
    }
  };
  useEffect(() => {
    if (loads) void load();
  }, [loads]);

  if (error)
    return (
      <div id="admFeedback" className="admFeedback">
        {t('fbErr')} ({error})
      </div>
    );
  const stars = list.flatMap((item) => item.stars || []);
  const again = list.flatMap((item) => item.again || []);
  const average = stars.length ? (stars.reduce((sum, count) => sum + count, 0) / stars.length).toFixed(1) : '–';
  const yes = again.length
    ? `${Math.round((100 * again.filter((answer) => answer === 'yes').length) / again.length)}%`
    : '–';
  return (
    <div id="admFeedback" className="admFeedback">
      {loads > 0 && <p className="admFbSum">{t('fbSummary', { n: list.length, avg: average, yes })}</p>}
      {list.map((item) => (
        <div key={item.k} className="admFbItem">
          <div className="admFbHead">
            {item.stars ? '★'.repeat(item.stars) + '☆'.repeat(5 - item.stars) : ''} {item.again && AGAIN[item.again]}{' '}
            <span className="admFbMeta">
              {[
                date(item.t),
                item.lang || '',
                item.scr || '',
                ...(item.room ? [`🔑 ${item.room}`] : []),
                ...(item.ref ? [`ref=${item.ref}`] : []),
                ...(item.mob ? ['📱'] : []),
              ].join(' · ')}
            </span>
            <button
              type="button"
              className="jumpBtn admFbDel"
              title={t('fbDel')}
              onClick={async () => {
                if (!confirm(`${t('fbDel')}?`)) return;
                await net.removeFeedback(item.k).catch(() => {});
                await load();
              }}
            >
              🗑
            </button>
          </div>
          {item.text && <div className="admFbText">{item.text}</div>}
        </div>
      ))}
    </div>
  );
}
