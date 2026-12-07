
// import React, { useEffect, useMemo, useRef, useState } from "react";
// import { Star, Search, X, SlidersHorizontal, Check } from "lucide-react";
// import { Channel, CategorySelection, EpgSummaryEntry } from "../types";
// import { ChannelLogo } from "./ChannelLogo";
// import { formatTimeIST, getProgressPercent } from "../utils/time";

// interface ChannelListProps {
//   channels: Channel[];
//   activeChannel: Channel | null;
//   onSelectChannel: (ch: Channel) => void;
//   category: CategorySelection;
//   subFilter: string;
//   onSubFilterChange: (val: string) => void;
//   hdOnly: boolean;
//   onHdOnlyChange: (val: boolean) => void;
//   epgOnly: boolean;
//   onEpgOnlyChange: (val: boolean) => void;
//   searchQuery: string;
//   onSearchChange: (q: string) => void;
//   epgSummary: Record<string, EpgSummaryEntry>;
//   favorites: Set<string>;
//   onToggleFavorite: (id: string) => void;
//   nowMs: number;
// }

// const FAV = "#E5B85C";
// const OK = "#7FC8A0";
// const PAGE = 60;
// const STEP = 80;

// /* Inset ring: never clipped by the scroll container. */
// const FOCUS =
//   "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80";

// /* Glass panel with a solid fallback when blur is unavailable or the
//    viewer asked the system to reduce transparency. */
// const GlassStyles: React.FC = () => (
//   <style>{`
// .snv-channels {
//   background: rgba(21, 24, 28, 0.96);
// }
// @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
//   .snv-channels {
//     background: rgba(21, 24, 28, 0.78);
//     backdrop-filter: blur(24px) saturate(120%);
//     -webkit-backdrop-filter: blur(24px) saturate(120%);
//   }
// }
// @media (prefers-reduced-transparency: reduce) {
//   .snv-channels {
//     background: rgba(21, 24, 28, 0.98) !important;
//     backdrop-filter: none !important;
//     -webkit-backdrop-filter: none !important;
//   }
// }
// `}</style>
// );

// /* --- Chip --------------------------------------------------------- */

// const Chip: React.FC<{
//   active: boolean;
//   onClick: () => void;
//   title?: string;
//   toggle?: boolean;
//   children: React.ReactNode;
// }> = ({ active, onClick, title, toggle, children }) => (
//   <button
//     type="button"
//     onClick={onClick}
//     title={title}
//     aria-pressed={active}
//     className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] transition-colors duration-150 ${FOCUS} ${
//       active
//         ? "border-white bg-white font-semibold text-[#1D2025]"
//         : "border-white/[0.12] bg-white/[0.055] font-medium text-white/72 hover:bg-white/[0.11] hover:text-white"
//     }`}
//   >
//     {toggle && active && (
//       <Check className="-ml-0.5 h-3.5 w-3.5" strokeWidth={2.75} />
//     )}
//     {children}
//   </button>
// );

// /* --- Component ---------------------------------------------------- */

// export const ChannelList: React.FC<ChannelListProps> = ({
//   channels,
//   activeChannel,
//   onSelectChannel,
//   category,
//   subFilter,
//   onSubFilterChange,
//   hdOnly,
//   onHdOnlyChange,
//   epgOnly,
//   onEpgOnlyChange,
//   searchQuery,
//   onSearchChange,
//   epgSummary,
//   favorites,
//   onToggleFavorite,
//   nowMs,
// }) => {
//   const [visibleCount, setVisibleCount] = useState(PAGE);
//   const [autoLoad, setAutoLoad] = useState(false);
//   const sentinelRef = useRef<HTMLDivElement>(null);
//   const scrollRef = useRef<HTMLDivElement>(null);

//   useEffect(() => {
//     setVisibleCount(PAGE);
//   }, [category.type, category.value, subFilter, hdOnly, epgOnly, searchQuery]);

//   useEffect(() => {
//     setAutoLoad(typeof IntersectionObserver !== "undefined");
//   }, []);

//   const subMode = category.type === "genre" ? "language" : "genre";

//   const subChips = useMemo(() => {
//     const counts = new Map<string, number>();
//     for (const ch of channels) {
//       const key = subMode === "language" ? ch.language : ch.genre;
//       counts.set(key, (counts.get(key) || 0) + 1);
//     }
//     return Array.from(counts.entries())
//       .sort((a, b) => b[1] - a[1])
//       .slice(0, 12);
//   }, [channels, subMode]);

