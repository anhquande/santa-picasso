void (async () => {
  const files = [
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
  for (const file of files) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `js/${file}.js`; // relative: GitHub Pages serves the game under /santa-picasso/
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Unable to load ${script.src}`));
      document.body.appendChild(script);
    });
  }
})();
