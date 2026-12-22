// 📚 Which words Activity uses
import { useRef, useState } from 'react';
import { useT } from '../texts';
import { type HostGame } from './game';
import { saveGame } from './host-store';
import {
  COLLECTIONS,
  isUsable,
  labelOfList,
  levelsOf,
  loadList,
  MIXABLE,
  mixLists,
  readyMade,
  summaryOf,
  TOPICS,
  type WordDeck,
} from './word-lists';
import { net } from '../session/connection';
import { WordList } from '../../wordlist';

const ADDRESS = 'santa-wl-url';
const MIX = 'santa-wl-mix';

const remembered = (key: string) => {
  try {
    return localStorage.getItem(key) || '';
  } catch {
    return '';
  }
};
const remember = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // no storage
  }
};
function lastMix(): string[] {
  try {
    const ids: unknown = JSON.parse(remembered(MIX));
    return Array.isArray(ids) ? MIXABLE.filter((id) => ids.includes(id)) : [];
  } catch {
    return [];
  }
}

type LoadError = Error & { code?: 'net' | 'http' };
// The choice in the menu: '' the built-in words, "p:<id>" a ready-made list, "mix" or "url"
type Choice = string;

type Props = { room: string; game: HostGame; deck: WordDeck | null | undefined };

export function WordLists({ room, game, deck }: Props) {
  const t = useT();
  const { wl: used } = game;
  const [wanted, setWanted] = useState<Choice | null>(null); // chosen, but not loaded (yet)
  const [ticked, setTicked] = useState<string[] | null>(null);
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<LoadError | null>(null);
  const addressInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const lastLoad = useRef(0);

  const ready = used ? readyMade(used.url) : null;
  const inUse: Choice = !used ? '' : used.mix ? 'mix' : ready ? `p:${ready}` : 'url';
  const choice = wanted ?? inUse;
  const shownAddress = address || (choice === 'url' && inUse === 'url' && used?.url) || '';

  // A list that is chosen while another one is loading wins.
  const use = async (load: () => Promise<WordDeck>) => {
    const number = ++lastLoad.current;
    setLoading(true);
    setError(null);
    try {
      const list = await load();
      if (number !== lastLoad.current) return;
      await net.set(room, 'deck', list);
      await saveGame({ wl: summaryOf(list) });
      setWanted(null);
      setTicked(null);
    } catch (problem) {
      if (number !== lastLoad.current) return;
      setError(problem as LoadError);
    }
    setLoading(false);
  };
  const useBuiltIn = () => {
    lastLoad.current++;
    setLoading(false);
    void saveGame({ wl: null });
  };
  const mix = (ids: string[]) => {
    setTicked(ids);
    remember(MIX, JSON.stringify(ids));
    if (ids.length) void use(() => mixLists(ids));
    else useBuiltIn();
  };
  const loadAddress = (url: string) => {
    if (!url) return addressInput.current?.focus();
    remember(ADDRESS, url);
    void use(() => WordList.load(url));
  };
  const choose = (next: Choice) => {
    setError(null);
    setTicked(null);
    setWanted(next);
    if (next.startsWith('p:')) void use(() => loadList(next.slice(2)));
    else if (next === 'mix') mix(lastMix());
    else if (next === 'url') {
      const own = isUsable(deck) && !deck.mix && !readyMade(deck.url);
      if (own) return void saveGame({ wl: summaryOf(deck) });
      useBuiltIn();
      const url = address || remembered(ADDRESS);
      setAddress(url);
      if (url) loadAddress(url);
    } else useBuiltIn();
  };

  let status = '';
  if (loading) status = `⏳ ${t('wlLoading')}`;
  else if (error?.code === 'net') status = `❌ ${t('wlErrNet')}`;
  else if (error) status = `❌ ${t(error.code === 'http' ? 'wlErrHttp' : 'wlErrRead', { e: error.message })}`;
  else if (used && isUsable(deck)) {
    const words = { n: used.n, lv: levelsOf(deck) };
    const name = ready ? t(labelOfList(ready)) : used.name || t('wlCustom');
    status = `✅ ${used.mix ? t('wlMixOk', { k: used.mix.length, ...words }) : t('wlOk', { name, ...words })}`;
  } else if (used) status = deck === undefined ? '' : `⚠️ ${t('wlMissing')}`;
  else if (choice === 'mix') status = t('wlMixNone');

  const chosen = ticked || used?.mix || [];
  const options = (lists: typeof TOPICS) =>
    Object.entries(lists).map(([id, label]) => (
      <option key={id} value={`p:${id}`}>
        {t(label)}
      </option>
    ));
  return (
    <>
      <label>
        <span>{t('wlL')}</span>{' '}
        <select id="wlSel" value={choice} onChange={(event) => choose(event.target.value)}>
          <option value="">{t('wlBuiltin')}</option>
          <optgroup label={t('wlColl')}>{options(COLLECTIONS)}</optgroup>
          <optgroup label={t('wlByTopic')}>{options(TOPICS)}</optgroup>
          <option value="mix">{t('wlMix')}</option>
          <option value="url">{t('wlCustom')}</option>
        </select>
      </label>
      {choice && (
        <div id="wlBox" className="wlBox">
          {choice === 'url' && (
            <>
              <div className="wlRow">
                <input
                  ref={addressInput}
                  id="wlUrl"
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="https://…/words.yaml"
                  value={shownAddress}
                  onChange={(event) => setAddress(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter') return;
                    event.preventDefault();
                    loadAddress(shownAddress.trim());
                  }}
                />
                <button id="wlLoad" type="button" onClick={() => loadAddress(shownAddress.trim())}>
                  {t('wlLoad')}
                </button>
              </div>
              <div className="wlActs">
                <button id="wlFile" type="button" className="linkBtn" onClick={() => fileInput.current!.click()}>
                  {t('wlFile')}
                </button>
                <a href="words/sample.yaml" target="_blank" rel="noopener">
                  {t('wlSample')}
                </a>
              </div>
              <input
                ref={fileInput}
                id="wlFileIn"
                type="file"
                accept=".yaml,.yml,.json,.txt"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (!file) return;
                  const name = file.name.replace(/\.(ya?ml|json|txt)$/i, '');
                  void use(async () => WordList.fromText(await file.text(), name));
                }}
              />
            </>
          )}
          {choice === 'mix' && (
            <div className="wlMix">
              <div className="wlMixHint">{t('wlMixHint')}</div>
              <div className="wlChips">
                {MIXABLE.map((id) => {
                  const on = chosen.includes(id);
                  return (
                    <label key={id} className={`wlChip${on ? ' on' : ''}`}>
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={() => mix(MIXABLE.filter((one) => (one === id ? !on : chosen.includes(one))))}
                      />
                      <span>{t(labelOfList(id))}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
          <div id="wlStatus" className={`wlStatus${/^[❌⚠]/u.test(status) ? ' bad' : ''}`}>
            {status}
          </div>
        </div>
      )}
    </>
  );
}