//   const filteredChannels = useMemo(
//     () =>
//       channels.filter((ch) => {
//         if (subFilter !== "All") {
//           const value = subMode === "language" ? ch.language : ch.genre;
//           if (value !== subFilter) return false;
//         }
//         if (hdOnly && !ch.isHD) return false;
//         if (epgOnly && !epgSummary[ch.id]?.now) return false;
//         return true;
//       }),
//     [channels, subMode, subFilter, hdOnly, epgOnly, epgSummary],
//   );

//   /* Infinite load. FIX: on desktop this panel scrolls inside itself, so a
//      viewport-rooted observer never fired and the list stopped at 60. */
//   useEffect(() => {
//     const el = sentinelRef.current;
//     const box = scrollRef.current;
//     if (!autoLoad || !el || visibleCount >= filteredChannels.length)
//       return undefined;

//     const io = new IntersectionObserver(
//       (entries) => {
//         if (entries.some((e) => e.isIntersecting)) {
//           setVisibleCount((count) =>
//             Math.min(count + STEP, filteredChannels.length),
//           );
//         }
//       },
//       {
//         root: box && box.scrollHeight > box.clientHeight ? box : null,
//         rootMargin: "320px 0px",
//       },
//     );

//     io.observe(el);
//     return () => io.disconnect();
//   }, [autoLoad, visibleCount, filteredChannels.length]);

//   /* Keep the playing channel in view only when it is off-screen */
//   useEffect(() => {
//     const box = scrollRef.current;
//     if (!box || box.scrollHeight <= box.clientHeight) return;
//     const el = box.querySelector<HTMLElement>('[data-current="true"]');
//     if (!el) return;
//     const top = el.offsetTop;
//     const bottom = top + el.offsetHeight;
//     if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) {
//       box.scrollTo({
//         top: Math.max(0, top - box.clientHeight / 2 + el.offsetHeight / 2),
//         behavior: "smooth",
//       });
//     }
//   }, [activeChannel?.id]);

//   /* D-pad: Up and Down move rows, Right and Left reach the star */
//   const onListKeyDown = (e: React.KeyboardEvent) => {
//     if (e.defaultPrevented) return;
//     const box = scrollRef.current;
//     if (!box) return;

//     const items = Array.from(box.querySelectorAll<HTMLElement>("[data-item]"));
//     const current = document.activeElement as HTMLElement | null;
//     const idx = items.findIndex((it) => current && it.contains(current));
//     if (idx === -1) return;

//     if (e.key === "ArrowDown" || e.key === "ArrowUp") {
//       e.preventDefault();
//       const next =
//         e.key === "ArrowDown"
//           ? Math.min(idx + 1, items.length - 1)
//           : Math.max(idx - 1, 0);
//       items[next].querySelector<HTMLElement>("[data-row]")?.focus();
//       items[next].scrollIntoView({ behavior: "smooth", block: "nearest" });
//     } else if (e.key === "ArrowRight" && current?.hasAttribute("data-row")) {
//       e.preventDefault();
//       items[idx].querySelector<HTMLElement>("[data-fav]")?.focus();
//     } else if (e.key === "ArrowLeft" && current?.hasAttribute("data-fav")) {
//       e.preventDefault();
//       items[idx].querySelector<HTMLElement>("[data-row]")?.focus();
//     }
//   };

//   const visibleList = filteredChannels.slice(0, visibleCount);
//   const hasMore = visibleCount < filteredChannels.length;
//   const hasActiveFilters =
//     Boolean(searchQuery) || hdOnly || epgOnly || subFilter !== "All";
//   const total = filteredChannels.length;

//   const resetFilters = () => {
//     onSearchChange("");
//     onHdOnlyChange(false);
//     onEpgOnlyChange(false);
//     if (subFilter !== "All") onSubFilterChange("All");
//   };

//   return (
//     <aside
//       data-nav-zone="channels"
//       className="snv-channels relative flex w-full shrink-0 flex-col rounded-2xl border border-white/[0.12] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] xl:h-full xl:w-[400px] xl:overflow-hidden 2xl:w-[440px]"
//     >
//       <GlassStyles />

//       {/* Top glass edge */}
//       <span
//         aria-hidden="true"
//         className="pointer-events-none absolute inset-x-0 top-0 h-px rounded-t-2xl bg-white/20"
//       />

