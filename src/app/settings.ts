/* ================= Cài đặt: chọn hình ================= */
// Lưu trên máy này (máy C) danh sách hình KHÔNG dùng (số = hình có sẵn, "c:..."/"u:..." = ảnh tự thêm),
// để hình mới thêm sau này mặc định được chọn
const getOff = () => {
  try {
    return JSON.parse(localStorage.getItem('santa-poses-off')!) || [];
  } catch (e) {
    return [];
  }
};
const setOff = (a: any) => localStorage.setItem('santa-poses-off', JSON.stringify(a));
function enabledPoses() {
  const off = getOff(),
    all = Santa.ids(),
    on = all.filter((i: any) => !off.includes(i));
  return on.length ? on : all;
}
// Tên + đường dẫn của ảnh tự thêm có trong lượt chơi, gửi kèm để khán giả cũng hiện được
function customMap(order: any) {
  const a = order
    .filter((i: any) => typeof i === 'string')
    .map((id: any) => ({ id, ...Santa.info(id) }))
    .filter((c: any) => c.src);
  return a.length ? a : null;
}
let needOneMsg = false,
  curGrp = 'easy';
const grpOf = (id: any) => Santa.groups.find((g: any) => g.id === id);
const GRP_LBL: any = { easy: 'grpEasy', medium: 'grpMedium', custom: 'grpCustom' };
function renderSettings() {
  const off = getOff(),
    all = Santa.ids(),
    n = all.length,
    on = all.filter((i: any) => !off.includes(i)).length;
  $('setSub').textContent = needOneMsg ? t_('picNeedOne') : t_('picSub', { n: on, t: n });
  $('setSub').classList.toggle('warn', needOneMsg);
  $('grpTabs').innerHTML = Santa.groups
    .map((g: any) => {
      const k = g.ids.filter((i: any) => !off.includes(i)).length;
      return (
        `<div class="grpTab${g.id === curGrp ? ' on' : ''}" data-g="${g.id}"><input type="checkbox" data-grp="${g.id}"${k ? ' checked' : ''}${g.ids.length ? '' : ' disabled'}>` +
        `<span class="gName">${t_(GRP_LBL[g.id])}</span><span class="cnt">${t_('grpCount', { n: k, t: g.ids.length })}</span></div>`
      );
    })
    .join('');
  Santa.groups.forEach((g: any) => {
    const k = g.ids.filter((i: any) => !off.includes(i)).length,
      cb = $('grpTabs').querySelector(`[data-grp="${g.id}"]`);
    cb.indeterminate = k > 0 && k < g.ids.length;
  });
  const cu = curGrp === 'custom';
  $('cuBar').classList.toggle('hidden', !cu);
  $('poseGrid').className = 'poseGrid grp-' + curGrp;
  $('poseGrid').innerHTML =
    grpOf(curGrp)
      .ids.map((i: any) => {
        const sel = !off.includes(i),
          link = typeof i === 'string' && i.startsWith('u:');
        return (
          `<label class="poseCard${sel ? '' : ' off'}${cu ? ' custom' : ''}">` +
          (cu
            ? `<button class="cuDel" data-del="${esc(i)}" title="${esc(t_('delete'))}">🗑️</button>` +
              (link ? `<span class="cuTag" title="${esc(t_('cuLinkTag'))}">🔗</span>` : '')
            : '') +
          `<div class="pic">${Santa.render(i)}</div><div class="cap"><input type="checkbox" data-i="${esc(i)}"${sel ? ' checked' : ''}> <span>${esc(Santa.name(i))}</span></div></label>`
        );
      })
      .join('') + (cu && !grpOf('custom').ids.length ? `<div class="cuEmpty">${esc(t_('cuEmpty'))}</div>` : '');
  if (cu) renderCuFolder();
}
const saveOff = (off: any) => {
  needOneMsg = Santa.ids().every((i: any) => off.includes(i));
  return needOneMsg;
};
const idOf = (v: any) => (/^\d+$/.test(v) ? +v : v); // số = hình có sẵn, chuỗi = ảnh tự thêm
$('poseGrid').onchange = (e: any) => {
  const c = e.target.closest('input[data-i]');
  if (!c) return;
  const i = idOf(c.dataset.i);
  let off = getOff().filter((x: any) => x !== i);
  if (!c.checked) off.push(i);
  if (saveOff(off)) off = off.filter((x: any) => x !== i); // luôn giữ ít nhất 1 hình
  setOff(off);
  renderSettings();
};
$('grpTabs').onclick = (e: any) => {
  const cb = e.target.closest('input[data-grp]'),
    tab = e.target.closest('.grpTab');
  if (!tab) return;
  const g = grpOf(tab.dataset.g);
  if (cb) {
    const ids = g.ids;
    let off = getOff().filter((x: any) => !ids.includes(x));
    if (!cb.checked) off = off.concat(ids);
    if (saveOff(off)) off = off.filter((x: any) => !ids.includes(x));
    setOff(off);
  }
  curGrp = g.id;
  cuMsg('');
  renderSettings();
};
$('picAll').onclick = () => {
  needOneMsg = false;
  setOff([]);
  renderSettings();
};
$('picNone').onclick = () => {
  needOneMsg = true;
  setOff(Santa.ids().slice(1));
  renderSettings();
};
$('btnSettings').onclick = async () => {
  if ((document.body.dataset.screen || 'home') !== 'home') return;
  needOneMsg = false;
  curGrp = 'easy';
  cuMsg('');
  renderSettings();
  navPush('settings');
  show('settings');
  // tải lại danh sách ảnh tự thêm (có thể vừa chép thêm ảnh vào thư mục)
  await Santa.loadCustom();
  try {
    const d = await CustomPics.folder();
    if (d) await CustomPics.sync(d);
  } catch (e) {}
  if (document.body.dataset.screen === 'settings') renderSettings();
};
$('setBack').onclick = navBack;
window.addEventListener('langchange', () => {
  if (document.body.dataset.screen === 'settings') renderSettings();
});

