// 🧒 The ages the cards should fit: chips of the chosen groups, and a list with checkboxes
import { useEffect, useRef, useState } from 'react';
import { useT } from '../texts';
import { countForAges, isUsable, type WordDeck } from './word-lists';
import { ACT_AGE_GROUPS, ageLbl } from '../rules/ages';

type Props = {
  ages: number[];
  own: boolean; // a word list is in use
  deck: WordDeck | null | undefined;
  onChange: (ages: number[]) => void;
};

export function AgeField({ ages, own, deck, onChange }: Props) {
  const t = useT();
  const groups: number[] = ACT_AGE_GROUPS;
  const all = ages.length === groups.length;
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    list.current!.scrollIntoView({ block: 'nearest' });
    const onPointerDown = (event: PointerEvent) => {
      if (!field.current!.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current!.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <>
      <div id="ageField" className={`ageField${open ? ' open' : ''}`} ref={field}>
        <div className="ageRow">
          <span id="ageLbl">{t('ageL')}</span>
          <button
            ref={button}
            id="ageBtn"
            type="button"
            className="ageBtn"
            aria-haspopup="true"
            aria-expanded={open}
            aria-labelledby="ageLbl"
            onClick={() => setOpen(!open)}
          >
            <span className="ageChips">
              {!ages.length && <i className="ageChip none">{t('ageNoneSel')}</i>}
              {all ? (
                <i className="ageChip">{t('ageAll')}</i>
              ) : (
                ages.map((age) => (
                  <i key={age} className="ageChip">
                    {ageLbl(age)}
                  </i>
                ))
              )}
            </span>
            <span className="ageCaret" aria-hidden="true">
              ▼
            </span>
          </button>
        </div>
        {open && (
          <div className="ageList" role="group" aria-labelledby="ageLbl" ref={list}>
            <label className="ageOpt ageAllOpt">
              <input
                type="checkbox"
                checked={all}
                ref={(input) => {
                  if (input) input.indeterminate = !all && ages.length > 0;
                }}
                onChange={() => onChange(all ? [] : groups)}
              />{' '}
              <span>{t('ageSelAll')}</span>
            </label>
            {groups.map((age) => (
              <label key={age} className="ageOpt">
                <input
                  type="checkbox"
                  checked={ages.includes(age)}
                  onChange={(event) =>
                    onChange(groups.filter((one) => (one === age ? event.target.checked : ages.includes(one))))
                  }
                />{' '}
                <span>{t('ageYears', { g: ageLbl(age) })}</span>
              </label>
            ))}
          </div>
        )}
      </div>
      {!all && <AgeStatus {...{ ages, own, deck }} />}
    </>
  );
}

function AgeStatus({ ages, own, deck }: Omit<Props, 'onChange'>) {
  const t = useT();
  if (!ages.length) return <div className="wlStatus ageStatus">🧒 {t('ageNoneTip')}</div>;
  const { n, total, tagged, enough } = countForAges(ages, own && isUsable(deck) ? deck : null);
  const fine = tagged && enough;
  return (
    <div id="ageStatus" className={`wlStatus ageStatus${fine ? '' : ' bad'}`}>
      {fine ? `🧒 ${t('ageOk', { n, total })}` : `⚠️ ${tagged ? t('ageFew', { n }) : t('ageNone')}`}
    </div>
  );
}
