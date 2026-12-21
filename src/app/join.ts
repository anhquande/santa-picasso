/* ---- Hồ sơ người chơi (Quan): tên + avatar, lưu trên máy này để lần sau vào phòng không phải hỏi lại ---- */
// Lựa chọn "Chủ phòng cũng chơi" lần trước của máy này (Quan): '0' = không chơi, dùng cho phòng mới.
const hostPlayOff = () => {
  try {
    return localStorage.getItem('santa-host-play') === '0';
  } catch (e) {
    return false;
  }
};
const loadProfile = () => {
  try {
    const name = (localStorage.getItem('santa-name') || '').trim(),
      av = localStorage.getItem('santa-av');
    return name ? { name, av: AVATARS.includes(av!) ? av : null } : null;
  } catch (e) {
    return null;
  }
};
const saveProfile = (name: any, av: any) => {
  try {
    localStorage.setItem('santa-name', name);
    if (av) localStorage.setItem('santa-av', av);
  } catch (e) {}
};
/* ---- Link phòng đã đóng / không còn (Quan: người chơi lưu link vào bookmark, lần sau mở ra thì phòng đã đóng) ----
   Thay cho dòng báo lỗi cụt: báo phòng đã đóng (hoặc không tìm thấy), ô nhập mã phòng mới, các phòng đã vào gần đây,
   📸 album nếu phòng có ván đã lưu, và nút về trang chủ. Dùng cho ?join=, link đội ?room=&team=, ?host= và ?watch=. */
const roomGone: any = (room: any) =>
  Promise.all([net.get(room, 'game'), isClosed(room)]).then(
    ([g, c]) => !g || c,
    () => false,
  );
// Mở link của phòng đã đóng / không còn từ một màn hình khác (?room=&team=, ?host=, ?watch=): chuyển sang ?join= và hiện màn trên
function deadLink(room: any) {
  history.replaceState(null, '', location.pathname + '?join=' + room);
  show('home');
  UI.showHome({ name: 'room', room });
}
