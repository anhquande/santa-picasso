/* Đa ngôn ngữ: English (mặc định) / Deutsch / Français / Tiếng Việt.
   - Văn bản tĩnh: thuộc tính data-i18n (textContent, {n} lấy từ data-i18n-n), data-i18n-html (innerHTML), data-i18n-ph (placeholder), data-i18n-label (optgroup).
   - Văn bản động: t('key', {tham: số}).
   - Chữ của từng ngôn ngữ nằm ở src/i18n/<ngôn ngữ>.ts. Lúc mở trang chỉ tải ngôn ngữ đang dùng, các ngôn ngữ khác tải sau
     (window.I18N_LOAD, src/vite-entry.ts), nên đổi ngôn ngữ là đổi ngay, kể cả khi vừa mất mạng. */
(function () {
  const D: any = window.I18N_TEXTS; // filled by src/i18n/<language>.ts
  const LANGS = [
    ['en', 'EN'],
    ['de', 'DE'],
    ['fr', 'FR'],
    ['vi', 'VI'],
  ];
  let lang = Object.keys(D)[0]; // ngôn ngữ duy nhất đã tải lúc mở trang

  function t(key: any, p?: any) {
    let s = D[lang][key] ?? key;
    if (p) for (const k in p) s = s.split('{' + k + '}').join(p[k]);
    return s;
  }
  function apply() {
    document.documentElement.lang = lang;
    document.title = t('title');
    document
      .querySelectorAll('[data-i18n]')
      .forEach((e: any) => (e.textContent = t(e.dataset.i18n, e.dataset.i18nN && { n: e.dataset.i18nN })));
    document.querySelectorAll('[data-i18n-html]').forEach((e: any) => (e.innerHTML = t(e.dataset.i18nHtml)));
    document.querySelectorAll('[data-i18n-ph]').forEach((e: any) => (e.placeholder = t(e.dataset.i18nPh)));
    document.querySelectorAll('[data-i18n-title]').forEach((e: any) => (e.title = t(e.dataset.i18nTitle)));
    document.querySelectorAll('[data-i18n-label]').forEach((e: any) => (e.label = t(e.dataset.i18nLabel)));
    document
      .querySelectorAll('#langSwitch button')
      .forEach((b: any) => b.classList.toggle('on', b.dataset.lang === lang));
  }
  let wanted = lang;
  async function set(l: any) {
    if (!LANGS.some(([k]) => k === l)) return;
    wanted = l;
    if (!D[l]) {
      try {
        await window.I18N_LOAD(l);
      } catch (e) {
        console.warn(e);
        return;
      }
      if (wanted !== l) return; // đã chọn ngôn ngữ khác trong lúc chờ
    }
    lang = l;
    localStorage.setItem('santa-lang', l);
    apply();
    window.dispatchEvent(new Event('langchange'));
  }
  function mount() {
    const box = document.createElement('div');
    box.id = 'langSwitch';
    box.innerHTML = LANGS.map(([k, lbl]) => `<button data-lang="${k}">${lbl}</button>`).join('');
    box.onclick = (e) => {
      const b = (e.target as any).closest('button');
      if (b) set(b.dataset.lang);
    };
    (document.getElementById('sideBottom') || document.body).appendChild(box);
    apply();
  }
  window.I18N = {
    t,
    set,
    apply,
    mount,
    get lang() {
      return lang;
    },
    pose: (i: any) => D[lang].poses[i],
    teamNameAt: (i: any) => D[lang].teamNames[i % D[lang].teamNames.length],
    teamNameCount: () => D[lang].teamNames.length,
    pick: (k: any) => {
      const a = D[lang][k];
      return a[Math.floor(Math.random() * a.length)];
    },
  };
})();
