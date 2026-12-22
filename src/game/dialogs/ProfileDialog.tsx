import { Dialog } from '../../ui/Dialog';
import { ProfileForm, type Players, type Profile } from '../ProfileForm';
import { useT } from '../texts';
import { saveProfile } from '../session/device';

// "host": the host plays too and is a player of the room
export type ProfileQuestion = { name?: string; av?: string | null; host?: { players: Players; knownName?: string } };

export function ProfileDialog({ name, av, host, onDone }: ProfileQuestion & { onDone: (saved?: Profile) => void }) {
  const t = useT();
  return (
    <Dialog easyClose={false} onClose={() => onDone()}>
      <div className="modalBox profileBox">
        <div>
          <ProfileForm
            head={t(host ? 'hostProfHead' : 'profTitle')}
            button={t('save')}
            name={name}
            avatar={av}
            players={host?.players}
            knownName={host?.knownName}
            note={host && <p className="pfHostNote">{t('hostProfNote', { tag: t('hostTag') })}</p>}
            onCancel={() => onDone()}
            onSubmit={(newName, avatar) => {
              saveProfile(newName, avatar);
              onDone({ name: newName, av: avatar });
            }}
          />
        </div>
      </div>
    </Dialog>
  );
}
