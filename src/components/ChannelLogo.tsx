

import React, { useEffect, useMemo, useRef, useState } from 'react';

interface ChannelLogoProps {
  src: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /**
   * Plate behind the artwork.
   *  - 'auto'  : graphite plate by default (broadcast marks are drawn for dark
   *             UIs); flips to white when the artwork is detected as dark or
   *             brings its own light background. Detection is best-effort.
   *  - 'light' : always white plate (YouTube TV style)
   *  - 'dark'  : always graphite plate (Apple TV / Plex style)
   */
  variant?: 'auto' | 'light' | 'dark';
  className?: string;
}

type LogoSize = NonNullable<ChannelLogoProps['size']>;
type Plate = 'light' | 'dark';

/**
 * Tile metrics follow the squircle proportions used by Apple TV / YouTube TV:
 * corner radius ≈ 25% of the tile and a small inset so the mark never touches
 * the edge. Shadow depth scales with the tile so xs chips don't float.
 */
const SIZE_CLASSES: Record<LogoSize, string> = {
  xs: 'w-7 h-7 rounded-[7px] p-[3px] text-[9px] shadow-[0_4px_10px_-4px_rgba(0,0,0,0.55)]',
  sm: 'w-9 h-9 rounded-[9px] p-1 text-[10px] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.6)]',
  md: 'w-11 h-11 rounded-[11px] p-[5px] text-xs shadow-[0_8px_20px_-8px_rgba(0,0,0,0.65)]',
  lg: 'w-14 h-14 rounded-[14px] p-1.5 text-sm shadow-[0_12px_28px_-10px_rgba(0,0,0,0.7)]',
};

/**
 * Broadcast-network style colour pairs. A channel name is hashed to one pair so
 * its fallback tile is always the same colour — the trick real EPGs use to give
 * every channel a recognisable identity before the logo ever loads.
 */
const BRAND_GRADIENTS: ReadonlyArray<readonly [string, string]> = [
  ['#0f2a5f', '#2f6fe4'], // sky blue
  ['#5a1a3c', '#d9388a'], // magenta
  ['#0c3f33', '#1fa985'], // emerald
  ['#4a1d0a', '#e8712b'], // burnt orange
  ['#2a1a5e', '#7a4dff'], // violet
  ['#5c1414', '#e23b3b'], // red
  ['#0b3b4f', '#1fa6d6'], // cyan
  ['#3d2a08', '#d9a21b'], // gold
  ['#1f2937', '#5b6b7f'], // graphite
];

/** Graphite slab with light falling from the top-left — never a flat black box. */
const DARK_PLATE = 'linear-gradient(160deg, #2f3540 0%, #1a1e26 100%)';

const hashName = (value: string): number => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  }
  return hash;
};

