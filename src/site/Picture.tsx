import type { CSSProperties } from 'react';
import { picture } from '../lib/images';

/**
 * A photograph let into the water: no frame, its edges dissolve through a mask (styles.css, "Pictures").
 * `melt` "oval" suits a dish photographed on the colour of the water; "sides" keeps more of a wide picture.
 */
export function Photo({ path, alt, sizes, melt, className = '', style }: { path: string; alt: string; sizes: string; melt: 'oval' | 'sides'; className?: string; style?: CSSProperties }) {
  const p = picture({ path });
  if (!p) return null;
  return (
    <picture className={`photo melt-${melt} ${className}`.trim()} style={style}>
      {p.avifSrcSet && <source type="image/avif" srcSet={p.avifSrcSet} sizes={sizes} />}
      <img src={p.src} srcSet={p.srcSet} sizes={sizes} alt={alt} loading="lazy" decoding="async" />
    </picture>
  );
}
