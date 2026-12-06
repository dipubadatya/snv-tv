
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutGrid,
  Star,
  Clock,
  Tv,
  Film,
  Baby,
  Flame,
  Trophy,
  Newspaper,
  Music2,
  Compass,
  Globe,
  GraduationCap,
  Briefcase,
  X,
  Check,
} from 'lucide-react';
import { CategorySelection } from '../types';

interface CategorySidebarProps {
  selected: CategorySelection;
  onSelect: (cat: CategorySelection) => void;
  totalChannels: number;
  favoritesCount: number;
  recentCount: number;
  byLanguage: Record<string, number>;
  byGenre: Record<string, number>;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface SidebarItem {
  selection: CategorySelection;
  icon: React.ReactNode;
  count: number;
  hint?: string;
}

const EXIT_MS = 220;
const SURFACE = '#1D2025';

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/75';

const ICON = 'h-[18px] w-[18px]';

/* Languages are listed in the order most viewers look for them. */
const LANGUAGES = ['Hindi', 'Odia', 'Telugu', 'English', 'Tamil', 'Kannada', 'Marathi', 'Bengali'];

const GENRES: { value: string; icon: React.ReactNode }[] = [
  { value: 'Entertainment', icon: <Tv className={ICON} /> },
  { value: 'Movies', icon: <Film className={ICON} /> },
  { value: 'Sports', icon: <Trophy className={ICON} /> },
  { value: 'News', icon: <Newspaper className={ICON} /> },
  { value: 'Kids', icon: <Baby className={ICON} /> },
  { value: 'Music', icon: <Music2 className={ICON} /> },
  { value: 'Devotional', icon: <Flame className={ICON} /> },
  { value: 'Infotainment', icon: <Compass className={ICON} /> },
  { value: 'Business', icon: <Briefcase className={ICON} /> },
  { value: 'Educational', icon: <GraduationCap className={ICON} /> },
];

export const CategorySidebar: React.FC<CategorySidebarProps> = ({
  selected,
  onSelect,
  totalChannels,
  favoritesCount,
  recentCount,
  byLanguage,
  byGenre,
  mobileOpen,
  onCloseMobile,
}) => {
  const [rendered, setRendered] = useState(mobileOpen);
  const [entered, setEntered] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const exitTimer = useRef<number | null>(null);

  /* Mount, then unmount after the closing animation */
  useEffect(() => {
    if (mobileOpen) {
      if (exitTimer.current !== null) {
        window.clearTimeout(exitTimer.current);
        exitTimer.current = null;
      }
      setRendered(true);
      return undefined;
    }
    if (!rendered) return undefined;
    setEntered(false);
    exitTimer.current = window.setTimeout(() => {
      setRendered(false);
      exitTimer.current = null;
    }, EXIT_MS);
    return () => {
      if (exitTimer.current !== null) {
        window.clearTimeout(exitTimer.current);
        exitTimer.current = null;
      }
    };
  }, [mobileOpen, rendered]);

  useEffect(() => {
    if (!rendered || !mobileOpen || entered) return undefined;
    const el = panelRef.current;
    if (el) void el.offsetWidth;
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [rendered, mobileOpen, entered]);

  /* Open: lock the page, focus the category you are already on, and bring it
     into view by scrolling the panel itself. scrollIntoView is avoided here
     because it can also move the page behind the sheet. */
  useEffect(() => {
    if (!rendered) return undefined;
    const previous = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const t = window.setTimeout(() => {
      const box = listRef.current;
      const active = box?.querySelector<HTMLElement>('[data-active="true"]');
      (active ?? box?.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
      if (box && active) {
        const target = active.offsetTop - box.clientHeight / 2 + active.offsetHeight / 2;
        box.scrollTop = Math.max(0, target);
      }
    }, 60);

    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [rendered]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onBack = (e: Event) => {
      e.preventDefault();
      onCloseMobile();
    };
    window.addEventListener('snv-tv-back', onBack);
    return () => window.removeEventListener('snv-tv-back', onBack);
  }, [mobileOpen, onCloseMobile]);

  /* Remote: Up and Down walk every row, across groups. Home and End jump. */
  const onListKeyDown = useCallback((e: React.KeyboardEvent) => {
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>('button') ?? []);
    if (rows.length === 0) return;
    const i = rows.indexOf(document.activeElement as HTMLElement);
    if (i === -1) return;
    e.preventDefault();
    const next =
      e.key === 'ArrowDown'
        ? Math.min(i + 1, rows.length - 1)
        : e.key === 'ArrowUp'
          ? Math.max(i - 1, 0)
          : e.key === 'Home'
            ? 0
            : rows.length - 1;
    rows[next]?.focus();
    rows[next]?.scrollIntoView({ block: 'nearest' });
  }, []);

  const sections = useMemo(() => {
    const library: SidebarItem[] = [
      {
        selection: { type: 'all', value: 'all', label: 'All channels' },
        icon: <LayoutGrid className={ICON} />,
        count: totalChannels,
      },
      {
        selection: { type: 'favorites', value: 'favorites', label: 'Favourites' },
        icon: <Star className={ICON} />,
        count: favoritesCount,
        hint: favoritesCount === 0 ? 'Tap the star on any channel' : undefined,
      },
      {
        selection: { type: 'recent', value: 'recent', label: 'Recently watched' },
        icon: <Clock className={ICON} />,
        count: recentCount,
        hint: recentCount === 0 ? 'Channels you watch appear here' : undefined,
      },
    ];

    const languages: SidebarItem[] = LANGUAGES.filter((l) => (byLanguage[l] || 0) > 0).map((l) => ({
      selection: { type: 'language' as const, value: l, label: l },
      icon: <Globe className={ICON} />,
      count: byLanguage[l] || 0,
    }));

    const genres: SidebarItem[] = GENRES.map((g) => ({
      selection: { type: 'genre' as const, value: g.value, label: g.value },
      icon: g.icon,
      count: byGenre[g.value] || 0,
    })).filter((item) => item.count > 0);

    return [
      { id: 'library', title: 'Your library', items: library },
      { id: 'languages', title: 'Language', items: languages },
      { id: 'genres', title: 'Genre', items: genres },
    ].filter((s) => s.items.length > 0);
  }, [totalChannels, favoritesCount, recentCount, byLanguage, byGenre]);

  if (!rendered) return null;

  const isSelected = (sel: CategorySelection) =>
    selected.type === sel.type && selected.value === sel.value;

  const handleSelect = (sel: CategorySelection) => {
    onSelect(sel);
    onCloseMobile();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end">
      {/* Scrim */}
      <div
        aria-hidden="true"
        onClick={onCloseMobile}
        className={`absolute inset-0 bg-black/60 motion-safe:transition-opacity motion-safe:duration-200 ${entered ? 'opacity-100' : 'opacity-0'
          }`}
      />

      {/* Sheet on phones, side panel from sm up */}
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-sidebar-title"
        data-nav-trap="true"
        tabIndex={-1}
        className={`relative flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-white/[0.09] shadow-[0_-10px_40px_-12px_rgba(0,0,0,0.6)] outline-none motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-out sm:h-full sm:max-h-none sm:w-[344px] sm:rounded-none sm:border-l sm:border-t-0 sm:shadow-[-16px_0_48px_-20px_rgba(0,0,0,0.7)] ${entered
            ? 'translate-x-0 translate-y-0 opacity-100'
            : 'translate-y-8 opacity-0 sm:translate-x-5 sm:translate-y-0'
          }`}
        style={{ background: SURFACE }}
      >
        {/* Grab handle, phones only */}
        <div className="flex shrink-0 justify-center pt-2.5 sm:hidden">
          <span aria-hidden="true" className="h-1 w-9 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 px-5 pb-4 pt-3.5 sm:pt-5">
          <div className="min-w-0">
            <h2
              id="category-sidebar-title"
              className="text-[19px] font-semibold tracking-[-0.015em] text-white"
            >
              Categories
            </h2>
            <p className="mt-1 truncate text-[13px] text-white/45">
              Showing <span className="text-white/70">{selected.label}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close categories"
            className={`-mr-1.5 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/55 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white ${FOCUS}`}
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Groups */}
        <div
          ref={listRef}
          onKeyDown={onListKeyDown}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {sections.map((section, idx) => (
            <section key={section.id}>
              {/* Stays visible while the group scrolls, so you always know where you are */}
              <h3
                className="sticky top-0 z-10 px-5 pb-2 pt-3 text-[12px] font-medium uppercase tracking-[0.06em] text-white/40"
                style={{ background: SURFACE }}
              >
                {section.title}
              </h3>

              <div className="px-2">
                {section.items.map((item) => {
                  const active = isSelected(item.selection);
                  const empty = item.count === 0;

                  return (
                    <button
                      key={`${item.selection.type}_${item.selection.value}`}
                      type="button"
                      onClick={() => handleSelect(item.selection)}
                      aria-current={active ? 'true' : undefined}
                      data-active={active ? 'true' : undefined}
                      className={`group relative flex min-h-[52px] w-full items-center gap-3.5 rounded-xl px-3 py-2 text-left transition-colors duration-150 ${FOCUS} ${active ? 'bg-white/[0.09]' : 'hover:bg-white/[0.045]'
                        }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r bg-white"
                        />
                      )}

                      <span
                        className={`shrink-0 transition-colors duration-150 ${active ? 'text-white' : 'text-white/40 group-hover:text-white/70'
                          }`}
                      >
                        {item.icon}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span
                          className={`block truncate text-[15px] font-medium ${active ? 'text-white' : 'text-white/85'
                            }`}
                        >
                          {item.selection.label}
                        </span>
                        {item.hint && (
                          <span className="mt-0.5 block truncate text-[12.5px] text-white/35">
                            {item.hint}
                          </span>
                        )}
                      </span>

                      {/* Fixed-width column keeps every number on one line */}
                      <span
                        className={`w-11 shrink-0 text-right text-[13px] tabular-nums ${empty ? 'text-white/20' : active ? 'text-white/70' : 'text-white/35'
                          }`}
                      >
                        {empty ? '—' : item.count.toLocaleString()}
                      </span>

                      <span className="flex w-4 shrink-0 justify-center">
                        {active && <Check className="h-4 w-4 text-white" strokeWidth={2.5} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {idx < sections.length - 1 && (
                <div aria-hidden="true" className="mx-5 mt-3 h-px bg-white/[0.06]" />
              )}
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
};
// import React, { useEffect, useMemo, useRef, useState } from 'react';
// import {
//   LayoutGrid,
//   Star,
//   Clock,
//   Tv,
//   Film,
//   Baby,
//   Flame,
//   Trophy,
//   Newspaper,
//   Music2,
//   Compass,
//   Globe,
//   GraduationCap,
//   Briefcase,
//   X,
// } from 'lucide-react';
// import { CategorySelection } from '../types';

// interface CategorySidebarProps {
//   selected: CategorySelection;
//   onSelect: (cat: CategorySelection) => void;
//   totalChannels: number;
//   favoritesCount: number;
//   recentCount: number;
//   byLanguage: Record<string, number>;
//   byGenre: Record<string, number>;
//   mobileOpen: boolean;
//   onCloseMobile: () => void;
// }

// interface SidebarItem {
//   selection: CategorySelection;
//   icon: React.ReactNode;
//   count: number;
// }

// const EXIT_MS = 220;
// const SURFACE = '#1D2025';

// /* Ring sits inside the row so the scroll container never clips it. */
// const FOCUS =
//   'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70';

// const ICON = 'h-[17px] w-[17px]';

// export const CategorySidebar: React.FC<CategorySidebarProps> = ({
//   selected,
//   onSelect,
//   totalChannels,
//   favoritesCount,
//   recentCount,
//   byLanguage,
//   byGenre,
//   mobileOpen,
//   onCloseMobile,
// }) => {
//   const [rendered, setRendered] = useState(mobileOpen);
//   const [entered, setEntered] = useState(false);
//   const panelRef = useRef<HTMLElement>(null);
//   const listRef = useRef<HTMLDivElement>(null);
//   const exitTimer = useRef<number | null>(null);

//   useEffect(() => {
//     if (mobileOpen) {
//       if (exitTimer.current !== null) {
//         window.clearTimeout(exitTimer.current);
//         exitTimer.current = null;
//       }
//       setRendered(true);
//       return undefined;
//     }
//     if (!rendered) return undefined;
//     setEntered(false);
//     exitTimer.current = window.setTimeout(() => {
//       setRendered(false);
//       exitTimer.current = null;
//     }, EXIT_MS);
//     return () => {
//       if (exitTimer.current !== null) {
//         window.clearTimeout(exitTimer.current);
//         exitTimer.current = null;
//       }
//     };
//   }, [mobileOpen, rendered]);

//   useEffect(() => {
//     if (!rendered || !mobileOpen || entered) return undefined;
//     const el = panelRef.current;
//     if (el) void el.offsetWidth;
//     const id = requestAnimationFrame(() => setEntered(true));
//     return () => cancelAnimationFrame(id);
//   }, [rendered, mobileOpen, entered]);

//   /* On open: lock scroll, then put focus on the current category so a
//      remote or keyboard user starts where they already are. */
//   useEffect(() => {
//     if (!rendered) return undefined;
//     const previous = document.activeElement as HTMLElement | null;
//     const prevOverflow = document.body.style.overflow;
//     document.body.style.overflow = 'hidden';
//     const t = window.setTimeout(() => {
//       const active = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
//       const target = active ?? listRef.current?.querySelector<HTMLElement>('button');
//       target?.focus({ preventScroll: true });
//       active?.scrollIntoView({ block: 'center' });
//     }, 60);
//     return () => {
//       window.clearTimeout(t);
//       document.body.style.overflow = prevOverflow;
//       previous?.focus?.({ preventScroll: true });
//     };
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [rendered]);

//   useEffect(() => {
//     if (!mobileOpen) return undefined;
//     const onKey = (e: KeyboardEvent) => {
//       if (e.key === 'Escape') onCloseMobile();
//     };
//     window.addEventListener('keydown', onKey);
//     return () => window.removeEventListener('keydown', onKey);
//   }, [mobileOpen, onCloseMobile]);

//   /* Up / Down moves between rows across all groups (remote D-pad). */
//   const onListKeyDown = (e: React.KeyboardEvent) => {
//     if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
//     const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>('button') ?? []);
//     const i = rows.indexOf(document.activeElement as HTMLElement);
//     if (i === -1) return;
//     e.preventDefault();
//     const next = e.key === 'ArrowDown' ? Math.min(i + 1, rows.length - 1) : Math.max(i - 1, 0);
//     rows[next]?.focus();
//   };

//   const sections = useMemo(() => {
//     const library: SidebarItem[] = [
//       {
//         selection: { type: 'all', value: 'all', label: 'All channels' },
//         icon: <LayoutGrid className={ICON} />,
//         count: totalChannels,
//       },
//       {
//         selection: { type: 'favorites', value: 'favorites', label: 'Favourites' },
//         icon: <Star className={ICON} />,
//         count: favoritesCount,
//       },
//       {
//         selection: { type: 'recent', value: 'recent', label: 'Recently watched' },
//         icon: <Clock className={ICON} />,
//         count: recentCount,
//       },
//     ];

//     const languages: SidebarItem[] = ['Hindi', 'Odia', 'Telugu', 'English']
//       .filter((lang) => (byLanguage[lang] || 0) > 0)
//       .map((lang) => ({
//         selection: { type: 'language' as const, value: lang, label: lang },
//         icon: <Globe className={ICON} />,
//         count: byLanguage[lang] || 0,
//       }));

//     const genreDefs: { value: string; icon: React.ReactNode }[] = [
//       { value: 'Entertainment', icon: <Tv className={ICON} /> },
//       { value: 'Movies', icon: <Film className={ICON} /> },
//       { value: 'Sports', icon: <Trophy className={ICON} /> },
//       { value: 'News', icon: <Newspaper className={ICON} /> },
//       { value: 'Kids', icon: <Baby className={ICON} /> },
//       { value: 'Music', icon: <Music2 className={ICON} /> },
//       { value: 'Devotional', icon: <Flame className={ICON} /> },
//       { value: 'Infotainment', icon: <Compass className={ICON} /> },
//       { value: 'Business', icon: <Briefcase className={ICON} /> },
//       { value: 'Educational', icon: <GraduationCap className={ICON} /> },
//     ];

//     const genres: SidebarItem[] = genreDefs
//       .map((g) => ({
//         selection: { type: 'genre' as const, value: g.value, label: g.value },
//         icon: g.icon,
//         count: byGenre[g.value] || 0,
//       }))
//       .filter((item) => item.count > 0);

//     return [
//       { id: 'library', title: 'Your library', items: library },
//       { id: 'languages', title: 'Language', items: languages },
//       { id: 'genres', title: 'Genre', items: genres },
//     ].filter((sec) => sec.items.length > 0);
//   }, [totalChannels, favoritesCount, recentCount, byLanguage, byGenre]);

//   if (!rendered) return null;

//   const isSelected = (sel: CategorySelection) =>
//     selected.type === sel.type && selected.value === sel.value;

//   const handleSelect = (sel: CategorySelection) => {
//     onSelect(sel);
//     onCloseMobile();
//   };

//   return (
//     <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end">
//       {/* Scrim */}
//       <div
//         aria-hidden="true"
//         onClick={onCloseMobile}
//         className={`absolute inset-0 bg-black/55 motion-safe:transition-opacity motion-safe:duration-200 ${
//           entered ? 'opacity-100' : 'opacity-0'
//         }`}
//       />

//       {/* Bottom sheet on phones, side panel on larger screens */}
//       <aside
//         ref={panelRef}
//         role="dialog"
//         aria-modal="true"
//         aria-labelledby="category-sidebar-title"
//         tabIndex={-1}
//         className={`relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-white/[0.09] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] outline-none motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-out sm:h-full sm:max-h-none sm:w-[340px] sm:rounded-none sm:border-y-0 sm:border-r-0 ${
//           entered
//             ? 'translate-x-0 translate-y-0 opacity-100'
//             : 'translate-y-6 opacity-0 sm:translate-x-4 sm:translate-y-0'
//         }`}
//         style={{ background: SURFACE }}
//       >
//         {/* Header */}
//         <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/[0.07] px-4 py-3.5 sm:px-5 sm:py-4">
//           <div className="min-w-0">
//             <h2
//               id="category-sidebar-title"
//               className="text-[18px] font-semibold tracking-[-0.01em] text-white"
//             >
//               Categories
//             </h2>
//             <p className="mt-0.5 truncate text-[13px] text-white/50">
//               Choose what to show in your channel list.
//             </p>
//           </div>
//           <button
//             type="button"
//             onClick={onCloseMobile}
//             aria-label="Close categories"
//             className={`-mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/55 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white ${FOCUS}`}
//           >
//             <X className="h-[18px] w-[18px]" />
//           </button>
//         </div>

//         {/* Groups */}
//         <div
//           ref={listRef}
//           onKeyDown={onListKeyDown}
//           className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-3 sm:px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
//           style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
//         >
//           {sections.map((section, idx) => (
//             <section key={section.id} className={idx > 0 ? 'mt-5' : ''}>
//               <h3 className="px-3 pb-1.5 text-[13px] font-medium text-white/45">
//                 {section.title}
//               </h3>
//               <div>
//                 {section.items.map((item) => {
//                   const active = isSelected(item.selection);
//                   return (
//                     <button
//                       key={`${item.selection.type}_${item.selection.value}`}
//                       type="button"
//                       onClick={() => handleSelect(item.selection)}
//                       aria-current={active ? 'true' : undefined}
//                       data-active={active ? 'true' : undefined}
//                       className={`relative flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-[15px] transition-colors duration-150 sm:h-12 ${FOCUS} ${
//                         active
//                           ? 'bg-white/[0.09] font-semibold text-white'
//                           : 'font-medium text-white/70 hover:bg-white/[0.04] hover:text-white'
//                       }`}
//                     >
//                       {active && (
//                         <span
//                           aria-hidden="true"
//                           className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-white"
//                         />
//                       )}
//                       <span className={`shrink-0 ${active ? 'text-white' : 'text-white/45'}`}>
//                         {item.icon}
//                       </span>
//                       <span className="min-w-0 flex-1 truncate">{item.selection.label}</span>
//                       <span
//                         className={`shrink-0 text-[13px] tabular-nums ${
//                           active ? 'text-white/70' : 'text-white/40'
//                         }`}
//                       >
//                         {item.count.toLocaleString()}
//                       </span>
//                     </button>
//                   );
//                 })}
//               </div>
//             </section>
//           ))}
//         </div>
//       </aside>
//     </div>
//   );
// };