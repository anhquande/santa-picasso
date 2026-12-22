import { qrcode } from '../qrcode';

// Mã QR vẽ thẳng lên canvas (poster, PDF)
export function drawQr(x: CanvasRenderingContext2D, url: string, px: number, py: number, size: number) {
  try {
    const q = qrcode(0, 'M');
    q.addData(url);
    q.make();
    const n = q.getModuleCount(),
      s = size / (n + 4);
    x.fillStyle = '#fff';
    x.fillRect(px, py, size, size);
    x.fillStyle = '#000';
    for (let r = 0; r < n; r++)
      for (let c = 0; c < n; c++)
        if (q.isDark(r, c)) x.fillRect(px + (c + 2) * s, py + (r + 2) * s, Math.ceil(s), Math.ceil(s));
  } catch (e) {}
}
export const qrSvg = (url: string) => {
  try {
    const q = qrcode(0, 'M');
    q.addData(url);
    q.make();
    return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  } catch (e) {
    return '';
  }
};
