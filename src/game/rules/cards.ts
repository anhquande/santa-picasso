export const ACT_EMOS = ['💩', '🤡', '🙈', '🤪', '💀', '🐔', '😜', '🎉', '😤', '😱'];

// Loại thẻ Activity (Quan, FEAT-09): game.draw = false -> chỉ thẻ tả bằng lời; game.voice = false -> chỉ thẻ vẽ; cả hai -> người rút thẻ chọn.
// Cả hai đều tắt thì không cho bắt đầu (phòng cũ không có draw: vẫn là thẻ vẽ)
export const actDescOnly = (g: any) => !!g && g.draw === false && g.voice !== false;
export const actMixed = (g: any) => !!g && g.draw !== false && g.voice !== false;
export const actCardsOk = (c: any) => !c || c.draw !== false || c.voice !== false;
export const actModeOf = (g: any, v: any) =>
  actDescOnly(g) || (v && typeof v === 'object' && v.m === 'voice' && g.voice !== false) ? 'voice' : null;
