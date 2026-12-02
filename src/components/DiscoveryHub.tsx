
import React, { useEffect, useState } from 'react';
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
  Loader2,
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
    <article className="group rounded-2xl overflow-hidden bg-white/[0.035] hover:bg-white/[0.06] transition-all duration-200 ease-out flex flex-col focus-within:ring-2 focus-within:ring-white/60">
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
        className="relative aspect-[16/10] bg-white/[0.03] overflow-hidden cursor-pointer focus:outline-none"
      >
        {programme.icon && !imgErr ? (
          <img
            src={programme.icon}
            alt={programme.title}
            loading="lazy"
            onError={() => setImgErr(true)}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gradient-to-br from-white/[0.05] to-transparent">
            <Film className="w-6 h-6 text-white/30 mb-1.5" />
            <span className="text-xs font-medium text-white/60 line-clamp-2">
              {programme.title}
            </span>
          </div>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#090B10] via-black/20 to-black/35" />

        {/* Top Status Row */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          {isUpcoming ? (
            <span className="px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-white/90 text-[10px] font-medium tabular-nums">
              {formatStartsIn(programme.start, nowMs)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-white text-[10px] font-semibold tracking-[0.04em]">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              LIVE
            </span>
          )}
          {channel.isHD && (
            <span className="px-1.5 py-0.5 rounded bg-black/65 backdrop-blur-md text-white/80 text-[10px] font-semibold tracking-wide">
              HD
            </span>
          )}
        </div>

        {/* Center Play Cue */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-black/30">
          <div className="w-11 h-11 rounded-full bg-white text-[#090B10] flex items-center justify-center shadow-lg">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </div>
        </div>

        {/* Bottom Channel & Remaining / Start Time */}
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ChannelLogo src={channel.logo} name={channel.name} size="xs" />
            <span className="text-[11px] font-medium text-white/95 truncate drop-shadow-sm">
              {channel.name}
            </span>
          </div>
          <span className="text-[10px] font-medium tabular-nums text-white/85 bg-black/65 backdrop-blur-md px-2 py-0.5 rounded-full shrink-0">
            {isUpcoming ? formatTimeIST(programme.start) : formatRemaining(programme.stop, nowMs)}
          </span>
        </div>

        {/* Live Progress Hairline */}
        {!isUpcoming && (
          <div className="absolute bottom-0 inset-x-0 h-[2px] bg-white/15">
            <div className="h-full bg-white/90 transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>

      {/* Programme Metadata & Action */}
      <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <h4
            className="text-[13px] sm:text-[14px] font-medium text-white/95 tracking-[-0.01em] line-clamp-1"
            title={programme.title}
          >
            {programme.title}
          </h4>
          <p className="text-[11px] tabular-nums text-white/45 mt-1 flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-white/35 shrink-0" />
            <span>
              {formatTimeIST(programme.start)} – {formatTimeIST(programme.stop)}
            </span>
          </p>
          {next && !isUpcoming && (
            <p className="text-[11px] text-white/40 mt-1.5 line-clamp-1">
              Next: <span className="text-white/70">{next.title}</span>
            </p>
          )}
        </div>

        {isUpcoming && onRemind ? (
          <button
            type="button"
            onClick={onRemind}
            className={`w-full min-h-[38px] py-1.5 px-3 rounded-full text-[11px] font-medium flex items-center justify-center gap-1.5 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 ${
              reminded
                ? 'bg-white text-[#090B10] font-semibold'
                : 'bg-white/[0.06] hover:bg-white/[0.12] text-white/85 hover:text-white'
            }`}
          >
            {reminded ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
            {reminded ? 'Reminder Set' : 'Remind Me'}
          </button>
        ) : (
          <button
            type="button"
            onClick={onWatch}
            className="w-full min-h-[38px] py-1.5 px-3 rounded-full bg-white/[0.06] hover:bg-white text-white/85 hover:text-[#090B10] text-[11px] font-medium hover:font-semibold flex items-center justify-center gap-1.5 transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <Play className="w-3 h-3 fill-current" />
            Watch Live
          </button>
        )}
      </div>
    </article>
  );
};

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

  const findFullChannel = (id: string): Channel | undefined =>
    allChannels.find((c) => c.id === id);

  const isReminded = (id: string) => reminders.some((r) => r.id === id);

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center gap-2.5 text-xs text-white/55 pb-16 md:pb-0">
        <Loader2 className="w-4 h-4 animate-spin text-white/75" />
        Loading live shows &amp; movies...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex-1 flex items-center justify-center text-xs text-white/55 pb-16 md:pb-0">
        Unable to load featured listings right now.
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
      icon: <Film className="w-4 h-4 text-white/75" />,
      items: data.moviesNow,
    },
    {
      title: 'Upcoming Movies',
      subtitle: 'Starting in the next few hours',
      icon: <Sparkles className="w-4 h-4 text-white/75" />,
      items: data.moviesUpcoming,
      isUpcoming: true,
    },
    {
      title: 'Odia TV',
      subtitle: 'Live serials, movies and regional news',
      icon: <Tv className="w-4 h-4 text-white/75" />,
      items: data.odiaNow,
    },
    {
      title: 'Kids',
      subtitle: 'Cartoons and animated shows on air',
      icon: <Baby className="w-4 h-4 text-white/75" />,
      items: data.kidsNow,
    },
    {
      title: 'Hindi Entertainment',
      subtitle: 'Daily serials and general entertainment',
      icon: <Tv className="w-4 h-4 text-white/75" />,
      items: data.hindiSerialsNow,
    },
    {
      title: 'Devotional',
      subtitle: 'Spiritual and devotional broadcasts',
      icon: <Flame className="w-4 h-4 text-white/75" />,
      items: data.devotionalNow,
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-7 lg:px-11 py-4 sm:py-6 pb-20 md:pb-8 space-y-8">
      {sections.map(
        (sec) =>
          sec.items &&
          sec.items.length > 0 && (
            <section key={sec.title}>
              <div className="flex items-end justify-between gap-4 mb-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-white/[0.06] flex items-center justify-center shrink-0">
                    {sec.icon}
                  </div>
                  <div>
                    <h2 className="text-[15px] sm:text-[16px] font-medium tracking-[-0.015em] text-white/95 leading-snug">
                      {sec.title}
                    </h2>
                    <p className="text-xs text-white/45 leading-snug">{sec.subtitle}</p>
                  </div>
                </div>
                <span className="text-xs font-medium tabular-nums text-white/40 hidden sm:inline">
                  {sec.items.length}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6 gap-3.5 sm:gap-4">
                {sec.items.map((entry) => {
                  const fullCh = findFullChannel(entry.channel.id);
                  return (
                    <DiscoveryCard
                      key={`${entry.channel.id}_${entry.programme.start}`}
                      entry={entry}
                      isUpcoming={sec.isUpcoming}
                      nowMs={nowMs}
                      reminded={isReminded(entry.programme.id)}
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
          )
      )}
    </div>
  );
};