/* ---- Ảnh của bạn: thêm ảnh từ máy tính hoặc từ URL, lưu vào thư mục assets/custom ---- */
const cuMsg = (key: any, p?: any, cls?: any) => {
  $('cuMsg').textContent = key ? t_(key, p) : '';
  $('cuMsg').className = 'cuMsg ' + (cls || '');
};
async function renderCuFolder() {
  if (!CustomPics.supported) {
    $('cuFolder').textContent = t_('cuNoFs');
    $('cuFolderBtn').classList.add('hidden');
    $('cuPick').disabled = $('cuUrlAdd').disabled = true;
    return;
  }
  if (CustomPics.cloud) {
    $('cuFolder').textContent = t_('cuCloud');
    $('cuFolderBtn').classList.add('hidden');
    return;
  }
  const d = await CustomPics.folder().catch(() => null);
  $('cuFolder').textContent = d ? t_('cuFolderOn', { name: d.name }) : t_('cuFolderOff');
  $('cuFolderBtn').textContent = t_(d ? 'cuFolderChange' : 'cuFolderPick');
}
let cuBusy = false;
async function cuRun(fn: any) {
  // chạy một thao tác và báo lỗi dễ hiểu
  if (cuBusy) return;
  cuBusy = true;
  $('cuPick').disabled = $('cuUrlAdd').disabled = true;
  cuMsg('cuSaving');
  try {
    await fn();
  } catch (e) {
    if ((e as any).name === 'AbortError') cuMsg('');
    else
      cuMsg(
        (
          {
            noFolder: 'cuErrFolder',
            notImage: 'cuErrImage',
            urlBad: 'cuErrUrl',
            tooBig: 'cuErrBig',
            notCloud: 'cuErrDeployed',
          } as any
        )[(e as any).message] || 'cuErr',
        { err: (e as any).message },
        'bad',
      );
  }
  cuBusy = false;
  $('cuPick').disabled = $('cuUrlAdd').disabled = false;
  renderSettings();
}
async function afterAdd(id: any, n: any, linked: any) {
  const ok = await CustomPics.servedOk(id); // máy chủ trang có thấy ảnh không (chọn nhầm thư mục thì không)
  cuMsg(!ok ? 'cuNotServed' : linked ? 'cuLinked' : 'cuSaved', { n, name: CustomPics.folderName() }, ok ? 'ok' : 'bad');
}
// Cần quyền ghi thư mục trước. Lần đầu: bấm nút sẽ hỏi chọn thư mục (hộp chọn ảnh mở ở lần bấm sau).
async function needFolder() {
  if (await CustomPics.folder()) return true;
  const d = await CustomPics.folder({ ask: true }).catch((e: any) => {
    if (e.name !== 'AbortError') cuMsg('cuErr', { err: e.message }, 'bad');
    return null;
  });
  if (d) {
    await CustomPics.sync(d).catch(() => {});
    renderSettings();
    cuMsg('cuFolderReady', { name: d.name }, 'ok');
  }
  return false;
}
const IMG_FILE = (f: any) => /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|svg|avif|bmp)$/i.test(f.name);
function addFiles(list: any) {
  const files = [...list].filter(IMG_FILE);
  if (!files.length) return cuMsg('cuErrImage', null, 'bad');
  return cuRun(async () => {
    const name = files.length === 1 ? $('cuName').value : '';
    let id;
    for (const f of files) id = await CustomPics.addFile(f, name);
    $('cuName').value = '';
    await afterAdd(id, files.length, false);
  });
}
function addUrl(url: any) {
  return cuRun(async () => {
    const r = await CustomPics.addUrl(url, $('cuName').value);
    $('cuUrl').value = '';
    $('cuName').value = '';
    await afterAdd(r.id, 1, r.linked);
  });
}
$('cuPick').onclick = async () => {
  cuMsg('');
  if (await needFolder()) $('cuFile').click();
};
$('cuFile').onchange = () => {
  const f = $('cuFile').files;
  if (f.length) addFiles(f);
  $('cuFile').value = '';
};
$('cuUrlAdd').onclick = async () => {
  cuMsg('');
  const u = $('cuUrl').value.trim();
  if (!u) {
    $('cuUrl').focus();
    return cuMsg('cuErrUrl', null, 'bad');
  }
  if (await CustomPics.folder({ ask: true }).catch(() => null)) addUrl(u);
};
$('cuUrl').onkeydown = (e: any) => {
  if (e.key === 'Enter') $('cuUrlAdd').click();
};
$('cuFolderBtn').onclick = async () => {
  try {
    const d = await CustomPics.folder({ ask: true, pick: true });
    await CustomPics.sync(d);
    renderSettings();
    cuMsg('cuFolderReady', { name: d.name }, 'ok');
  } catch (e) {
    if ((e as any).name !== 'AbortError') cuMsg('cuErr', { err: (e as any).message }, 'bad');
  }
};
$('poseGrid').addEventListener('click', async (e: any) => {
  const b = e.target.closest('[data-del]');
  if (!b) return;
  e.preventDefault();
  const id = b.dataset.del;
  if (!(await UI.confirm({ title: () => t_('cuDelTitle'), text: () => Santa.name(id), danger: true }))) return;
  cuRun(async () => {
    await CustomPics.remove(id);
    setOff(getOff().filter((x: any) => x !== id));
    cuMsg('');
  });
});
// Kéo thả ảnh (hoặc ảnh từ trang web khác) vào khung
$('poseGrid').addEventListener('dragover', (e: any) => {
  if (curGrp !== 'custom') return;
  e.preventDefault();
  $('poseGrid').classList.add('drop');
});
$('poseGrid').addEventListener('dragleave', () => $('poseGrid').classList.remove('drop'));
$('poseGrid').addEventListener('drop', async (e: any) => {
  if (curGrp !== 'custom') return;
  e.preventDefault();
  $('poseGrid').classList.remove('drop');
  if (!(await CustomPics.folder())) return cuMsg('cuErrFolder', null, 'bad');
  const files = e.dataTransfer.files,
    url = (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '').split('\n')[0].trim();
  if (files && files.length) addFiles(files);
  else if (url) addUrl(url);
});

