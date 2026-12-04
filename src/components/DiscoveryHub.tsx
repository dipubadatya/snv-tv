
import React, { useEffect, useMemo, useState } from 'react';
import {
  Film,
  Sparkles,
  Play,
  Bell,
  BellRing,
  Clock,
  Tv,
  Baby,
  Flame,
  Radio,
} from 'lucide-react';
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

const DiscoveryCard: React.FC<{
  entry: FeaturedEntry;
  isUpcoming?: boolean;
  nowMs: number;
  reminded: boolean;
  onWatch: () => void;
  onRemind?: () => void;
}> = ({ entry, isUpcoming = false, nowMs, reminded, onWatch, onRemind }) => {
  const [imgErr, setImgErr] = useState(false);
  const { channel, programme, next } = entry;
  const pct = isUpcoming ? 0 : getProgressPercent(programme.start, programme.stop, nowMs);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-[22px] border border-white/[0.16] bg-[#1C222D]/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_14px_34px_-10px_rgba(0,0,0,0.65)] backdrop-blur-3xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-white/[0.28] hover:bg-[#232A37]/72 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.32),0_22px_46px_-12px_rgba(0,0,0,0.8)] focus-within:ring-2 focus-within:ring-white/60">
      {/* Subtle Ambient Specular Sheen on Hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-12 h-32 w-32 rounded-full bg-amber-300/[0.1] opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
      />

      {/* Artwork / Poster Preview */}
      <div
        role="button"
        tabIndex={0}
        onClick={onWatch}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onWatch();
          }
        }}
        className="relative aspect-[16/10] w-full overflow-hidden bg-[#121620] cursor-pointer focus:outline-none"
      >
        {programme.icon && !imgErr ? (
          <img
            src={programme.icon}
            alt={programme.title}
            loading="lazy"
            onError={() => setImgErr(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
          />
        ) : (
          <div className="relative flex h-full w-full flex-col items-center justify-center p-4 text-center bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.12),transparent_70%)]">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-white/[0.16] bg-white/[0.08] text-white/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
              <Film className="h-4 w-4" />
            </div>
            <span className="line-clamp-2 px-2 text-[12px] font-medium tracking-[-0.01em] text-white/75">
              {programme.title}
            </span>
          </div>
        )}

        {/* Cinematic Gradient Vignette */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#161B24] via-black/15 to-black/35" />

        {/* Top Status Pills */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          {isUpcoming ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.18] bg-[#12161F]/65 px-2.5 py-0.5 text-[10px] font-medium tracking-[-0.01em] text-white/95 tabular-nums shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-xl">
              <Clock className="h-2.5 w-2.5 text-amber-200/80" />
              {formatStartsIn(programme.start, nowMs)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.18] bg-[#12161F]/65 px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-xl">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.95)]" />
              LIVE
            </span>
          )}

          {channel.isHD && (
            <span className="rounded-md border border-white/[0.18] bg-[#12161F]/65 px-1.5 py-0.5 text-[9.5px] font-semibold tracking-[0.06em] text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-xl">
              HD
            </span>
          )}
        </div>

        {/* Center Luminous Play Orb */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 backdrop-blur-[1px] transition-opacity duration-200 group-hover:opacity-100">
          <div className="flex h-12 w-12 scale-90 items-center justify-center rounded-full bg-white text-[#10141D] shadow-[0_10px_28px_rgba(0,0,0,0.55),0_0_20px_rgba(255,255,255,0.3)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-100">
            <Play className="ml-0.5 h-4 w-4 fill-current" />
          </div>
        </div>

        {/* Bottom Channel & Time Pill */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <ChannelLogo src={channel.logo} name={channel.name} size="xs" />
            <span className="truncate text-[11px] font-semibold tracking-[-0.01em] text-white drop-shadow-sm">
              {channel.name}
            </span>
          </div>
          <span className="shrink-0 rounded-full border border-white/[0.15] bg-[#12161F]/65 px-2 py-0.5 text-[10px] font-medium tabular-nums text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl">
            {isUpcoming ? formatTimeIST(programme.start) : formatRemaining(programme.stop, nowMs)}
          </span>
        </div>

        {/* Live Progress Hairline */}
        {!isUpcoming && (
          <div className="absolute bottom-0 inset-x-0 h-[2.5px] bg-white/15">
            <div
              className="h-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
      </div>

      {/* Programme Metadata & Action */}
      <div className="relative z-10 flex flex-1 flex-col justify-between gap-3.5 p-4">
        <div>
          <h4
            className="line-clamp-1 text-[14px] sm:text-[14.5px] font-semibold tracking-[-0.015em] text-white/95"
            title={programme.title}
          >
            {programme.title}
          </h4>

          <p className="mt-1 flex items-center gap-1.5 text-[11px] tabular-nums text-white/50">
            <Clock className="h-3 w-3 shrink-0 text-white/40" />
            <span>
              {formatTimeIST(programme.start)} – {formatTimeIST(programme.stop)}
            </span>
          </p>

          {next && !isUpcoming && (
            <p className="mt-1.5 line-clamp-1 text-[11px] text-white/45">
              Up next: <span className="font-medium text-white/75">{next.title}</span>
            </p>
          )}
        </div>

        {isUpcoming && onRemind ? (
          <button
            type="button"
            onClick={onRemind}
            className={`flex h-9 w-full items-center justify-center gap-1.5 rounded-full px-3 text-[11.5px] tracking-[-0.01em] transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
              reminded
                ? 'bg-white text-[#10141D] font-semibold shadow-[0_4px_16px_rgba(255,255,255,0.25)]'
                : 'border border-white/[0.15] bg-white/[0.08] text-white/90 font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] hover:bg-white/[0.16] hover:text-white'
            }`}
          >
            {reminded ? <BellRing className="h-3.5 w-3.5" /> : <Bell className="h-3.5 w-3.5" />}
            <span>{reminded ? 'Reminder Set' : 'Remind Me'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onWatch}
            className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-white/[0.15] bg-white/[0.08] px-3 text-[11.5px] font-medium tracking-[-0.01em] text-white/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] transition-all duration-150 hover:border-white hover:bg-white hover:text-[#10141D] hover:font-semibold hover:shadow-[0_4px_18px_rgba(255,255,255,0.28)] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>Watch Live</span>
          </button>
        )}
      </div>
    </article>
  );
};

/* Shimmer Skeleton Grid for Instant Perceived Performance */
const DiscoverySkeleton: React.FC = () => (
  <div className="flex-1 overflow-y-auto px-3.5 sm:px-6 lg:px-10 py-4 sm:py-6 space-y-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
    <div className="max-w-[1920px] mx-auto space-y-8">
      {[0, 1].map((row) => (
        <div key={row} className="space-y-3.5">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full border border-white/[0.12] bg-white/[0.07] animate-pulse" />
            <div className="space-y-1.5">
              <div className="h-4 w-36 rounded-md bg-white/[0.1] animate-pulse" />
              <div className="h-3 w-48 rounded-md bg-white/[0.05] animate-pulse" />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-3.5 sm:gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="overflow-hidden rounded-[22px] border border-white/[0.12] bg-[#1C222D]/50 backdrop-blur-2xl"
              >
                <div className="aspect-[16/10] w-full bg-white/[0.06] animate-pulse" />
                <div className="p-4 space-y-2.5">
                  <div className="h-4 w-3/4 rounded-md bg-white/[0.09] animate-pulse" />
                  <div className="h-3 w-1/2 rounded-md bg-white/[0.05] animate-pulse" />
                  <div className="h-9 w-full rounded-full bg-white/[0.08] animate-pulse mt-2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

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
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSourceId]);

  const channelMap = useMemo(() => {
    const map = new Map<string, Channel>();
    for (const ch of allChannels) {
      map.set(ch.id, ch);
    }
    return map;
  }, [allChannels]);

  const reminderIds = useMemo(() => new Set(reminders.map((r) => r.id)), [reminders]);

  if (loading) {
    return <DiscoverySkeleton />;
  }

  if (!data) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2.5 text-center px-6 pb-16 md:pb-0">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.16] bg-[#1C222D]/70 text-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-2xl">
          <Radio className="h-5 w-5" />
        </div>
        <p className="text-[14px] font-semibold text-white/90">
          Featured listings unavailable
        </p>
        <p className="text-[12px] text-white/50">
          Check your connection or try switching playlist servers.
        </p>
      </div>
    );
  }

  const sections: {
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    items: FeaturedEntry[];
    isUpcoming?: boolean;
  }[] = [
    {
      title: 'Movies On Air',
      subtitle: 'Feature films playing live right now',
      icon: <Film className="h-4 w-4 text-white/85" />,
      items: data.moviesNow,
    },
    {
      title: 'Upcoming Movies',
      subtitle: 'Starting in the next few hours',
      icon: <Sparkles className="h-4 w-4 text-white/85" />,
      items: data.moviesUpcoming,
      isUpcoming: true,
    },
    {
      title: 'Odia TV',
      subtitle: 'Live serials, movies and regional news',
      icon: <Tv className="h-4 w-4 text-white/85" />,
      items: data.odiaNow,
    },
    {
      title: 'Kids',
      subtitle: 'Cartoons and animated shows on air',
      icon: <Baby className="h-4 w-4 text-white/85" />,
      items: data.kidsNow,
    },
    {
      title: 'Hindi Entertainment',
      subtitle: 'Daily serials and general entertainment',
      icon: <Tv className="h-4 w-4 text-white/85" />,
      items: data.hindiSerialsNow,
    },
    {
      title: 'Devotional',
      subtitle: 'Spiritual and devotional broadcasts',
      icon: <Flame className="h-4 w-4 text-white/85" />,
      items: data.devotionalNow,
    },
  ];

  const visibleSections = sections.filter((sec) => sec.items && sec.items.length > 0);

  return (
    <div className="relative flex-1 overflow-y-auto px-3.5 sm:px-6 lg:px-10 py-4 sm:py-6 pb-20 md:pb-8 space-y-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {/* Relaxing Ambient Room Luminance */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 -left-24 h-96 w-96 rounded-full bg-amber-300/[0.08] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-20 right-0 h-96 w-96 rounded-full bg-sky-300/[0.06] blur-3xl"
      />

      <div className="relative z-10 max-w-[1920px] mx-auto space-y-9">
        {visibleSections.map((sec) => (
          <section key={sec.title}>
            {/* Section Header */}
            <div className="mb-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.16] bg-[#1C222D]/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-2xl">
                  {sec.icon}
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-[15.5px] sm:text-[17px] font-semibold tracking-[-0.015em] text-white/95 leading-snug">
                    {sec.title}
                  </h2>
                  <p className="truncate text-[11.5px] text-white/50 leading-snug">
                    {sec.subtitle}
                  </p>
                </div>
              </div>

              <span className="hidden sm:inline-flex items-center rounded-full border border-white/[0.14] bg-[#1C222D]/65 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl shrink-0">
                {sec.items.length}
              </span>
            </div>

            {/* Responsive Spatial Media Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-3.5 sm:gap-4">
              {sec.items.map((entry) => {
                const fullCh = channelMap.get(entry.channel.id);
                return (
                  <DiscoveryCard
                    key={`${entry.channel.id}_${entry.programme.start}`}
                    entry={entry}
                    isUpcoming={sec.isUpcoming}
                    nowMs={nowMs}
                    reminded={reminderIds.has(entry.programme.id)}
                    onWatch={() => fullCh && onWatchChannel(fullCh)}
                    onRemind={
                      fullCh && sec.isUpcoming
                        ? () => onToggleReminder(fullCh, entry.programme)
                        : undefined
                    }
                  />
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
};