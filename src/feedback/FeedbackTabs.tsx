import { useEffect, useState } from 'react';

type Tab = 'list' | 'map' | 'new';
type TabLabels = Record<Tab, string>;

const DEFAULT_LABELS: TabLabels = {
  list: '🗣️ All ideas',
  map: '🗺️ Roadmap',
  new: '✍️ Share an idea',
};

const TABS: Tab[] = ['list', 'map', 'new'];

function initialTab(): Tab {
  const requested = new URLSearchParams(location.search).get('tab');
  return requested === 'map' || requested === 'new' ? requested : 'list';
}

export function FeedbackTabs({ onReady }: { onReady: () => void }) {
  const [activeTab, setActiveTab] = useState<Tab>(initialTab);
  const [labels, setLabels] = useState<TabLabels>(DEFAULT_LABELS);

  useEffect(() => {
    const onTabChange = (event: Event) => {
      const tab = (event as CustomEvent<Tab>).detail;
      if (TABS.includes(tab)) setActiveTab(tab);
    };
    const onLanguageChange = (event: Event) => {
      setLabels((event as CustomEvent<{ labels: TabLabels }>).detail.labels);
    };

    window.addEventListener('feedback-tab-change', onTabChange);
    window.addEventListener('feedback-language-change', onLanguageChange);
    onReady();
    return () => {
      window.removeEventListener('feedback-tab-change', onTabChange);
      window.removeEventListener('feedback-language-change', onLanguageChange);
    };
  }, []);

  return (
    <>
      {TABS.map((tab) => (
        <button
          key={tab}
          type="button"
          data-tab={tab}
          role="tab"
          className={`${tab === 'new' ? 'tabNew ' : ''}${activeTab === tab ? 'on' : ''}`.trim()}
          aria-selected={activeTab === tab}
          onClick={() => window.dispatchEvent(new CustomEvent<Tab>('feedback-tab-request', { detail: tab }))}
        >
          {labels[tab]}
        </button>
      ))}
    </>
  );
}