const getInitials = (name: string): string => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0];
  const second = words[1];
  if (!first) return '';
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first[0] ?? ''}${second[0] ?? ''}`.toUpperCase();
};

/**
 * Samples the artwork on a 24×24 canvas to decide which plate keeps it legible.
 * Only possible when the host allows CORS — otherwise the canvas is tainted and
 * we quietly keep the default plate.
 * Resolves 'light' | 'dark' when detected, undefined when unknown, null when the
 * file is a placeholder too small to be a real logo.
 */
const detectPlate = (src: string): Promise<Plate | undefined | null> =>
  new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      resolve(undefined);
      return;
    }
    const probe = new Image();
    probe.crossOrigin = 'anonymous';
    probe.referrerPolicy = 'no-referrer';
    probe.onload = () => {
      try {
        if (probe.naturalWidth > 0 && probe.naturalWidth < 16) {
          resolve(null);
          return;
        }
        const size = 24;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(undefined);
          return;
        }
        ctx.drawImage(probe, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        const total = size * size;
        let opaque = 0;
        let luminance = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 40) continue;
          opaque += 1;
          luminance += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
        }
        if (opaque === 0) {
          resolve(undefined); // nothing readable (e.g. SVG without intrinsic size)
          return;
        }
        const avg = luminance / opaque;
        const hasOwnBackground = opaque / total > 0.85;
        // Transparent artwork → contrast against the mark.
        // Opaque artwork (JPEG etc.) → match its background so the edges vanish.
        resolve(hasOwnBackground ? (avg > 140 ? 'light' : 'dark') : avg > 150 ? 'dark' : 'light');
      } catch {
        resolve(undefined);
      }
    };
    probe.onerror = () => resolve(undefined);
    probe.src = src;
  });

export const ChannelLogo: React.FC<ChannelLogoProps> = ({
  src,
  name,
  size = 'md',
  variant = 'auto',
  className = '',
}) => {
  const defaultPlate: Plate = variant === 'light' ? 'light' : 'dark';
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [plate, setPlate] = useState<Plate>(defaultPlate);
  const imgRef = useRef<HTMLImageElement>(null);
  const detectToken = useRef(0);

  // A reused tile must reset when `src`/`variant` changes, and cached images can
  // be `complete` before React attaches onLoad — cover both without a flash.
  useEffect(() => {
    detectToken.current += 1;
    setFailed(false);
    setPlate(defaultPlate);
    setLoaded(Boolean(imgRef.current?.complete));
  }, [src, defaultPlate]);

  const handleLoad = () => {
    setLoaded(true);
    const img = imgRef.current;
    // Tracking-pixel style placeholders are not logos — the monogram reads better.
    if (img && img.naturalWidth > 0 && img.naturalWidth < 16) {
      setFailed(true);
      return;
    }
    if (variant !== 'auto') return;
    const token = ++detectToken.current;
    void detectPlate(src).then((result) => {
      if (token !== detectToken.current) return;
      if (result === null) setFailed(true);
      else if (result) setPlate(result);
    });
  };

  const fallbackStyle = useMemo(() => {
    const pair: readonly [string, string] =
      BRAND_GRADIENTS[hashName(name) % BRAND_GRADIENTS.length] ?? ['#1f2937', '#5b6b7f'];
    const [from, to] = pair;
    return { backgroundImage: `linear-gradient(145deg, ${from} 0%, ${to} 100%)` };
  }, [name]);

  const showImage = Boolean(src) && !failed;
  const isDark = plate === 'dark';
  const initials = getInitials(name);

  return (
    <div
      role="img"
      aria-label={name}
      className={[
        'relative flex shrink-0 select-none items-center justify-center overflow-hidden',
        isDark ? 'ring-1 ring-white/10' : 'ring-1 ring-white/15',
        'motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out motion-safe:hover:scale-[1.03]',
        SIZE_CLASSES[size],
        className,
      ].join(' ')}
      style={showImage ? undefined : fallbackStyle}
    >
      {showImage ? (
        <>
          {/* Two plates crossfade, so a late detection result never snaps. */}
          <span
            aria-hidden="true"
            className={`absolute inset-0 bg-white transition-opacity duration-300 ${
              isDark ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <span
            aria-hidden="true"
            className={`absolute inset-0 transition-opacity duration-300 ${
              isDark ? 'opacity-100' : 'opacity-0'
            }`}
            style={{ backgroundImage: DARK_PLATE }}
          />
          {!loaded && (
            <span
              aria-hidden="true"
              className={`absolute inset-0 animate-pulse ${isDark ? 'bg-white/[0.06]' : 'bg-[#e2e8f0]'}`}
            />
          )}
          <img
            ref={imgRef}
            src={src}
            alt=""
            title={name}
            loading="lazy"
            decoding="async"
            draggable={false}
            referrerPolicy="no-referrer"
            onLoad={handleLoad}
            onError={() => setFailed(true)}
            className={`relative h-full w-full object-contain transition-opacity duration-300 ease-out ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
          {/* Top gloss, hairline edge and floor shadow — reads as a physical tile. */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.07)_0%,rgba(255,255,255,0)_55%)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.06),inset_0_-10px_18px_-12px_rgba(15,23,42,0.18)]"
          />
        </>
      ) : (
        <>
          {/* Glass-style top light */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.28)_0%,rgba(255,255,255,0.06)_45%,rgba(0,0,0,0.08)_100%)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]"
          />
          <span
            aria-hidden="true"
            className="relative font-bold tracking-tight text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.35)]"
          >
            {initials || 'TV'}
          </span>
        </>
      )}
    </div>
  );
};

export default ChannelLogo;