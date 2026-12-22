import { I18N } from '../../i18n';
export const CH_COLORS = [
  '#2f80ff',
  '#ff7a1a',
  '#16a34a',
  '#a855f7',
  '#e53935',
  '#0891b2',
  '#db2777',
  '#ca8a04',
  '#4f46e5',
  '#059669',
];
export const chColor = (g: any, pid: any) =>
  CH_COLORS[Math.max(0, ((g && g.ring) || []).indexOf(pid)) % CH_COLORS.length];
export const chName = (g: any, pid: any) => (g && g.names && g.names[pid]) || '?';

// Avatar người chơi (Tam sao thất bản / Activity, Quan): chọn lúc vào phòng; ván cũ không có avatar thì dùng chữ cái đầu của tên
export const AVATARS = [
  '🎅',
  '🤶',
  '🧝',
  '⛄',
  '🦌',
  '🐧',
  '🐻',
  '🐼',
  '🐨',
  '🐱',
  '🐶',
  '🦊',
  '🐰',
  '🐯',
  '🦁',
  '🐸',
  '🐵',
  '🦄',
  '🐲',
  '🦉',
  '🐙',
  '🦖',
  '🐝',
  '👻',
];
export const chAv = (g: any, pid: any) => (g && g.avs && g.avs[pid]) || [...chName(g, pid)][0] || '?';

// Chủ phòng cũng chơi (Activity): sau tên có "(chủ phòng)" để mọi người biết (Quan). Chỉ để hiển thị, tên file vẫn dùng chName.
export const hostTagT = (g: any, pid: any) => (g && g.host && g.host === pid ? ` (${I18N.t('hostTag')})` : '');
export const chAvName = (g: any, pid: any) =>
  (g && g.avs && g.avs[pid] ? g.avs[pid] + ' ' : '') + chName(g, pid) + hostTagT(g, pid);
export const avTaken = (players: any, av: any, me: any) =>
  Object.entries(players || {}).some(([id, p]) => id !== me && p && (p as any).name && (p as any).av === av);
export const avsOf = (ring: any, players: any) =>
  Object.fromEntries(
    ring.filter((id: any) => players[id] && AVATARS.includes(players[id].av)).map((id: any) => [id, players[id].av]),
  );

// Tên người chơi không được trùng (Quan): so sánh không phân biệt hoa/thường và khoảng trắng thừa, giữ dấu (Lan ≠ Lân)
export const nameKey = (s: any) =>
  String(s || '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase();
export const nameTaken = (players: any, name: any, me: any) =>
  Object.entries(players || {}).some(([id, p]) => id !== me && p && nameKey((p as any).name) === nameKey(name));
export const nameTakenMsg = (players: any, name: any, me: any, noAsk?: any) => {
  const base = String(name).trim().slice(0, 17);
  let n = 2;
  while (nameTaken(players, `${base} ${n}`, me)) n++;
  const holder: any = Object.values(players || {}).find((p: any) => p && nameKey(p.name) === nameKey(name));
  return (
    I18N.t('chNameTaken', { name: String(name).trim(), alt: `${base} ${n}` }) +
    (holder && !holder.online && !noAsk ? ' ' + I18N.t('rjAsk') : '')
  );
};

// Người giữ tên đó (để hiện nút "↩️ Đó là mình"): không tính máy C (chủ phòng)
export const nameHolder = (players: any, name: any, me: any) =>
  Object.entries(players || {}).find(
    ([id, p]) => id !== me && p && !(p as any).host && nameKey((p as any).name) === nameKey(name),
  );
