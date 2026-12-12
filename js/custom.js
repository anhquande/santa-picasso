/* Ảnh tự thêm của người dẫn trò (máy C).
   Ảnh được ghi thẳng vào thư mục assets/custom/ của game trên laptop (File System Access API, Chrome/Edge),
   kèm file assets/custom/manifest.json. Máy chủ trang (Firebase Emulator, npx serve, ...) phục vụ luôn thư mục này,
   nên lần sau khởi động, các ảnh tự được tải thành bộ "Ảnh của bạn" (xem Santa.loadCustom trong santa.js). */
(function () {
  const supported = 'showDirectoryPicker' in window;
  const MAX_SIDE = 1600, MAX_BYTES = 1.5e6;
  let dir = null; // thư mục assets/custom đang dùng

  /* ---- nhớ thư mục đã chọn (IndexedDB) để lần sau không phải chọn lại ---- */
  const idb = () => new Promise((ok, no) => { const r = indexedDB.open('santa-custom', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const kv = async (mode, fn) => { const db = await idb(); return new Promise((ok, no) => {
    const tx = db.transaction('kv', mode), q = fn(tx.objectStore('kv')); tx.oncomplete = () => ok(q && q.result); tx.onerror = () => no(tx.error); }); };
  const saveHandle = h => kv('readwrite', s => s.put(h, 'dir')).catch(() => {});
  const loadHandle = () => kv('readonly', s => s.get('dir')).catch(() => null);

  async function granted(h, ask) {
    const o = { mode: 'readwrite' };
    if ((await h.queryPermission(o)) === 'granted') return true;
    return ask ? (await h.requestPermission(o)) === 'granted' : false;
  }

  // Người dùng có thể chọn thư mục game, thư mục assets hoặc assets/custom: tự đi tới assets/custom.
  async function normalize(h) {
    const has = async (name, kind) => { try { return kind === 'dir' ? await h.getDirectoryHandle(name) : await h.getFileHandle(name); } catch (e) { return null; } };
    if (await has('index.html')) { const a = await h.getDirectoryHandle('assets', { create: true }); return a.getDirectoryHandle('custom', { create: true }); }
    if (h.name === 'assets') return h.getDirectoryHandle('custom', { create: true });
    return h;
  }

  // ask = true: được phép hiện hộp thoại (phải gọi từ một cú bấm). pick = true: luôn chọn thư mục mới.
  async function folder({ ask = false, pick = false } = {}) {
    if (!supported) return null;
    if (!pick) {
      if (dir && await granted(dir, ask)) return dir;
      const h = await loadHandle();
      if (h && await granted(h, ask)) { dir = h; return dir; }
      if (!ask) return null;
    }
    const h = await window.showDirectoryPicker({ id: 'santa-assets', mode: 'readwrite' });
    dir = await normalize(h); await saveHandle(dir); return dir;
  }
  const folderName = () => dir ? dir.name : '';

  /* ---- manifest.json ---- */
  async function readManifest(d) {
    try { const f = await (await d.getFileHandle('manifest.json')).getFile(); const j = JSON.parse(await f.text()); return Array.isArray(j.images) ? j.images : []; }
    catch (e) { return []; }
  }
  async function writeFile(d, name, data) { const w = await (await d.getFileHandle(name, { create: true })).createWritable(); await w.write(data); await w.close(); }
  async function writeManifest(d, images) {
    await writeFile(d, 'manifest.json', JSON.stringify({ about: 'Santa Picasso: ảnh tự thêm (bộ "Ảnh của bạn"). Sửa "name" để đổi tên hiển thị.', images }, null, 2) + '\n');
    Santa.setCustom(images);
  }

  // Đồng bộ manifest với các file ảnh đang có trong thư mục (ảnh chép tay vào cũng được nhận, file đã xoá thì bỏ ra)
  const IMG_EXT = /\.(jpe?g|png|webp|gif|svg|avif|bmp)$/i;
  async function sync(d) {
    const files = new Set(); for await (const [n, h] of d.entries()) if (h.kind === 'file' && IMG_EXT.test(n)) files.add(n);
    const old = await readManifest(d);
    const images = old.filter(e => e.url || files.has(e.file));
    const known = new Set(images.map(e => e.file).filter(Boolean));
    for (const n of [...files].sort()) if (!known.has(n)) images.push({ file: n });
    if (JSON.stringify(images) !== JSON.stringify(old)) await writeManifest(d, images); else Santa.setCustom(images);
    return images.length;
  }

  /* ---- xử lý ảnh: thu nhỏ ảnh quá lớn để máy chiếu và khán giả tải nhanh ---- */
  const slug = s => (s || 'anh').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'anh';
  const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/avif': 'avif' };
  async function prepare(blob) {
    const type = (blob.type || '').toLowerCase();
    if (type === 'image/svg+xml' || type === 'image/gif') return { blob, ext: EXT[type] }; // giữ nguyên (ảnh động / vector)
    let bmp; try { bmp = await createImageBitmap(blob); } catch (e) { throw new Error('notImage'); }
    const sc = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (sc === 1 && blob.size <= MAX_BYTES && EXT[type]) { bmp.close && bmp.close(); return { blob, ext: EXT[type] }; }
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc);
    const g = c.getContext('2d'), png = type === 'image/png' || type === 'image/webp';
    if (!png) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); }
    g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close && bmp.close();
    const out = await new Promise(ok => c.toBlob(ok, png ? 'image/webp' : 'image/jpeg', 0.9));
    return { blob: out, ext: png ? 'webp' : 'jpg' };
  }

  async function saveBlob(blob, name) {
    const d = await folder({ ask: true }); if (!d) throw new Error('noFolder');
    const { blob: b, ext } = await prepare(blob);
    const file = `${slug(name)}-${Date.now().toString(36)}.${ext}`;
    await writeFile(d, file, b);
    const images = await readManifest(d); images.push({ file, name: name || undefined, v: Date.now() });
    await writeManifest(d, images);
    return 'c:' + file;
  }
  const baseName = s => decodeURIComponent((s || '').split(/[?#]/)[0].split('/').pop() || '').replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim();

  const addFile = (file, name) => saveBlob(file, (name || '').trim() || baseName(file.name));

  // Ảnh từ URL: tải về thư mục nếu trang kia cho phép (CORS). Nếu bị chặn thì chỉ lưu đường link (cần internet lúc chơi).
  async function addUrl(url, name) {
    url = (url || '').trim(); if (!/^(https?:|data:image\/)/i.test(url)) throw new Error('urlBad');
    name = (name || '').trim() || (url.startsWith('data:') ? '' : baseName(url));
    let blob = null;
    try { const r = await fetch(url, { mode: 'cors', cache: 'no-store' }); if (r.ok) blob = await r.blob(); } catch (e) { blob = null; }
    if (blob && (/^image\//.test(blob.type) || !blob.type || blob.type === 'application/octet-stream')) {
      try { return { id: await saveBlob(blob, name), linked: false }; } catch (e) { if (e.message !== 'notImage') throw e; }
    }
    // thử xem link có đúng là ảnh không
    await new Promise((ok, no) => { const im = new Image(), t = setTimeout(() => no(new Error('urlBad')), 15000);
      im.onload = () => { clearTimeout(t); ok(); }; im.onerror = () => { clearTimeout(t); no(new Error('urlBad')); }; im.src = url; });
    const d = await folder({ ask: true }); if (!d) throw new Error('noFolder');
    const images = await readManifest(d);
    if (!images.some(e => e.url === url)) images.push({ url, name: name || undefined });
    await writeManifest(d, images);
    return { id: 'u:' + url, linked: true };
  }

  async function remove(id) {
    const d = await folder({ ask: true }); if (!d) throw new Error('noFolder');
    const images = (await readManifest(d)).filter(e => (e.file ? 'c:' + e.file : 'u:' + e.url) !== id);
    if (id.startsWith('c:')) { try { await d.removeEntry(id.slice(2)); } catch (e) {} }
    await writeManifest(d, images);
  }

  // Kiểm tra máy chủ trang có thấy ảnh vừa lưu không (chọn nhầm thư mục thì sẽ không thấy)
  async function servedOk(id) {
    if (!id.startsWith('c:')) return true;
    try { const r = await fetch(Santa.customDir + encodeURIComponent(id.slice(2)), { method: 'HEAD', cache: 'no-store' }); return r.ok; } catch (e) { return false; }
  }

  window.CustomPics = { supported, folder, folderName, sync, addFile, addUrl, remove, servedOk };
})();
