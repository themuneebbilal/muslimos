import React from 'react';
import { cx } from '../ui';

// Eight-point star (two overlapping squares) as a single 16-point outline.
const STAR_POINTS = (() => {
  const c = 20;
  const outer = 18.6;
  const inner = outer * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
  const pts = [];
  for (let i = 0; i < 16; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / 8) * i - Math.PI / 2;
    pts.push(`${(c + r * Math.cos(a)).toFixed(2)},${(c + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
})();

/** Gold eight-point star with a number inside. variant: 'surah' | 'ayah'. */
export default function StarMedallion({ children, variant = 'surah', className, label }) {
  return (
    <span className={cx('qr-star', `qr-star-${variant}`, className)} aria-label={label} role={label ? 'img' : undefined}>
      <svg viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        <polygon points={STAR_POINTS} className="qr-star-shape" />
        <circle cx="20" cy="20" r="12.2" className="qr-star-ring" />
      </svg>
      <span className="qr-star-num" aria-hidden={label ? 'true' : undefined}>{children}</span>
    </span>
  );
}
