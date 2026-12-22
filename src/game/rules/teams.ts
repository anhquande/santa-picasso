import { type Result, type Team } from '../album/saved-games';
import { type Maybe } from '../maybe';
import { isBlk } from '../session/blocked';
import { I18N } from '../../i18n';

// Tách emoji đầu tên đội (avatar) khỏi phần chữ: "☃️ Jolly Snowmen" -> ['☃️', 'Jolly Snowmen']
export const splitAvatar = (s: string) => {
  const m = s.match(
    /^(\p{Extended_Pictographic}(?:\uFE0F|\u20E3|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*)\s*(.*)$/u,
  );
  return m ? [m[1], m[2]] : ['', s];
};

// 2–4 đội: A, B, C, D. Số đội nằm ở game.teamCount (mặc định 2)
export const ALL_TEAMS = ['A', 'B', 'C', 'D'];
type Teamed = Maybe<{ teamCount?: number | null }>;
export const nTeams = (g: Teamed) => Math.min(4, Math.max(2, g?.teamCount || 2));
export const teamsOf = (g: Teamed) => ALL_TEAMS.slice(0, nTeams(g));
export const zeroScores = (n: number) => Object.fromEntries(ALL_TEAMS.slice(0, n).map((t) => [t, 0]));

// Thứ tự chấm lượt r: xoay vòng để mỗi lượt một đội khác lên trước
export const revealSeq = (g: Teamed, r: number) => {
  const T = teamsOf(g),
    k = (r - 1) % T.length;
  return T.slice(k).concat(T.slice(0, k));
};

// Đội có số cao nhất; nếu tất cả bằng nhau thì là hoà (không ai được điểm)
export const topTeams = <Team>(T: Team[], val: (team: Team) => number) => {
  const mx = Math.max(...T.map(val));
  const w = T.filter((t) => val(t) === mx);
  return w.length === T.length ? [] : w;
};

// {winner: 'A', A: {claps}, B: {claps}}
export const clapsIn = (result: Maybe<Result>, team: string) =>
  (result as Maybe<Record<string, Maybe<{ claps?: number }>>>)?.[team]?.claps || 0;

// Tổng tiếng vỗ tay của một đội qua mọi lượt đã chơi (results có thể là mảng khi Firebase thấy key số)
export const totalClaps = (results: Maybe<Record<number, Maybe<Result>>>, t: string) =>
  Object.values(results || {}).reduce((sum, result) => sum + clapsIn(result, t), 0);

// Chế độ chơi: tại hội trường (mặc định, game.play trống) hoặc online (game.play = 'online'): mỗi đội 1 máy vẽ + máy gợi ý
export const isOnline = (g: Maybe<{ play?: string | null }>) => g?.play === 'online';
export const guideCount = (team: Maybe<{ guides?: Record<string, boolean> }>) =>
  Object.entries(team?.guides || {}).filter(([id, v]) => v === true && !isBlk(id)).length;

// 🚫 máy gợi ý bị chặn không tính
export const teamName = (teams: Maybe<Record<string, Maybe<Team>>>, t: string): string => {
  const x = teams?.[t];
  return x?.name || (x?.nameIdx != null ? I18N.teamNameAt(x.nameIdx) : I18N.t('team') + ' ' + t);
};
