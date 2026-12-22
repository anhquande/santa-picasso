import { type Maybe } from '../maybe';

export const ACT_EMOS = ['💩', '🤡', '🙈', '🤪', '💀', '🐔', '😜', '🎉', '😤', '😱'];

// Loại thẻ Activity (Quan, FEAT-09): game.draw = false -> chỉ thẻ tả bằng lời; game.voice = false -> chỉ thẻ vẽ; cả hai -> người rút thẻ chọn.
// Cả hai đều tắt thì không cho bắt đầu (phòng cũ không có draw: vẫn là thẻ vẽ)
type Kinds = { draw?: boolean; voice?: boolean };
export const actDescOnly = (g: Maybe<Kinds>) => !!g && g.draw === false && g.voice !== false;
export const actMixed = (g: Maybe<Kinds>) => !!g && g.draw !== false && g.voice !== false;
export const actCardsOk = (c: Maybe<Kinds>) => !c || c.draw !== false || c.voice !== false;
export const actModeOf = (g: Kinds, v: unknown) =>
  actDescOnly(g) || (v && typeof v === 'object' && 'm' in v && v.m === 'voice' && g.voice !== false) ? 'voice' : null;
