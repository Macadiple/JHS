import type { RefObject } from 'react';
import { ArrowRight, Camera, Search, X } from 'lucide-react';
import { QUICK_SEARCH_CHIPS, type CategoryName } from '../data/catalog';
import type { Language, Translations } from '../data/translations';
import { buildSendPhotoWhatsAppUrl, type CategoryWithCount } from '../utils/catalogLogic';

interface SearchFilterBarProps {
  t: Translations;
  language: Language;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onImmediateSearch?: (query: string) => void;
  onQuickSearchChip?: (query: string) => void;
  onHeroSearchSubmit?: (query: string) => void;
  selectedCategory: CategoryName | 'All';
  onCategoryChange: (category: CategoryName | 'All') => void;
  categories: CategoryWithCount[];
  onShowResults: () => void;
  wrapperRef?: RefObject<HTMLDivElement | null>;
}

export function SearchFilterBar({
  t,
  language,
  searchQuery,
  onSearchChange,
  onImmediateSearch,
  onQuickSearchChip,
  onHeroSearchSubmit,
  selectedCategory,
  onCategoryChange,
  categories,
  onShowResults,
  wrapperRef,
}: SearchFilterBarProps) {
  const hasActiveFilter = searchQuery.trim().length > 0 || selectedCategory !== 'All';

  const applyImmediateSearch = (query: string) => {
    if (onImmediateSearch) {
      onImmediateSearch(query);
    } else {
      onSearchChange(query);
    }
  };

  const handleChipClick = (query: string) => {
    if (onQuickSearchChip) {
      onQuickSearchChip(query);
    } else {
      onCategoryChange('All');
      applyImmediateSearch(query);
    }
    onShowResults();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onHeroSearchSubmit) {
      onHeroSearchSubmit(searchQuery);
    } else {
      applyImmediateSearch(searchQuery);
    }
    onShowResults();
  };

  return (
    <div
      ref={wrapperRef}
      data-testid="find-hardware-bar"
      aria-label="Find hardware search and filter"
      className="no-print mt-5 sm:mt-6"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white text-[#161917] border border-white/20 rounded-xl shadow-xl shadow-black/15 p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-3.5 items-end">
          {/* Section Label */}
          <div className="lg:col-span-2 flex items-center gap-2.5 lg:pb-1.5">
            <span className="w-9 h-9 rounded-md bg-[#F7F4EC] border border-[#DDD7C8] flex items-center justify-center text-[#1B4332] shrink-0">
              <Search className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="font-slab font-bold text-lg sm:text-xl tracking-tight text-[#161917] leading-tight">
              {t.search.title}
            </div>
          </div>

          {/* Live Search Input */}
          <div className="lg:col-span-4">
            <label
              htmlFor="find-hardware-search"
              className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/70 mb-1.5"
            >
              {t.search.searchLabel}
            </label>
            <div className="relative">
              <input
                id="find-hardware-search"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={t.search.searchPlaceholder}
                className="w-full min-h-[44px] h-11 bg-[#F7F4EC]/75 border border-[#DDD7C8] rounded-md pl-3.5 pr-10 text-sm text-[#161917] placeholder:text-[#161917]/50 focus:outline-none focus:border-[#1B4332] focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => applyImmediateSearch('')}
                  aria-label="Clear search query"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center text-[#161917]/60 hover:text-[#161917] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Category Dropdown */}
          <div className="lg:col-span-4">
            <label
              htmlFor="find-hardware-category"
              className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/70 mb-1.5"
            >
              {t.search.categoryLabel}
            </label>
            <select
              id="find-hardware-category"
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value as CategoryName | 'All')}
              className="w-full min-h-[44px] h-11 bg-[#F7F4EC]/75 border border-[#DDD7C8] rounded-md px-3 text-sm font-medium text-[#161917] focus:outline-none focus:border-[#1B4332] focus:bg-white transition-colors cursor-pointer"
            >
              <option value="All">{t.search.allCategories}</option>
              {categories.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {t.categories.names[cat.name]}
                </option>
              ))}
            </select>
          </div>

          {/* Single Primary CTA */}
          <div className="lg:col-span-2">
            <button
              type="submit"
              data-testid="hero-browse-cta"
              className="w-full min-h-[44px] h-11 bg-[#C1292E] hover:bg-[#9E1E22] text-white font-semibold text-sm px-4 rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <span>
                {hasActiveFilter ? t.search.viewResultsCta : t.search.browseCta}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Quick-Search Chips */}
        <div className="mt-3.5 pt-3 border-t border-[#DDD7C8]/80 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/65 mr-1">
            {t.search.quickSearchLabel}
          </span>
          {QUICK_SEARCH_CHIPS.map((chip) => {
            const isActive =
              searchQuery.trim().toLowerCase() === chip.query.toLowerCase();
            return (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleChipClick(chip.query)}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332]'
                    : 'bg-[#F7F4EC] text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:text-[#1B4332]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* Quiet "Send a photo" WhatsApp link directly below the search bar */}
        <div className="mt-2 pt-2 border-t border-[#DDD7C8]/60 flex items-center justify-start">
          <a
            href={buildSendPhotoWhatsAppUrl(language, searchQuery)}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="search-send-photo-link"
            className="min-h-[44px] inline-flex items-center gap-2 text-xs sm:text-[13px] font-medium text-[#1B4332] hover:text-[#122D21] hover:underline underline-offset-4 transition-colors py-1"
          >
            <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.catalog.sendPhotoCta}</span>
          </a>
        </div>
      </form>
    </div>
  );
}

