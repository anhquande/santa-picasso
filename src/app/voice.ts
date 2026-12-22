/* Nhạc nền (Quan, làm sau): chỗ để tắt nhạc khi cần nghe tiếng nói. bgmMute(lý do, bật/tắt) giữ danh sách lý do;
   nhạc nền sau này chỉ cần nghe sự kiện 'santa-bgm' (detail.mute) hoặc hỏi window.santaBgmMuted() trước khi phát. */
const BGM_WHY = new Set();
function bgmMute(why: any, on: any) {
  const was = BGM_WHY.size > 0;
  on ? BGM_WHY.add(why) : BGM_WHY.delete(why);
  const now = BGM_WHY.size > 0;
  if (now !== was) window.dispatchEvent(new CustomEvent('santa-bgm', { detail: { mute: now, why: [...BGM_WHY] } }));
}
window.santaBgmMuted = () => BGM_WHY.size > 0;
const avList = (v: any) =>
  Object.values(v || {})
    .filter((m: any) => m && m.voice)
    .sort((a: any, b: any) => (a.at || 0) - (b.at || 0))
    .map((m: any) => ({ voice: m.voice, dur: m.dur || null, at: m.at || null }));
const micOk = () => !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
// Loại thẻ Activity (Quan, FEAT-09): game.draw = false -> chỉ thẻ tả bằng lời; game.voice = false -> chỉ thẻ vẽ; cả hai -> người rút thẻ chọn.
// Cả hai đều tắt thì không cho bắt đầu (phòng cũ không có draw: vẫn là thẻ vẽ)
const actDescOnly = (g: any) => !!g && g.draw === false && g.voice !== false;
const actMixed = (g: any) => !!g && g.draw !== false && g.voice !== false;
const actCardsOk = (c: any) => !c || c.draw !== false || c.voice !== false;
const actModeOf = (g: any, v: any) =>
  actDescOnly(g) || (v && typeof v === 'object' && v.m === 'voice' && g.voice !== false) ? 'voice' : null;
let net: any;
