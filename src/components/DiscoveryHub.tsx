
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Bell, Check, ChevronLeft, ChevronRight, Tv } from 'lucide-react';
import {
  Channel,
  EpgProgramme,
  FeaturedEntry,
  FeaturedResponse,
  PlaylistSourceId,
  Reminder,
} from '../types';
import { ChannelLogo } from './ChannelLogo';
import {
  formatTimeIST,
  formatRemaining,
  formatStartsIn,
  getProgressPercent,
} from '../utils/time';

interface DiscoveryHubProps {
  allChannels: Channel[];
  activeSourceId: PlaylistSourceId;
  nowMs: number;
  reminders: Reminder[];
  onWatchChannel: (ch: Channel) => void;
  onToggleReminder: (ch: Channel, prog: EpgProgramme) => void;
}

const SURFACE = '#1D2025';
const SUNK = '#191C20';

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80';

/* One card width, so every row lines up on every screen. */
const CARD = 'w-[232px] sm:w-[256px] lg:w-[276px] 2xl:w-[300px]';

/* --- Card ---------------------------------------------------------- */

const DiscoveryCard: React.FC<{
  entry: FeaturedEntry;
  isUpcoming: boolean;
  nowMs: number;
  reminded: boolean;
  onWatch: () => void;
  onRemind?: () => void;
}> = ({ entry, isUpcoming, nowMs, reminded, onWatch, onRemind }) => {
  const [imgErr, setImgErr] = useState(false);
  const { channel, programme, next } = entry;
  const pct = isUpcoming ? 0 : getProgressPercent(programme.start, programme.stop, nowMs);

  return (
    <article
      data-card
      className={`${CARD} flex shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-white/[0.08]`}
      style={{ background: SUNK }}
    >
      {/* Poster and title are one target, so a tap anywhere opens the channel */}
      <button
        type="button"
        data-main
        onClick={onWatch}
        aria-label={
          isUpcoming
            ? `${programme.title} on ${channel.name}, ${formatStartsIn(programme.start, nowMs)}. Open channel`
            : `Watch ${programme.title} on ${channel.name}`
        }
        className={`group flex flex-1 flex-col text-left ${FOCUS}`}
      >
        <div className="relative aspect-video w-full overflow-hidden" style={{ background: '#15181C' }}>
          {programme.icon && !imgErr ? (
            <img
              src={programme.icon}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() => setImgErr(true)}
              className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <ChannelLogo src={channel.logo} name={channel.name} size="md" />
            </div>
          )}

          {/* Keeps the labels readable over any artwork */}
          <span
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent"
          />

          {/* Status, top left */}
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1.5 rounded-md bg-black/65 px-2 py-1 text-[12px] font-medium tabular-nums text-white">
            {isUpcoming ? (
              formatStartsIn(programme.start, nowMs)
            ) : (
              <>
                <span className="h-[6px] w-[6px] rounded-full bg-[#7FC8A0]" />
                Live now
              </>
            )}
          </span>

          {/* Channel, bottom left */}
          <span className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-2">
            <ChannelLogo src={channel.logo} name={channel.name} size="xs" />
            <span className="truncate text-[13px] font-medium text-white">{channel.name}</span>
            {channel.isHD && (
              <span className="ml-auto shrink-0 rounded border border-white/25 px-1 text-[11px] font-semibold leading-[16px] text-white/80">
                HD
              </span>
            )}
          </span>

          {/* How much of the show is left */}
          {!isUpcoming && (
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[3px] bg-white/20">
              <span className="block h-full bg-white" style={{ width: `${pct}%` }} />
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-3.5 pb-1 pt-3">
          <h3 className="line-clamp-1 text-[15px] font-medium text-white" title={programme.title}>
            {programme.title}
          </h3>
          <p className="mt-1 text-[13px] tabular-nums text-white/45">
            {isUpcoming
              ? `${formatTimeIST(programme.start)} to ${formatTimeIST(programme.stop)}`
              : `${formatRemaining(programme.stop, nowMs)} left · ends ${formatTimeIST(programme.stop)}`}
          </p>
          <p className="mt-1 line-clamp-1 text-[13px] text-white/35">
            {next && !isUpcoming ? `Then ${next.title}` : '\u00A0'}
          </p>
        </div>
      </button>

      <div className="p-3.5 pt-2.5">
        {isUpcoming && onRemind ? (
          <button
            type="button"
            onClick={onRemind}
            aria-pressed={reminded}
            className={`flex h-10 w-full items-center justify-center gap-2 rounded-lg text-[14px] font-semibold transition-colors duration-150 ${FOCUS} ${reminded
                ? 'bg-white text-[#1D2025]'
                : 'border border-white/15 text-white/85 hover:bg-white/[0.06] hover:text-white'
              }`}
          >
            {reminded ? <Check className="h-4 w-4" strokeWidth={2.5} /> : <Bell className="h-4 w-4" />}
            {reminded ? 'Reminder set' : 'Remind me'}
          </button>
        ) : (
          <button
            type="button"
            onClick={onWatch}
            className={`flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-white/15 text-[14px] font-semibold text-white/85 transition-colors duration-150 hover:bg-white hover:text-[#1D2025] ${FOCUS}`}
          >
            <Play className="h-[14px] w-[14px] fill-current" />
            Watch now
          </button>
        )}
      </div>
    </article>
  );
};

/* --- Row ----------------------------------------------------------- */

const Row: React.FC<{
  title: string;
  subtitle: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    setEdges({
      left: el.scrollLeft > 8,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 8,
    });
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro?.disconnect();
    };
  }, [update]);

  const page = (dir: -1 | 1) => {
    const el = scroller.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.round(el.clientWidth * 0.8), behavior: 'smooth' });
  };

  /* Remote and keyboard: left and right walk the row, and the card
     scrolls itself into view. Up and down fall through to the page. */
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.defaultPrevented) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const cards = Array.from(scroller.current?.querySelectorAll<HTMLElement>('[data-card]') ?? []);
    const i = cards.findIndex((c) => c.contains(document.activeElement));
    if (i === -1) return;
    const next = e.key === 'ArrowRight' ? i + 1 : i - 1;
    if (next < 0 || next >= cards.length) return;
    e.preventDefault();
    e.stopPropagation();
    cards[next].querySelector<HTMLElement>('[data-main]')?.focus();
    cards[next].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  };

  const arrow =
    'hidden h-9 w-9 items-center justify-center rounded-full border border-white/15 text-white/80 transition-colors duration-150 hover:bg-white hover:text-[#1D2025] disabled:pointer-events-none disabled:opacity-25 lg:flex';

  return (
    <section>
      <div className="mb-3 flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <div className="min-w-0">
          <h2 className="truncate text-[19px] font-semibold tracking-[-0.01em] text-white sm:text-[21px]">
            {title}
          </h2>
          <p className="mt-0.5 truncate text-[13px] text-white/45">{subtitle}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => page(-1)}
            disabled={!edges.left}
            aria-label={`Scroll ${title} left`}
            className={`${arrow} ${FOCUS}`}
          >
            <ChevronLeft className="h-[18px] w-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => page(1)}
            disabled={!edges.right}
            aria-label={`Scroll ${title} right`}
            className={`${arrow} ${FOCUS}`}
          >
            <ChevronRight className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>

      <div
        ref={scroller}
        onKeyDown={onKeyDown}
        className="flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-1 sm:gap-4 sm:scroll-px-6 sm:px-6 lg:scroll-px-10 lg:px-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>
    </section>
  );
};