interface CompactStickySearchBarProps {
  t: Translations;
  visible: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onImmediateSearch?: (query: string) => void;
  onSubmitSearch: (query: string) => void;
  selectedCategory: CategoryName | 'All';
  onCategoryChange: (category: CategoryName | 'All') => void;
  categories: CategoryWithCount[];
  onShowResults: () => void;
}

export function CompactStickySearchBar({
  t,
  visible,
  searchQuery,
  onSearchChange,
  onImmediateSearch,
  onSubmitSearch,
  selectedCategory,
  onCategoryChange,
  categories,
  onShowResults,
}: CompactStickySearchBarProps) {
  const hasActiveFilter = searchQuery.trim().length > 0 || selectedCategory !== 'All';
  const ctaLabel = hasActiveFilter ? t.search.viewResultsCta : t.search.browseCta;

  const applyImmediateSearch = (query: string) => {
    if (onImmediateSearch) {
      onImmediateSearch(query);
    } else {
      onSearchChange(query);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitSearch(searchQuery);
    onShowResults();
  };

  return (
    <div
      data-testid="sticky-find-hardware-bar"
      data-visible={visible ? 'true' : 'false'}
      aria-hidden={!visible}
      className={`no-print fixed top-16 inset-x-0 z-[25] bg-white/95 backdrop-blur-sm border-b border-[#DDD7C8] shadow-[0_6px_18px_rgba(22,25,23,0.08)] transition-all duration-200 ease-out motion-reduce:transition-none ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 -translate-y-2 pointer-events-none'
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2">
        <form
          onSubmit={handleSubmit}
          aria-label={t.search.title}
          className="flex items-center gap-2 sm:gap-2.5"
        >
          {/* Compact Search Input */}
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1B4332]/75"
              aria-hidden="true"
            />
            <input
              id="sticky-hardware-search"
              data-testid="sticky-hardware-search-input"
              type="text"
              tabIndex={visible ? 0 : -1}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label={t.search.searchLabel}
              placeholder={t.search.searchPlaceholder}
              className="w-full h-10 bg-[#F7F4EC]/80 border border-[#DDD7C8] rounded-md pl-9 pr-8 text-xs sm:text-sm text-[#161917] placeholder:text-[#161917]/50 focus:outline-none focus:border-[#1B4332] focus:bg-white transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                tabIndex={visible ? 0 : -1}
                onClick={() => applyImmediateSearch('')}
                aria-label="Clear search query"
                className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 inline-flex items-center justify-center text-[#161917]/60 hover:text-[#161917] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Compact Category Dropdown */}
          <select
            id="sticky-hardware-category"
            data-testid="sticky-hardware-category-select"
            tabIndex={visible ? 0 : -1}
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value as CategoryName | 'All')}
            aria-label={t.search.categoryLabel}
            className="w-[116px] sm:w-[205px] md:w-[245px] shrink-0 h-10 bg-[#F7F4EC]/80 border border-[#DDD7C8] rounded-md px-2 sm:px-3 text-xs sm:text-sm font-medium text-[#161917] focus:outline-none focus:border-[#1B4332] focus:bg-white transition-colors cursor-pointer truncate"
          >
            <option value="All">{t.search.allCategories}</option>
            {categories.map((cat) => (
              <option key={cat.name} value={cat.name}>
                {t.categories.names[cat.name]}
              </option>
            ))}
          </select>

          {/* Compact Red Search / Browse Button */}
          <button
            type="submit"
            tabIndex={visible ? 0 : -1}
            data-testid="sticky-browse-cta"
            aria-label={ctaLabel}
            className="h-10 w-10 sm:w-auto sm:px-4 bg-[#C1292E] hover:bg-[#9E1E22] text-white font-semibold text-xs sm:text-sm rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="hidden sm:inline">{ctaLabel}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
