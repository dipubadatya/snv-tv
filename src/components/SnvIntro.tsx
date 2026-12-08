
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export interface IntroChannelLogo {
    name: string;
    /** Direct channel logo image URL */
    logo: string;
    /** 'cover' for full-bleed artwork, 'contain' (default) for transparent logos */
    fit?: 'contain' | 'cover';
}

export interface IntroChannelItem {
    id?: string;
    name: string;
    logo?: string;
}

interface SnvIntroProps {
    /** Optional: pass your live channels array to pull additional logos */
    channels?: IntroChannelItem[];
    /** Optional: override or add custom logo URLs via props */
    customLogos?: IntroChannelLogo[];
}

/**
 * First 5 entries appear in the featured brand row right under SNV TV.
 */
const CHANNEL_LOGOS: IntroChannelLogo[] = [
    { name: 'Sony SAB', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/Sony_SAB.png' },
    { name: 'Star Sports 2', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/StarSportsHD2Hin.png' },
    { name: 'Hungama TV', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/Hungama.png' },
    { name: 'Disney Channel', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/Disney_Channel.png' },
    { name: 'Tarang TV', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/Tarang_TV.png' },
    { name: 'Star Plus', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/StarPlusHD1.png' },
    { name: 'Colors HD', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/Colors1.png' },
    { name: 'Zee Sarthak', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/ZeeSarthak.png' },
    { name: 'Sony MAX', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/SonyMAX.png' },
    { name: 'Nickelodeon', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/Nick_HD_Plus.png' },
    { name: 'Pogo', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/Pogo_Hindi.png' },
    { name: 'Zee Cinema', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/ZeeCinemaHD.png' },
    { name: 'Star Gold', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/StarGoldHD11.png' },
    { name: 'Cartoon Network', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/CNHindi1.png' },
    { name: 'Discovery', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/DiscoveryEng1.png' },
    { name: 'Sony Ten 1', logo: 'https://jiotv.catchup.cdn.jio.com/dare_images/images/Ten_HD.png' },

];

const SESSION_KEY = 'snv_intro_seen_v3';

/** Time on screen before exit begins. */
const HOLD_MS = 3500;
/** Exit fade duration. */
const EXIT_MS = 560;

const FEATURED_COUNT = 5;
const ROW_SPEED_MS = [58000, 48000, 52000, 44000];

let introDecisionThisLoad: boolean | null = null;

function getNavigationType(): string {
    try {
        const entries = performance.getEntriesByType?.('navigation');
        const first = entries?.[0] as PerformanceNavigationTiming | undefined;
        if (first?.type) return first.type;
        const legacyNav = (performance as Performance & { navigation?: { type?: number } })
            .navigation;
        if (legacyNav?.type === 1) return 'reload';
        if (legacyNav?.type === 2) return 'back_forward';
    } catch {
        // ignore unsupported environments
    }
    return 'navigate';
}

function shouldShowIntroOnce(): boolean {
    if (introDecisionThisLoad !== null) return introDecisionThisLoad;
    try {
        const navType = getNavigationType();
        if (navType === 'reload' || navType === 'back_forward') {
            introDecisionThisLoad = false;
            return false;
        }
        if (sessionStorage.getItem(SESSION_KEY) === '1') {
            introDecisionThisLoad = false;
            return false;
        }
        sessionStorage.setItem(SESSION_KEY, '1');
        introDecisionThisLoad = true;
        return true;
    } catch {
        introDecisionThisLoad = false;
        return false;
    }
}

function prefersReducedMotion(): boolean {
    return (
        typeof window !== 'undefined' &&
        !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    );
}

const LETTERS = ['S', 'N', 'V'];

const IntroStyles: React.FC = () => (
    <style>{`
.snv-intro {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
  cursor: default;
  background: radial-gradient(125% 105% at 50% 42%, #151921 0%, #0A0C10 58%, #050608 100%);
  opacity: 1;
  transition: opacity ${EXIT_MS}ms cubic-bezier(0.22, 1, 0.36, 1);
}
.snv-intro.is-out {
  opacity: 0;
  pointer-events: none;
}

/* ---------- Ambient drifting channel wall ---------- */
.snv-stage {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  overflow: hidden;
  opacity: 0;
  transform: scale(1.09);
  animation: snvStageIn 2000ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
  transition:
    opacity ${EXIT_MS}ms ease,
    transform ${EXIT_MS}ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform, opacity;
}
.snv-intro.is-out .snv-stage {
  opacity: 0;
  transform: scale(1.13);
  animation-play-state: paused;
}

.snv-wall {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 148vw;
  transform: rotateZ(-2.5deg);
}

.snv-row {
  display: flex;
  overflow: hidden;
  mask-image: linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
  -webkit-mask-image: linear-gradient(90deg, transparent 0%, #000 10%, #000 90%, transparent 100%);
}
.snv-row--back { opacity: 0.42; }
.snv-row--mid  { opacity: 0.58; }

.snv-track {
  display: flex;
  gap: 12px;
  padding-right: 12px;
  flex: none;
  will-change: transform;
  animation-name: snvMarquee;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
.snv-track--rev { animation-name: snvMarqueeRev; }

/* Calibrated mid-tone studio plate so both light & dark logos read clearly in background */
.snv-tile {
  position: relative;
  flex: none;
  width: clamp(118px, 13.5vw, 182px);
  aspect-ratio: 16 / 9;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 11px 15px;
  overflow: hidden;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: radial-gradient(
    90% 90% at 50% 45%,
    #D6DEE9 0%,
    #B8C3D2 100%
  );
  box-shadow: 0 14px 32px -16px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.5);
}
.snv-tile.is-cover {
  padding: 0;
  background: #14181F;
}

.snv-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  opacity: 0;
  transition: opacity 220ms ease;
  filter: contrast(1.06) saturate(1.06) drop-shadow(0 1px 4px rgba(15, 23, 42, 0.22));
}
.snv-img.is-ready { opacity: 1; }
.snv-tile.is-cover .snv-img { object-fit: cover; filter: none; }

.snv-fallback {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, system-ui, sans-serif;
  font-size: clamp(10px, 1.05vw, 12.5px);
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  text-align: center;
  line-height: 1.2;
  color: #161A22;
}

/* Deep radial vignette ensuring the center SNV TV lockup commands 100% focus */
.snv-vignette {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  background:
    radial-gradient(62% 54% at 50% 46%, rgba(8, 10, 14, 0.78) 0%, rgba(7, 9, 12, 0.82) 55%, rgba(5, 6, 8, 0.96) 100%),
    linear-gradient(180deg, rgba(5, 6, 8, 0.65) 0%, rgba(5, 6, 8, 0.15) 28%, rgba(5, 6, 8, 0.15) 72%, rgba(5, 6, 8, 0.88) 100%);
}

/* ---------- Centre SNV TV Brand Lockup ---------- */
.snv-lockup {
  position: relative;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 24px;
  transition:
    opacity 360ms ease,
    transform ${EXIT_MS}ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: transform, opacity;
}
.snv-intro.is-out .snv-lockup {
  opacity: 0;
  transform: translateY(-6px) scale(0.985);
}

.snv-eyebrow {
  margin: 0 0 14px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, system-ui, sans-serif;
  font-size: 10.5px;
  font-weight: 600;
  letter-spacing: 0.38em;
  text-indent: 0.38em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.5);
  opacity: 0;
  transform: translateY(6px);
  animation: snvRise 560ms cubic-bezier(0.22, 1, 0.36, 1) 420ms forwards;
}

.snv-mark {
  position: relative;
  margin: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, system-ui, sans-serif;
  font-size: clamp(3.15rem, 8.2vw, 5.75rem);
  line-height: 1;
  letter-spacing: -0.055em;
  text-shadow: 0 18px 48px rgba(0, 0, 0, 0.95);
}

.snv-mask {
  display: inline-block;
  overflow: hidden;
  padding: 0.08em 0.014em;
  margin: -0.08em 0;
  vertical-align: bottom;
}

.snv-letter {
  display: inline-block;
  font-weight: 800;
  background: linear-gradient(180deg, #FFFFFF 25%, #DCE3EE 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  transform: translateY(112%);
  animation: snvLetter 740ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
  will-change: transform;
}

.snv-tv-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: 0.2em;
  padding: 0.14em 0.28em;
  border-radius: 0.22em;
  border: 1px solid rgba(255, 255, 255, 0.22);
  background: rgba(255, 255, 255, 0.08);
  font-size: 0.42em;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-indent: 0.12em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.92);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.22);
  opacity: 0;
  transform: translateX(-10px) scale(0.94);
  animation: snvTvPill 580ms cubic-bezier(0.22, 1, 0.36, 1) 980ms forwards;
}

/* Crisp architectural hairline */
.snv-rule {
  position: relative;
  margin-top: 20px;
  width: clamp(210px, 32vw, 340px);
  height: 1px;
  overflow: hidden;
  background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.38) 50%, rgba(255,255,255,0) 100%);
  transform-origin: center center;
  transform: scaleX(0);
  animation: snvRule 640ms cubic-bezier(0.22, 1, 0.36, 1) 1140ms forwards;
}
.snv-rule::after {
  content: '';
  position: absolute;
  inset: 0;
  width: 36%;
  background: linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.95) 50%, rgba(255,255,255,0) 100%);
  transform: translateX(-130%);
  animation: snvRuleShine 960ms cubic-bezier(0.3, 0, 0.2, 1) 1520ms forwards;
}

/* ---------- Featured 5-Channel Brand Row ---------- */
.snv-featured {
  margin-top: 24px;
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: clamp(8px, 1.4vw, 14px);
}

.snv-brand {
  position: relative;
  width: clamp(82px, 11.5vw, 146px);
  height: clamp(54px, 6.8vw, 80px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 9px 12px;
  border-radius: 13px;
  border: 1px solid rgba(255, 255, 255, 0.42);
  background: radial-gradient(
    100% 100% at 50% 0%,
    #EEF3F9 0%,
    #CFD9E6 100%
  );
  box-shadow:
    0 16px 36px -14px rgba(0, 0, 0, 0.94),
    0 0 0 1px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
  opacity: 0;
  transform: translateY(12px) scale(0.96);
  animation: snvBrandIn 560ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
  will-change: transform, opacity;
}
.snv-brand img {
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  opacity: 0;
  transition: opacity 200ms ease;
  filter: contrast(1.06) saturate(1.08) drop-shadow(0 2px 5px rgba(15, 23, 42, 0.22));
}
.snv-brand img.is-ready { opacity: 1; }
.snv-brand-fallback {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, system-ui, sans-serif;
  font-size: clamp(9.5px, 1vw, 12px);
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  text-align: center;
  line-height: 1.2;
  color: #14181F;
}

.snv-live {
  margin: 22px 0 0;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, system-ui, sans-serif;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.62);
  opacity: 0;
  transform: translateY(6px);
  animation: snvRise 540ms cubic-bezier(0.22, 1, 0.36, 1) 1960ms forwards;
}
.snv-dot {
  position: relative;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: #F2564B;
  box-shadow: 0 0 10px rgba(242, 86, 75, 0.75);
}
.snv-dot::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 999px;
  background: #F2564B;
  animation: snvPulse 1500ms cubic-bezier(0.2, 0.8, 0.2, 1) 2150ms infinite;
}

.snv-skip {
  position: absolute;
  z-index: 5;
  left: 50%;
  bottom: max(24px, env(safe-area-inset-bottom));
  transform: translateX(-50%);
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, system-ui, sans-serif;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.05em;
  color: rgba(255, 255, 255, 0.36);
  opacity: 0;
  white-space: nowrap;
  animation: snvFadeIn 500ms ease 900ms forwards;
}

/* ---------- Mobile ---------- */
@media (max-width: 767px) {
  .snv-wall { gap: 9px; transform: rotateZ(-3deg); width: 165vw; }
  .snv-track { gap: 9px; padding-right: 9px; }
  .snv-tile { width: clamp(94px, 29vw, 130px); border-radius: 10px; padding: 8px 10px; }
  .snv-mark { font-size: clamp(2.9rem, 14.5vw, 3.9rem); }
  .snv-featured {
    margin-top: 22px;
    gap: 8px;
    flex-wrap: wrap;
    max-width: 316px;
  }
  .snv-brand {
    width: clamp(84px, 27vw, 98px);
    height: clamp(52px, 16vw, 62px);
    padding: 7px 9px;
    border-radius: 11px;
  }
  .snv-rule { width: clamp(190px, 62vw, 250px); }
}

@media (max-width: 380px) {
  .snv-featured { max-width: 280px; }
  .snv-brand { width: 82px; height: 50px; }
}

/* ---------- Keyframes ---------- */
@keyframes snvStageIn {
  0%   { opacity: 0; transform: scale(1.09); }
  45%  { opacity: 1; }
  100% { opacity: 1; transform: scale(1.01); }
}
@keyframes snvMarquee {
  from { transform: translate3d(0, 0, 0); }
  to   { transform: translate3d(-50%, 0, 0); }
}
@keyframes snvMarqueeRev {
  from { transform: translate3d(-50%, 0, 0); }
  to   { transform: translate3d(0, 0, 0); }
}
@keyframes snvLetter { to { transform: translateY(0); } }
@keyframes snvTvPill { to { opacity: 1; transform: translateX(0) scale(1); } }
@keyframes snvRule { to { transform: scaleX(1); } }
@keyframes snvRuleShine { to { transform: translateX(350%); } }
@keyframes snvBrandIn { to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes snvRise { to { opacity: 1; transform: translateY(0); } }
@keyframes snvFadeIn { to { opacity: 1; } }
@keyframes snvPulse {
  0%   { transform: scale(1); opacity: 0.55; }
  100% { transform: scale(3.2); opacity: 0; }
}

@media (hover: none) { .snv-skip .snv-skip-key { display: none; } }
@media (hover: hover) { .snv-skip .snv-skip-tap { display: none; } }

@media (prefers-reduced-motion: reduce) {
  .snv-stage { animation: none !important; opacity: 0.55 !important; transform: scale(1.01) !important; }
  .snv-lockup { transition: opacity 220ms ease !important; transform: none !important; }
  .snv-eyebrow, .snv-letter, .snv-tv-pill, .snv-rule, .snv-rule::after,
  .snv-brand, .snv-live, .snv-skip, .snv-dot::after {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
  .snv-skip { transform: translateX(-50%) !important; }
  .snv-intro { transition: opacity 220ms ease !important; }
}
`}</style>
);

const WallTile: React.FC<{ item: IntroChannelLogo }> = ({ item }) => {
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const imgRef = useRef<HTMLImageElement>(null);
    const hasImage = Boolean(item.logo && item.logo.trim() && !failed);

    useEffect(() => {
        const el = imgRef.current;
        if (el && el.complete && el.naturalWidth > 0) {
            setReady(true);
        }
    }, [item.logo]);

    return (
        <div className={`snv-tile ${item.fit === 'cover' ? 'is-cover' : ''}`}>
            {hasImage ? (
                <img
                    ref={imgRef}
                    src={item.logo}
                    alt=""
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onLoad={() => setReady(true)}
                    onError={() => setFailed(true)}
                    className={`snv-img ${ready ? 'is-ready' : ''}`}
                />
            ) : (
                <span className="snv-fallback">{item.name}</span>
            )}
        </div>
    );
};

const BrandTile: React.FC<{ item: IntroChannelLogo; delay: number }> = ({ item, delay }) => {
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const imgRef = useRef<HTMLImageElement>(null);
    const hasImage = Boolean(item.logo && item.logo.trim() && !failed);

    useEffect(() => {
        const el = imgRef.current;
        if (el && el.complete && el.naturalWidth > 0) {
            setReady(true);
        }
    }, [item.logo]);

    return (
        <div className="snv-brand" style={{ animationDelay: `${delay}ms` }}>
            {hasImage ? (
                <img
                    ref={imgRef}
                    src={item.logo}
                    alt={item.name}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    onLoad={() => setReady(true)}
                    onError={() => setFailed(true)}
                    className={ready ? 'is-ready' : ''}
                />
            ) : (
                <span className="snv-brand-fallback">{item.name}</span>
            )}
        </div>
    );
};

export const SnvIntro: React.FC<SnvIntroProps> = ({ channels, customLogos }) => {
    const [visible, setVisible] = useState<boolean>(() => shouldShowIntroOnce());
    const [leaving, setLeaving] = useState(false);

    const skip = useCallback(() => setLeaving(true), []);

    const pool = useMemo(() => {
        const manual = (customLogos && customLogos.length > 0 ? customLogos : CHANNEL_LOGOS).filter(
            (item) => item && item.name,
        );

        const fromLive: IntroChannelLogo[] = (channels ?? [])
            .filter((ch) => ch && ch.name && ch.logo)
            .slice(0, 28)
            .map((ch) => ({ name: ch.name, logo: ch.logo as string, fit: 'contain' as const }));

        const combined = [...manual, ...fromLive];

        const seen = new Set<string>();
        const deduped = combined.filter((item) => {
            const key = (item.logo || item.name).trim();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });

        const withImages = deduped.filter((item) => item.logo && item.logo.trim());
        return withImages.length >= 8 ? withImages : deduped;
    }, [channels, customLogos]);

    const featured = useMemo(() => pool.slice(0, FEATURED_COUNT), [pool]);

    const rows = useMemo(() => {
        if (pool.length === 0) return [];
        const rowCount = 4;
        const perRow = 8;
        return Array.from({ length: rowCount }, (_, rIdx) =>
            Array.from({ length: perRow }, (__, cIdx) => pool[(rIdx * 5 + cIdx) % pool.length]),
        );
    }, [pool]);

    useEffect(() => {
        if (!visible) return undefined;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, [visible]);

    useEffect(() => {
        if (!visible || leaving) return undefined;
        const hold = prefersReducedMotion() ? 900 : HOLD_MS;
        const t = window.setTimeout(() => setLeaving(true), hold);
        return () => window.clearTimeout(t);
    }, [visible, leaving]);

    useEffect(() => {
        if (!leaving) return undefined;
        const exit = prefersReducedMotion() ? 220 : EXIT_MS;
        const t = window.setTimeout(() => {
            setVisible(false);
            window.dispatchEvent(new Event('snv-intro-done'));
        }, exit);
        return () => window.clearTimeout(t);
    }, [leaving]);

    useEffect(() => {
        if (!visible || leaving) return undefined;
        const onKeyDown = (e: KeyboardEvent) => {
            if (
                e.key === 'Escape' ||
                e.key === 'Enter' ||
                e.key === ' ' ||
                e.key === 'Backspace' ||
                e.key.startsWith('Arrow')
            ) {
                e.preventDefault();
                skip();
            }
        };
        const onBack = (e: Event) => {
            e.preventDefault();
            skip();
        };
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('snv-tv-back', onBack);
        return () => {
            window.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('snv-tv-back', onBack);
        };
    }, [visible, leaving, skip]);

    if (!visible) return null;

    return (
        <div
            role="status"
            aria-live="polite"
            aria-label="Loading SNV TV"
            onPointerDown={skip}
            className={`snv-intro ${leaving ? 'is-out' : ''}`}
        >
            <IntroStyles />

            {/* Drifting channel wall */}
            <div aria-hidden="true" className="snv-stage">
                <div className="snv-wall">
                    {rows.map((row, rIdx) => {
                        const depth = rIdx === 0 ? 'snv-row--back' : rIdx === 3 ? 'snv-row--mid' : '';
                        return (
                            <div key={rIdx} className={`snv-row ${depth}`}>
                                <div
                                    className={`snv-track ${rIdx % 2 === 1 ? 'snv-track--rev' : ''}`}
                                    style={{ animationDuration: `${ROW_SPEED_MS[rIdx] ?? 48000}ms` }}
                                >
                                    {[...row, ...row].map((item, cIdx) => (
                                        <WallTile key={`${rIdx}-${cIdx}-${item.name}`} item={item} />
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div aria-hidden="true" className="snv-vignette" />

            {/* Centre SNV TV Lockup */}
            <div className="snv-lockup">
                <p className="snv-eyebrow">Live Television</p>

                <h1 className="snv-mark" aria-label="SNV TV">
                    {LETTERS.map((letter, i) => (
                        <span key={letter} aria-hidden="true" className="snv-mask">
                            <span className="snv-letter" style={{ animationDelay: `${560 + i * 75}ms` }}>
                                {letter}
                            </span>
                        </span>
                    ))}
                    <span aria-hidden="true" className="snv-tv-pill">
                        TV
                    </span>
                </h1>

                <span aria-hidden="true" className="snv-rule" />

                {/* Featured 5-Channel Brand Row */}
                {featured.length > 0 && (
                    <div className="snv-featured" aria-hidden="true">
                        {featured.map((item, i) => (
                            <BrandTile key={`feat-${item.name}`} item={item} delay={1320 + i * 95} />
                        ))}
                    </div>
                )}

                <p className="snv-live">
                    <span aria-hidden="true" className="snv-dot" />
                    Always On
                </p>
            </div>


        </div>
    );
};