
// import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
//   Check,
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
//   hint?: string;
// }

// const EXIT_MS = 220;
// const SURFACE = '#1D2025';

// const FOCUS =
//   'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/75';

// const ICON = 'h-[18px] w-[18px]';

// /* Languages are listed in the order most viewers look for them. */
// const LANGUAGES = ['Hindi', 'Odia', 'Telugu', 'English', 'Tamil', 'Kannada', 'Marathi', 'Bengali'];

// const GENRES: { value: string; icon: React.ReactNode }[] = [
//   { value: 'Entertainment', icon: <Tv className={ICON} /> },
//   { value: 'Movies', icon: <Film className={ICON} /> },
//   { value: 'Sports', icon: <Trophy className={ICON} /> },
//   { value: 'News', icon: <Newspaper className={ICON} /> },
//   { value: 'Kids', icon: <Baby className={ICON} /> },
//   { value: 'Music', icon: <Music2 className={ICON} /> },
//   { value: 'Devotional', icon: <Flame className={ICON} /> },
//   { value: 'Infotainment', icon: <Compass className={ICON} /> },
//   { value: 'Business', icon: <Briefcase className={ICON} /> },
//   { value: 'Educational', icon: <GraduationCap className={ICON} /> },
// ];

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

//   /* Mount, then unmount after the closing animation */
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

//   /* Open: lock the page, focus the category you are already on, and bring it
//      into view by scrolling the panel itself. scrollIntoView is avoided here
//      because it can also move the page behind the sheet. */
//   useEffect(() => {
//     if (!rendered) return undefined;
//     const previous = document.activeElement as HTMLElement | null;
//     const prevOverflow = document.body.style.overflow;
//     document.body.style.overflow = 'hidden';

//     const t = window.setTimeout(() => {
//       const box = listRef.current;
//       const active = box?.querySelector<HTMLElement>('[data-active="true"]');
//       (active ?? box?.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
//       if (box && active) {
//         const target = active.offsetTop - box.clientHeight / 2 + active.offsetHeight / 2;
//         box.scrollTop = Math.max(0, target);
//       }
//     }, 60);

//     return () => {
//       window.clearTimeout(t);
//       document.body.style.overflow = prevOverflow;
//       previous?.focus?.({ preventScroll: true });
//     };
//   }, [rendered]);

//   useEffect(() => {
//     if (!mobileOpen) return undefined;
//     const onBack = (e: Event) => {
//       e.preventDefault();
//       onCloseMobile();
//     };
//     window.addEventListener('snv-tv-back', onBack);
//     return () => window.removeEventListener('snv-tv-back', onBack);
//   }, [mobileOpen, onCloseMobile]);

//   /* Remote: Up and Down walk every row, across groups. Home and End jump. */
//   const onListKeyDown = useCallback((e: React.KeyboardEvent) => {
//     const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
//     if (!keys.includes(e.key)) return;
//     const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>('button') ?? []);
//     if (rows.length === 0) return;
//     const i = rows.indexOf(document.activeElement as HTMLElement);
//     if (i === -1) return;
//     e.preventDefault();
//     const next =
//       e.key === 'ArrowDown'
//         ? Math.min(i + 1, rows.length - 1)
//         : e.key === 'ArrowUp'
//           ? Math.max(i - 1, 0)
//           : e.key === 'Home'
//             ? 0
//             : rows.length - 1;
//     rows[next]?.focus();
//     rows[next]?.scrollIntoView({ block: 'nearest' });
//   }, []);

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
//         hint: favoritesCount === 0 ? 'Tap the star on any channel' : undefined,
//       },
//       {
//         selection: { type: 'recent', value: 'recent', label: 'Recently watched' },
//         icon: <Clock className={ICON} />,
//         count: recentCount,
//         hint: recentCount === 0 ? 'Channels you watch appear here' : undefined,
//       },
//     ];

//     const languages: SidebarItem[] = LANGUAGES.filter((l) => (byLanguage[l] || 0) > 0).map((l) => ({
//       selection: { type: 'language' as const, value: l, label: l },
//       icon: <Globe className={ICON} />,
//       count: byLanguage[l] || 0,
//     }));

//     const genres: SidebarItem[] = GENRES.map((g) => ({
//       selection: { type: 'genre' as const, value: g.value, label: g.value },
//       icon: g.icon,
//       count: byGenre[g.value] || 0,
//     })).filter((item) => item.count > 0);

//     return [
//       { id: 'library', title: 'Your library', items: library },
//       { id: 'languages', title: 'Language', items: languages },
//       { id: 'genres', title: 'Genre', items: genres },
//     ].filter((s) => s.items.length > 0);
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
//         className={`absolute inset-0 bg-black/60 motion-safe:transition-opacity motion-safe:duration-200 ${entered ? 'opacity-100' : 'opacity-0'
//           }`}
//       />

