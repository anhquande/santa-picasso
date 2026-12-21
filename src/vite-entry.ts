import files from 'virtual:classic-files';

const loadScript = (file: string) =>
  new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `js/${files[file]}`; // relative: GitHub Pages serves the game under /santa-picasso/
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error(`Unable to load ${script.src}`));
    };
    document.body.appendChild(script);
  });

// Texts: the page starts with the chosen language only. The others follow when the game is running, so that a
// switch is instant and works without a connection. I18N.set (src/i18n.ts) loads a language that is not there yet.
const LANGS = ['en', 'de', 'fr', 'vi'];
const PRELOAD_AFTER = 3000; // ms
const loading: Record<string, Promise<void> | undefined> = {};
const loadLang = (lang: string) =>
  (loading[lang] ??= loadScript(`i18n/${lang}`).catch((error) => {
    loading[lang] = undefined; // try again next time
    throw error;
  }));
window.I18N_LOAD = loadLang;

void (async () => {
  const saved = localStorage.getItem('santa-lang') || '';
  await loadLang(LANGS.includes(saved) ? saved : 'en');
  const names = [
    'i18n',
    'qrcode',
    'config',
    'net',
    'santa',
    'custom',
    'board',
    'applause',
    'fireworks',
    'words',
    'wordlist',
    'app/loader',
  ];
  for (const file of names) await loadScript(file);
  setTimeout(async () => {
    for (const lang of LANGS) await loadLang(lang).catch(() => {});
  }, PRELOAD_AFTER);
})();
