// The panel of the lobby: which game, and its settings
import { useRoom } from '../../ui/room-store';
import { dialogs } from '../dialogs';
import { type Players } from '../ProfileForm';
import { useT, type TextKey } from '../texts';
import { AgeField } from './AgeField';
import { withAvatar, type HostGame, type HostTeams } from './game';
import { editHostPlayer, HOST_PLAYS } from './host-player';
import { editSeat, playerOf, seatOf, takeSeat, type Seat } from './host-seat';
import { saveGame } from './host-store';
import { type GameKind } from './games';
import { chooseGame } from './open-room';
import { type SettingsProps } from './settings';
import { WordLists } from './WordLists';
import { type WordDeck } from './word-lists';
import { DEVICE_ID } from '../session/device';
import { type CardKind } from '../rules/cards';
import { isChain } from '../rules/kinds';
import { isOnline, nTeams, teamName, teamsOf, zeroScores } from '../rules/teams';

type Props = SettingsProps & { room: string; game: HostGame; players: Players; teams: HostTeams };

export function GameSettings(props: Props) {
  const t = useT();
  const { game } = props;
  const kind = (game.play || 'hall') as GameKind;
  return (
    <div className="settings">
      <div className="playMode">
        <span className="pmLbl">{t('playMode')}</span>
        <select id="playSel" value={kind} onChange={(event) => void chooseGame(event.target.value as GameKind)}>
          <optgroup label={t('grpHall')}>
            <option value="hall">{t('playHall')}</option>
          </optgroup>
          <optgroup label={t('grpOnline')}>
            <option value="online">{t('playOnline')}</option>
            <option value="chain">{t('playChain')}</option>
            <option value="activity">{t('playAct')}</option>
          </optgroup>
        </select>
        <button
          id="btnGameInfo"
          className="infoBtn"
          type="button"
          title={t('gameInfo')}
          aria-haspopup="dialog"
          onClick={() => void dialogs.gameInfo({ play: kind, role: 'host' })}
        >
          ℹ️
        </button>
      </div>
      {kind === 'chain' ? (
        <TelephoneSettings {...props} />
      ) : kind === 'activity' ? (
        <ActivitySettings {...props} />
      ) : (
        <BlindDrawSettings {...props} />
      )}
    </div>
  );
}

type NumberProps = {
  id: string;
  label: TextKey;
  min: number;
  max?: number;
  step?: number;
  value: string;
  onChange: (value: string) => void;
};

