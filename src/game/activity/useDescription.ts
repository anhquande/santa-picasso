// A word that is described aloud: its recordings, whether the player is speaking now, and the live sound
import { useEffect, useMemo, useRef } from 'react';
import { useRoom } from '../../ui/room-store';
import { clips } from '../ClipButton';
import { LiveVoice, type LiveStream } from '../chat/live-voice';
import { isSpeaking } from './game';
import { net } from '../session/connection';
import { bgmMute } from '../browser';

export type Recording = { k: string; voice: string; dur?: number; at?: number; sid?: string };
export type Description = { recordings: Recording[]; speaking: boolean };

type Options = {
  room: string;
  turn: string | null; // act/t<n> while a word is described
  id: string; // of the turn, also different in the next game
  listen: boolean; // new recordings play by themselves
  quiet: boolean; // somebody says the answer aloud
};

export function useDescription({ room, turn, id, listen, quiet }: Options): Description {
  const stored = useRoom<Record<string, Omit<Recording, 'k'>>>(room, turn && `${turn}/v`);
  const record = useRoom<{ at?: number }>(room, turn && `${turn}/rec`);
  const recordings = useMemo(
    () =>
      Object.entries(stored || {})
        .filter(([, recording]) => recording?.voice)
        .map(([k, recording]) => ({ ...recording, k: `v:${k}` }))
        .sort((a, b) => (a.at || 0) - (b.at || 0)),
    [stored],
  );

  const mayPlay = useRef(listen);
  useEffect(() => {
    mayPlay.current = listen;
  }, [listen]);
  const live = useRef<LiveVoice | null>(null);
  const seen = useRef({ keys: new Set<string>(), since: 0 });
  useEffect(() => {
    if (!turn) return;
    const voice = new LiveVoice();
    live.current = voice;
    seen.current = { keys: new Set(), since: net.now() - 4000 };
    bgmMute('actVoice', true);
    const stop = net.on(room, `${turn}/sc`, (streams: Record<string, LiveStream> | null) =>
      voice.feed(streams, mayPlay.current),
    );
    return () => {
      stop();
      voice.stop();
      clips.stop();
      bgmMute('actVoice', false);
    };
  }, [room, turn, id]);
  useEffect(() => {
    const { keys, since } = seen.current;
    for (const { k, at, sid, voice } of recordings) {
      if (keys.has(k)) continue;
      keys.add(k);
      if (mayPlay.current && (at || 0) > since && !(sid && live.current?.hasPlayed(sid))) clips.add({ id: k, voice });
    }
  }, [recordings]);
  useEffect(() => {
    if (quiet) clips.stop();
  }, [quiet]);

  return { recordings, speaking: isSpeaking(record) };
}
