// The lobby of Blind Draw: a card per team with its name and QR codes
import { useEffect, useRef, useState } from 'react';
import { QrCode } from '../QrCode';
import { type Player } from '../ProfileForm';
import { useT, type Translate } from '../texts';
import {
  guidesOf,
  hasDrawer,
  shortName,
  withAvatar,
  type Blocked,
  type HostGame,
  type HostTeam,
  type HostTeams,
} from './game';
import { drawerUrl, guideUrl, invitation } from './links';
import { net } from '../session/connection';
import { isOnline, splitAvatar, teamName, teamsOf } from '../rules/teams';
import { copyText } from '../browser';
import { I18N } from '../../i18n';

type Props = { room: string; watch: boolean; game: HostGame; teams: HostTeams; blocked: Blocked };

export function TeamCards(props: Props) {
  const letters: string[] = teamsOf(props.game);
  return (
    <div className="joinBox" id="joinBox" data-n={letters.length}>
      {letters.map((team, index) => (
        <TeamCard key={team} {...props} team={team} number={index + 1} />
      ))}
    </div>
  );
}

function TeamCard({ room, watch, game, teams, blocked, team, number }: Props & { team: string; number: number }) {
  const t = useT();
  const online: boolean = isOnline(game);
  const stored = teams[team];
  const joined = hasDrawer(stored, blocked);
  const name: string = teamName(teams, team);
  const [avatar, text] = splitAvatar(name);
  const drawer = drawerUrl(room, team);
  const guide = guideUrl(room, team);

  const otherName = async () => {
    const count: number = I18N.teamNameCount();
    const used = Object.values(teams).map(({ nameIdx }) => nameIdx);
    let nameIdx: number;
    do nameIdx = Math.floor(Math.random() * count);
    while (used.includes(nameIdx));
    await net.update(room, `teams/${team}`, { nameIdx, name: null });
  };
  return (
    <div className={`joinCol${joined ? ' joined' : ''}`} data-team={team}>
      <div className="nameRow">
        <span className="teamAv">{avatar}</span>
        <TeamName
          team={team}
          name={name}
          text={text}
          fixed={watch}
          onChange={(next) => void net.set(room, `teams/${team}/name`, next)}
        />
        {!watch && (
          <button type="button" className="dice" data-team={team} title="🎲" onClick={() => void otherName()}>
            🎲
          </button>
        )}
      </div>
      <div className="qrPair">
        <div className="qrCell drawCell">
          {online && <div className="roleLbl">{t('drawerLbl')}</div>}
          <QrCode id={`qr${team}`} url={drawer} />
          <a id={`link${team}`} target="_blank" href={drawer}>
            {drawer}
          </a>
          <div id={`st${team}`} className={`st${joined ? ' on' : ''}`}>
            <DrawerStatus team={stored} joined={joined} />
          </div>
          {!online && guidesOf(stored, blocked).length > 0 && (
            <GuideStatus id={`gst${team}`} team={stored} blocked={blocked} />
          )}
        </div>
        {online && (
          <div className="qrCell guideCell">
            <div className="roleLbl">{t('guideLbl')}</div>
            <QrCode id={`gqr${team}`} url={guide} />
            <a id={`glink${team}`} target="_blank" href={guide}>
              {guide}
            </a>
            <GuideStatus id={`gst${team}`} team={stored} blocked={blocked} />
          </div>
        )}
      </div>
      {online && !watch && (
        <CopyButton
          team={team}
          label={t('copyTeam', { n: number })}
          text={() => invitation(room, game, teams, team)}
          share
        />
      )}
    </div>
  );
}

const nameOf = (player: Player | undefined, t: Translate) =>
  withAvatar(player) + (player?.host ? ` (${t('hostTag')})` : '');

function DrawerStatus({ team, joined }: { team?: HostTeam; joined: boolean }) {
  const t = useT();
  const who = nameOf(team?.who, t);
  if (joined) return <>{who ? `✏️ ${who}` : t('connected')}</>;
  if (team?.online) return <>{(who && `${who} · `) + t('plStBlocked')}</>;
  return <>{t('notJoined')}</>;
}

function GuideStatus({ id, team, blocked }: { id: string; team?: HostTeam; blocked: Blocked }) {
  const t = useT();
  const guides = guidesOf(team, blocked);
  const names = guides.map((guide) => team?.gwho?.[guide]).filter((who) => shortName(who));
  let text = t('notJoined');
  if (names.length) {
    text = `🗣️ ${names.map((who) => nameOf(who, t)).join(', ')}`;
    if (guides.length > names.length) text += ` +${guides.length - names.length}`;
  } else if (guides.length) text = t('guidesOn', { n: guides.length });
  return (
    <div id={id} className={`st${guides.length ? ' on' : ''}`}>
      {text}
    </div>
  );
}

type NameProps = { team: string; name: string; text: string; fixed: boolean; onChange: (name: string) => void };

// A click on the name changes it: Enter or a click elsewhere keeps the new one, Escape the old one.
function TeamName({ team, name, text, fixed, onChange }: NameProps) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (editing) input.current!.select();
  }, [editing]);
  const finish = (keep: boolean) => {
    if (!editing) return;
    const next = input.current!.value.trim();
    setEditing(false);
    if (keep && next && next !== name) onChange(next);
  };
  return (
    <b
      id={`nm${team}`}
      className={`t${team} teamNameEdit`}
      tabIndex={0}
      title={fixed ? undefined : t('renameHint')}
      onClick={() => {
        if (!fixed) setEditing(true);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target === event.currentTarget && !fixed) setEditing(true);
      }}
    >
      {editing ? (
        <input
          ref={input}
          maxLength={24}
          defaultValue={name}
          autoFocus
          onBlur={() => finish(true)}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Enter') finish(true);
            if (event.key === 'Escape') finish(false);
          }}
        />
      ) : (
        <span className="nmTxt">{text}</span>
      )}
    </b>
  );
}

type CopyProps = { id?: string; team?: string; label: string; text: () => string; share?: boolean };

// Copies a text and says so for a moment. "share": opens the share sheet on a tablet or phone instead.
export function CopyButton({ id, team, label, text, share = false }: CopyProps) {
  const t = useT();
  const [copied, setCopied] = useState<{ ok: boolean } | null>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 1800);
    return () => clearTimeout(timer);
  }, [copied]);
  const onClick = async () => {
    if (share && 'share' in navigator && matchMedia('(pointer: coarse)').matches)
      await navigator.share({ title: 'Santa Picasso', text: text() }).catch(() => {});
    else setCopied({ ok: await copyText(text()) });
  };
  return (
    <button id={id} type="button" className="copyTeam" data-team={team} onClick={() => void onClick()}>
      {copied ? t(copied.ok ? 'copied' : 'copyFail') : label}
    </button>
  );
}
