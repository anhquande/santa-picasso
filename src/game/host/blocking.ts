// A blocked player stays in the room and only watches. rooms/<room>/blocked/<device>, outside the game, so that it
// also holds for the next one.
import { type Player } from '../ProfileForm';
import { shortName } from './game';
import { net } from '../session/connection';
import { I18N } from '../../i18n';

export async function setBlocked(room: string, id: string, player: Player, block: boolean) {
  const name = (player.av ? `${player.av} ` : '') + player.name;
  if (block && !confirm(I18N.t('plBlockQ', { name }))) return;
  const entry = { at: net.now(), name: shortName(player), ...(player.av ? { av: player.av } : {}) };
  try {
    await net.set(room, `blocked/${id}`, block ? entry : null);
  } catch (error) {
    alert((error as Error).message);
  }
}