//       {/* Header */}
//       <div className="shrink-0 space-y-3 px-4 pb-3 pt-4">
//         <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-3">
//           {/* Category Label with subtle Accent */}
//           <div className="flex min-w-0 items-center gap-2.5">
//             <span
//               aria-hidden="true"
//               className="h-4 w-[3px] shrink-0 rounded-full bg-white/85"
//             />
//             <h2 className="truncate text-[18px] font-semibold tracking-[-0.02em] text-white">
//               {category.label}
//             </h2>
//           </div>

//           {/* Clean Live Info Pill */}
//           <div className="shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.06] border border-white/[0.08] backdrop-blur-md">
//             <span className="text-[12px] font-medium tabular-nums text-white/90">
//               {total.toLocaleString()}
//             </span>
//             <span className="text-[11px] font-medium text-white/40 uppercase tracking-wider">
//               {total === 1 ? "channel" : "channels"}
//             </span>
//           </div>
//         </div>

//         {/* Search */}
//         <div className="relative">
//           <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/42" />
//           <input
//             type="search"
//             value={searchQuery}
//             onChange={(e) => onSearchChange(e.target.value)}
//             onKeyDown={(e) => {
//               if (e.key === "Escape" && searchQuery) {
//                 e.stopPropagation();
//                 onSearchChange("");
//               }
//             }}
//             placeholder="Search channel, number or show"
//             aria-label="Search channels or shows"
//             enterKeyHint="search"
//             className="h-11 w-full rounded-full border border-white/[0.12] bg-white/[0.07] pl-10 pr-10 text-[15px] text-white outline-none transition-colors duration-150 placeholder:text-white/42 focus:border-white/30 focus:bg-white/[0.10] [&::-webkit-search-cancel-button]:hidden"
//           />
//           {searchQuery && (
//             <button
//               type="button"
//               onClick={() => onSearchChange("")}
//               aria-label="Clear search"
//               className={`absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/[0.10] hover:text-white ${FOCUS}`}
//             >
//               <X className="h-4 w-4" />
//             </button>
//           )}
//         </div>
//       </div>

//       {/* Narrow-down chips */}
//       {subChips.length > 1 && (
//         <div
//           role="group"
//           aria-label={
//             subMode === "language" ? "Filter by language" : "Filter by genre"
//           }
//           className="shrink-0 border-y border-white/[0.075] bg-black/[0.10] py-2.5"
//         >
//           <div className="flex items-center gap-2 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,black_88%,transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
//             <Chip
//               active={subFilter === "All"}
//               onClick={() => onSubFilterChange("All")}
//             >
//               All
//             </Chip>
//             {subChips.map(([label, count]) => (
//               <Chip
//                 key={label}
//                 active={subFilter === label}
//                 onClick={() => onSubFilterChange(label)}
//               >
//                 <span>{label}</span>
//                 <span className="tabular-nums opacity-55">{count}</span>
//               </Chip>
//             ))}
//             <span aria-hidden="true" className="w-6 shrink-0" />
//           </div>
//         </div>
//       )}

//       {/* Channel rows */}
//       <div
//         ref={scrollRef}
//         onKeyDown={onListKeyDown}
//         className="relative p-2 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
//       >
//         {visibleList.length === 0 ? (
//           <div className="px-6 py-14 text-center">
//             <SlidersHorizontal className="mx-auto mb-3 h-6 w-6 text-white/30" />
//             <p className="text-[15px] font-medium text-white/88">
//               No channels found
//             </p>
//             <p className="mx-auto mt-1.5 max-w-[280px] text-[13px] leading-relaxed text-white/48">
//               {searchQuery
//                 ? `Nothing matches "${searchQuery}". Try a shorter word or the channel number.`
//                 : "No channel fits these filters. Turn one off to see more."}
//             </p>
//             {hasActiveFilters && (
//               <button
//                 type="button"
//                 onClick={resetFilters}
//                 className={`mt-5 inline-flex h-10 items-center rounded-full border border-white/15 px-4 text-[14px] font-semibold text-white transition-colors duration-150 hover:bg-white hover:text-[#1D2025] ${FOCUS}`}
//               >
//                 Clear filters
//               </button>
//             )}
//           </div>
//         ) : (
//           <ul className="space-y-1">
//             {visibleList.map((ch) => {
//               const isActive = activeChannel?.id === ch.id;
//               const isFav = favorites.has(ch.id);
//               const nowProg = epgSummary[ch.id]?.now || null;
//               const pct = nowProg
//                 ? getProgressPercent(nowProg.start, nowProg.stop, nowMs)
//                 : 0;
//               const displayNo = ch.channelNumber ?? ch.channelNo;

