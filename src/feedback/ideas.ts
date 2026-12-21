// Ideas of the community page: types and the functions that need no component.
import { type Lang } from '../ui/useLang';
import { type Translate } from './texts';

export const TYPES = ['bug', 'feature', 'improve', 'general'] as const;
export const STATUSES = ['submitted', 'review', 'planned', 'progress', 'testing', 'done', 'rejected'] as const;
export type IdeaType = (typeof TYPES)[number];
export type Status = (typeof STATUSES)[number];
export const FLOW = STATUSES.filter((status) => status !== 'rejected'); // progress steps and roadmap columns

export const ICON: Record<IdeaType | Status, string> = {
  bug: '🐞',
  feature: '💡',
  improve: '🛠️',
  general: '💬',
  submitted: '📮',
  review: '🔍',
  planned: '🗓️',
  progress: '🔨',
  testing: '🧪',
  done: '✅',
  rejected: '🚫',
};

// ideas/<id> in the database (see database.rules.json)
export type StoredIdea = {
  type: IdeaType;
  title: string;
  body?: string;
  name?: string;
  by: string; // voter id of the sender
  lang: string;
  t: number;
  status: Status;
  sAt?: number; // last change of the status
  reply?: string;
  votes?: Record<string, true>;
  hist?: Record<string, { s: Status; at: number }>;
};
export type Idea = StoredIdea & { id: string };
export type NewIdea = Pick<StoredIdea, 'type' | 'title' | 'by' | 'lang' | 'status' | 'body' | 'name'>;
export type IdeaPatch = { status?: Status; reply?: string };

// The part of the net object (src/net.ts) that this page uses.
export type IdeasNet = {
  onIdeas(callback: (ideas: Record<string, StoredIdea> | null, error?: Error) => void): () => void;
  addIdea(idea: NewIdea): Promise<string>;
  voteIdea(id: string, voter: string, on: boolean): Promise<void>;
  updateIdea(id: string, patch: IdeaPatch): Promise<void>;
  removeIdea(id: string): Promise<void>;
};

export const isType = (value: string | null): value is IdeaType => TYPES.some((type) => type === value);
const isStatus = (value: string): value is Status => STATUSES.some((status) => status === value);

export const toIdeas = (stored: Record<string, StoredIdea> | null): Idea[] =>
  Object.entries(stored || {})
    .filter(([, idea]) => idea && idea.title && isType(idea.type))
    .map(([id, idea]) => ({
      ...idea,
      id,
      status: isStatus(idea.status) ? idea.status : 'submitted',
      t: idea.t || 0,
    }));

/* ---------- Voter: one fixed code per browser, one vote per idea ---------- */
function loadVoter() {
  const saved = localStorage.getItem('santa-voter');
  if (saved && /^[A-Za-z0-9_-]{6,40}$/.test(saved)) return saved;
  const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-';
  const voter = Array.from(crypto.getRandomValues(new Uint8Array(15)), (byte) => letters[byte & 63]).join('');
  localStorage.setItem('santa-voter', voter);
  return voter;
}
export const VOTER = loadVoter();

export const votesOf = (idea: Idea) => Object.keys(idea.votes || {}).length;
export const hasVoted = (idea: Idea) => !!idea.votes?.[VOTER];

/* ---------- Search, filter, sort ---------- */
export type Sort = 'new' | 'votes' | 'upd';
export type Filters = { q: string; type: '' | 'mine' | IdeaType; status: '' | Status; sort: Sort };
export const NO_FILTERS: Filters = { q: '', type: '', status: '', sort: 'new' };

const changedAt = (idea: Idea) => idea.sAt || idea.t;
const ORDER: Record<Sort, (a: Idea, b: Idea) => number> = {
  new: (a, b) => b.t - a.t,
  votes: (a, b) => votesOf(b) - votesOf(a) || b.t - a.t,
  upd: (a, b) => changedAt(b) - changedAt(a),
};

// Lower case without accents, so "tuan loc" finds "Tuần lộc".
const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

export function filterIdeas(ideas: Idea[], { q, type, status, sort }: Filters) {
  const words = fold(q).split(/\s+/).filter(Boolean);
  return ideas
    .filter((idea) => {
      if (type === 'mine' ? idea.by !== VOTER && !hasVoted(idea) : type && idea.type !== type) return false;
      if (status && idea.status !== status) return false;
      const text = fold([idea.title, idea.body, idea.name, idea.reply].join(' '));
      return words.every((word) => text.includes(word));
    })
    .sort(ORDER[sort]);
}

export const withStatus = (ideas: Idea[], status: Status) =>
  ideas.filter((idea) => idea.status === status).sort(ORDER.votes);

export const newestDone = (ideas: Idea[]) =>
  ideas
    .filter((idea) => idea.status === 'done')
    .sort(ORDER.upd)
    .slice(0, 3);

// Ideas that share words with the title being typed: vote for one of them instead of sending it twice.
export function similarIdeas(ideas: Idea[], title: string) {
  const words = fold(title)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 3);
  if (!words.length) return [];
  return ideas
    .map((idea) => {
      const text = fold([idea.title, idea.body].join(' '));
      return { idea, hits: words.filter((word) => text.includes(word)).length };
    })
    .filter(({ hits }) => hits >= Math.min(2, words.length))
    .sort((a, b) => b.hits - a.hits)
    .slice(0, 3)
    .map(({ idea }) => idea);
}

/* ---------- Labels ---------- */
const LOCALE: Record<Lang, string> = { en: 'en-GB', vi: 'vi-VN', de: 'de-DE', fr: 'fr-FR' };
export const formatDate = (time: number, lang: Lang) =>
  time ? new Date(time).toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export const typeLabel = (t: Translate, type: IdeaType) => `${ICON[type]} ${t(`t_${type}`)}`;
export const statusLabel = (t: Translate, status: Status) => `${ICON[status]} ${t(`s_${status}`)}`;

/* ---------- Moderator: same password as the admin page (window.ADMIN_HASH, src/config.ts) ---------- */
export const isModerator = () => !!window.ADMIN_HASH && sessionStorage.getItem('santa-admin') === window.ADMIN_HASH;

export async function logIn(password: string) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password)));
  const hash = [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  if (!window.ADMIN_HASH || hash !== window.ADMIN_HASH) return false;
  sessionStorage.setItem('santa-admin', hash);
  return true;
}

export const logOut = () => sessionStorage.removeItem('santa-admin');
