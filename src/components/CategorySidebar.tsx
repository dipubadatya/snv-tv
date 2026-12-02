
import React, { useEffect, useRef, useState } from 'react';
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
}

/* ------------------------------------------------------------------ */
/* Tokens                                                              */
/* ------------------------------------------------------------------ */

/** Must match the transition duration below so exit unmounts after the slide. */
const EXIT_MS = 300;
/** iOS sheet curve — quick start, long soft landing. */
const SHEET_EASE = 'motion-safe:ease-[cubic-bezier(0.32,0.72,0,1)]';

const SECTION_LABEL =
  'mb-1.5 block px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/35';

const ITEM_BASE =
  'group flex min-h-[40px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40';
const ITEM_ON = 'bg-white text-[#080A0F]';
const ITEM_OFF = 'text-white/70 hover:bg-white/[0.06] hover:text-white';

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
  // The drawer stays mounted while closing so it can animate out, then unmounts.
  const [rendered, setRendered] = useState(mobileOpen);
  const [entered, setEntered] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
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

  // Flush styles once so the browser has a start state to transition from.
  useEffect(() => {
    if (!rendered || !mobileOpen || entered) return undefined;
    const el = panelRef.current;
    if (el) void el.offsetWidth;
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [rendered, mobileOpen, entered]);

  // Scroll lock + focus hand-off while the drawer is on screen.
  useEffect(() => {
    if (!rendered) return undefined;
    const previous = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [rendered]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  if (!rendered) return null;

  const isSelected = (sel: CategorySelection) =>
    selected.type === sel.type && selected.value === sel.value;

  const myTvItems: SidebarItem[] = [
    {
      selection: { type: 'all', value: 'all', label: 'All Channels' },
      icon: <LayoutGrid className="w-4 h-4" />,
      count: totalChannels,
    },
    {
      selection: { type: 'favorites', value: 'favorites', label: 'Favorites' },
      icon: <Star className="w-4 h-4" />,
      count: favoritesCount,
    },
    {
      selection: { type: 'recent', value: 'recent', label: 'Recent' },
      icon: <Clock className="w-4 h-4" />,
      count: recentCount,
    },
  ];

  const featuredItems: SidebarItem[] = [
    {
      selection: { type: 'language', value: 'Hindi', label: 'Hindi' },
      icon: <Globe className="w-4 h-4" />,
      count: byLanguage['Hindi'] || 0,
    },
    {
      selection: { type: 'language', value: 'Odia', label: 'Odia' },
      icon: <Globe className="w-4 h-4" />,
      count: byLanguage['Odia'] || 0,
    },
    {
      selection: { type: 'genre', value: 'Kids', label: 'Kids' },
      icon: <Baby className="w-4 h-4" />,
      count: byGenre['Kids'] || 0,
    },
    {
      selection: { type: 'genre', value: 'Devotional', label: 'Devotional' },
      icon: <Flame className="w-4 h-4" />,
      count: byGenre['Devotional'] || 0,
    },
  ];

  const genreItems: SidebarItem[] = (
    [
      {
        selection: { type: 'genre', value: 'Movies', label: 'Movies' },
        icon: <Film className="w-4 h-4" />,
        count: byGenre['Movies'] || 0,
      },
      {
        selection: { type: 'genre', value: 'Entertainment', label: 'Entertainment' },
        icon: <Tv className="w-4 h-4" />,
        count: byGenre['Entertainment'] || 0,
      },
      {
        selection: { type: 'genre', value: 'Sports', label: 'Sports' },
        icon: <Trophy className="w-4 h-4" />,
        count: byGenre['Sports'] || 0,
      },
      {
        selection: { type: 'genre', value: 'News', label: 'News' },
        icon: <Newspaper className="w-4 h-4" />,
        count: byGenre['News'] || 0,
      },
      {
        selection: { type: 'genre', value: 'Music', label: 'Music' },
        icon: <Music2 className="w-4 h-4" />,
        count: byGenre['Music'] || 0,
      },
      {
        selection: { type: 'genre', value: 'Infotainment', label: 'Infotainment' },
        icon: <Compass className="w-4 h-4" />,
        count: byGenre['Infotainment'] || 0,
      },
      {
        selection: { type: 'genre', value: 'Business', label: 'Business' },
        icon: <Briefcase className="w-4 h-4" />,
        count: byGenre['Business'] || 0,
      },
      {
        selection: { type: 'genre', value: 'Educational', label: 'Educational' },
        icon: <GraduationCap className="w-4 h-4" />,
        count: byGenre['Educational'] || 0,
      },
    ] as SidebarItem[]
  ).filter((item) => item.count > 0);

  const regionalOrder = ['Hindi', 'Odia', 'English'];

  const regionalItems: SidebarItem[] = regionalOrder
    .filter((lang) => (byLanguage[lang] || 0) > 0)
    .map((lang) => ({
      selection: { type: 'language' as const, value: lang, label: lang },
      icon: <Globe className="w-4 h-4" />,
      count: byLanguage[lang] || 0,
    }));

  const handleSelect = (sel: CategorySelection) => {
    onSelect(sel);
    onCloseMobile();
  };

  const renderSection = (title: string, items: SidebarItem[]) => {
    if (items.length === 0) return null;
    return (
      <section className="mb-6 last:mb-0">
        <h3 className={SECTION_LABEL}>{title}</h3>
        <div className="space-y-0.5">
          {items.map((item) => {
            const active = isSelected(item.selection);
            return (
              <button
                key={`${item.selection.type}_${item.selection.value}`}
                type="button"
                onClick={() => handleSelect(item.selection)}
                aria-pressed={active}
                className={`${ITEM_BASE} ${active ? ITEM_ON : ITEM_OFF}`}
              >
                <span
                  className={`shrink-0 transition-colors duration-150 ${
                    active ? 'text-[#080A0F]' : 'text-white/50 group-hover:text-white/85'
                  }`}
                >
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1 truncate">{item.selection.label}</span>
                <span
                  className={`shrink-0 text-[11px] tabular-nums ${
                    active ? 'text-[#080A0F]/50' : 'text-white/40'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end overflow-hidden">
      {/* Scrim */}
      <div
        aria-hidden="true"
        onClick={onCloseMobile}
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm motion-safe:transition-opacity motion-safe:duration-300 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Panel */}
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-sidebar-title"
        tabIndex={-1}
        className={`relative z-10 flex h-full w-80 max-w-[88vw] flex-col border-l border-white/10 bg-[#0B0F18]/95 pb-[env(safe-area-inset-bottom)] shadow-[-24px_0_48px_-16px_rgba(0,0,0,0.6)] backdrop-blur-2xl outline-none motion-safe:transition-transform motion-safe:duration-300 ${SHEET_EASE} ${
          entered ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-white/[0.08] px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <h2
              id="category-sidebar-title"
              className="text-[15px] font-semibold tracking-tight text-white"
            >
              Categories &amp; Inputs
            </h2>
            <p className="mt-0.5 text-[11px] text-white/45">
              Browse by language, genre or collection
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close categories"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.06] text-white/70 transition-colors duration-150 hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sections */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-4 [scrollbar-width:thin] [scrollbar-color:rgba(255,255,255,0.18)_transparent]">
          {renderSection('Library', myTvItems)}
          {renderSection('Quick picks', featuredItems)}
          {renderSection('Genres', genreItems)}
          {renderSection('Languages', regionalItems)}
        </div>
      </aside>
    </div>
  );
};