//               return (
//                 <li
//                   key={ch.id}
//                   data-item
//                   data-current={isActive ? "true" : undefined}
//                   className={`group relative flex items-center rounded-2xl border transition-colors duration-150 ${
//                     isActive
//                       ? "currently-playing border-white/[0.34] bg-white/[0.13] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
//                       : "border-transparent bg-white/[0.025] hover:border-white/[0.12] hover:bg-white/[0.075] focus-within:border-white/[0.22] focus-within:bg-white/[0.10]"
//                   }`}
//                 >
//                   {isActive && (
//                     <span
//                       aria-hidden="true"
//                       className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r bg-white"
//                     />
//                   )}

//                   <button
//                     type="button"
//                     data-row
//                     onClick={() => onSelectChannel(ch)}
//                     aria-current={isActive ? "true" : undefined}
//                     className={`flex min-h-[66px] min-w-0 flex-1 items-center gap-3 rounded-2xl py-2.5 pl-2.5 pr-1 text-left ${FOCUS}`}
//                   >
//                     {/* Fixed number column so every name lines up */}
//                     <span
//                       className={`w-8 shrink-0 text-right text-[13px] tabular-nums ${
//                         isActive
//                           ? "font-semibold text-white/82"
//                           : "font-medium text-white/38"
//                       }`}
//                     >
//                       {displayNo}
//                     </span>

//                     <ChannelLogo src={ch.logo} name={ch.name} size="sm" />

//                     <span className="min-w-0 flex-1">
//                       <span className="flex min-w-0 items-center gap-1.5">
//                         <span
//                           className={`truncate text-[15px] tracking-[-0.005em] ${
//                             isActive
//                               ? "font-semibold text-white"
//                               : "font-medium text-white/90"
//                           }`}
//                         >
//                           {ch.name}
//                         </span>

//                         {ch.isHD && (
//                           <span className="shrink-0 rounded border border-white/[0.16] bg-white/[0.06] px-1 text-[10px] font-semibold leading-[15px] text-white/65">
//                             HD
//                           </span>
//                         )}

//                         {isActive && (
//                           <span className="sr-only">(now playing)</span>
//                         )}
//                       </span>

//                       <span className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-[13px] text-white/48">
//                         {isActive && (
//                           <span
//                             className="inline-flex shrink-0 items-center gap-1 font-medium"
//                             style={{ color: OK }}
//                           >
//                             <span
//                               className="h-[6px] w-[6px] rounded-full"
//                               style={{ background: OK }}
//                             />
//                             Playing
//                             <span className="text-white/32">·</span>
//                           </span>
//                         )}
//                         <span className="truncate">
//                           {nowProg
//                             ? nowProg.title
//                             : `${ch.language} · ${ch.genre}`}
//                         </span>
//                       </span>

//                       {nowProg && (
//                         <span className="mt-1.5 flex items-center gap-2.5">
//                           <span
//                             aria-hidden="true"
//                             className="h-[2px] max-w-[190px] flex-1 overflow-hidden rounded-full bg-white/10"
//                           >
//                             <span
//                               className={`block h-full rounded-full ${
//                                 isActive ? "bg-white" : "bg-white/42"
//                               }`}
//                               style={{ width: `${pct}%` }}
//                             />
//                           </span>
//                           <span className="shrink-0 text-[12px] tabular-nums text-white/38">
//                             until {formatTimeIST(nowProg.stop)}
//                           </span>
//                         </span>
//                       )}
//                     </span>
//                   </button>

//                   {/* Favourite */}
//                   <button
//                     type="button"
//                     data-fav
//                     onClick={() => onToggleFavorite(ch.id)}
//                     aria-label={
//                       isFav
//                         ? `Remove ${ch.name} from favourites`
//                         : `Add ${ch.name} to favourites`
//                     }
//                     aria-pressed={isFav}
//                     title={
//                       isFav ? "Remove from favourites" : "Add to favourites"
//                     }
//                     className={`mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-[opacity,color,background-color] duration-150 hover:bg-white/[0.10] ${FOCUS} ${
//                       isFav
//                         ? ""
//                         : "text-white/35 hover:text-white sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 sm:group-focus-within:opacity-100"
//                     }`}
//                     style={isFav ? { color: FAV } : undefined}
//                   >
//                     <Star
//                       className="h-[18px] w-[18px]"
//                       fill={isFav ? FAV : "none"}
//                     />
//                   </button>
//                 </li>
//               );
//             })}
//           </ul>
//         )}

