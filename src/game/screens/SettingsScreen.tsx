// Settings: which model pictures Blind Draw uses, and the host's own pictures
import { useEffect, useRef, useState } from 'react';
import { Rich } from '../../ui/Rich';
import { dialogs } from '../dialogs';
import { SantaPicture, type PictureId } from '../SantaPicture';
import { useT, type TextKey } from '../texts';
import { getOff, setOff } from '../pictures';
import { navBack } from '../navigation';
import { Santa } from '../../santa';
import { I18N } from '../../i18n';
import { CustomPics } from '../../custom';

type GroupId = 'easy' | 'medium' | 'custom';
type Group = { id: GroupId; ids: PictureId[] };
type Message = { key: TextKey; params?: Record<string, string | number>; kind?: 'ok' | 'bad' } | null;

const GROUP_NAME: Record<GroupId, TextKey> = { easy: 'grpEasy', medium: 'grpMedium', custom: 'grpCustom' };
const ERRORS: Record<string, TextKey> = {
  noFolder: 'cuErrFolder',
  notImage: 'cuErrImage',
  urlBad: 'cuErrUrl',
  tooBig: 'cuErrBig',
  notCloud: 'cuErrDeployed',
};
const isPicture = (file: File) => /^image\//.test(file.type) || /\.(jpe?g|png|webp|gif|svg|avif|bmp)$/i.test(file.name);

let lastGroup: GroupId = 'easy'; // kept when the help page is opened from here
export const resetSettings = () => {
  lastGroup = 'easy';
};

export function SettingsScreen() {
  const t = useT();
  const [groupId, setGroupId] = useState(lastGroup);
  const [off, setOffState] = useState<PictureId[]>(getOff);
  const [needOne, setNeedOne] = useState(false);
  const [version, setVersion] = useState(0); // counts changes of the own pictures, which Santa keeps
  const [message, setMessage] = useState<Message>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => setVersion((now) => now + 1);

  const groups: Group[] = Santa.groups;
  const all: PictureId[] = Santa.ids();
  const group = groups.find(({ id }) => id === groupId)!;
  const own = groupId === 'custom';

  useEffect(() => {
    lastGroup = groupId;
  }, [groupId]);
  // New pictures may have been copied into the folder.
  useEffect(() => {
    let active = true;
    void (async () => {
      await Santa.loadCustom();
      try {
        const folder = await CustomPics.folder();
        if (folder) await CustomPics.sync(folder);
      } catch {
        // no folder: only the pictures of the site
      }
      if (active) refresh();
    })();
    return () => {
      active = false;
    };
  }, []);

  const save = (next: PictureId[]) => {
    setOff(next);
    setOffState(next);
  };
  // Switches pictures on or off; one always stays on.
  const choose = (ids: PictureId[], on: boolean) => {
    const others = off.filter((id) => !ids.includes(id));
    const next = on ? others : [...others, ...ids];
    const none = all.every((id) => next.includes(id));
    setNeedOne(none);
    save(none ? others : next);
  };
  const openGroup = (id: GroupId) => {
    setGroupId(id);
    setMessage(null);
  };

  const run = async (action: () => Promise<Message>) => {
    if (busy) return;
    setBusy(true);
    setMessage({ key: 'cuSaving' });
    try {
      setMessage(await action());
    } catch (problem) {
      const { name, message: text } = problem as Error;
      setMessage(name === 'AbortError' ? null : { key: ERRORS[text] || 'cuErr', params: { err: text }, kind: 'bad' });
    }
    setBusy(false);
    refresh();
  };
  const remove = async (id: PictureId) => {
    const yes = await dialogs.confirm({
      title: () => I18N.t('cuDelTitle'),
      text: () => Santa.name(id),
      danger: true,
    });
    if (!yes) return;
    await run(async () => {
      await CustomPics.remove(id);
      save(getOff().filter((other: PictureId) => other !== id));
      return null;
    });
  };

  return (
    <section id="settings" className="screen">
      <div className="setWrap">
        <div className="setBar">
          <h1>{t('settingsTitle')}</h1>
          <div className="acts">
            <button
              id="picAll"
              type="button"
              className="ghost"
              onClick={() => {
                setNeedOne(false);
                save([]);
              }}
            >
              {t('picAll')}
            </button>
            <button
              id="picNone"
              type="button"
              className="ghost"
              onClick={() => {
                setNeedOne(true);
                save(all.slice(1));
              }}
            >
              {t('picNone')}
            </button>
            <button id="setBack" type="button" className="ghost" onClick={() => navBack()}>
              {t('back')}
            </button>
          </div>
        </div>
        <div className="setScope">
          <Rich text={t('picScope')} />
        </div>
        <div id="setSub" className={`setSub${needOne ? ' warn' : ''}`}>
          {needOne ? t('picNeedOne') : t('picSub', { n: all.filter((id) => !off.includes(id)).length, t: all.length })}
        </div>
        <div id="grpTabs" className="grpTabs">
          {groups.map(({ id, ids }) => {
            const on = ids.filter((picture) => !off.includes(picture)).length;
            return (
              <div key={id} className={`grpTab${id === groupId ? ' on' : ''}`} onClick={() => openGroup(id)}>
                <input
                  ref={(box) => {
                    if (box) box.indeterminate = on > 0 && on < ids.length;
                  }}
                  type="checkbox"
                  checked={on > 0}
                  disabled={!ids.length}
                  onChange={(event) => choose(ids, event.target.checked)}
                />
                <span className="gName">{t(GROUP_NAME[id])}</span>
                <span className="cnt">{t('grpCount', { n: on, t: ids.length })}</span>
              </div>
            );
          })}
        </div>
        {own && <OwnPictures busy={busy} message={message} version={version} run={run} onMessage={setMessage} />}
        <PictureGrid
          group={group}
          off={off}
          version={version}
          onChoose={(id, on) => choose([id], on)}
          onRemove={(id) => void remove(id)}
          onDrop={async (data) => {
            const files = [...data.files];
            const url = (data.getData('text/uri-list') || data.getData('text/plain') || '').split('\n')[0].trim();
            if (!(await CustomPics.folder())) return setMessage({ key: 'cuErrFolder', kind: 'bad' });
            if (files.length) await run(() => addFiles(files, ''));
            else if (url) await run(() => addUrl(url, ''));
          }}
        />
      </div>
    </section>
  );
}

