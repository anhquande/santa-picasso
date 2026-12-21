import files from 'virtual:classic-files';

void (async () => {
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
  for (const file of names) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `js/${files[file]}`; // relative: GitHub Pages serves the game under /santa-picasso/
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Unable to load ${script.src}`));
      document.body.appendChild(script);
    });
  }
})();
