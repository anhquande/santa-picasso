// What the host sets in the lobby. The part for Telephone and Activity is kept in rooms/<room>/game/cfg, so that a
// player's device can start the next game while the host is away.
import { useEffect, useState } from 'react';
import { type Lang } from '../../ui/useLang';
import { type HostGame } from './game';
import { saveGame } from './host-store';
import { chSecs, isAct } from '../rules/kinds';
import { ACT_AGE_GROUPS, ageSel } from '../rules/ages';
import { I18N } from '../../i18n';

export type GameConfig = {
  tDesc?: number; // seconds
  tDraw?: number;
  actDraw?: number;
  goal?: number;
  both?: boolean;
  hints?: boolean;
  voice?: boolean;
  draw?: boolean;
  say?: boolean;
  lang?: Lang;
  age?: number[] | null; // null: all ages
};

// Numbers are kept as typed.
type TeamSettings = { minutes: string; rounds: string; measure: string; fans: boolean };
type SoloSettings = {
  describeSeconds: string;
  drawSeconds: string;
  turnSeconds: string;
  goal: string;
  both: boolean;
  hints: boolean;
  describe: boolean;
  draw: boolean;
  say: boolean;
  ages: number[];
};
export type Settings = TeamSettings & SoloSettings;
export type SettingsProps = {
  settings: Settings;
  changeTeam: (change: Partial<TeamSettings>) => void;
  changeSolo: (change: Partial<SoloSettings>) => void;
};

const AGES = 'santa-age'; // the choice of the last time

function lastAges(): number[] {
  try {
    const ages: unknown = JSON.parse(localStorage.getItem(AGES) || 'null');
    if (Array.isArray(ages)) return ACT_AGE_GROUPS.filter((age: number) => ages.includes(age));
  } catch {
    // no storage
  }
  return ACT_AGE_GROUPS;
}

function firstSettings(saved?: GameConfig): Settings {
  const cfg = saved || {};
  return {
    minutes: '3',
    rounds: '4',
    measure: '8',
    fans: true,
    describeSeconds: String(cfg.tDesc ?? 60),
    drawSeconds: String(cfg.tDraw ?? 60),
    turnSeconds: String(cfg.actDraw ?? 90),
    goal: String(cfg.goal ?? 15),
    both: cfg.both ?? true,
    hints: cfg.hints ?? true,
    describe: cfg.voice ?? true,
    draw: cfg.draw ?? true,
    say: cfg.say ?? false,
    ages: 'age' in cfg || cfg.goal != null ? ageSel(cfg.age) || ACT_AGE_GROUPS : lastAges(),
  };
}

export const configOf = (settings: Settings): GameConfig => ({
  tDesc: chSecs(settings.describeSeconds, 60),
  tDraw: chSecs(settings.drawSeconds, 60),
  actDraw: chSecs(settings.turnSeconds, 90),
  goal: Math.max(5, Math.min(40, parseInt(settings.goal) || 15)),
  both: settings.both,
  hints: settings.hints,
  voice: settings.describe,
  draw: settings.draw,
  say: settings.say,
  lang: I18N.lang,
  age: ageSel(settings.ages),
});

export function useSettings(game: HostGame): SettingsProps {
  const [settings, setSettings] = useState(() => firstSettings(game.cfg));
  const inLobby = game.phase === 'lobby';
  const changeSolo = (change: Partial<SoloSettings>) => {
    const next = { ...settings, ...change };
    setSettings(next);
    if (inLobby) void saveGame({ cfg: configOf(next) });
    if (!change.ages) return;
    try {
      localStorage.setItem(AGES, JSON.stringify(change.ages));
    } catch {
      // no storage
    }
  };

  // The ages of the last time also hold for a room without saved settings.
  const ages = JSON.stringify(ageSel(settings.ages));
  const differs = inLobby && isAct(game) && JSON.stringify(game.cfg?.age || null) !== ages;
  useEffect(() => {
    if (differs) void saveGame({ cfg: configOf(settings) });
  }, [differs, ages]);

  return { settings, changeSolo, changeTeam: (change) => setSettings({ ...settings, ...change }) };
}