//         {hasMore && autoLoad && (
//           <div ref={sentinelRef} aria-hidden="true" className="h-px" />
//         )}

//         {hasMore && !autoLoad && (
//           <button
//             type="button"
//             onClick={() =>
//               setVisibleCount((count) => Math.min(count + STEP, total))
//             }
//             className={`mt-2 h-11 w-full rounded-full border border-white/[0.12] bg-white/[0.055] text-[13px] font-semibold text-white/85 transition-colors duration-150 hover:bg-white/[0.11] hover:text-white ${FOCUS}`}
//           >
//             Show {Math.min(STEP, total - visibleCount)} more channels
//           </button>
//         )}
//       </div>
//     </aside>
//   );
// };
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Star, Search, X, SlidersHorizontal, Check } from "lucide-react";
import { Channel, CategorySelection, EpgSummaryEntry } from "../types";
import { ChannelLogo } from "./ChannelLogo";
import { formatTimeIST, getProgressPercent } from "../utils/time";

interface ChannelListProps {
  channels: Channel[];
  activeChannel: Channel | null;
  onSelectChannel: (ch: Channel) => void;
  category: CategorySelection;
  subFilter: string;
  onSubFilterChange: (val: string) => void;
  hdOnly: boolean;
  onHdOnlyChange: (val: boolean) => void;
  epgOnly: boolean;
  onEpgOnlyChange: (val: boolean) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  epgSummary: Record<string, EpgSummaryEntry>;
  favorites: Set<string>;
  onToggleFavorite: (id: string) => void;
  nowMs: number;
}

const FAV = "#E5B85C";
const OK = "#7FC8A0";
const PAGE = 60;
const STEP = 80;

/* Inset ring: never clipped by the scroll container. */
const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80";

/* Glass panel with a solid fallback when blur is unavailable or the
   viewer asked the system to reduce transparency. */
const GlassStyles: React.FC = () => (
  <style>{`
.snv-channels {
  background: rgba(21, 24, 28, 0.96);
}
@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .snv-channels {
    background: rgba(21, 24, 28, 0.78);
    backdrop-filter: blur(24px) saturate(120%);
    -webkit-backdrop-filter: blur(24px) saturate(120%);
  }
}
@media (prefers-reduced-transparency: reduce) {
  .snv-channels {
    background: rgba(21, 24, 28, 0.98) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
}
`}</style>
);

/* --- Chip --------------------------------------------------------- */

const Chip: React.FC<{
  active: boolean;
  onClick: () => void;
  title?: string;
  toggle?: boolean;
  children: React.ReactNode;
}> = ({ active, onClick, title, toggle, children }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-pressed={active}
    className={`inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-[13px] transition-colors duration-150 ${FOCUS} ${
      active
        ? "border-white bg-white font-semibold text-[#1D2025]"
        : "border-white/[0.12] bg-white/[0.055] font-medium text-white/72 hover:bg-white/[0.11] hover:text-white"
    }`}
  >
    {toggle && active && (
      <Check className="-ml-0.5 h-3.5 w-3.5" strokeWidth={2.75} />
    )}
    {children}
  </button>
);

/* --- Component ---------------------------------------------------- */

