void (async () => {
  for (const file of ['config', 'net', 'feedback']) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `/js/${file}.js`;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Unable to load ${script.src}`));
      document.body.appendChild(script);
    });
  }
})();