type GridProps = {
  group: Group;
  off: PictureId[];
  version: number;
  onChoose: (id: PictureId, on: boolean) => void;
  onRemove: (id: PictureId) => void;
  onDrop: (data: DataTransfer) => void;
};

function PictureGrid({ group, off, version, onChoose, onRemove, onDrop }: GridProps) {
  const t = useT();
  const [dropping, setDropping] = useState(false);
  const own = group.id === 'custom';
  return (
    <div
      id="poseGrid"
      className={`poseGrid grp-${group.id}${dropping ? ' drop' : ''}`}
      onDragOver={(event) => {
        if (!own) return;
        event.preventDefault();
        setDropping(true);
      }}
      onDragLeave={() => setDropping(false)}
      onDrop={(event) => {
        if (!own) return;
        event.preventDefault();
        setDropping(false);
        onDrop(event.dataTransfer);
      }}
    >
      {group.ids.map((id) => {
        const on = !off.includes(id);
        return (
          <label key={id} className={`poseCard${on ? '' : ' off'}${own ? ' custom' : ''}`}>
            {own && (
              <button
                type="button"
                className="cuDel"
                title={t('delete')}
                onClick={(event) => {
                  event.preventDefault(); // not a click on the checkbox of the card
                  onRemove(id);
                }}
              >
                🗑️
              </button>
            )}
            {own && String(id).startsWith('u:') && (
              <span className="cuTag" title={t('cuLinkTag')}>
                🔗
              </span>
            )}
            <SantaPicture id={id} version={version} className="pic" />
            <div className="cap">
              <input type="checkbox" checked={on} onChange={(event) => onChoose(id, event.target.checked)} />{' '}
              <span>{Santa.name(id)}</span>
            </div>
          </label>
        );
      })}
      {own && !group.ids.length && <div className="cuEmpty">{t('cuEmpty')}</div>}
    </div>
  );
}

