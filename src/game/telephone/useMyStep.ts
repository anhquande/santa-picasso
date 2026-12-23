// The task of this device in the running step of Telephone
import { useEffect, useState } from 'react';
import { useRoom } from '../../ui/room-store';
import { type Story } from '../album/saved-games';
import { forgetStrokes } from '../play/strokes';
import { currentStep, strokesOf, type LiveTelephone } from './game';
import { purgeStale } from '../session/device';

export function useMyStep(room: string, game: LiveTelephone, plays: boolean) {
  const { phase } = game;
  const step = plays ? currentStep(room, game) : null;
  const story = useRoom<Story>(room, step && `chain/s${step.story}`);
  const [finished, setFinished] = useState(''); // key of the last step that was handed in
  const done =
    !!step && (finished === step.key || !!(story?.[`e${step.number}`] as { done?: boolean } | undefined)?.done);
  useEffect(() => purgeStale('santa-chain:', strokesOf(room)), [room]);
  useEffect(() => {
    if (phase === 'lobby') forgetStrokes(strokesOf(room));
  }, [phase, room]);
  return { step, story, done, setFinished };
}
