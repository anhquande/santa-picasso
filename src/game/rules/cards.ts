import { type Maybe } from '../maybe';

export const ACT_EMOS = ['💩', '🤡', '🙈', '🤪', '💀', '🐔', '😜', '🎉', '😤', '😱'];

// Loại thẻ Activity (Quan, FEAT-09): game.draw = false -> chỉ thẻ tả bằng lời; game.voice = false -> chỉ thẻ vẽ; cả hai -> người rút thẻ chọn.
type Kinds = { draw?: boolean; voice?: boolean };
export const actDescOnly = (g: Maybe<Kinds>) => !!g && g.draw === false && g.voice !== false;
export const actMixed = (g: Maybe<Kinds>) => !!g && g.draw !== false && g.voice !== false;
// The choice in the lobby. There is always one: a room from before, with both switched off, counts as both.
export type CardKind = 'draw' | 'voice' | 'both';
export const cardKindOf = (c: Kinds): CardKind =>
  actDescOnly(c) ? 'voice' : c.voice === false && c.draw !== false ? 'draw' : 'both';
export const kindsOf = (kind: CardKind) => ({ draw: kind !== 'voice', voice: kind !== 'draw' });
export const actModeOf = (g: Kinds, v: unknown) =>
  actDescOnly(g) || (v && typeof v === 'object' && 'm' in v && v.m === 'voice' && g.voice !== false) ? 'voice' : null;
