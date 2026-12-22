// chỉ nhận ảnh data URL (dữ liệu do máy khác ghi)
// Activity: người vẽ thả emoji (Quan). Chỉ emoji, không gõ chữ, để không lộ đáp án.
// Lưu cùng chỗ với lượt đoán: act/t<n>/g/<k> = {by, emo, at} (không có text nên không bao giờ bị chấm là đoán đúng)
// Nhóm tuổi của thẻ (Quan, FEAT-03): 4 = 4–6, 7 = 7–9, 10 = 10–12, 13 = 13–15, 16 = 16+. Mỗi từ có a = nhóm nhỏ nhất hợp với nó
// (b = nhóm lớn nhất, chỉ khi bộ từ ghi khoảng "4-9"); từ hợp với mọi nhóm từ a đến b (không có b = đến 16+).
// Chủ phòng chọn một hoặc nhiều nhóm (game.age = [4, 7, …], null / không có = mọi nhóm) -> chỉ chia từ hợp với ít nhất một nhóm đã chọn.
// Lọc xong còn ít hơn ACT_AGE_MIN từ thì bỏ lọc, để trò chơi không hết thẻ. Số tuổi cũ (3 / 6 / 9 / 12) được đổi sang nhóm chứa nó.
export const ACT_AGE_GROUPS = [4, 7, 10, 13, 16];
export const ACT_AGE_MIN = 9;
export const ageGrp = (n: number) => ACT_AGE_GROUPS.filter((a) => a <= n).pop() || ACT_AGE_GROUPS[0];
export const ageHi = (g: number) => {
  const i = ACT_AGE_GROUPS.indexOf(g);
  return i >= 0 && i < ACT_AGE_GROUPS.length - 1 ? ACT_AGE_GROUPS[i + 1] - 1 : null;
};
export const ageLbl = (g: number) => (ageHi(g) ? `${g}–${ageHi(g)}` : `${g}+`);

// danh sách nhóm đã chọn -> null khi không lọc (không chọn gì, chọn tất cả, hoặc giá trị cũ dạng số)
export const ageSel = (v: unknown) => {
  if (!Array.isArray(v)) return null;
  const l = ACT_AGE_GROUPS.filter((g) => v.map(Number).includes(g));
  return l.length && l.length < ACT_AGE_GROUPS.length ? l : null;
};
export const actAgeOk = (wanted: unknown, a?: number, b?: number) => {
  const sel = ageSel(wanted);
  if (!sel || !a) return true;
  const lo = ageGrp(a),
    hi = b ? ageGrp(b) : Infinity;
  return sel.some((g) => g >= lo && g <= hi);
};
export const actBankN = (b: Record<number, unknown[]>) => [1, 2, 3].reduce((n, p) => n + (b[p] || []).length, 0);