//       {/* Sheet on phones, side panel from sm up */}
//       <aside
//         ref={panelRef}
//         role="dialog"
//         aria-modal="true"
//         aria-labelledby="category-sidebar-title"
//         data-nav-trap="true"
//         tabIndex={-1}
//         className={`relative flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-white/[0.09] shadow-[0_-10px_40px_-12px_rgba(0,0,0,0.6)] outline-none motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-out sm:h-full sm:max-h-none sm:w-[344px] sm:rounded-none sm:border-l sm:border-t-0 sm:shadow-[-16px_0_48px_-20px_rgba(0,0,0,0.7)] ${entered
//             ? 'translate-x-0 translate-y-0 opacity-100'
//             : 'translate-y-8 opacity-0 sm:translate-x-5 sm:translate-y-0'
//           }`}
//         style={{ background: SURFACE }}
//       >
//         {/* Grab handle, phones only */}
//         <div className="flex shrink-0 justify-center pt-2.5 sm:hidden">
//           <span aria-hidden="true" className="h-1 w-9 rounded-full bg-white/20" />
//         </div>

//         {/* Header */}
//         <div className="flex shrink-0 items-start justify-between gap-4 px-5 pb-4 pt-3.5 sm:pt-5">
//           <div className="min-w-0">
//             <h2
//               id="category-sidebar-title"
//               className="text-[19px] font-semibold tracking-[-0.015em] text-white"
//             >
//               Categories
//             </h2>
//             <p className="mt-1 truncate text-[13px] text-white/45">
//               Showing <span className="text-white/70">{selected.label}</span>
//             </p>
//           </div>
//           <button
//             type="button"
//             onClick={onCloseMobile}
//             aria-label="Close categories"
//             className={`-mr-1.5 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/55 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white ${FOCUS}`}
//           >
//             <X className="h-[18px] w-[18px]" />
//           </button>
//         </div>

//         {/* Groups */}
//         <div
//           ref={listRef}
//           onKeyDown={onListKeyDown}
//           className="min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
//           style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
//         >
//           {sections.map((section, idx) => (
//             <section key={section.id}>
//               {/* Stays visible while the group scrolls, so you always know where you are */}
//               <h3
//                 className="sticky top-0 z-10 px-5 pb-2 pt-3 text-[12px] font-medium uppercase tracking-[0.06em] text-white/40"
//                 style={{ background: SURFACE }}
//               >
//                 {section.title}
//               </h3>

//               <div className="px-2">
//                 {section.items.map((item) => {
//                   const active = isSelected(item.selection);
//                   const empty = item.count === 0;

//                   return (
//                     <button
//                       key={`${item.selection.type}_${item.selection.value}`}
//                       type="button"
//                       onClick={() => handleSelect(item.selection)}
//                       aria-current={active ? 'true' : undefined}
//                       data-active={active ? 'true' : undefined}
//                       className={`group relative flex min-h-[52px] w-full items-center gap-3.5 rounded-xl px-3 py-2 text-left transition-colors duration-150 ${FOCUS} ${active ? 'bg-white/[0.09]' : 'hover:bg-white/[0.045]'
//                         }`}
//                     >
//                       {active && (
//                         <span
//                           aria-hidden="true"
//                           className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r bg-white"
//                         />
//                       )}

//                       <span
//                         className={`shrink-0 transition-colors duration-150 ${active ? 'text-white' : 'text-white/40 group-hover:text-white/70'
//                           }`}
//                       >
//                         {item.icon}
//                       </span>

//                       <span className="min-w-0 flex-1">
//                         <span
//                           className={`block truncate text-[15px] font-medium ${active ? 'text-white' : 'text-white/85'
//                             }`}
//                         >
//                           {item.selection.label}
//                         </span>
//                         {item.hint && (
//                           <span className="mt-0.5 block truncate text-[12.5px] text-white/35">
//                             {item.hint}
//                           </span>
//                         )}
//                       </span>

//                       {/* Fixed-width column keeps every number on one line */}
//                       <span
//                         className={`w-11 shrink-0 text-right text-[13px] tabular-nums ${empty ? 'text-white/20' : active ? 'text-white/70' : 'text-white/35'
//                           }`}
//                       >
//                         {empty ? '—' : item.count.toLocaleString()}
//                       </span>

//                       <span className="flex w-4 shrink-0 justify-center">
//                         {active && <Check className="h-4 w-4 text-white" strokeWidth={2.5} />}
//                       </span>
//                     </button>
//                   );
//                 })}
//               </div>

//               {idx < sections.length - 1 && (
//                 <div aria-hidden="true" className="mx-5 mt-3 h-px bg-white/[0.06]" />
//               )}
//             </section>
//           ))}
//         </div>
//       </aside>
//     </div>
//   );
// };
// // import React, { useEffect, useMemo, useRef, useState } from 'react';
// // import {
// //   LayoutGrid,
// //   Star,
// //   Clock,
// //   Tv,
// //   Film,
// //   Baby,
// //   Flame,
// //   Trophy,
// //   Newspaper,
// //   Music2,
// //   Compass,
// //   Globe,
// //   GraduationCap,
// //   Briefcase,
// //   X,
// // } from 'lucide-react';
// // import { CategorySelection } from '../types';

// // interface CategorySidebarProps {
// //   selected: CategorySelection;
// //   onSelect: (cat: CategorySelection) => void;
// //   totalChannels: number;
// //   favoritesCount: number;
// //   recentCount: number;
// //   byLanguage: Record<string, number>;
// //   byGenre: Record<string, number>;
// //   mobileOpen: boolean;
// //   onCloseMobile: () => void;
// // }

