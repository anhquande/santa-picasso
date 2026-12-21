/* Ảnh tự thêm của người dẫn trò (máy C).
   Ảnh được ghi thẳng vào thư mục assets/custom/ của game trên laptop (File System Access API, Chrome/Edge),
   kèm file assets/custom/manifest.json. Máy chủ trang (Firebase Emulator, npx serve, ...) phục vụ luôn thư mục này,
   nên lần sau khởi động, các ảnh tự được tải thành bộ "Ảnh của bạn" (xem Santa.loadCustom trong santa.js). */
(function () {
  const supported = 'showDirectoryPicker' in window;
  const MAX_SIDE = 1600,
    MAX_BYTES = 1.5e6;
  let dir: any = null; // thư mục assets/custom đang dùng

  /* ---- nhớ thư mục đã chọn (IndexedDB) để lần sau không phải chọn lại ---- */
  const idb = () =>
    new Promise((ok, no) => {
      const r = indexedDB.open('santa-custom', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  const kv = async (mode: any, fn: any) => {
    const db: any = await idb();
    return new Promise((ok, no) => {
      const tx = db.transaction('kv', mode),
        q = fn(tx.objectStore('kv'));
      tx.oncomplete = () => ok(q && q.result);
      tx.onerror = () => no(tx.error);
    });
  };
  const saveHandle = (h: any) => kv('readwrite', (s: any) => s.put(h, 'dir')).catch(() => {});
  const loadHandle = () => kv('readonly', (s: any) => s.get('dir')).catch(() => null);

  async function granted(h: any, ask: any) {
    const o = { mode: 'readwrite' };
    if ((await h.queryPermission(o)) === 'granted') return true;
    return ask ? (await h.requestPermission(o)) === 'granted' : false;
  }

  // Người dùng có thể chọn thư mục game, thư mục assets hoặc assets/custom: tự đi tới assets/custom.
  async function normalize(h: any) {
    const has = async (name: any, kind?: any) => {
      try {
        return kind === 'dir' ? await h.getDirectoryHandle(name) : await h.getFileHandle(name);
      } catch (e) {
        return null;
      }
    };
    if (await has('index.html')) {
      const a = await h.getDirectoryHandle('assets', { create: true });
      return a.getDirectoryHandle('custom', { create: true });
    }
    if (h.name === 'assets') return h.getDirectoryHandle('custom', { create: true });
    return h;
  }

  // ask = true: được phép hiện hộp thoại (phải gọi từ một cú bấm). pick = true: luôn chọn thư mục mới.
  async function folder({ ask = false, pick = false } = {}) {
    if (!supported) return null;
    if (!pick) {
      if (dir && (await granted(dir, ask))) return dir;
      const h = await loadHandle();
      if (h && (await granted(h, ask))) {
        dir = h;
        return dir;
      }
      if (!ask) return null;
    }
    const h = await window.showDirectoryPicker({ id: 'santa-assets', mode: 'readwrite' });
    dir = await normalize(h);
    await saveHandle(dir);
    return dir;
  }
  const folderName: any = () => (dir ? dir.name : '');

  /* ---- manifest.json ---- */
  async function readManifest(d: any) {
    try {
      const f = await (await d.getFileHandle('manifest.json')).getFile();
      const j = JSON.parse(await f.text());
      return Array.isArray(j.images) ? j.images : [];
    } catch (e) {
      return [];
    }
  }
  async function writeFile(d: any, name: any, data: any) {
    const w = await (await d.getFileHandle(name, { create: true })).createWritable();
    await w.write(data);
    await w.close();
  }
  async function writeManifest(d: any, images: any) {
    await writeFile(
      d,
      'manifest.json',
      JSON.stringify(
        { about: 'Santa Picasso: ảnh tự thêm (bộ "Ảnh của bạn"). Sửa "name" để đổi tên hiển thị.', images },
        null,
        2,
      ) + '\n',
    );
    Santa.setCustom(images);
  }

  // Đồng bộ manifest với các file ảnh đang có trong thư mục (ảnh chép tay vào cũng được nhận, file đã xoá thì bỏ ra)
  const IMG_EXT = /\.(jpe?g|png|webp|gif|svg|avif|bmp)$/i;
  async function sync(d: any) {
    const files = new Set();
    for await (const [n, h] of d.entries()) if (h.kind === 'file' && IMG_EXT.test(n)) files.add(n);
    const old = await readManifest(d);
    const images = old.filter((e: any) => e.url || files.has(e.file));
    const known = new Set(images.map((e: any) => e.file).filter(Boolean));
    for (const n of [...files].sort()) if (!known.has(n)) images.push({ file: n });
    if (JSON.stringify(images) !== JSON.stringify(old)) await writeManifest(d, images);
    else Santa.setCustom(images);
    return images.length;
  }

  /* ---- xử lý ảnh: thu nhỏ ảnh quá lớn để máy chiếu và khán giả tải nhanh ---- */
  const slug = (s: any) =>
    (s || 'anh')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'anh';
  const EXT: any = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
    'image/avif': 'avif',
  };
  async function prepare(blob: any) {
    const type = (blob.type || '').toLowerCase();
    if (type === 'image/svg+xml' || type === 'image/gif') return { blob, ext: EXT[type] }; // giữ nguyên (ảnh động / vector)
    let bmp;
    try {
      bmp = await createImageBitmap(blob);
    } catch (e) {
      throw new Error('notImage');
    }
    const sc = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (sc === 1 && blob.size <= MAX_BYTES && EXT[type]) {
      bmp.close && bmp.close();
      return { blob, ext: EXT[type] };
    }
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * sc);
    c.height = Math.round(bmp.height * sc);
    const g = c.getContext('2d'),
      png = type === 'image/png' || type === 'image/webp';
    if (!png) {
      g!.fillStyle = '#fff';
      g!.fillRect(0, 0, c.width, c.height);
    }
    g!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close && bmp.close();
    const out = await new Promise((ok) => c.toBlob(ok, png ? 'image/webp' : 'image/jpeg', 0.9));
    return { blob: out, ext: png ? 'webp' : 'jpg' };
  }

  async function saveBlob(blob: any, name: any) {
    const d = await folder({ ask: true });
    if (!d) throw new Error('noFolder');
    const { blob: b, ext } = await prepare(blob);
    const file = `${slug(name)}-${Date.now().toString(36)}.${ext}`;
    await writeFile(d, file, b);
    const images = await readManifest(d);
    images.push({ file, name: name || undefined, v: Date.now() });
    await writeManifest(d, images);
    return 'c:' + file;
  }
  const baseName = (s: any) =>
    decodeURIComponent((s || '').split(/[?#]/)[0].split('/').pop() || '')
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[-_]+/g, ' ')
      .trim();

  const addFile = (file: any, name: any) => saveBlob(file, (name || '').trim() || baseName(file.name));

  // Ảnh từ URL: tải về thư mục nếu trang kia cho phép (CORS). Nếu bị chặn thì chỉ lưu đường link (cần internet lúc chơi).
  async function addUrl(url: any, name: any) {
    url = (url || '').trim();
    if (!/^(https?:|data:image\/)/i.test(url)) throw new Error('urlBad');
    name = (name || '').trim() || (url.startsWith('data:') ? '' : baseName(url));
    let blob = null;
    try {
      const r = await fetch(url, { mode: 'cors', cache: 'no-store' });
      if (r.ok) blob = await r.blob();
    } catch (e) {
      blob = null;
    }
    if (blob && (/^image\//.test(blob.type) || !blob.type || blob.type === 'application/octet-stream')) {
      try {
        return { id: await saveBlob(blob, name), linked: false };
      } catch (e) {
        if ((e as any).message !== 'notImage') throw e;
      }
    }
    // thử xem link có đúng là ảnh không
    await new Promise<void>((ok, no) => {
      const im = new Image(),
        t = setTimeout(() => no(new Error('urlBad')), 15000);
      im.onload = () => {
        clearTimeout(t);
        ok();
      };
      im.onerror = () => {
        clearTimeout(t);
        no(new Error('urlBad'));
      };
      im.src = url;
    });
    const d = await folder({ ask: true });
    if (!d) throw new Error('noFolder');
    const images = await readManifest(d);
    if (!images.some((e: any) => e.url === url)) images.push({ url, name: name || undefined });
    await writeManifest(d, images);
    return { id: 'u:' + url, linked: true };
  }

  async function remove(id: any) {
    const d = await folder({ ask: true });
    if (!d) throw new Error('noFolder');
    const images = (await readManifest(d)).filter((e: any) => (e.file ? 'c:' + e.file : 'u:' + e.url) !== id);
    if (id.startsWith('c:')) {
      try {
        await d.removeEntry(id.slice(2));
      } catch (e) {}
    }
    await writeManifest(d, images);
  }

  // Kiểm tra máy chủ trang có thấy ảnh vừa lưu không (chọn nhầm thư mục thì sẽ không thấy)
  async function servedOk(id: any) {
    if (!id.startsWith('c:')) return true;
    try {
      const r = await fetch(Santa.customDir + encodeURIComponent(id.slice(2)), { method: 'HEAD', cache: 'no-store' });
      return r.ok;
    } catch (e) {
      return false;
    }
  }

  /* ---- Bản online (santa-picasso.web.app): web không đọc được thư mục trên laptop, nên ảnh được lưu trên Firebase ----
     pics/<thư viện>/<key> = { name, data (ảnh dạng data URL, đã thu nhỏ) hoặc url, t }.
     Mã thư viện là chuỗi ngẫu nhiên nhớ trong trình duyệt (localStorage santa-lib), chỉ ai biết mã mới đọc được. */
  let cloud: any = null; // { db, lib }
  const CLOUD_MAX_SIDE = 1280,
    CLOUD_MAX_CHARS = 900000;
  function libKey() {
    let k = localStorage.getItem('santa-lib');
    if (!/^[A-Za-z0-9_-]{16,40}$/.test(k || '')) {
      const a = crypto.getRandomValues(new Uint8Array(15));
      k = btoa(String.fromCharCode(...a))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
      localStorage.setItem('santa-lib', k);
    }
    return k;
  }
  const libRef: any = () => cloud.db.ref('pics/' + cloud.lib);
  async function cloudLoad() {
    if (!cloud) return 0;
    const v = (await libRef().get()).val() || {};
    const list: any = Object.keys(v)
      .map((key) => ({ key, ref: `pics/${cloud.lib}/${key}`, ...v[key] }))
      .sort((a, b) => (a.t || 0) - (b.t || 0));
    Santa.setCloud(list);
    return list.length;
  }
  const toDataUrl = (b: any) =>
    new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(r.result);
      r.onerror = () => no(r.error);
      r.readAsDataURL(b);
    });
  // Thu nhỏ để vừa giới hạn của Realtime Database; thử giảm chất lượng / kích thước tới khi đủ nhỏ
  async function shrink(blob: any) {
    const type = (blob.type || '').toLowerCase();
    if (type === 'image/svg+xml' || type === 'image/gif') {
      const d: any = await toDataUrl(blob);
      if (d.length <= CLOUD_MAX_CHARS) return d;
    }
    let bmp;
    try {
      bmp = await createImageBitmap(blob);
    } catch (e) {
      throw new Error('notImage');
    }
    const alpha = type === 'image/png' || type === 'image/webp' || type === 'image/gif' || type === 'image/svg+xml';
    for (const [side, q] of [
      [CLOUD_MAX_SIDE, 0.85],
      [CLOUD_MAX_SIDE, 0.7],
      [1000, 0.7],
      [800, 0.6],
      [640, 0.55],
    ]) {
      const sc = Math.min(1, side / Math.max(bmp.width, bmp.height)),
        c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(bmp.width * sc));
      c.height = Math.max(1, Math.round(bmp.height * sc));
      const g = c.getContext('2d');
      if (!alpha) {
        g!.fillStyle = '#fff';
        g!.fillRect(0, 0, c.width, c.height);
      }
      g!.drawImage(bmp, 0, 0, c.width, c.height);
      const d = c.toDataURL(alpha ? 'image/webp' : 'image/jpeg', q);
      if (d.length <= CLOUD_MAX_CHARS) {
        bmp.close && bmp.close();
        return d;
      }
    }
    bmp.close && bmp.close();
    throw new Error('tooBig');
  }
  async function cloudPut(entry: any) {
    const r = libRef().push();
    await r.set({ ...entry, t: firebase.database.ServerValue.TIMESTAMP });
    await cloudLoad();
    return `f:${cloud.lib}/${r.key}`;
  }
  const cloudApi: any = {
    supported: true,
    cloud: true,
    folder: async () => ({ name: 'Firebase' }),
    folderName: () => 'Firebase',
    sync: cloudLoad,
    servedOk: async () => true,
    addFile: async (file: any, name: any) =>
      cloudPut({ name: (name || '').trim() || baseName(file.name), data: await shrink(file) }),
    async addUrl(url: any, name: any) {
      url = (url || '').trim();
      if (!/^(https?:|data:image\/)/i.test(url)) throw new Error('urlBad');
      name = (name || '').trim() || (url.startsWith('data:') ? '' : baseName(url));
      let blob = null;
      try {
        const r = await fetch(url, { mode: 'cors', cache: 'no-store' });
        if (r.ok) blob = await r.blob();
      } catch (e) {
        blob = null;
      }
      if (blob && (/^image\//.test(blob.type) || !blob.type || blob.type === 'application/octet-stream')) {
        try {
          return { id: await cloudPut({ name: name || '', data: await shrink(blob) }), linked: false };
        } catch (e) {
          if ((e as any).message !== 'notImage') throw e;
        }
      }
      await new Promise<void>((ok, no) => {
        const im = new Image(),
          t = setTimeout(() => no(new Error('urlBad')), 15000);
        im.onload = () => {
          clearTimeout(t);
          ok();
        };
        im.onerror = () => {
          clearTimeout(t);
          no(new Error('urlBad'));
        };
        im.src = url;
      });
      return { id: await cloudPut({ name: name || '', url }), linked: true };
    },
    async remove(id: any) {
      if (!id.startsWith('f:' + cloud.lib + '/')) throw new Error('notCloud'); // ảnh trong assets/custom của bản deploy: xoá trên laptop rồi deploy lại
      await cloud.db.ref('pics/' + id.slice(2)).remove();
      await cloudLoad();
    },
  };
  // Gọi từ js/app/loader.js khi đã nối Firebase thật (không phải Emulator). Trả về true nếu chuyển sang lưu ảnh trên Firebase.
  async function useCloud(net: any) {
    if (!net || net.mode !== 'firebase' || net.emu) return false;
    cloud = { db: net.db, lib: libKey() };
    Object.assign(window.CustomPics, cloudApi);
    try {
      await cloudLoad();
    } catch (e) {
      console.warn('pics', e);
    }
    return true;
  }

  window.CustomPics = {
    supported,
    cloud: false,
    folder,
    folderName,
    sync,
    addFile,
    addUrl,
    remove,
    servedOk,
    useCloud,
    load: () => cloudLoad(),
  };
})();
