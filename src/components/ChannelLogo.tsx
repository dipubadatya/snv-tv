
import React, { useEffect, useRef, useState } from 'react';

interface ChannelLogoProps {
  src: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /**
   * - 'auto'  : light tile; flips to a dark tile only for near-white logos
   * - 'light' : always light tile
   * - 'dark'  : always dark tile
   */
  variant?: 'auto' | 'light' | 'dark';
  /**
   * - 'auto'    : full-bleed card images fill edge-to-edge ('cover'); transparent cutouts fit cleanly ('contain')
   * - 'cover'   : always fill the entire card edge-to-edge
   * - 'contain' : always fit the full logo inside without cropping
   */
  fit?: 'auto' | 'cover' | 'contain';
  className?: string;
}

type LogoSize = NonNullable<ChannelLogoProps['size']>;
type Plate = 'light' | 'dark';
type FitMode = 'cover' | 'contain';

interface ProbeResult {
  status: 'ok' | 'unknown' | 'broken';
  plate: Plate;
  fit: FitMode;
}

/* Bigger card sizes with zero/minimal padding so logos fill the tile prominently. */
const SIZES: Record<LogoSize, { box: string; containPad: string; text: string }> = {
  xs: { box: 'h-9 w-9 rounded-[9px]', containPad: 'p-[2px]', text: 'text-[11px]' },
  sm: { box: 'h-12 w-12 rounded-[12px]', containPad: 'p-[2px]', text: 'text-[14px]' },
  md: { box: 'h-16 w-16 rounded-[14px]', containPad: 'p-[3px]', text: 'text-[17px]' },
  lg: { box: 'h-20 w-20 rounded-[18px]', containPad: 'p-[4px]', text: 'text-[22px]' },
};

const PLATE_BG: Record<Plate, string> = {
  light: '#F6F6F3',
  dark: '#2A2D33',
};

const probeCache = new Map<string, ProbeResult>();
const probePending = new Map<string, Promise<ProbeResult>>();

const hashName = (value: string): number => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash;
};

const getInitials = (name: string): string => {
  const words = name
    .replace(/\b(HD|SD|FHD|4K|TV)\b/gi, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'TV';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
};

const lum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/**
 * Inspects image pixels to determine:
 * 1. Background contrast ('dark' tile only for near-white transparent cutouts).
 * 2. Edge-to-edge coverage ('cover' for full-bleed square/card images, 'contain' for transparent marks).
 */
const probe = (src: string): Promise<ProbeResult> => {
  const cached = probeCache.get(src);
  if (cached) return Promise.resolve(cached);
  const pending = probePending.get(src);
  if (pending) return pending;

  const task = new Promise<ProbeResult>((resolve) => {
    if (typeof Image === 'undefined') {
      return resolve({ status: 'unknown', plate: 'light', fit: 'contain' });
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        if (img.naturalWidth > 0 && img.naturalWidth < 16) {
          return resolve({ status: 'broken', plate: 'light', fit: 'contain' });
        }
        const n = 32;
        const canvas = document.createElement('canvas');
        canvas.width = n;
        canvas.height = n;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return resolve({ status: 'unknown', plate: 'light', fit: 'contain' });

        ctx.drawImage(img, 0, 0, n, n);
        const { data } = ctx.getImageData(0, 0, n, n);

        const total = n * n;
        let opaque = 0;
        let markLum = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 40) continue;
          opaque += 1;
          markLum += lum(data[i], data[i + 1], data[i + 2]);
        }
        if (opaque === 0) {
          return resolve({ status: 'unknown', plate: 'light', fit: 'contain' });
        }

        const coverage = opaque / total;
        const avg = markLum / opaque;
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        const isRoughlySquare = aspect >= 0.75 && aspect <= 1.35;

        // Full-bleed opaque icons/cards look best edge-to-edge ('cover')
        const detectedFit: FitMode = coverage > 0.82 && isRoughlySquare ? 'cover' : 'contain';
        const detectedPlate: Plate = coverage < 0.6 && avg > 205 ? 'dark' : 'light';

        return resolve({ status: 'ok', plate: detectedPlate, fit: detectedFit });
      } catch {
        resolve({ status: 'unknown', plate: 'light', fit: 'contain' });
      }
    };
    img.onerror = () => resolve({ status: 'unknown', plate: 'light', fit: 'contain' });
    img.src = src;
  }).then((result) => {
    probeCache.set(src, result);
    probePending.delete(src);
    return result;
  });

  probePending.set(src, task);
  return task;
};

