
import React, { useEffect, useMemo, useRef, useState } from 'react';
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
}

const EXIT_MS = 320;
const SHEET_EASE = 'motion-safe:ease-[cubic-bezier(0.22,1,0.36,1)]';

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
  const exitTimer = useRef<number | null>(null);

  // Smooth mount/unmount lifecycle for glass sheet transition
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

  // Trigger enter animation on next frame
  useEffect(() => {
    if (!rendered || !mobileOpen || entered) return undefined;
    const el = panelRef.current;
    if (el) void el.offsetWidth;
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [rendered, mobileOpen, entered]);

  // Body scroll lock & focus management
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

  // Escape key to dismiss
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const sections = useMemo(() => {
    const library: SidebarItem[] = [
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
        selection: { type: 'recent', value: 'recent', label: 'Recently Watched' },
        icon: <Clock className="w-4 h-4" />,
        count: recentCount,
      },
    ];

    const languages: SidebarItem[] = ['Hindi', 'Odia', 'Telugu', 'English']
      .filter((lang) => (byLanguage[lang] || 0) > 0)
      .map((lang) => ({
        selection: { type: 'language' as const, value: lang, label: lang },
        icon: <Globe className="w-4 h-4" />,
        count: byLanguage[lang] || 0,
      }));

    const genres: SidebarItem[] = (
      [
        {
          selection: { type: 'genre', value: 'Entertainment', label: 'Entertainment' },
          icon: <Tv className="w-4 h-4" />,
          count: byGenre['Entertainment'] || 0,
        },
        {
          selection: { type: 'genre', value: 'Movies', label: 'Movies' },
          icon: <Film className="w-4 h-4" />,
          count: byGenre['Movies'] || 0,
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
          selection: { type: 'genre', value: 'Kids', label: 'Kids' },
          icon: <Baby className="w-4 h-4" />,
          count: byGenre['Kids'] || 0,
        },
        {
          selection: { type: 'genre', value: 'Music', label: 'Music' },
          icon: <Music2 className="w-4 h-4" />,
          count: byGenre['Music'] || 0,
        },
        {
          selection: { type: 'genre', value: 'Devotional', label: 'Devotional' },
          icon: <Flame className="w-4 h-4" />,
          count: byGenre['Devotional'] || 0,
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

    return [
      { id: 'library', title: 'Library', items: library },
      { id: 'languages', title: 'Languages', items: languages },
      { id: 'genres', title: 'Genres', items: genres },
    ].filter((sec) => sec.items.length > 0);
  }, [totalChannels, favoritesCount, recentCount, byLanguage, byGenre]);

  if (!rendered) return null;

  const isSelected = (sel: CategorySelection) =>
    selected.type === sel.type && selected.value === sel.value;

  const handleSelect = (sel: CategorySelection) => {
    onSelect(sel);
    onCloseMobile();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end overflow-hidden p-0 sm:p-3.5">
      {/* Ambient Backdrop Scrim */}
      <div
        aria-hidden="true"
        onClick={onCloseMobile}
        className={`fixed inset-0 bg-[#05070C]/65 backdrop-blur-md motion-safe:transition-opacity motion-safe:duration-300 ${
          entered ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Floating visionOS Glass Sheet */}
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-sidebar-title"
        tabIndex={-1}
        className={`relative z-10 flex h-full w-full max-w-[330px] flex-col sm:rounded-3xl bg-[#0D111A]/85 border-l sm:border border-white/[0.14] pb-[env(safe-area-inset-bottom)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),-24px_0_64px_-12px_rgba(0,0,0,0.8)] backdrop-blur-3xl outline-none motion-safe:transition-all motion-safe:duration-300 ${SHEET_EASE} ${
          entered
            ? 'translate-x-0 opacity-100 scale-100'
            : 'translate-x-full sm:translate-x-8 opacity-0 sm:scale-[0.98]'
        }`}
      >
        {/* Minimalist Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <div className="min-w-0">
            <h2
              id="category-sidebar-title"
              className="text-[15px] font-semibold tracking-[-0.015em] text-white/95"
            >
              Categories
            </h2>
            <p className="mt-0.5 text-[11px] font-normal text-white/45">
              Filter by collection, language or genre
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close categories"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/[0.07] border border-white/[0.1] text-white/70 transition-all duration-150 hover:bg-white/[0.14] hover:text-white active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Scrollable Category Groups */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-3.5 py-4 space-y-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {sections.map((section) => (
            <section key={section.id}>
              <h3 className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-white/35">
                {section.title}
              </h3>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const active = isSelected(item.selection);
                  return (
                    <button
                      key={`${item.selection.type}_${item.selection.value}`}
                      type="button"
                      onClick={() => handleSelect(item.selection)}
                      aria-pressed={active}
                      className={`group flex h-10 w-full cursor-pointer items-center gap-3 rounded-2xl px-3 text-left text-[13px] tracking-[-0.01em] transition-all duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
                        active
                          ? 'bg-white text-[#090C12] font-semibold shadow-[0_4px_16px_rgba(255,255,255,0.2)]'
                          : 'text-white/75 font-medium hover:bg-white/[0.07] hover:text-white'
                      }`}
                    >
                      <span
                        className={`shrink-0 transition-colors duration-150 ${
                          active ? 'text-[#090C12]' : 'text-white/45 group-hover:text-white/85'
                        }`}
                      >
                        {item.icon}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.selection.label}</span>
                      <span
                        className={`shrink-0 text-[11px] font-medium tabular-nums transition-colors ${
                          active ? 'text-[#090C12]/60' : 'text-white/35 group-hover:text-white/55'
                        }`}
                      >
                        {item.count.toLocaleString()}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 text-[#090C12] shrink-0 -ml-1" />}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </aside>
    </div>
  );
};