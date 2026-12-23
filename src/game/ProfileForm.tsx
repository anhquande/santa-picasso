// Name and avatar of a player, kept on this device for the next room
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from './texts';
import { DEVICE_ID } from './session/device';
import { AVATARS, avTaken, nameHolder, nameKey, nameTaken, nameTakenMsg } from './rules/people';

export type Profile = { name: string; av: string | null };
export type Player = { name?: string; av?: string; online?: boolean; host?: boolean; at?: number; editing?: boolean };
export type Players = Record<string, Player>;

type Props = {
  head: ReactNode;
  button: string;
  name?: string;
  avatar?: string | null;
  note?: ReactNode;
  players?: Players; // of the room: their names and avatars are taken
  knownName?: string; // the name this device already has in the room
  busy?: boolean;
  onSubmit: (name: string, avatar: string) => void;
  onCancel?: () => void;
  onReclaim?: (playerId: string) => Promise<void>; // "That's me": takes back the place of a player with this name
};

const lastAvatar = () => {
  try {
    return localStorage.getItem('santa-av');
  } catch {
    return null;
  }
};

// The wanted avatar if nobody has it, else the one used last time, else any free one
export function freeAvatar(players: Players | undefined, wanted?: string | null): string {
  const free: string[] = AVATARS.filter((avatar: string) => !avTaken(players, avatar, DEVICE_ID));
  if (wanted && free.includes(wanted)) return wanted;
  return free.length ? free[Math.floor(Math.random() * free.length)] : AVATARS[0];
}

export function ProfileForm(props: Props) {
  const { head, button, note, players, knownName, busy, onSubmit, onCancel, onReclaim } = props;
  const t = useT();
  const [name, setName] = useState(props.name || '');
  const [chosen, setChosen] = useState(() => props.avatar || freeAvatar(players, lastAvatar()));
  const [noName, setNoName] = useState(false);
  const [refused, setRefused] = useState(''); // the other device still answers
  const [checking, setChecking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!props.name) inputRef.current?.focus();
  }, []);

  // Someone else may take the avatar while the form is open.
  const lost = avTaken(players, chosen, DEVICE_ID);
  useEffect(() => {
    if (lost) setChosen(freeAvatar(players, lastAvatar()));
  }, [lost]);

  const typed = name.trim();
  const taken = !!typed && nameTaken(players, typed, DEVICE_ID) && nameKey(knownName) !== nameKey(typed);
  // Not the host: could be the same person on another device or in another tab
  const [holderId, holder] = ((taken && onReclaim && nameHolder(players, typed, DEVICE_ID)) || []) as [
    string?,
    Player?,
  ];
  const error = noName
    ? t('chNeedName')
    : taken && !checking && (refused || nameTakenMsg(players, typed, DEVICE_ID, !!holder));

  const submit = () => {
    if (!typed) setNoName(true);
    if (!typed || taken) return inputRef.current?.focus();
    onSubmit(typed, chosen);
  };
  const reclaim = async () => {
    setChecking(true);
    setRefused('');
    try {
      await onReclaim!(holderId!);
    } catch (problem) {
      setRefused((problem as Error).message);
    }
    setChecking(false);
  };

  return (
    <>
      <div className="chHead">{head}</div>
      <label className="chNameRow">
        <span>{t('chNameLbl')}</span>
        <input
          ref={inputRef}
          id="chName"
          className={taken ? 'bad' : ''}
          maxLength={20}
          autoComplete="off"
          placeholder={t('chNamePh')}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setNoName(false);
            setRefused('');
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) submit();
          }}
        />
      </label>
      <p className="err pfErr">{error}</p>
      {holder && (
        <button type="button" className="rjMe" disabled={checking} onClick={() => void reclaim()}>
          {checking ? t('rjChecking') : t('rjMe', { who: (holder.av ? `${holder.av} ` : '') + holder.name })}
        </button>
      )}
      <div className="chAvRow">
        <span>{t('chAvLbl')}</span>
        <div id="chAvs" className="chAvs">
          {AVATARS.map((avatar: string) => {
            const used: boolean = avTaken(players, avatar, DEVICE_ID);
            const on = avatar === chosen;
            return (
              <button
                key={avatar}
                type="button"
                className={`chAvB${on ? ' on' : ''}${used ? ' taken' : ''}`}
                disabled={used}
                aria-pressed={on}
                onClick={() => setChosen(avatar)}
              >
                {avatar}
              </button>
            );
          })}
        </div>
      </div>
      <div id="chNoteBox">{note}</div>
      <button id="chJoinBtn" type="button" className="big green" disabled={busy} onClick={submit}>
        {button}
      </button>
      {onCancel && (
        <button type="button" className="linkBtn pfCancel" onClick={onCancel}>
          {t('back')}
        </button>
      )}
    </>
  );
}
