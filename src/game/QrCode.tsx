import { useMemo } from 'react';
import { qrcode } from '../qrcode';

const MARGIN = 2 / 6; // of a dot

// QR code of a link. A click opens the link.
export function QrCode({ id, url }: { id?: string; url: string }) {
  const { size, path } = useMemo(() => {
    const code = qrcode(0, 'M');
    code.addData(url);
    code.make();
    const count: number = code.getModuleCount();
    let dots = '';
    for (let row = 0; row < count; row++)
      for (let column = 0; column < count; column++)
        if (code.isDark(row, column)) dots += `M${column + MARGIN},${row + MARGIN}h1v1h-1z`;
    return { size: count + 2 * MARGIN, path: dots };
  }, [url]);
  return (
    <div id={id} className="qr" title={url} onClick={() => window.open(url, '_blank')}>
      <svg viewBox={`0 0 ${size} ${size}`} preserveAspectRatio="xMinYMin meet">
        <rect width="100%" height="100%" fill="white" />
        <path d={path} fill="black" />
      </svg>
    </div>
  );
}