function NumberField({ label, onChange, ...input }: NumberProps) {
  const t = useT();
  return (
    <label>
      <span>{t(label)}</span> <input type="number" {...input} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
const Seconds = (props: Omit<NumberProps, 'min'>) => <NumberField min={15} max={600} step={5} {...props} />;

type CheckProps = { id: string; label: TextKey; checked: boolean; onChange: (checked: boolean) => void };

function CheckField({ id, label, checked, onChange }: CheckProps) {
  const t = useT();
  return (
    <label className="chk">
      <input id={id} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />{' '}
      <span>{t(label)}</span>
    </label>
  );
}

type HostPlaysProps = { room: string; game: HostGame; players: Players };

// Activity and Telephone: the host is a player on this device
function HostPlays({ room, game, players }: HostPlaysProps) {
  const t = useT();
  const plays = game.hostPlay !== false;
  const me = plays && players[DEVICE_ID];
  return (
    <>
      <CheckField
        id="actHostPlay"
        label="actHostPlay"
        checked={plays}
        onChange={(on) => {
          try {
            localStorage.setItem(HOST_PLAYS, on ? '1' : '0');
          } catch {
            // no storage
          }
          void saveGame({ hostPlay: on ? null : false });
        }}
      />
      <div id="actMe" className="actMe">
        {me && me.name && (
          <>
            <span>
              {t('actMeAs', { who: (me.av ? `${me.av} ` : '') + me.name })}{' '}
              <small className="hostTag">({t('hostTag')})</small>
            </span>{' '}
            <button type="button" className="linkBtn" onClick={() => void editHostPlayer(room, players)}>
              {t('hostEdit')}
            </button>
          </>
        )}
      </div>
      {plays && isChain(game) && <p className="hostSecret">{t('hostSecret')}</p>}
    </>
  );
}

// Blind Draw: the host plays in a team
function HostSeat({ room, game, teams }: { room: string; game: HostGame; teams: HostTeams }) {
  const t = useT();
  const seat = seatOf(teams);
  const me = seat && playerOf(teams, seat);
  const online: boolean = isOnline(game);
  const letters: string[] = teamsOf(game);
  const taken = (team: string) => !!teams[team]?.online && !!teams[team].device && teams[team].device !== DEVICE_ID;
  const option = (role: Seat['role'], team: string) => (
    <option key={role + team} value={`${role}:${team}`} disabled={role === 'draw' && taken(team)}>
      {role === 'draw' ? '✏️' : '🗣️'} {teamName(teams, team)}
    </option>
  );
  return (
    <>
      <label className="hostSeat">
        <span>{t('actHostPlay')}</span>{' '}
        <select
          id="hostSeat"
          value={seat ? `${seat.role}:${seat.team}` : ''}
          onChange={(event) => {
            const [role, team] = event.target.value.split(':');
            void takeSeat(room, teams, team ? { team, role: role as Seat['role'] } : null);
          }}
        >
          <option value="">{t('hostSeatNo')}</option>
          {online && <optgroup label={t('roleDraw')}>{letters.map((team) => option('draw', team))}</optgroup>}
          <optgroup label={t(online ? 'roleGuide' : 'hostDescribes')}>
            {letters.map((team) => option('guide', team))}
          </optgroup>
        </select>
      </label>
      {seat?.role === 'draw' && <p className="hostSecret">{t('hostSecret')}</p>}
      {seat && me && (
        <div id="hostMe" className="actMe">
          <span>{t('actMeAs', { who: withAvatar(me) })}</span>{' '}
          <button type="button" className="linkBtn" onClick={() => void editSeat(room, teams, seat)}>
            {t('hostEdit')}
          </button>
        </div>
      )}
    </>
  );
}

const TEAM_COUNTS = [2, 3, 4];

function BlindDrawSettings({ room, game, teams, settings, changeTeam }: Props) {
  const t = useT();
  const { minutes, rounds, measure, fans } = settings;
  return (
    <>
      <div className="teamCount">
        <span>{t('setTeams')}</span>
        <span className="seg" id="teamCount">
          {TEAM_COUNTS.map((count) => (
            <button
              key={count}
              type="button"
              data-n={count}
              className={count === nTeams(game) ? 'on' : ''}
              onClick={() => void saveGame({ teamCount: count, scores: zeroScores(count) })}
            >
              {count}
            </button>
          ))}
        </span>
      </div>
      <HostSeat {...{ room, game, teams }} />
      <NumberField
        id="setDur"
        label="setDur"
        min={0.25}
        step={0.25}
        value={minutes}
        onChange={(value) => changeTeam({ minutes: value })}
      />
      <NumberField
        id="setRounds"
        label="setRounds"
        min={1}
        max={8}
        value={rounds}
        onChange={(value) => changeTeam({ rounds: value })}
      />
      <NumberField
        id="setMeasure"
        label="setMeasure"
        min={3}
        max={30}
        value={measure}
        onChange={(value) => changeTeam({ measure: value })}
      />
      <CheckField id="setFans" label="setFans" checked={fans} onChange={(checked) => changeTeam({ fans: checked })} />
    </>
  );
}

const TelephoneSettings = ({ room, game, players, settings, changeSolo }: Props) => (
  <>
    <Seconds
      id="chDescT"
      label="chDescT"
      value={settings.describeSeconds}
      onChange={(value) => changeSolo({ describeSeconds: value })}
    />
    <Seconds
      id="chDrawT"
      label="chDrawT"
      value={settings.drawSeconds}
      onChange={(value) => changeSolo({ drawSeconds: value })}
    />
    <HostPlays {...{ room, game, players }} />
  </>
);

const CARD_KINDS: { kind: CardKind; label: TextKey; tip: TextKey }[] = [
  { kind: 'draw', label: 'actCardsDraw', tip: 'actCardsDrawTip' },
  { kind: 'voice', label: 'actCardsVoice', tip: 'actCardsVoiceTip' },
  { kind: 'both', label: 'actCardsBoth', tip: 'actCardsBothTip' },
];

// Three choices of which one is always on, so there is no way to play without cards.
function CardKinds({ cards, onChange }: { cards: CardKind; onChange: (cards: CardKind) => void }) {
  const t = useT();
  return (
    <div className="actCards" role="radiogroup" aria-labelledby="actCardsL" aria-describedby="actCardsTip">
      <span id="actCardsL" className="actCardsL">
        {t('actCardsL')}
      </span>
      <div className="cardSeg">
        {CARD_KINDS.map(({ kind, label }) => (
          <label key={kind}>
            <input type="radio" name="actCards" value={kind} checked={cards === kind} onChange={() => onChange(kind)} />
            <span>{t(label)}</span>
          </label>
        ))}
      </div>
      <small id="actCardsTip" className="actCardsTip">
        {t(CARD_KINDS.find(({ kind }) => kind === cards)!.tip)}
      </small>
    </div>
  );
}

function ActivitySettings({ room, game, players, settings, changeSolo }: Props) {
  const t = useT();
  const deck = useRoom<WordDeck>(room, 'deck');
  const { turnSeconds, goal, both, hints, cards, say, ages } = settings;
  return (
    <>
      <Seconds
        id="actDrawT"
        label="actDrawT"
        value={turnSeconds}
        onChange={(value) => changeSolo({ turnSeconds: value })}
      />
      <NumberField
        id="actGoal"
        label="actGoalL"
        min={5}
        max={40}
        value={goal}
        onChange={(value) => changeSolo({ goal: value })}
      />
      <CheckField id="actBoth" label="actBothL" checked={both} onChange={(on) => changeSolo({ both: on })} />
      <HostPlays {...{ room, game, players }} />
      <CheckField id="actHints" label="actHintsL" checked={hints} onChange={(on) => changeSolo({ hints: on })} />
      <CardKinds cards={cards} onChange={(next) => changeSolo({ cards: next })} />
      <AgeField ages={ages} own={!!game.wl} deck={deck} onChange={(next) => changeSolo({ ages: next })} />
      <CheckField id="actSay" label="actSayL" checked={say} onChange={(on) => changeSolo({ say: on })} />
      <WordLists {...{ room, game, deck }} />
    </>
  );
}