// // interface SidebarItem {
// //   selection: CategorySelection;
// //   icon: React.ReactNode;
// //   count: number;
// // }

// // const EXIT_MS = 220;
// // const SURFACE = '#1D2025';

// // /* Ring sits inside the row so the scroll container never clips it. */
// // const FOCUS =
// //   'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70';

// // const ICON = 'h-[17px] w-[17px]';

// // export const CategorySidebar: React.FC<CategorySidebarProps> = ({
// //   selected,
// //   onSelect,
// //   totalChannels,
// //   favoritesCount,
// //   recentCount,
// //   byLanguage,
// //   byGenre,
// //   mobileOpen,
// //   onCloseMobile,
// // }) => {
// //   const [rendered, setRendered] = useState(mobileOpen);
// //   const [entered, setEntered] = useState(false);
// //   const panelRef = useRef<HTMLElement>(null);
// //   const listRef = useRef<HTMLDivElement>(null);
// //   const exitTimer = useRef<number | null>(null);

// //   useEffect(() => {
// //     if (mobileOpen) {
// //       if (exitTimer.current !== null) {
// //         window.clearTimeout(exitTimer.current);
// //         exitTimer.current = null;
// //       }
// //       setRendered(true);
// //       return undefined;
// //     }
// //     if (!rendered) return undefined;
// //     setEntered(false);
// //     exitTimer.current = window.setTimeout(() => {
// //       setRendered(false);
// //       exitTimer.current = null;
// //     }, EXIT_MS);
// //     return () => {
// //       if (exitTimer.current !== null) {
// //         window.clearTimeout(exitTimer.current);
// //         exitTimer.current = null;
// //       }
// //     };
// //   }, [mobileOpen, rendered]);

// //   useEffect(() => {
// //     if (!rendered || !mobileOpen || entered) return undefined;
// //     const el = panelRef.current;
// //     if (el) void el.offsetWidth;
// //     const id = requestAnimationFrame(() => setEntered(true));
// //     return () => cancelAnimationFrame(id);
// //   }, [rendered, mobileOpen, entered]);

// //   /* On open: lock scroll, then put focus on the current category so a
// //      remote or keyboard user starts where they already are. */
// //   useEffect(() => {
// //     if (!rendered) return undefined;
// //     const previous = document.activeElement as HTMLElement | null;
// //     const prevOverflow = document.body.style.overflow;
// //     document.body.style.overflow = 'hidden';
// //     const t = window.setTimeout(() => {
// //       const active = listRef.current?.querySelector<HTMLElement>('[data-active="true"]');
// //       const target = active ?? listRef.current?.querySelector<HTMLElement>('button');
// //       target?.focus({ preventScroll: true });
// //       active?.scrollIntoView({ block: 'center' });
// //     }, 60);
// //     return () => {
// //       window.clearTimeout(t);
// //       document.body.style.overflow = prevOverflow;
// //       previous?.focus?.({ preventScroll: true });
// //     };
// //     // eslint-disable-next-line react-hooks/exhaustive-deps
// //   }, [rendered]);

// //   useEffect(() => {
// //     if (!mobileOpen) return undefined;
// //     const onKey = (e: KeyboardEvent) => {
// //       if (e.key === 'Escape') onCloseMobile();
// //     };
// //     window.addEventListener('keydown', onKey);
// //     return () => window.removeEventListener('keydown', onKey);
// //   }, [mobileOpen, onCloseMobile]);

// //   /* Up / Down moves between rows across all groups (remote D-pad). */
// //   const onListKeyDown = (e: React.KeyboardEvent) => {
// //     if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
// //     const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>('button') ?? []);
// //     const i = rows.indexOf(document.activeElement as HTMLElement);
// //     if (i === -1) return;
// //     e.preventDefault();
// //     const next = e.key === 'ArrowDown' ? Math.min(i + 1, rows.length - 1) : Math.max(i - 1, 0);
// //     rows[next]?.focus();
// //   };

// //   const sections = useMemo(() => {
// //     const library: SidebarItem[] = [
// //       {
// //         selection: { type: 'all', value: 'all', label: 'All channels' },
// //         icon: <LayoutGrid className={ICON} />,
// //         count: totalChannels,
// //       },
// //       {
// //         selection: { type: 'favorites', value: 'favorites', label: 'Favourites' },
// //         icon: <Star className={ICON} />,
// //         count: favoritesCount,
// //       },
// //       {
// //         selection: { type: 'recent', value: 'recent', label: 'Recently watched' },
// //         icon: <Clock className={ICON} />,
// //         count: recentCount,
// //       },
// //     ];

// //     const languages: SidebarItem[] = ['Hindi', 'Odia', 'Telugu', 'English']
// //       .filter((lang) => (byLanguage[lang] || 0) > 0)
// //       .map((lang) => ({
// //         selection: { type: 'language' as const, value: lang, label: lang },
// //         icon: <Globe className={ICON} />,
// //         count: byLanguage[lang] || 0,
// //       }));

