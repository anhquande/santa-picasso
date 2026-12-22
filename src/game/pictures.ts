import { Santa } from '../santa';

/* ================= Cài đặt: chọn hình ================= */
// Lưu trên máy này (máy C) danh sách hình KHÔNG dùng (số = hình có sẵn, "c:..."/"u:..." = ảnh tự thêm),
// để hình mới thêm sau này mặc định được chọn
export const getOff = () => {
  try {
    return JSON.parse(localStorage.getItem('santa-poses-off')!) || [];
  } catch (e) {
    return [];
  }
};
export const setOff = (a: any) => localStorage.setItem('santa-poses-off', JSON.stringify(a));
export function enabledPoses() {
  const off = getOff(),
    all = Santa.ids(),
    on = all.filter((i: any) => !off.includes(i));
  return on.length ? on : all;
}

// Tên + đường dẫn của ảnh tự thêm có trong lượt chơi, gửi kèm để khán giả cũng hiện được
export function customMap(order: any) {
  const a = order
    .filter((i: any) => typeof i === 'string')
    .map((id: any) => ({ id, ...Santa.info(id) }))
    .filter((c: any) => c.src);
  return a.length ? a : null;
}