/* ================= Hướng dẫn ================= */
const HELP_IMG = ['home', 'lobby', 'join', 'draw', 'board', 'reveal', 'result', 'watch', 'online', 'party'];
const HELP_SHARED = ['party']; // one picture for every language
let helpI = 0;
const helpSrc = (i: any) =>
  HELP_SHARED.includes(HELP_IMG[i])
    ? `img/help/${HELP_IMG[i]}.jpg?v=1`
    : `img/help/${HELP_IMG[i]}-${I18N.lang}.jpg?v=1`;
function renderHelp() {
  const steps = t_('helpSteps'),
    st = steps[helpI];
  $('helpImg').src = helpSrc(helpI);
  $('helpNum').textContent = t_('helpStep', { n: helpI + 1, t: steps.length });
  $('helpH').textContent = st.t;
  $('helpUl').classList.toggle('long', st.b.length > 4);
  $('helpUl').innerHTML = st.b.map((x: any) => `<li>${x}</li>`).join('');
  $('helpDots').innerHTML = steps
    .map(
      (_: any, i: any) =>
        `<button class="dot${i === helpI ? ' on' : ''}" data-i="${i}" aria-label="${i + 1}"></button>`,
    )
    .join('');
  $('helpPrev').disabled = helpI === 0;
  $('helpNext').disabled = helpI === steps.length - 1;
  [helpI - 1, helpI + 1].forEach((i) => {
    if (i >= 0 && i < HELP_IMG.length) new Image().src = helpSrc(i);
  }); // tải trước ảnh kế bên
}
const helpGo = (d: any) => {
  helpI = Math.max(0, Math.min(HELP_IMG.length - 1, helpI + d));
  renderHelp();
};
$('btnHelp').onclick = () => {
  if (roomHelp()) return;
  if (!['home', 'settings'].includes(document.body.dataset.screen || 'home')) return;
  helpI = 0;
  renderHelp();
  navPush('help');
  show('help');
};
$('gHelp').onclick = roomHelp;
$('pHelp').onclick = roomHelp; // bảng vẽ: ❓ ở góc trên bên phải (Quan)
$('helpBack').onclick = navBack; // mở từ Cài đặt thì quay lại Cài đặt
$('helpPrev').onclick = () => helpGo(-1);
$('helpNext').onclick = () => helpGo(1);
$('helpDots').onclick = (e: any) => {
  const b = e.target.closest('[data-i]');
  if (b) {
    helpI = +b.dataset.i;
    renderHelp();
  }
};
window.addEventListener('keydown', (e) => {
  if (document.body.dataset.screen !== 'help') return;
  if (e.key === 'ArrowRight') helpGo(1);
  if (e.key === 'ArrowLeft') helpGo(-1);
});
{
  let sx: any = null;
  const card = document.querySelector('.helpCard'); // vuốt trái/phải trên iPad
  card!.addEventListener('pointerdown', (e: any) => {
    sx = e.clientX;
  });
  card!.addEventListener('pointerup', (e: any) => {
    if (sx !== null && Math.abs(e.clientX - sx) > 60) helpGo(e.clientX < sx ? 1 : -1);
    sx = null;
  });
}
window.addEventListener('langchange', () => {
  if (document.body.dataset.screen === 'help') renderHelp();
});