// //     const genreDefs: { value: string; icon: React.ReactNode }[] = [
// //       { value: 'Entertainment', icon: <Tv className={ICON} /> },
// //       { value: 'Movies', icon: <Film className={ICON} /> },
// //       { value: 'Sports', icon: <Trophy className={ICON} /> },
// //       { value: 'News', icon: <Newspaper className={ICON} /> },
// //       { value: 'Kids', icon: <Baby className={ICON} /> },
// //       { value: 'Music', icon: <Music2 className={ICON} /> },
// //       { value: 'Devotional', icon: <Flame className={ICON} /> },
// //       { value: 'Infotainment', icon: <Compass className={ICON} /> },
// //       { value: 'Business', icon: <Briefcase className={ICON} /> },
// //       { value: 'Educational', icon: <GraduationCap className={ICON} /> },
// //     ];

// //     const genres: SidebarItem[] = genreDefs
// //       .map((g) => ({
// //         selection: { type: 'genre' as const, value: g.value, label: g.value },
// //         icon: g.icon,
// //         count: byGenre[g.value] || 0,
// //       }))
// //       .filter((item) => item.count > 0);

// //     return [
// //       { id: 'library', title: 'Your library', items: library },
// //       { id: 'languages', title: 'Language', items: languages },
// //       { id: 'genres', title: 'Genre', items: genres },
// //     ].filter((sec) => sec.items.length > 0);
// //   }, [totalChannels, favoritesCount, recentCount, byLanguage, byGenre]);

// //   if (!rendered) return null;

// //   const isSelected = (sel: CategorySelection) =>
// //     selected.type === sel.type && selected.value === sel.value;

// //   const handleSelect = (sel: CategorySelection) => {
// //     onSelect(sel);
// //     onCloseMobile();
// //   };

// //   return (
// //     <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-end">
// //       {/* Scrim */}
// //       <div
// //         aria-hidden="true"
// //         onClick={onCloseMobile}
// //         className={`absolute inset-0 bg-black/55 motion-safe:transition-opacity motion-safe:duration-200 ${
// //           entered ? 'opacity-100' : 'opacity-0'
// //         }`}
// //       />

// //       {/* Bottom sheet on phones, side panel on larger screens */}
// //       <aside
// //         ref={panelRef}
// //         role="dialog"
// //         aria-modal="true"
// //         aria-labelledby="category-sidebar-title"
// //         tabIndex={-1}
// //         className={`relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-white/[0.09] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.6)] outline-none motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-out sm:h-full sm:max-h-none sm:w-[340px] sm:rounded-none sm:border-y-0 sm:border-r-0 ${
// //           entered
// //             ? 'translate-x-0 translate-y-0 opacity-100'
// //             : 'translate-y-6 opacity-0 sm:translate-x-4 sm:translate-y-0'
// //         }`}
// //         style={{ background: SURFACE }}
// //       >
// //         {/* Header */}
// //         <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/[0.07] px-4 py-3.5 sm:px-5 sm:py-4">
// //           <div className="min-w-0">
// //             <h2
// //               id="category-sidebar-title"
// //               className="text-[18px] font-semibold tracking-[-0.01em] text-white"
// //             >
// //               Categories
// //             </h2>
// //             <p className="mt-0.5 truncate text-[13px] text-white/50">
// //               Choose what to show in your channel list.
// //             </p>
// //           </div>
// //           <button
// //             type="button"
// //             onClick={onCloseMobile}
// //             aria-label="Close categories"
// //             className={`-mr-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/55 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white ${FOCUS}`}
// //           >
// //             <X className="h-[18px] w-[18px]" />
// //           </button>
// //         </div>

// //         {/* Groups */}
// //         <div
// //           ref={listRef}
// //           onKeyDown={onListKeyDown}
// //           className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-3 sm:px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
// //           style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
// //         >
// //           {sections.map((section, idx) => (
// //             <section key={section.id} className={idx > 0 ? 'mt-5' : ''}>
// //               <h3 className="px-3 pb-1.5 text-[13px] font-medium text-white/45">
// //                 {section.title}
// //               </h3>
// //               <div>
// //                 {section.items.map((item) => {
// //                   const active = isSelected(item.selection);
// //                   return (
// //                     <button
// //                       key={`${item.selection.type}_${item.selection.value}`}
// //                       type="button"
// //                       onClick={() => handleSelect(item.selection)}
// //                       aria-current={active ? 'true' : undefined}
// //                       data-active={active ? 'true' : undefined}
// //                       className={`relative flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-[15px] transition-colors duration-150 sm:h-12 ${FOCUS} ${
// //                         active
// //                           ? 'bg-white/[0.09] font-semibold text-white'
// //                           : 'font-medium text-white/70 hover:bg-white/[0.04] hover:text-white'
// //                       }`}
// //                     >
// //                       {active && (
// //                         <span
// //                           aria-hidden="true"
// //                           className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-white"
// //                         />
// //                       )}
// //                       <span className={`shrink-0 ${active ? 'text-white' : 'text-white/45'}`}>
// //                         {item.icon}
// //                       </span>
// //                       <span className="min-w-0 flex-1 truncate">{item.selection.label}</span>
// //                       <span
// //                         className={`shrink-0 text-[13px] tabular-nums ${
// //                           active ? 'text-white/70' : 'text-white/40'
// //                         }`}
// //                       >
// //                         {item.count.toLocaleString()}
// //                       </span>
// //                     </button>
// //                   );
// //                 })}
// //               </div>
// //             </section>
// //           ))}
// //         </div>
// //       </aside>
// //     </div>
// //   );
// // };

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

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80';

