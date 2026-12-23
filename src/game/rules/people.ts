import { type Maybe } from '../maybe';
import { type Players } from '../ProfileForm';
import { I18N } from '../../i18n';
type Party = Maybe<{
  ring?: string[];
  names?: Record<string, string>;
  avs?: Maybe<Record<string, string>>;
  host?: string | null;
}>;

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
export const chColor = (g: Party, pid: string) =>
  CH_COLORS[Math.max(0, (g?.ring || []).indexOf(pid)) % CH_COLORS.length];
export const chName = (g: Party, pid: string) => g?.names?.[pid] || '?';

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
export const chAv = (g: Party, pid: string) => g?.avs?.[pid] || [...chName(g, pid)][0] || '?';

// Chủ phòng cũng chơi (Activity): sau tên có "(chủ phòng)" để mọi người biết (Quan). Chỉ để hiển thị, tên file vẫn dùng chName.
export const hostTagT = (g: Party, pid: string) => (g?.host && g.host === pid ? ` (${I18N.t('hostTag')})` : '');
export const chAvName = (g: Party, pid: string) =>
  (g?.avs?.[pid] ? g.avs[pid] + ' ' : '') + chName(g, pid) + hostTagT(g, pid);
export const avTaken = (players: Maybe<Players>, av: string, me: string) =>
  Object.entries(players || {}).some(([id, p]) => id !== me && p?.name && p.av === av);
export const avsOf = (ring: string[], players: Players) =>
  Object.fromEntries(
    ring.flatMap((id) => {
      const { av } = players[id] || {};
      return av && AVATARS.includes(av) ? [[id, av]] : [];
    }),
  );

// Tên người chơi không được trùng (Quan): so sánh không phân biệt hoa/thường và khoảng trắng thừa, giữ dấu (Lan ≠ Lân)
export const nameKey = (s: Maybe<string>) =>
  String(s || '')
    .normalize('NFC')
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase();
export const nameTaken = (players: Maybe<Players>, name: string, me: string) =>
  Object.entries(players || {}).some(([id, p]) => id !== me && p && nameKey(p.name) === nameKey(name));
export const nameTakenMsg = (players: Maybe<Players>, name: string, me: string, noAsk?: boolean) => {
  const base = name.trim().slice(0, 17);
  let n = 2;
  while (nameTaken(players, `${base} ${n}`, me)) n++;
  const holder = Object.values(players || {}).find((p) => p && nameKey(p.name) === nameKey(name));
  return (
    I18N.t('chNameTaken', { name: name.trim(), alt: `${base} ${n}` }) +
    (holder && !holder.online && !noAsk ? ' ' + I18N.t('rjAsk') : '')
  );
};

// Người giữ tên đó (để hiện nút "↩️ Đó là mình"): không tính máy C (chủ phòng)
export const nameHolder = (players: Maybe<Players>, name: string, me: string) =>
  Object.entries(players || {}).find(([id, p]) => id !== me && p && !p.host && nameKey(p.name) === nameKey(name));

// Who is changing name and avatar on the waiting screen now: the game waits for them (Quan, spec 030). A device that is
// gone or blocked holds nobody up.
export const editorsIn = (players: Maybe<Players>, isBlocked: (id: string) => boolean) =>
  Object.entries(players || {}).flatMap(([id, p]) =>
    p?.name && p.online && p.editing && !isBlocked(id) ? [(p.av ? `${p.av} ` : '') + p.name] : [],
  );