export const ChannelList: React.FC<ChannelListProps> = ({
  channels,
  activeChannel,
  onSelectChannel,
  category,
  subFilter,
  onSubFilterChange,
  hdOnly,
  onHdOnlyChange,
  epgOnly,
  onEpgOnlyChange,
  searchQuery,
  onSearchChange,
  epgSummary,
  favorites,
  onToggleFavorite,
  nowMs,
}) => {
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const [autoLoad, setAutoLoad] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisibleCount(PAGE);
  }, [category.type, category.value, subFilter, hdOnly, epgOnly, searchQuery]);

  useEffect(() => {
    setAutoLoad(typeof IntersectionObserver !== "undefined");
  }, []);

  const subMode = category.type === "genre" ? "language" : "genre";

  const subChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ch of channels) {
      const key = subMode === "language" ? ch.language : ch.genre;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  }, [channels, subMode]);

  const filteredChannels = useMemo(
    () =>
      channels.filter((ch) => {
        if (subFilter !== "All") {
          const value = subMode === "language" ? ch.language : ch.genre;
          if (value !== subFilter) return false;
        }
        if (hdOnly && !ch.isHD) return false;
        if (epgOnly && !epgSummary[ch.id]?.now) return false;
        return true;
      }),
    [channels, subMode, subFilter, hdOnly, epgOnly, epgSummary],
  );

  /* Infinite load */
  useEffect(() => {
    const el = sentinelRef.current;
    const box = scrollRef.current;
    if (!autoLoad || !el || visibleCount >= filteredChannels.length)
      return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((count) =>
            Math.min(count + STEP, filteredChannels.length),
          );
        }
      },
      {
        root: box && box.scrollHeight > box.clientHeight ? box : null,
        rootMargin: "320px 0px",
      },
    );

    io.observe(el);
    return () => io.disconnect();
  }, [autoLoad, visibleCount, filteredChannels.length]);

  /* Keep the playing channel in view only when it is off-screen */
  useEffect(() => {
    const box = scrollRef.current;
    if (!box || box.scrollHeight <= box.clientHeight) return;
    const el = box.querySelector<HTMLElement>('[data-current="true"]');
    if (!el) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) {
      box.scrollTo({
        top: Math.max(0, top - box.clientHeight / 2 + el.offsetHeight / 2),
        behavior: "smooth",
      });
    }
  }, [activeChannel?.id]);

  /* D-pad: Up and Down move rows, Right and Left reach the star */
  const onListKeyDown = (e: React.KeyboardEvent) => {
    if (e.defaultPrevented) return;
    const box = scrollRef.current;
    if (!box) return;

    const items = Array.from(box.querySelectorAll<HTMLElement>("[data-item]"));
    const current = document.activeElement as HTMLElement | null;
    const idx = items.findIndex((it) => current && it.contains(current));
    if (idx === -1) return;

    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next =
        e.key === "ArrowDown"
          ? Math.min(idx + 1, items.length - 1)
          : Math.max(idx - 1, 0);
      items[next].querySelector<HTMLElement>("[data-row]")?.focus();
      items[next].scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else if (e.key === "ArrowRight" && current?.hasAttribute("data-row")) {
      e.preventDefault();
      items[idx].querySelector<HTMLElement>("[data-fav]")?.focus();
    } else if (e.key === "ArrowLeft" && current?.hasAttribute("data-fav")) {
      e.preventDefault();
      items[idx].querySelector<HTMLElement>("[data-row]")?.focus();
    }
  };

  const visibleList = filteredChannels.slice(0, visibleCount);
  const hasMore = visibleCount < filteredChannels.length;
  const hasActiveFilters =
    Boolean(searchQuery) || hdOnly || epgOnly || subFilter !== "All";
  const total = filteredChannels.length;

  const resetFilters = () => {
    onSearchChange("");
    onHdOnlyChange(false);
    onEpgOnlyChange(false);
    if (subFilter !== "All") onSubFilterChange("All");
  };

  return (
    <aside
      data-nav-zone="channels"
      className="snv-channels relative flex w-full shrink-0 flex-col rounded-2xl border border-white/[0.12] shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] xl:h-full xl:w-[400px] xl:overflow-hidden 2xl:w-[440px]"
    >
      <GlassStyles />

      {/* Top glass edge */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px rounded-t-2xl bg-white/20"
      />

      {/* Header */}
      <div className="shrink-0 space-y-3 px-4 pb-3 pt-4">
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-3">
          {/* Category Label with subtle Accent */}
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-4 w-[3px] shrink-0 rounded-full bg-white/85"
            />
            <h2 className="truncate text-[18px] font-semibold tracking-[-0.02em] text-white">
              {category.label}
            </h2>
          </div>

          {/* Clean Live Info Pill */}
          <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.06] px-3 py-1 backdrop-blur-md">
            <span className="text-[12px] font-medium tabular-nums text-white/90">
              {total.toLocaleString()}
            </span>
            <span className="text-[11px] font-medium uppercase tracking-wider text-white/40">
              {total === 1 ? "channel" : "channels"}
            </span>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/42" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && searchQuery) {
                e.stopPropagation();
                onSearchChange("");
              }
            }}
            placeholder="Search channel, number or show"
            aria-label="Search channels or shows"
            enterKeyHint="search"
            className="h-11 w-full rounded-full border border-white/[0.12] bg-white/[0.07] pl-10 pr-10 text-[15px] text-white outline-none transition-colors duration-150 placeholder:text-white/42 focus:border-white/30 focus:bg-white/[0.10] [&::-webkit-search-cancel-button]:hidden"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className={`absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-white/55 transition-colors hover:bg-white/[0.10] hover:text-white ${FOCUS}`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Narrow-down chips */}
      {subChips.length > 1 && (
        <div
          role="group"
          aria-label={
            subMode === "language" ? "Filter by language" : "Filter by genre"
          }
          className="shrink-0 border-y border-white/[0.075] bg-black/[0.10] py-2.5"
        >
          <div className="flex items-center gap-2 overflow-x-auto px-4 [mask-image:linear-gradient(to_right,black_88%,transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Chip
              active={subFilter === "All"}
              onClick={() => onSubFilterChange("All")}
            >
              All
            </Chip>
            {subChips.map(([label, count]) => (
              <Chip
                key={label}
                active={subFilter === label}
                onClick={() => onSubFilterChange(label)}
              >
                <span>{label}</span>
                <span className="tabular-nums opacity-55">{count}</span>
              </Chip>
            ))}
            <span aria-hidden="true" className="w-6 shrink-0" />
          </div>
        </div>
      )}

      {/* Channel grid (2 columns on mobile/tablet, 1 column list in xl sidebar) */}
      <div
        ref={scrollRef}
        onKeyDown={onListKeyDown}
        className="relative p-2.5 sm:p-3 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain xl:p-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {visibleList.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <SlidersHorizontal className="mx-auto mb-3 h-6 w-6 text-white/30" />
            <p className="text-[15px] font-medium text-white/88">
              No channels found
            </p>
            <p className="mx-auto mt-1.5 max-w-[280px] text-[13px] leading-relaxed text-white/48">
              {searchQuery
                ? `Nothing matches "${searchQuery}". Try a shorter word or the channel number.`
                : "No channel fits these filters. Turn one off to see more."}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className={`mt-5 inline-flex h-10 items-center rounded-full border border-white/15 px-4 text-[14px] font-semibold text-white transition-colors duration-150 hover:bg-white hover:text-[#1D2025] ${FOCUS}`}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-1 xl:gap-1">
            {visibleList.map((ch) => {
              const isActive = activeChannel?.id === ch.id;
              const isFav = favorites.has(ch.id);
              const nowProg = epgSummary[ch.id]?.now || null;
              const pct = nowProg
                ? getProgressPercent(nowProg.start, nowProg.stop, nowMs)
                : 0;
              const displayNo = ch.channelNumber ?? ch.channelNo;

              return (
                <li
                  key={ch.id}
                  data-item
                  data-current={isActive ? "true" : undefined}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border transition-[background-color,border-color,transform] duration-150 active:scale-[0.985] xl:flex-row xl:items-center xl:overflow-visible xl:active:scale-100 ${
                    isActive
                      ? "currently-playing border-white/[0.34] bg-white/[0.13] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                      : "border-white/[0.08] bg-white/[0.03] hover:border-white/[0.16] hover:bg-white/[0.075] focus-within:border-white/[0.24] focus-within:bg-white/[0.10] xl:border-transparent xl:bg-white/[0.025]"
                  }`}
                >
                  {/* Desktop active bar */}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="hidden xl:block xl:absolute xl:left-0 xl:top-1/2 xl:h-8 xl:w-[3px] xl:-translate-y-1/2 xl:rounded-r xl:bg-white"
                    />
                  )}

                  <button
                    type="button"
                    data-row
                    onClick={() => onSelectChannel(ch)}
                    aria-current={isActive ? "true" : undefined}
                    className={`flex min-w-0 flex-1 flex-col justify-between p-2.5 text-left xl:min-h-[66px] xl:flex-row xl:items-center xl:gap-3 xl:rounded-2xl xl:py-2.5 xl:pl-2.5 xl:pr-1 ${FOCUS}`}
                  >
                    {/* Desktop channel number column */}
                    <span
                      className={`hidden w-8 shrink-0 text-right text-[13px] tabular-nums xl:block ${
                        isActive
                          ? "font-semibold text-white/82"
                          : "font-medium text-white/38"
                      }`}
                    >
                      {displayNo}
                    </span>

                    {/* Mobile card top meta row (CH number + HD / Playing badge) */}
                    <div className="mb-2 flex w-full items-center justify-between gap-1.5 pr-7 xl:hidden">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            isActive ? "text-white/90" : "text-white/45"
                          }`}
                        >
                          {displayNo}
                        </span>
                        {ch.isHD && (
                          <span className="rounded border border-white/[0.16] bg-white/[0.06] px-1 text-[9.5px] font-semibold leading-[14px] text-white/70">
                            HD
                          </span>
                        )}
                      </div>

                      {isActive && (
                        <span
                          className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold"
                          style={{ color: OK }}
                        >
                          <span
                            className="h-[5px] w-[5px] rounded-full"
                            style={{ background: OK }}
                          />
                          Live
                        </span>
                      )}
                    </div>

                    {/* Logo + Title block */}
                    <div className="flex w-full min-w-0 items-center gap-2.5 xl:contents">
                      <ChannelLogo src={ch.logo} name={ch.name} size="sm" />

                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span
                            className={`truncate text-[13.5px] tracking-[-0.01em] xl:text-[15px] xl:tracking-[-0.005em] ${
                              isActive
                                ? "font-semibold text-white"
                                : "font-medium text-white/92"
                            }`}
                          >
                            {ch.name}
                          </span>

                          {ch.isHD && (
                            <span className="hidden shrink-0 rounded border border-white/[0.16] bg-white/[0.06] px-1 text-[10px] font-semibold leading-[15px] text-white/65 xl:inline">
                              HD
                            </span>
                          )}

                          {isActive && (
                            <span className="sr-only">(now playing)</span>
                          )}
                        </span>

                        <span className="mt-0.5 flex min-w-0 items-center gap-1.5 truncate text-[11.5px] text-white/50 xl:text-[13px] xl:text-white/48">
                          {isActive && (
                            <span
                              className="hidden shrink-0 items-center gap-1 font-medium xl:inline-flex"
                              style={{ color: OK }}
                            >
                              <span
                                className="h-[6px] w-[6px] rounded-full"
                                style={{ background: OK }}
                              />
                              Playing
                              <span className="text-white/32">·</span>
                            </span>
                          )}
                          <span className="truncate">
                            {nowProg
                              ? nowProg.title
                              : `${ch.language} · ${ch.genre}`}
                          </span>
                        </span>

                        {/* Desktop EPG progress + stop time */}
                        {nowProg && (
                          <span className="mt-1.5 hidden items-center gap-2.5 xl:flex">
                            <span
                              aria-hidden="true"
                              className="h-[2px] max-w-[190px] flex-1 overflow-hidden rounded-full bg-white/10"
                            >
                              <span
                                className={`block h-full rounded-full ${
                                  isActive ? "bg-white" : "bg-white/42"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </span>
                            <span className="shrink-0 text-[12px] tabular-nums text-white/38">
                              until {formatTimeIST(nowProg.stop)}
                            </span>
                          </span>
                        )}
                      </span>
                    </div>

                    {/* Mobile bottom EPG progress bar */}
                    {nowProg && (
                      <span
                        aria-hidden="true"
                        className="mt-2.5 block h-[2px] w-full overflow-hidden rounded-full bg-white/10 xl:hidden"
                      >
                        <span
                          className={`block h-full rounded-full ${
                            isActive ? "bg-white" : "bg-white/45"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                    )}
                  </button>

                  {/* Favourite button */}
                  <button
                    type="button"
                    data-fav
                    onClick={() => onToggleFavorite(ch.id)}
                    aria-label={
                      isFav
                        ? `Remove ${ch.name} from favourites`
                        : `Add ${ch.name} to favourites`
                    }
                    aria-pressed={isFav}
                    title={
                      isFav ? "Remove from favourites" : "Add to favourites"
                    }
                    className={`absolute right-1 top-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-[opacity,color,background-color] duration-150 hover:bg-white/[0.12] xl:static xl:mr-1.5 xl:h-11 xl:w-11 xl:hover:bg-white/[0.10] ${FOCUS} ${
                      isFav
                        ? ""
                        : "text-white/40 hover:text-white xl:text-white/35 xl:opacity-0 xl:group-hover:opacity-100 xl:focus-visible:opacity-100 xl:group-focus-within:opacity-100"
                    }`}
                    style={isFav ? { color: FAV } : undefined}
                  >
                    <Star
                      className="h-[15px] w-[15px] xl:h-[18px] xl:w-[18px]"
                      fill={isFav ? FAV : "none"}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {hasMore && autoLoad && (
          <div ref={sentinelRef} aria-hidden="true" className="h-px" />
        )}

        {hasMore && !autoLoad && (
          <button
            type="button"
            onClick={() =>
              setVisibleCount((count) => Math.min(count + STEP, total))
            }
            className={`mt-2 h-11 w-full rounded-full border border-white/[0.12] bg-white/[0.055] text-[13px] font-semibold text-white/85 transition-colors duration-150 hover:bg-white/[0.11] hover:text-white ${FOCUS}`}
          >
            Show {Math.min(STEP, total - visibleCount)} more channels
          </button>
        )}
      </div>
    </aside>
  );
};