import { useT } from './texts';

const TABS = { list: 'tabList', map: 'tabMap', new: 'tabNew' } as const;
export type Tab = keyof typeof TABS;
export const isTab = (value: string | null): value is Tab => value === 'list' || value === 'map' || value === 'new';

export function FeedbackTabs({ active, onSelect }: { active: Tab; onSelect: (tab: Tab) => void }) {
  const t = useT();
  return (
    <nav className="tabs" role="tablist">
      {(Object.keys(TABS) as Tab[]).map((tab) => (
        <button
          key={tab}
          type="button"
          data-tab={tab}
          role="tab"
          className={`${tab === 'new' ? 'tabNew ' : ''}${active === tab ? 'on' : ''}`.trim()}
          aria-selected={active === tab}
          onClick={() => onSelect(tab)}
        >
          {t(TABS[tab])}
        </button>
      ))}
    </nav>
  );
}
