import { useEffect, useRef } from 'react';
import { useTimeUp } from '../play/hooks';
import { type LiveTelephone } from './game';

// Calls onEnd when the time of the step is over, or when the host ends the step.
export function useStepEnd({ endsAt, up, paused }: LiveTelephone, active: boolean, onEnd: () => void) {
  const running = active && !paused;
  useTimeUp(endsAt, running, onEnd);
  const call = useRef(onEnd);
  useEffect(() => {
    call.current = onEnd;
  });
  useEffect(() => {
    if (running && up) call.current();
  }, [running, up]);
}
