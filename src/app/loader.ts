/* Santa Picasso app: loads the parts in js/app/ in a fixed order (no build step).
   The parts are classic scripts that share one global scope, so a function or variable declared in one part
   can be used by the parts loaded after it. The waits between the groups are the same as in the old single
   js/app.js: custom pictures are loaded before the room part, and the game parts only run once Firebase
   (or the emulator / LocalNet) is connected. In the build (scripts/build.mjs) every part has a content-hashed
   file name, listed in PARTS below; run straight from the sources, PARTS is empty and the plain names are used. */
(async function () {
  const PARTS: any = {}; // filled by scripts/build.mjs: part name -> hashed file name
  const v = ((document.currentScript as any).src.match(/[?&]v=([^&#]*)/) || [])[1];
  const base = (document.currentScript as any).src.replace(/[^/]*$/, '');
  // Insert the scripts in order (async = false keeps the order) and wait until the last one has run
  const load = (names: any) =>
    new Promise((resolve, reject) => {
      names.forEach((n: any, i: any) => {
        const s = document.createElement('script');
        s.src = base + (PARTS[n] || n + '.js' + (v ? '?v=' + v : ''));
        s.async = false;
        if (i === names.length - 1) s.onload = resolve;
        s.onerror = () => reject(new Error('Cannot load ' + s.src));
        document.head.appendChild(s);
      });
    });
  await load(['core', 'voice']);
  await Santa.loadCustom(); // bộ "Ảnh của bạn" từ assets/custom/manifest.json
  await load(['room']);
  try {
    net = await Net.create();
  } catch (e) {
    alert(t_('fbError') + (e as any).message);
    return;
  }
  // Bản online: ảnh tự thêm lưu trên Firebase (pics/...), máy khác tải ảnh theo đường dẫn
  if (net.mode === 'firebase')
    Santa.picLoader = (ref: any) =>
      net.db
        .ref(ref)
        .get()
        .then((s: any) => s.val());
  await CustomPics.useCloud(net);
  await load([
    'net-ui',
    'referee',
    'host',
    'drawer',
    'guide',
    'telephone',
    'activity',
    'join',
    'settings',
    'admin',
    'archive',
    'activity-board',
    'album',
    'main',
  ]);
})();
