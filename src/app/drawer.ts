/* ================= MÁY VẼ (A / B) ================= */
// Mỗi tab có một mã máy riêng (sessionStorage: giữ nguyên khi tải lại trang, khác nhau giữa các tab);
// mỗi đội chỉ có một máy vẽ (teams/<t>/device). Tab "nhân bản" chép cả sessionStorage, nên hỏi các tab khác qua
// BroadcastChannel: nếu có tab đang dùng cùng mã thì tạo mã mới.
const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
let DEVICE_ID = sessionStorage.getItem('santa-device') || newId();
sessionStorage.setItem('santa-device', DEVICE_ID);
const PAGE = newId(),
  tabCh = window.BroadcastChannel ? new BroadcastChannel('santa-tabs') : null;
if (tabCh)
  tabCh.onmessage = (e) => {
    if (e.data && e.data.q === DEVICE_ID && e.data.from !== PAGE) tabCh.postMessage({ dup: DEVICE_ID });
  };
let slotClaimed = false; // vừa nhận lại chỗ bằng QR 📱: giữ mã máy cũ dù tab cũ (cùng trình duyệt) vẫn đang mở
const uniqueTabId = () =>
  new Promise<void>((ok) => {
    if (!tabCh || slotClaimed) return ok();
    const ch = new BroadcastChannel('santa-tabs'),
      my = DEVICE_ID;
    ch.onmessage = (e) => {
      if (e.data && e.data.dup === my && DEVICE_ID === my) {
        DEVICE_ID = newId();
        sessionStorage.setItem('santa-device', DEVICE_ID);
      }
    };
    ch.postMessage({ q: my, from: PAGE });
    setTimeout(() => {
      ch.close();
      ok();
    }, 250);
  });
// Nét vẽ lưu tạm trong localStorage (để tải lại trang không mất tranh) của các phòng cũ: xoá khi vào phòng khác,
// nếu không sau vài buổi chơi localStorage (~5 MB) đầy và việc lưu tạm âm thầm hỏng
const purgeStale = (pre: any, keep: any) => {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(pre) && !k.startsWith(keep))
      .forEach((k) => localStorage.removeItem(k));
  } catch (e) {}
};
