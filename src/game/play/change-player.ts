// The waiting screen: a player of the room gets another name and avatar and keeps the place in the room
import { type Player, type Players } from '../ProfileForm';
import { renamePlay } from './play-store';
import { avTaken, nameTaken } from '../rules/people';
import { net } from '../session/connection';
import { DEVICE_ID, saveProfile } from '../session/device';

const PATIENCE = 8000; // ms: without a connection the database waits for ever

// "taken": another player has the name or the avatar, the form shows it. "failed": nothing has changed.
export async function changePlayer(room: string, name: string, avatar: string): Promise<'saved' | 'taken' | 'failed'> {
  const path = `players/${DEVICE_ID}`;
  let late = false;
  let undo: (() => Promise<void>) | null = null;
  const isTaken = async () => {
    const players = await net.get<Players>(room, 'players');
    return nameTaken(players, name, DEVICE_ID) || avTaken(players, avatar, DEVICE_ID);
  };

  const save = async () => {
    const [before, phase] = await Promise.all([net.get<Player>(room, path), net.get<string>(room, 'game/phase')]);
    if (!before?.name || (phase && phase !== 'lobby')) return 'failed'; // the names of a game are fixed at its start
    if (await isTaken()) return 'taken';
    if (late) return 'failed';
    undo = () => net.update(room, path, { name: before.name, av: before.av || null });
    await net.update(room, path, { name, av: avatar });
    if (late) return 'failed';
    // Somebody else has taken it at the same moment: the later one of the two sees it here
    if (await isTaken()) {
      if (!late) await undo();
      return 'taken';
    }
    return 'saved';
  };

  const tooLate = new Promise<'failed'>((resolve) => setTimeout(() => resolve('failed'), PATIENCE));
  const result = await Promise.race([save().catch(() => 'failed' as const), tooLate]);
  if (result === 'failed') {
    late = true;
    // The change may still wait for the connection: it is followed by the old values
    (undo as (() => Promise<void>) | null)?.().catch(() => {});
  }
  if (result === 'saved') {
    saveProfile(name, avatar);
    renamePlay(name, avatar);
  }
  return result;
}