/* --- Loading ------------------------------------------------------- */

const Skeleton: React.FC = () => (
  <div className="flex-1 space-y-9 overflow-hidden py-5 sm:py-7">
    {[0, 1].map((row) => (
      <div key={row} className="motion-safe:animate-pulse">
        <div className="mb-3 space-y-2 px-4 sm:px-6 lg:px-10">
          <div className="h-5 w-44 rounded bg-white/[0.08]" />
          <div className="h-3.5 w-60 rounded bg-white/[0.05]" />
        </div>
        <div className="flex gap-3 px-4 sm:gap-4 sm:px-6 lg:px-10">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className={`${CARD} shrink-0 overflow-hidden rounded-xl border border-white/[0.08]`}
              style={{ background: SUNK }}
            >
              <div className="aspect-video w-full bg-white/[0.05]" />
              <div className="space-y-2 p-3.5">
                <div className="h-4 w-3/4 rounded bg-white/[0.07]" />
                <div className="h-3.5 w-1/2 rounded bg-white/[0.04]" />
                <div className="mt-3 h-10 w-full rounded-lg bg-white/[0.05]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

/* --- Hub ----------------------------------------------------------- */

export const DiscoveryHub: React.FC<DiscoveryHubProps> = ({
  allChannels,
  activeSourceId,
  nowMs,
  reminders,
  onWatchChannel,
  onToggleReminder,
}) => {
  const [data, setData] = useState<FeaturedResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/epg/featured?source=${encodeURIComponent(activeSourceId)}`)
      .then((r) => r.json())
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSourceId]);

  const channelMap = useMemo(() => {
    const map = new Map<string, Channel>();
    for (const ch of allChannels) map.set(ch.id, ch);
    return map;
  }, [allChannels]);

  const reminderIds = useMemo(() => new Set(reminders.map((r) => r.id)), [reminders]);

  if (loading) return <Skeleton />;

  if (!data) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-20 text-center md:pb-8">
        <Tv className="mb-3 h-7 w-7 text-white/30" />
        <p className="text-[16px] font-medium text-white/85">Nothing to show right now</p>
        <p className="mt-1.5 max-w-[320px] text-[14px] leading-relaxed text-white/45">
          We could not load what is on. Check your internet, then open Settings and refresh the
          channels and guide.
        </p>
      </div>
    );
  }

  const rows: {
    title: string;
    subtitle: string;
    items: FeaturedEntry[];
    isUpcoming?: boolean;
  }[] = [
      { title: 'Movies on now', subtitle: 'Films playing at this moment', items: data.moviesNow },
      {
        title: 'Movies starting soon',
        subtitle: 'Set a reminder so you do not miss them',
        items: data.moviesUpcoming,
        isUpcoming: true,
      },
      { title: 'Odia channels', subtitle: 'Serials, films and news in Odia', items: data.odiaNow },
      { title: 'For kids', subtitle: 'Cartoons on air now', items: data.kidsNow },
      { title: 'Hindi shows', subtitle: 'Serials and family entertainment', items: data.hindiSerialsNow },
      { title: 'Devotional', subtitle: 'Bhajans, aarti and live darshan', items: data.devotionalNow },
    ];

  const visible = rows.filter((r) => r.items && r.items.length > 0);

  if (visible.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-20 text-center md:pb-8">
        <Tv className="mb-3 h-7 w-7 text-white/30" />
        <p className="text-[16px] font-medium text-white/85">No programme details yet</p>
        <p className="mt-1.5 max-w-[320px] text-[14px] leading-relaxed text-white/45">
          This channel source has no show timings. Open Settings and pick another source, or go to
          Live TV to start watching.
        </p>
      </div>
    );
  }

  return (
    <div
      data-nav-zone="discover"
      className="flex-1 space-y-9 overflow-y-auto py-5 pb-24 sm:py-7 md:pb-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ background: SURFACE }}
    >
      {visible.map((row) => (
        <Row key={row.title} title={row.title} subtitle={row.subtitle}>
          {row.items.map((entry) => {
            const ch = channelMap.get(entry.channel.id);
            return (
              <DiscoveryCard
                key={`${entry.channel.id}_${entry.programme.start}`}
                entry={entry}
                isUpcoming={Boolean(row.isUpcoming)}
                nowMs={nowMs}
                reminded={reminderIds.has(entry.programme.id)}
                onWatch={() => ch && onWatchChannel(ch)}
                onRemind={
                  ch && row.isUpcoming ? () => onToggleReminder(ch, entry.programme) : undefined
                }
              />
            );
          })}
        </Row>
      ))}
    </div>
  );
};