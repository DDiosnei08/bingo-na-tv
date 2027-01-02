/** QR code desenhado aqui mesmo, sem internet. */
import { qr } from './qr.js';

export function Qr({ link }: { link: string }) {
  const m = qr(link);
  if (!m) return null;
  return (
    <svg
      className="qr"
      viewBox={`-4 -4 ${m.length + 8} ${m.length + 8}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label="QR code"
    >
      <rect x="-4" y="-4" width="100%" height="100%" fill="#fff" />
      <path d={m.flatMap((r, y) => r.map((b, x) => (b ? `M${x} ${y}h1v1h-1z` : ''))).join('')} />
    </svg>
  );
}
