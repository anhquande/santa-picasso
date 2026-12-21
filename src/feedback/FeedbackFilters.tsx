import { STATUSES, statusLabel, typeLabel, TYPES, type Filters } from './ideas';
import { useT } from './texts';

export function FeedbackFilters({ filters, onChange }: { filters: Filters; onChange: (filters: Filters) => void }) {
  const t = useT();
  const typeChoices: { value: Filters['type']; label: string }[] = [
    { value: '', label: t('allTypes') },
    ...TYPES.map((type) => ({ value: type, label: typeLabel(t, type) })),
    { value: 'mine', label: t('mine') },
  ];

  return (
    <div className="filters">
      <input
        id="q"
        type="search"
        autoComplete="off"
        placeholder={t('searchPh')}
        value={filters.q}
        onChange={(event) => onChange({ ...filters, q: event.target.value })}
      />
      <div className="chips">
        {typeChoices.map(({ value, label }) => (
          <button
            key={value || 'all'}
            type="button"
            className={`chip${filters.type === value ? ' on' : ''}`}
            aria-pressed={filters.type === value}
            onClick={() => onChange({ ...filters, type: value })}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="selRow">
        <select
          id="stSel"
          aria-label="Status"
          value={filters.status}
          onChange={(event) => onChange({ ...filters, status: event.target.value as Filters['status'] })}
        >
          <option value="">{t('allStatus')}</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusLabel(t, status)}
            </option>
          ))}
        </select>
        <select
          id="sortSel"
          aria-label="Sort"
          value={filters.sort}
          onChange={(event) => onChange({ ...filters, sort: event.target.value as Filters['sort'] })}
        >
          <option value="new">{t('sortNew')}</option>
          <option value="votes">{t('sortVotes')}</option>
          <option value="upd">{t('sortUpd')}</option>
        </select>
      </div>
    </div>
  );
}
