import { Dialog } from '../../ui/Dialog';
import { useText, useT, type Text } from '../texts';
import { I18N } from '../../i18n';

export type Question = { title: Text; text: Text; yes?: Text; danger?: boolean };
type Props = Question & { onAnswer: (yes: boolean) => void };

export function ConfirmDialog({ title, text, yes = () => I18N.t('delete'), danger = false, onAnswer }: Props) {
  const t = useT();
  return (
    <Dialog easyClose={false} labelledBy="cfTitle" onClose={() => onAnswer(false)}>
      <div className="modalBox">
        <h2 id="cfTitle">{useText(title)}</h2>
        <p id="cfText">{useText(text)}</p>
        <div className="hostBtns">
          <button id="cfYes" type="button" className={`big${danger ? ' danger' : ''}`} onClick={() => onAnswer(true)}>
            {useText(yes)}
          </button>
          <button id="cfNo" type="button" className="big secondary" onClick={() => onAnswer(false)}>
            {t('cancel')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
