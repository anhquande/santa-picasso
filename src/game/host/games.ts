// The four games, for the list on the home page and for "Play another game"
import { type TextKey } from '../texts';

export type GameKind = 'hall' | 'online' | 'chain' | 'activity';
type Tile = {
  id: GameKind;
  icon: string;
  badge: string;
  inRoom?: boolean; // everyone is in one room
  name: TextKey;
  text: TextKey;
  who: TextKey;
  background: string;
};

// A new game: one entry here and its texts in src/i18n/
export const GAMES: Tile[] = [
  {
    id: 'hall',
    icon: '🙈',
    badge: '👏',
    inRoom: true,
    name: 'playHall',
    text: 'descHall',
    who: 'whoHall',
    background: 'linear-gradient(135deg,#ff6b6b,#ffb443)',
  },
  {
    id: 'online',
    icon: '🙈',
    badge: '🌐',
    name: 'playOnline',
    text: 'descOnline',
    who: 'whoOnline',
    background: 'linear-gradient(135deg,#4f7cff,#9b6bff)',
  },
  {
    id: 'chain',
    icon: '🔁',
    badge: '✏️',
    name: 'playChain',
    text: 'descChain',
    who: 'whoChain',
    background: 'linear-gradient(135deg,#16a36a,#7bd88f)',
  },
  {
    id: 'activity',
    icon: '🃏',
    badge: '🏆',
    name: 'playAct',
    text: 'descAct',
    who: 'whoAct',
    background: 'linear-gradient(135deg,#a259ff,#ff6fb5)',
  },
];
