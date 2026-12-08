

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