const initialState = (
  src: string,
  variant: ChannelLogoProps['variant'],
  fit: ChannelLogoProps['fit'],
) => {
  const cached = probeCache.get(src);
  const fallbackPlate: Plate = variant === 'dark' ? 'dark' : 'light';
  const fallbackFit: FitMode = fit && fit !== 'auto' ? fit : 'contain';

  return {
    plate: variant === 'auto' && cached?.status === 'ok' ? cached.plate : fallbackPlate,
    resolvedFit: fit === 'auto' && cached?.status === 'ok' ? cached.fit : fallbackFit,
    failed: !src || cached?.status === 'broken',
  };
};

export const ChannelLogo: React.FC<ChannelLogoProps> = ({
  src,
  name,
  size = 'md',
  variant = 'auto',
  fit = 'auto',
  className = '',
}) => {
  const imgRef = useRef<HTMLImageElement>(null);
  const token = useRef(0);
  const [plate, setPlate] = useState<Plate>(() => initialState(src, variant, fit).plate);
  const [resolvedFit, setResolvedFit] = useState<FitMode>(
    () => initialState(src, variant, fit).resolvedFit,
  );
  const [failed, setFailed] = useState(() => initialState(src, variant, fit).failed);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    token.current += 1;
    const next = initialState(src, variant, fit);
    setPlate(next.plate);
    setResolvedFit(next.resolvedFit);
    setFailed(next.failed);
    const img = imgRef.current;
    setLoaded(Boolean(img?.complete && img.naturalWidth > 0));
  }, [src, variant, fit]);

  const handleLoad = () => {
    setLoaded(true);
    const img = imgRef.current;
    if (img && img.naturalWidth > 0 && img.naturalWidth < 16) {
      probeCache.set(src, { status: 'broken', plate: 'light', fit: 'contain' });
      setFailed(true);
      return;
    }
    if (variant !== 'auto' && fit !== 'auto') return;

    const mine = ++token.current;
    void probe(src).then((result) => {
      if (mine !== token.current) return;
      if (result.status === 'broken') {
        setFailed(true);
      } else if (result.status === 'ok') {
        if (variant === 'auto') setPlate(result.plate);
        if (fit === 'auto') setResolvedFit(result.fit);
      }
    });
  };

  const s = SIZES[size];
  const showImage = Boolean(src) && !failed;
  const isLight = plate === 'light';
  const isCover = resolvedFit === 'cover';
  const hue = hashName(name) % 360;

  return (
    <div
      role="img"
      aria-label={name}
      title={name}
      className={`relative flex shrink-0 select-none items-center justify-center overflow-hidden ${s.box} ${className}`}
      style={{
        background: showImage ? PLATE_BG[plate] : `hsl(${hue} 20% 30%)`,
        boxShadow: showImage
          ? isLight
            ? 'inset 0 0 0 1px rgba(0,0,0,0.06)'
            : 'inset 0 0 0 1px rgba(255,255,255,0.10)'
          : 'inset 0 0 0 1px rgba(255,255,255,0.08)',
      }}
    >
      {showImage ? (
        <img
          ref={imgRef}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={() => setFailed(true)}
          className={`h-full w-full ${
            isCover ? 'object-cover p-0' : `object-contain ${s.containPad}`
          } motion-safe:transition-opacity motion-safe:duration-200 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`font-semibold tracking-[0.01em] ${s.text}`}
          style={{ color: `hsl(${hue} 32% 85%)` }}
        >
          {getInitials(name)}
        </span>
      )}
    </div>
  );
};

export default ChannelLogo;