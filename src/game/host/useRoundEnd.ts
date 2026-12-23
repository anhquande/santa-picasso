// Blind Draw: the device of the host ends the round: time over, everybody hands in, then the applause.
import { useEffect } from 'react';
import { useRoom } from '../../ui/room-store';
import { beep } from '../beep';
import { dialogs } from '../dialogs';
import { useTimeUp } from '../play/hooks';
import { type HostGame } from './game';
import { saveGame } from './host-store';
import { net } from '../session/connection';
import { revealSeq, teamsOf } from '../rules/teams';

const ALL_IN = 800; // ms until the applause when every team has handed in,
const SOME_MISSING = 8000; // or when a device does not answer

export function useRoundEnd(room: string, game: HostGame, watch: boolean) {
  const { phase, round = 1, restartId } = game;
  const drawing = phase === 'drawing';
  const drawings = useRoom<Record<string, string>>(room, `drawings/${round}`);
  useTimeUp(game.endsAt, drawing && !game.paused && !watch, () => {
    beep(440, 0.6);
    void saveGame({ phase: 'collect', collectAt: net.now() });
  });
  const complete = teamsOf(game).every((team) => drawings?.[team]);
  useEffect(() => {
    if (drawing || watch) return;
    const next = () => void saveGame({ phase: 'reveal', revealTeam: revealSeq(game, round)[0] });
    const timer = setTimeout(next, complete ? ALL_IN : SOME_MISSING);
    return () => clearTimeout(timer);
  }, [drawing, watch, round, complete]);
  useEffect(() => () => dialogs.cancelConfirm(), [drawing, round, restartId]); // "another picture?"
}
