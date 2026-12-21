// Báo mất mạng: hiện sau 2 giây mất kết nối (bỏ qua lúc đang kết nối lần đầu); dữ liệu sẽ tự gửi lại khi có mạng
{
  let everOn = false,
    tm: any = null;
  net.onConnection((on: any) => {
    clearTimeout(tm);
    if (on) {
      everOn = true;
      $('netBadge').classList.add('hidden');
    } else tm = setTimeout(() => $('netBadge').classList.remove('hidden'), everOn ? 2000 : 6000);
  });
}
if (net.mode === 'local') {
  const b = $('modeBanner');
  b.classList.remove('hidden');
  b.setAttribute('data-i18n', 'localMode');
  I18N.apply();
} else {
  // icon nhỏ cạnh tên đội / mã phòng: 🌐 Firebase thật, 🏠 Emulator trên laptop (offline)
  document.querySelectorAll('.modeIcon').forEach((el) => {
    el.textContent = net.emu ? '🏠' : '🌐';
    el.setAttribute('data-i18n-title', net.emu ? 'modeOffline' : 'modeOnline');
    el.classList.remove('hidden');
  });
  I18N.apply();
}
const hostOwnLink = () =>
  `<br><a class="albLink hostOwn" target="_blank" rel="noopener" href="${SITE_URL}?ref=final">${esc(t_('hostOwn'))}</a><br><button class="albLink fbOpen">${esc(t_('fbShort'))}</button><br><button class="albLink roomOther">${esc(t_('roomOther'))}</button>`;
// Mã QR vẽ thẳng lên canvas (poster, PDF)
function drawQr(x: any, url: any, px: any, py: any, size: any) {
  try {
    const q = qrcode(0, 'M');
    q.addData(url);
    q.make();
    const n = q.getModuleCount(),
      s = size / (n + 4);
    x.fillStyle = '#fff';
    x.fillRect(px, py, size, size);
    x.fillStyle = '#000';
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (q.isDark(r, c)) x.fillRect(px + (c + 2) * s, py + (r + 2) * s, Math.ceil(s), Math.ceil(s));
  } catch (e) {}
}
const qrSvg = (url: any) => {
  try {
    const q = qrcode(0, 'M');
    q.addData(url);
    q.make();
    return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  } catch (e) {
    return '';
  }
};
// Sao chép chữ: clipboard API (HTTPS / localhost), nếu không được thì dùng ô chữ ẩn (trang http trong mạng LAN)
async function copyText(txt: any) {
  try {
    await navigator.clipboard.writeText(txt);
    return true;
  } catch (e) {}
  const ta = document.createElement('textarea');
  ta.value = txt;
  ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch (e) {}
  ta.remove();
  return ok;
}
// Giữ màn hình sáng; trình duyệt tự nhả khoá khi tab ẩn đi, nên xin lại khi tab hiện lại
let wakeWant = false;
async function wakeLock() {
  wakeWant = true;
  try {
    await navigator.wakeLock.request('screen');
  } catch (e) {}
}
document.addEventListener('visibilitychange', () => {
  if (wakeWant && document.visibilityState === 'visible') wakeLock();
});
