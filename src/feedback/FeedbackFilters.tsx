import { useEffect, useState } from 'react';

type FilterState = { q: string; type: string; status: string; sort: string };
type Choice = { value: string; label: string };
type FilterLabels = {
  search: string;
  allTypes: string;
  types: Choice[];
  mine: string;
  allStatus: string;
  statuses: Choice[];
  sorts: Choice[];
};

const INITIAL_FILTERS: FilterState = { q: '', type: '', status: '', sort: 'new' };
const INITIAL_LABELS: FilterLabels = {
  search: '🔍 Search ideas…',
  allTypes: 'All',
  types: [],
  mine: '🙋 Mine',
  allStatus: 'Every status',
  statuses: [],
  sorts: [],
};

export function FeedbackFilters({ onReady }: { onReady: () => void }) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [labels, setLabels] = useState(INITIAL_LABELS);

  useEffect(() => {
    const onFiltersState = (event: Event) => setFilters((event as CustomEvent<FilterState>).detail);
    const onLanguageChange = (event: Event) => {
      setLabels((event as CustomEvent<{ filterLabels: FilterLabels }>).detail.filterLabels);
    };
    window.addEventListener('feedback-filters-state', onFiltersState);
    window.addEventListener('feedback-language-change', onLanguageChange);
    onReady();
    return () => {
      window.removeEventListener('feedback-filters-state', onFiltersState);
      window.removeEventListener('feedback-language-change', onLanguageChange);
    };
  }, [onReady]);

  const request = (field: keyof FilterState, value: string) => {
    setFilters((current) => ({ ...current, [field]: value }));
    window.dispatchEvent(new CustomEvent('feedback-filter-request', { detail: { field, value } }));
  };

  const typeChoices = [{ value: '', label: labels.allTypes }, ...labels.types, { value: 'mine', label: labels.mine }];

  return (
    <>
      <input
        id="q"
        type="search"
        autoComplete="off"
        placeholder={labels.search}
        value={filters.q}
        onChange={(event) => request('q', event.target.value)}
      />
      <div className="chips">
        {typeChoices.map((choice) => (
          <button
            key={choice.value || 'all'}
            type="button"
            className={`chip${filters.type === choice.value ? ' on' : ''}`}
            aria-pressed={filters.type === choice.value}
            onClick={() => request('type', choice.value)}
          >
            {choice.label}
          </button>
        ))}
      </div>
      <div className="selRow">
        <select
          id="stSel"
          aria-label="Status"
          value={filters.status}
          onChange={(event) => request('status', event.target.value)}
        >
          <option value="">{labels.allStatus}</option>
          {labels.statuses.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
        <select
          id="sortSel"
          aria-label="Sort"
          value={filters.sort}
          onChange={(event) => request('sort', event.target.value)}
        >
          {labels.sorts.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