// The web server may not serve the chosen folder (a wrong folder); then the picture is saved but not usable.
async function added(id: string, count: number, linked: boolean): Promise<Message> {
  const served = await CustomPics.servedOk(id);
  return {
    key: !served ? 'cuNotServed' : linked ? 'cuLinked' : 'cuSaved',
    params: { n: count, name: CustomPics.folderName() },
    kind: served ? 'ok' : 'bad',
  };
}
async function addFiles(list: File[], name: string): Promise<Message> {
  const files = list.filter(isPicture);
  if (!files.length) return { key: 'cuErrImage', kind: 'bad' };
  let id = '';
  for (const file of files) id = await CustomPics.addFile(file, files.length === 1 ? name : '');
  return added(id, files.length, false);
}
async function addUrl(url: string, name: string): Promise<Message> {
  const { id, linked } = await CustomPics.addUrl(url, name);
  return added(id, 1, linked);
}

type OwnProps = {
  busy: boolean;
  message: Message;
  version: number;
  run: (action: () => Promise<Message>) => Promise<void>;
  onMessage: (message: Message) => void;
};

// Adds pictures from this computer or an address, saved in assets/custom/ or, online, in the database
function OwnPictures({ busy, message, version, run, onMessage }: OwnProps) {
  const t = useT();
  const [url, setUrl] = useState('');
  const [name, setName] = useState('');
  const [folder, setFolder] = useState<{ name: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const { supported, cloud } = CustomPics;

  useEffect(() => {
    let active = true;
    if (supported && !cloud)
      void CustomPics.folder()
        .catch(() => null)
        .then((found: { name: string } | null) => active && setFolder(found));
    return () => {
      active = false;
    };
  }, [version]);

  // Asks for the folder (always with "pick", else only when none is known) and reads the pictures in it.
  const chooseFolder = (pick: boolean) =>
    run(async () => {
      const chosen = await CustomPics.folder({ ask: true, pick });
      if (!chosen) return null;
      await CustomPics.sync(chosen);
      return { key: 'cuFolderReady', params: { name: chosen.name }, kind: 'ok' };
    });
  const pickFiles = async () => {
    onMessage(null);
    // The first click only asks for the folder; the browser opens one chooser per click.
    if (await CustomPics.folder()) fileRef.current?.click();
    else await chooseFolder(false);
  };
  const submitUrl = async () => {
    const address = url.trim();
    if (!address) {
      urlRef.current?.focus();
      return onMessage({ key: 'cuErrUrl', kind: 'bad' });
    }
    onMessage(null);
    if (!(await CustomPics.folder({ ask: true }).catch(() => null))) return;
    await run(async () => {
      const result = await addUrl(address, name);
      setUrl('');
      setName('');
      return result;
    });
  };

  return (
    <div id="cuBar" className="cuBar">
      <div className="cuRow">
        <button
          id="cuPick"
          type="button"
          className="cuBtn"
          disabled={busy || !supported}
          onClick={() => void pickFiles()}
        >
          {t('cuPick')}
        </button>
        <input
          ref={fileRef}
          id="cuFile"
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            const files = [...(event.target.files || [])];
            event.target.value = '';
            if (files.length)
              void run(async () => {
                const result = await addFiles(files, name);
                setName('');
                return result;
              });
          }}
        />
        <span className="cuOr">{t('cuOr')}</span>
        <input
          ref={urlRef}
          id="cuUrl"
          className="cuIn cuUrl"
          type="url"
          placeholder={t('cuUrlPh')}
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void submitUrl();
          }}
        />
        <input
          id="cuName"
          className="cuIn cuName"
          placeholder={t('cuNamePh')}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <button
          id="cuUrlAdd"
          type="button"
          className="cuBtn"
          disabled={busy || !supported}
          onClick={() => void submitUrl()}
        >
          {t('cuUrlAdd')}
        </button>
      </div>
      <div className="cuRow cuInfo">
        <span id="cuFolder">
          {!supported
            ? t('cuNoFs')
            : cloud
              ? t('cuCloud')
              : folder
                ? t('cuFolderOn', { name: folder.name })
                : t('cuFolderOff')}
        </span>
        {supported && !cloud && (
          <button id="cuFolderBtn" type="button" className="cuLink" onClick={() => void chooseFolder(true)}>
            {t(folder ? 'cuFolderChange' : 'cuFolderPick')}
          </button>
        )}
        <span id="cuMsg" className={`cuMsg ${message?.kind || ''}`}>
          {message && t(message.key, message.params)}
        </span>
      </div>
    </div>
  );
}