const ICON = 'h-[18px] w-[18px] shrink-0';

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

const GlassStyles: React.FC = () => (
  <style>{`
@keyframes snvCategoryIn {
  from { transform: translateX(-22px); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}

@keyframes snvCategoryUp {
  from { transform: translateY(22px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

@keyframes snvCategoryFade {
  from { opacity: 0; }
  to { opacity: 1; }
}

.snv-category-panel {
  background: rgba(21, 24, 28, 0.96);
}

.snv-category-scrim {
  animation: snvCategoryFade .18s ease-out both;
}

@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .snv-category-panel {
    background: rgba(21, 24, 28, 0.78);
    backdrop-filter: blur(24px) saturate(120%);
    -webkit-backdrop-filter: blur(24px) saturate(120%);
  }
}

@media (min-width: 640px) {
  .snv-category-panel {
    animation: snvCategoryIn .2s ease-out both;
  }
}

@media (max-width: 639px) {
  .snv-category-panel {
    animation: snvCategoryUp .2s ease-out both;
  }
}

@media (prefers-reduced-motion: reduce) {
  .snv-category-panel,
  .snv-category-scrim {
    animation: none !important;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .snv-category-panel {
    background: rgba(21, 24, 28, 0.98) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
}
`}</style>
);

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

  useEffect(() => {
    if (!rendered) return undefined;

    const previous = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    const t = window.setTimeout(() => {
      const box = listRef.current;
      const active = box?.querySelector<HTMLElement>('[data-active="true"]');

      (active ?? box?.querySelector<HTMLElement>('button'))?.focus({
        preventScroll: true,
      });

      if (box && active) {
        const target = active.offsetTop - box.clientHeight / 2 + active.offsetHeight / 2;
        box.scrollTop = Math.max(0, target);
      }
    }, 55);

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

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'ArrowLeft') {
        const tag = document.activeElement?.tagName;
        if (e.key === 'Backspace' && (tag === 'INPUT' || tag === 'TEXTAREA')) return;

        e.preventDefault();
        onCloseMobile();
      }
    };

    window.addEventListener('snv-tv-back', onBack);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('snv-tv-back', onBack);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  const onListKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.defaultPrevented) return;
    const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];

    if (!keys.includes(e.key)) return;

    const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>('button') ?? []);

    if (rows.length === 0) return;

    const current = document.activeElement as HTMLElement;
    const index = rows.indexOf(current);

    if (index === -1) return;

    e.preventDefault();

    const next =
      e.key === 'ArrowDown'
        ? Math.min(index + 1, rows.length - 1)
        : e.key === 'ArrowUp'
          ? Math.max(index - 1, 0)
          : e.key === 'Home'
            ? 0
            : rows.length - 1;

    rows[next]?.focus({ preventScroll: true });
    rows[next]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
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

    const languages: SidebarItem[] = LANGUAGES.filter((lang) => (byLanguage[lang] || 0) > 0).map(
      (lang) => ({
        selection: { type: 'language' as const, value: lang, label: lang },
        icon: <Globe className={ICON} />,
        count: byLanguage[lang] || 0,
      }),
    );

    const genres: SidebarItem[] = GENRES.map((genre) => ({
      selection: { type: 'genre' as const, value: genre.value, label: genre.value },
      icon: genre.icon,
      count: byGenre[genre.value] || 0,
    })).filter((item) => item.count > 0);

    return [
      { id: 'library', label: 'Library', items: library },
      { id: 'languages', label: 'Languages', items: languages },
      { id: 'genres', label: 'Genres', items: genres },
    ].filter((section) => section.items.length > 0);
  }, [totalChannels, favoritesCount, recentCount, byLanguage, byGenre]);

  if (!rendered) return null;

  const isSelected = (sel: CategorySelection) =>
    selected.type === sel.type && selected.value === sel.value;

  const handleSelect = (sel: CategorySelection) => {
    onSelect(sel);
    onCloseMobile();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-start">
      <GlassStyles />

      <div
        aria-hidden="true"
        onClick={onCloseMobile}
        className={`snv-category-scrim absolute inset-0 bg-black/48 backdrop-blur-[1.5px] sm:bg-gradient-to-r sm:from-black/58 sm:via-black/24 sm:to-transparent ${entered ? 'opacity-100' : 'opacity-0'
          }`}
      />

      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-sidebar-title"
        data-nav-trap="true"
        tabIndex={-1}
        className={`snv-category-panel relative flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/[0.12] shadow-[0_-18px_55px_-16px_rgba(0,0,0,0.9)] outline-none sm:h-full sm:max-h-[100dvh] sm:w-[360px] sm:rounded-none sm:border-r sm:border-t-0 sm:shadow-[28px_0_70px_-32px_rgba(0,0,0,0.92)] ${entered ? 'opacity-100' : 'opacity-0'
          }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/20"
        />

        <div className="flex shrink-0 justify-center pt-2.5 sm:hidden">
          <span aria-hidden="true" className="h-1 w-10 rounded-full bg-white/25" />
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3 pt-4 sm:px-5 sm:pt-5">
          <div className="min-w-0">
            <h2
              id="category-sidebar-title"
              className="text-[20px] font-semibold tracking-[-0.02em] text-white"
            >
              Categories
            </h2>
            <p className="mt-0.5 truncate text-[13px] text-white/52">
              Showing <span className="font-medium text-white/82">{selected.label}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close categories"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.07] text-white/70 transition-colors duration-150 hover:bg-white/[0.14] hover:text-white ${FOCUS}`}
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div
          ref={listRef}
          onKeyDown={onListKeyDown}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-5 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
          {sections.map((section) => (
            <section key={section.id} aria-label={section.label} className="pt-3 first:pt-0">
              <div className="flex items-center gap-3 px-3 pb-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
                  {section.label}
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-white/[0.08]" />
              </div>

              <div className="space-y-1">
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
                      className={`group relative flex min-h-[56px] w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition-colors duration-150 ${FOCUS} ${active
                          ? 'border-white bg-white text-[#1D2025] shadow-[0_10px_30px_-18px_rgba(255,255,255,0.65)]'
                          : 'border-transparent bg-white/[0.025] text-white/86 hover:border-white/[0.12] hover:bg-white/[0.075] hover:text-white'
                        }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 h-8 w-[3px] -translate-y-1/2 rounded-r bg-[#1D2025]"
                        />
                      )}

                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${active
                            ? 'bg-[#1D2025]/[0.08] text-[#1D2025]'
                            : 'bg-white/[0.06] text-white/58 group-hover:text-white'
                          }`}
                      >
                        {item.icon}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span
                          className={`block truncate text-[15.5px] font-medium tracking-[-0.01em] ${active ? 'text-[#1D2025]' : 'text-white/92'
                            }`}
                        >
                          {item.selection.label}
                        </span>

                        {item.hint && (
                          <span
                            className={`mt-0.5 block truncate text-[12.5px] ${active ? 'text-[#1D2025]/55' : 'text-white/42'
                              }`}
                          >
                            {item.hint}
                          </span>
                        )}
                      </span>

                      <span
                        className={`min-w-[38px] shrink-0 rounded-full px-2 py-0.5 text-center text-[12px] font-semibold tabular-nums ${active
                            ? 'bg-[#1D2025]/[0.08] text-[#1D2025]/70'
                            : empty
                              ? 'text-white/28'
                              : 'bg-white/[0.07] text-white/65 group-hover:text-white'
                          }`}
                      >
                        {empty ? '0' : item.count.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <div className="hidden shrink-0 items-center justify-between gap-2 border-t border-white/[0.08] bg-black/[0.10] px-5 py-3 text-[12px] text-white/55 sm:flex">
          <span className="flex items-center gap-1.5">
            <kbd className="rounded-md bg-white/[0.10] px-1.5 py-0.5 font-sans text-[11px] font-medium text-white/85">
              ▲▼
            </kbd>
            Browse
          </span>

          <span className="flex items-center gap-1.5">
            <kbd className="rounded-md bg-white/[0.10] px-1.5 py-0.5 font-sans text-[11px] font-medium text-white/85">
              OK
            </kbd>
            Select
          </span>

          <span className="flex items-center gap-1.5">
            <kbd className="rounded-md bg-white/[0.10] px-1.5 py-0.5 font-sans text-[11px] font-medium text-white/85">
              Back
            </kbd>
            Close
          </span>
        </div>
      </aside>
    </div>
  );
};
// import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
//   hint?: string;
// }

// const EXIT_MS = 220;
// const ACCENT = '#1D63ED';

// const ICON = 'h-[18px] w-[18px] shrink-0';

// /* Languages ordered by viewer priority */
// const LANGUAGES = ['Hindi', 'Odia', 'Telugu', 'English', 'Tamil', 'Kannada', 'Marathi', 'Bengali'];

// const GENRES: { value: string; icon: React.ReactNode }[] = [
//   { value: 'Entertainment', icon: <Tv className={ICON} /> },
//   { value: 'Movies', icon: <Film className={ICON} /> },
//   { value: 'Sports', icon: <Trophy className={ICON} /> },
//   { value: 'News', icon: <Newspaper className={ICON} /> },
//   { value: 'Kids', icon: <Baby className={ICON} /> },
//   { value: 'Music', icon: <Music2 className={ICON} /> },
//   { value: 'Devotional', icon: <Flame className={ICON} /> },
//   { value: 'Infotainment', icon: <Compass className={ICON} /> },
//   { value: 'Business', icon: <Briefcase className={ICON} /> },
//   { value: 'Educational', icon: <GraduationCap className={ICON} /> },
// ];

// /* Glass surface with a solid fallback when blur is not supported
//    or the viewer asked the system to reduce transparency. */
// const RailStyles: React.FC = () => (
//   <style>{`
// .snv-rail {
//   background: rgba(12, 15, 20, 0.97);
// }
// @supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
//   .snv-rail {
//     background: rgba(12, 15, 20, 0.78);
//     backdrop-filter: blur(24px) saturate(120%);
//     -webkit-backdrop-filter: blur(24px) saturate(120%);
//   }
// }
// @media (prefers-reduced-transparency: reduce) {
//   .snv-rail {
//     background: rgba(12, 15, 20, 0.98) !important;
//     backdrop-filter: none !important;
//     -webkit-backdrop-filter: none !important;
//   }
// }
// `}</style>
// );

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

//   /* Mount, then unmount after the exit transition */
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

//   /* Lock background scroll and start remote focus on the current category */
//   useEffect(() => {
//     if (!rendered) return undefined;
//     const previous = document.activeElement as HTMLElement | null;
//     const prevOverflow = document.body.style.overflow;
//     document.body.style.overflow = 'hidden';

//     const t = window.setTimeout(() => {
//       const box = listRef.current;
//       const active = box?.querySelector<HTMLElement>('[data-active="true"]');
//       (active ?? box?.querySelector<HTMLElement>('button'))?.focus({ preventScroll: true });
//       if (box && active) {
//         const target = active.offsetTop - box.clientHeight / 2 + active.offsetHeight / 2;
//         box.scrollTop = Math.max(0, target);
//       }
//     }, 55);

//     return () => {
//       window.clearTimeout(t);
//       document.body.style.overflow = prevOverflow;
//       previous?.focus?.({ preventScroll: true });
//     };
//   }, [rendered]);

//   /* Remote Back button, plus Escape / Backspace / Left Arrow */
//   useEffect(() => {
//     if (!mobileOpen) return undefined;
//     const onBack = (e: Event) => {
//       e.preventDefault();
//       onCloseMobile();
//     };
//     const onKeyDown = (e: KeyboardEvent) => {
//       if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'ArrowLeft') {
//         e.preventDefault();
//         onCloseMobile();
//       }
//     };
//     window.addEventListener('snv-tv-back', onBack);
//     window.addEventListener('keydown', onKeyDown);
//     return () => {
//       window.removeEventListener('snv-tv-back', onBack);
//       window.removeEventListener('keydown', onKeyDown);
//     };
//   }, [mobileOpen, onCloseMobile]);

//   /* D-pad Up / Down / Home / End across all groups */
//   const onListKeyDown = useCallback((e: React.KeyboardEvent) => {
//     const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
//     if (!keys.includes(e.key)) return;
//     const rows = Array.from(listRef.current?.querySelectorAll<HTMLElement>('button') ?? []);
//     if (rows.length === 0) return;
//     const i = rows.indexOf(document.activeElement as HTMLElement);
//     if (i === -1) return;
//     e.preventDefault();
//     const next =
//       e.key === 'ArrowDown'
//         ? Math.min(i + 1, rows.length - 1)
//         : e.key === 'ArrowUp'
//           ? Math.max(i - 1, 0)
//           : e.key === 'Home'
//             ? 0
//             : rows.length - 1;
//     const targetRow = rows[next];
//     if (targetRow) {
//       targetRow.focus({ preventScroll: true });
//       targetRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
//     }
//   }, []);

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
//         hint: favoritesCount === 0 ? 'Tap the star on any channel' : undefined,
//       },
//       {
//         selection: { type: 'recent', value: 'recent', label: 'Recently watched' },
//         icon: <Clock className={ICON} />,
//         count: recentCount,
//         hint: recentCount === 0 ? 'Channels you watch appear here' : undefined,
//       },
//     ];

//     const languages: SidebarItem[] = LANGUAGES.filter((l) => (byLanguage[l] || 0) > 0).map((l) => ({
//       selection: { type: 'language' as const, value: l, label: l },
//       icon: <Globe className={ICON} />,
//       count: byLanguage[l] || 0,
//     }));

//     const genres: SidebarItem[] = GENRES.map((g) => ({
//       selection: { type: 'genre' as const, value: g.value, label: g.value },
//       icon: g.icon,
//       count: byGenre[g.value] || 0,
//     })).filter((item) => item.count > 0);

//     return [
//       { id: 'library', label: 'Library', items: library },
//       { id: 'languages', label: 'Languages', items: languages },
//       { id: 'genres', label: 'Genres', items: genres },
//     ].filter((s) => s.items.length > 0);
//   }, [totalChannels, favoritesCount, recentCount, byLanguage, byGenre]);

//   if (!rendered) return null;

//   const isSelected = (sel: CategorySelection) =>
//     selected.type === sel.type && selected.value === sel.value;

//   const handleSelect = (sel: CategorySelection) => {
//     onSelect(sel);
//     onCloseMobile();
//   };

//   return (
//     <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-stretch sm:justify-start">
//       <RailStyles />

//       {/* Scrim: even on phones, side fade on PC / TV so the video stays visible */}
//       <div
//         aria-hidden="true"
//         onClick={onCloseMobile}
//         className={`absolute inset-0 bg-black/55 sm:bg-transparent sm:bg-gradient-to-r sm:from-black/55 sm:via-black/20 sm:to-transparent motion-safe:transition-opacity motion-safe:duration-200 ${entered ? 'opacity-100' : 'opacity-0'
//           }`}
//       />

//       {/* Rail: bottom sheet on phones, left-docked on PC / TV */}
//       <aside
//         ref={panelRef}
//         role="dialog"
//         aria-modal="true"
//         aria-labelledby="category-sidebar-title"
//         data-nav-trap="true"
//         tabIndex={-1}
//         className={`snv-rail relative flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/[0.12] shadow-[0_-16px_48px_-12px_rgba(0,0,0,0.7)] outline-none motion-safe:transition-[transform,opacity] motion-safe:duration-200 motion-safe:ease-out sm:h-full sm:max-h-none sm:w-[332px] sm:rounded-none sm:border-r sm:border-t-0 sm:border-white/[0.10] sm:shadow-[24px_0_60px_-24px_rgba(0,0,0,0.75)] ${entered
//             ? 'translate-x-0 translate-y-0 opacity-100'
//             : 'translate-y-8 opacity-0 sm:-translate-x-6 sm:translate-y-0'
//           }`}
//       >
//         {/* Grab handle, phones only */}
//         <div className="flex shrink-0 justify-center pt-2.5 sm:hidden">
//           <span aria-hidden="true" className="h-1 w-10 rounded-full bg-white/25" />
//         </div>

//         {/* Header */}
//         <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-3.5 sm:px-6 sm:pb-4 sm:pt-7">
//           <div className="min-w-0">
//             <h2
//               id="category-sidebar-title"
//               className="text-[21px] font-semibold tracking-[-0.02em] text-white"
//             >
//               Categories
//             </h2>
//             <p className="mt-1 truncate text-[13px] text-white/50">
//               Showing <span className="font-medium text-white/80">{selected.label}</span>
//             </p>
//           </div>

//           <button
//             type="button"
//             onClick={onCloseMobile}
//             aria-label="Close categories"
//             className="-mr-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-white/75 transition-colors duration-150 hover:bg-white/[0.16] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85"
//           >
//             <X className="h-[18px] w-[18px]" />
//           </button>
//         </div>

//         {/* Category rail */}
//         <div
//           ref={listRef}
//           onKeyDown={onListKeyDown}
//           className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 sm:px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
//           style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
//         >
//           {sections.map((section) => (
//             <section key={section.id} aria-label={section.label} className="pt-2 first:pt-0">
//               <div className="flex items-center gap-3 px-3 pb-1.5 pt-2">
//                 <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45">
//                   {section.label}
//                 </span>
//                 <span aria-hidden="true" className="h-px flex-1 bg-white/[0.08]" />
//               </div>

//               <div className="space-y-1">
//                 {section.items.map((item) => {
//                   const active = isSelected(item.selection);
//                   const empty = item.count === 0;

//                   return (
//                     <button
//                       key={`${item.selection.type}_${item.selection.value}`}
//                       type="button"
//                       onClick={() => handleSelect(item.selection)}
//                       aria-current={active ? 'true' : undefined}
//                       data-active={active ? 'true' : undefined}
//                       style={active ? { background: ACCENT } : undefined}
//                       className={`group relative flex min-h-[50px] w-full items-center gap-3.5 rounded-full px-4 py-1.5 text-left outline-none transition-[background-color,color,box-shadow] duration-150 [-webkit-tap-highlight-color:transparent] ${active
//                           ? 'text-white shadow-[0_6px_18px_-8px_rgba(29,99,237,0.7)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white'
//                           : 'text-white/85 hover:bg-white/[0.09] hover:text-white focus-visible:bg-white/[0.14] focus-visible:text-white focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/85'
//                         }`}
//                     >
//                       <span
//                         className={`transition-colors duration-150 ${active ? 'text-white' : 'text-white/60 group-hover:text-white group-focus-visible:text-white'
//                           }`}
//                       >
//                         {item.icon}
//                       </span>

//                       <span className="min-w-0 flex-1">
//                         <span className="block truncate text-[15.5px] font-medium tracking-[-0.01em]">
//                           {item.selection.label}
//                         </span>
//                         {item.hint && (
//                           <span
//                             className={`mt-0.5 block truncate text-[12px] ${active ? 'text-white/75' : 'text-white/40'
//                               }`}
//                           >
//                             {item.hint}
//                           </span>
//                         )}
//                       </span>

//                       <span
//                         className={`min-w-[34px] shrink-0 rounded-full px-2 py-0.5 text-center text-[12px] font-semibold tabular-nums ${active
//                             ? 'bg-black/20 text-white'
//                             : empty
//                               ? 'text-white/30'
//                               : 'bg-white/[0.07] text-white/65 group-hover:text-white group-focus-visible:text-white'
//                           }`}
//                       >
//                         {empty ? '0' : item.count.toLocaleString()}
//                       </span>
//                     </button>
//                   );
//                 })}
//               </div>
//             </section>
//           ))}
//         </div>

//         {/* Remote hints, PC / TV only */}
//         <div className="hidden shrink-0 items-center justify-between gap-2 border-t border-white/[0.08] px-6 py-3 text-[12px] text-white/55 sm:flex">
//           <span className="flex items-center gap-1.5">
//             <kbd className="rounded-md bg-white/[0.10] px-1.5 py-0.5 font-sans text-[11px] font-medium text-white/85">
//               ▲▼
//             </kbd>
//             Browse
//           </span>
//           <span className="flex items-center gap-1.5">
//             <kbd className="rounded-md bg-white/[0.10] px-1.5 py-0.5 font-sans text-[11px] font-medium text-white/85">
//               OK
//             </kbd>
//             Select
//           </span>
//           <span className="flex items-center gap-1.5">
//             <kbd className="rounded-md bg-white/[0.10] px-1.5 py-0.5 font-sans text-[11px] font-medium text-white/85">
//               Back
//             </kbd>
//             Close
//           </span>
//         </div>
//       </aside>
//     </div>
//   );
// };