import { isBlk } from '../session/blocked';
import { I18N } from '../../i18n';

// Tách emoji đầu tên đội (avatar) khỏi phần chữ: "☃️ Jolly Snowmen" -> ['☃️', 'Jolly Snowmen']
export const splitAvatar = (s: any) => {
  const m = String(s).match(
    /^(\p{Extended_Pictographic}(?:\uFE0F|\u20E3|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*)\s*(.*)$/u,
  );
  return m ? [m[1], m[2]] : ['', String(s)];
};

// 2–4 đội: A, B, C, D. Số đội nằm ở game.teamCount (mặc định 2)
export const ALL_TEAMS = ['A', 'B', 'C', 'D'];
export const nTeams = (g: any) => Math.min(4, Math.max(2, (g && g.teamCount) || 2));
export const teamsOf = (g: any) => ALL_TEAMS.slice(0, nTeams(g));
export const zeroScores = (n: any) => Object.fromEntries(ALL_TEAMS.slice(0, n).map((t) => [t, 0]));

// Thứ tự chấm lượt r: xoay vòng để mỗi lượt một đội khác lên trước
export const revealSeq = (g: any, r: any) => {
  const T = teamsOf(g),
    k = (r - 1) % T.length;
  return T.slice(k).concat(T.slice(0, k));
};

// Đội có số cao nhất; nếu tất cả bằng nhau thì là hoà (không ai được điểm)
export const topTeams = (T: any, val: any) => {
  const mx = Math.max(...T.map(val));
  const w = T.filter((t: any) => val(t) === mx);
  return w.length === T.length ? [] : w;
};

// Tổng tiếng vỗ tay của một đội qua mọi lượt đã chơi (results có thể là mảng khi Firebase thấy key số)
export const totalClaps = (results: any, t: any) =>
  Object.values(results || {}).reduce((s, x: any) => s + ((x && x[t] && x[t].claps) || 0), 0);

// Chế độ chơi: tại hội trường (mặc định, game.play trống) hoặc online (game.play = 'online'): mỗi đội 1 máy vẽ + máy gợi ý
export const isOnline = (g: any) => !!g && g.play === 'online';
export const guideCount = (tm: any) =>
  Object.entries((tm && tm.guides) || {}).filter(([id, v]) => v === true && !isBlk(id)).length;

// 🚫 máy gợi ý bị chặn không tính
export const teamName = (teams: any, t: any) => {
  const x = teams && teams[t];
  return (x && x.name) || (x && x.nameIdx != null ? I18N.teamNameAt(x.nameIdx) : I18N.t('team') + ' ' + t);
};
