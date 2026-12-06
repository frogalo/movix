"use client";

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { ImageWithLoader } from '@/components/common/ImageWithLoader';
import { MovieModal } from '@/components/movie/MovieModal';
import { TvShowModal } from '@/components/tv/TvShowModal';
import { GameModal } from '@/components/game/GameModal';
import { ActorModal } from '@/components/person/ActorModal';
import { UserAvatar } from '@/components/common/UserAvatar';
import { NotificationCenter } from '@/components/notifications/NotificationCenter';
import { Chip, Icon, IconButton, controlClasses } from '@/components/ui';

export function SearchOverlay() {
  const { data: session } = useSession();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  // Modal states
  const [selectedMovie, setSelectedMovie] = useState<any | null>(null);
  const [isMovieModalOpen, setIsMovieModalOpen] = useState(false);
  const [selectedTvShowId, setSelectedTvShowId] = useState<number | string | null>(null);
  const [isTvModalOpen, setIsTvModalOpen] = useState(false);
  const [selectedGameId, setSelectedGameId] = useState<number | null>(null);
  const [isGameModalOpen, setIsGameModalOpen] = useState(false);
  const [selectedActorId, setSelectedActorId] = useState<number | null>(null);
  const [isActorModalOpen, setIsActorModalOpen] = useState(false);
  const [userLibrary, setUserLibrary] = useState<{ watchlists: any[]; ratings: any[] }>({ watchlists: [], ratings: [] });

  const fetchLibrary = () => {
    fetch('/api/user/library')
      .then(res => res.json())
      .then(data => setUserLibrary(data || { watchlists: [], ratings: [] }))
      .catch(console.error);
  };

  useEffect(() => {
    fetchLibrary();
  }, []);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(handler);
  }, [query]);

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 3) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}`)
      .then(res => res.json())
      .then(data => {
        const validResults = data.results?.filter((r: any) => 
          (r.media_type === 'person' && (r.profile_path || r.name)) || 
          r.poster_path || 
          r.backdrop_path
        ) || [];
        setResults(validResults.slice(0, 8));
      })
      .catch(console.error)
      .finally(() => setIsSearching(false));
  }, [debouncedQuery]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus mobile input when overlay opens
  useEffect(() => {
    if (mobileOpen && mobileInputRef.current) {
      setTimeout(() => mobileInputRef.current?.focus(), 100);
    }
  }, [mobileOpen]);

  useEffect(() => {
    const handleOpenSearch = () => setMobileOpen(true);
    window.addEventListener('open-mobile-search', handleOpenSearch);
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowDropdown(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    
    return () => {
      window.removeEventListener('open-mobile-search', handleOpenSearch);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Lock body scroll when mobile overlay is open
  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const handleSelect = (item: any) => {
    setShowDropdown(false);
    setMobileOpen(false);
    setQuery('');

    if (item.media_type === 'person') {
      setSelectedActorId(item.id);
      setIsActorModalOpen(true);
      return;
    }

    if (item.media_type === 'game') {
      setSelectedGameId(item.id);
      setIsGameModalOpen(true);
      return;
    }

    const isTv = item.media_type === 'tv' || (!item.title && !!item.name);
    if (isTv) {
      setSelectedTvShowId(item.id);
      setIsTvModalOpen(true);
    } else {
      const formattedMovie = {
        ...item,
        title: item.title || item.name,
        release_date: item.release_date || item.first_air_date,
      };
      setSelectedMovie(formattedMovie);
      setIsMovieModalOpen(true);
    }
  };

  const handleLibraryUpdate = () => {
    fetchLibrary();
    router.refresh();
    window.dispatchEvent(new Event('library-updated'));
  };

  const getPosterUrl = (result: any) => {
    const path = result.poster_path || result.profile_path || result.backdrop_path;
    if (!path) return null;
    if (path.startsWith('http')) return path;
    return `https://image.tmdb.org/t/p/w92${path}`;
  };

  const getMedia = (result: any): { label: string; tone: 'movie' | 'tv' | 'game' | 'neutral'; icon: string } => {
    if (result.media_type === 'game') return { label: 'Game', tone: 'game', icon: 'sports_esports' };
    if (result.media_type === 'tv') return { label: 'Series', tone: 'tv', icon: 'live_tv' };
    if (result.media_type === 'person') return { label: result.known_for_department || 'Person', tone: 'neutral', icon: 'person' };
    return { label: 'Movie', tone: 'movie', icon: 'movie' };
  };

  // Keyboard navigation through results (↑ ↓ Enter)
  const [activeIndex, setActiveIndex] = useState(0);
  useEffect(() => setActiveIndex(0), [results]);
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp' && results.length) {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && results.length > 0) {
      handleSelect(results[activeIndex] ?? results[0]);
    }
  };

  const resultsList = (variant: 'desktop' | 'mobile') => {
    const listId = `search-results-${variant}`;
    if (query.length > 0 && query.length < 3) {
      return <p className="px-4 py-6 text-center text-sm text-zinc-400">Keep typing — at least 3 characters.</p>;
    }
    if (results.length === 0 && isSearching) {
      return (
        <div className="space-y-1 p-2" role="status" aria-label="Searching">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 px-2 py-2">
              <div className="h-[60px] w-10 shrink-0 animate-pulse rounded-lg bg-white/[0.06]" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-white/[0.06]" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-white/[0.06]" />
              </div>
            </div>
          ))}
        </div>
      );
    }
    if (results.length === 0 && query.length >= 3) {
      return (
        <p className="px-4 py-6 text-center text-sm text-zinc-400">
          Nothing found for &ldquo;{query}&rdquo;. Try a different spelling.
        </p>
      );
    }
    return (
      <ul id={listId} role="listbox" aria-label="Search results" className="p-1.5">
        {results.map((result, index) => {
          const media = getMedia(result);
          const poster = getPosterUrl(result);
          const year = (result.release_date || result.first_air_date || '').split('-')[0];
          const active = index === activeIndex;
          return (
            <li
              key={`${result.media_type || 'item'}-${result.id}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={active}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelect(result)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 transition-colors touch-manipulation ${
                active ? 'bg-white/[0.07]' : 'hover:bg-white/[0.05]'
              }`}
            >
              <div
                className={`h-[60px] w-10 shrink-0 overflow-hidden bg-surface-container-highest ${
                  result.media_type === 'person' ? 'rounded-full h-10!' : 'rounded-lg'
                }`}
              >
                {poster ? (
                  <ImageWithLoader src={poster} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-zinc-400">
                    <Icon name={media.icon} size={18} />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-white">{result.title || result.name}</p>
                <div className="mt-1 flex items-center gap-2">
                  <Chip tone={media.tone}>{media.label}</Chip>
                  {year ? <span className="text-xs tabular-nums text-zinc-400">{year}</span> : null}
                </div>
              </div>
              {active ? <Icon name="keyboard_return" size={16} className="hidden text-zinc-400 md:block" /> : null}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <>
      {/* Mobile: Fullscreen search overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden fixed inset-0 z-[80] flex flex-col overscroll-none bg-surface-container-lowest safe-top"
          >
            <div className="flex items-center gap-2 border-b border-white/[0.07] px-3 py-3">
              <IconButton
                icon="arrow_back"
                label="Close search"
                variant="ghost"
                onClick={() => {
                  setMobileOpen(false);
                  setQuery('');
                }}
              />
              <div className="relative flex-1">
                <Icon name="search" size={20} className="pointer-events-none absolute z-10 left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  ref={mobileInputRef}
                  type="search"
                  aria-label="Search movies, series and people"
                  aria-controls="search-results-mobile"
                  aria-activedescendant={results.length ? `search-results-mobile-${activeIndex}` : undefined}
                  className={`${controlClasses} h-11 pl-11 pr-10`}
                  placeholder="Movies, series, people"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  autoCapitalize="off"
                  autoCorrect="off"
                  enterKeyHint="search"
                />
                {isSearching ? (
                  <span aria-hidden className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-white/20 border-t-tertiary-container" />
                ) : null}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-none pb-[env(safe-area-inset-bottom,0px)]">
              {resultsList('mobile')}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop: search field + account tools, top right */}
      <div ref={containerRef} className="absolute right-8 top-6 z-50 hidden items-start gap-2 md:flex">
        <div className="relative w-[340px]">
          <Icon name="search" size={20} className="pointer-events-none absolute z-10 left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-label="Search movies, series and people"
            aria-controls="search-results-desktop"
            aria-expanded={showDropdown && query.length > 0}
            aria-activedescendant={showDropdown && results.length ? `search-results-desktop-${activeIndex}` : undefined}
            className={`${controlClasses} h-11 rounded-full! border-white/[0.08]! bg-surface-container-low/85! pl-11 pr-10 backdrop-blur-xl`}
            placeholder="Search movies, series, people…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            onKeyDown={handleInputKeyDown}
          />
          {isSearching ? (
            <span aria-hidden className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-white/20 border-t-tertiary-container" />
          ) : null}

          <AnimatePresence>
            {showDropdown && query.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 top-full mt-2 max-h-[70vh] w-[400px] overflow-y-auto rounded-2xl border border-white/[0.08] bg-surface-container-high shadow-[0_24px_60px_-16px_rgba(0,0,0,0.8)]"
              >
                {resultsList('desktop')}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex h-11 items-center gap-1.5 rounded-full border border-white/[0.08] bg-surface-container-low/85 pl-1.5 pr-1 backdrop-blur-xl">
          {session?.user && <NotificationCenter />}
          <Link
            href={session?.user ? '/profile' : '/login'}
            aria-label={session?.user ? 'Your profile' : 'Sign in'}
            className="flex shrink-0 items-center justify-center rounded-full"
          >
            {session?.user ? (
              <UserAvatar
                image={session.user.image}
                name={session.user.name}
                email={session.user.email}
                sizeClassName="w-9 h-9"
                textClassName="text-xs"
              />
            ) : (
              <span className="flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-zinc-200 hover:bg-white/[0.06]">
                <Icon name="login" size={18} />
                Sign in
              </span>
            )}
          </Link>
        </div>
      </div>

      <MovieModal 
        movie={selectedMovie} 
        isOpen={isMovieModalOpen} 
        onClose={() => setIsMovieModalOpen(false)} 
        userLibrary={userLibrary}
        onLibraryUpdate={handleLibraryUpdate}
      />
      <TvShowModal 
        showId={selectedTvShowId} 
        isOpen={isTvModalOpen} 
        onClose={() => setIsTvModalOpen(false)} 
        onLibraryUpdate={handleLibraryUpdate}
      />
      <GameModal
        gameId={selectedGameId}
        isOpen={isGameModalOpen}
        onClose={() => setIsGameModalOpen(false)}
        onLibraryUpdate={handleLibraryUpdate}
        onSelectMovieId={(id) => {
          setSelectedMovie({ id });
          setIsMovieModalOpen(true);
        }}
        onSelectTvShowId={(id) => {
          setSelectedTvShowId(id);
          setIsTvModalOpen(true);
        }}
      />
      <ActorModal
        personId={selectedActorId}
        isOpen={isActorModalOpen}
        onClose={() => {
          setIsActorModalOpen(false);
          setSelectedActorId(null);
        }}
        onSelectMovie={(movie) => {
          setIsActorModalOpen(false);
          setSelectedMovie(movie);
          setIsMovieModalOpen(true);
        }}
        onSelectTvShow={(showId) => {
          setIsActorModalOpen(false);
          setSelectedTvShowId(showId);
          setIsTvModalOpen(true);
        }}
      />
    </>
  );
}

