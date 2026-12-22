import { dialogs } from '../dialogs';
import { getPlay } from '../play/play-store';
import { albumUrl } from './archive';
import { I18N } from '../../i18n';

// The album of the finished game: a QR code on the big screen, a new tab on the device of a player
export function openAlbum(room: string, archive?: string) {
  const url: string = albumUrl(room, archive);
  if (getPlay()) window.open(url, '_blank');
  else void dialogs.qr({ title: () => I18N.t('albumTitle'), hint: () => I18N.t('albumHint'), url });
}
