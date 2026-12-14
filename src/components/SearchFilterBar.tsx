import { ArrowRight, Search, X } from 'lucide-react';
import { QUICK_SEARCH_CHIPS, type CategoryName } from '../data/catalog';
import type { Translations } from '../data/translations';
import type { CategoryWithCount } from '../utils/catalogLogic';

interface SearchFilterBarProps {
  t: Translations;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  selectedCategory: CategoryName | 'All';
  onCategoryChange: (category: CategoryName | 'All') => void;
  categories: CategoryWithCount[];
  onShowResults: () => void;
}

export function SearchFilterBar({
  t,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  categories,
  onShowResults,
}: SearchFilterBarProps) {
  const hasActiveFilter = searchQuery.trim().length > 0 || selectedCategory !== 'All';
  const handleChipClick = (query: string) => {
    onCategoryChange('All');
    onSearchChange(query);
    onShowResults();
  };

  return (
    <section
      aria-label="Find hardware search and filter"
      className="no-print relative z-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12"
    >
      <div className="bg-white border border-[#DDD7C8] rounded-xl shadow-lg shadow-[#161917]/8 p-5 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          {/* Section Label */}
          <div className="lg:col-span-2 flex items-center gap-2.5 lg:pb-2">
            <span className="w-9 h-9 rounded-md bg-[#F7F4EC] border border-[#DDD7C8] flex items-center justify-center text-[#1B4332] shrink-0">
              <Search className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="font-slab font-bold text-base tracking-tight text-[#161917] leading-tight">
              {t.search.title}
            </div>
          </div>

          {/* Live Search Input */}
          <div className="lg:col-span-4">
            <label
              htmlFor="find-hardware-search"
              className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/65 mb-1.5"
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
                className="w-full h-11 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md pl-3.5 pr-9 text-sm text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332] focus:bg-white transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search query"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#161917]/50 hover:text-[#161917]"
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
              className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/65 mb-1.5"
            >
              {t.search.categoryLabel}
            </label>
            <select
              id="find-hardware-category"
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value as CategoryName | 'All')}
              className="w-full h-11 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-3 text-sm font-medium text-[#161917] focus:outline-none focus:border-[#1B4332] focus:bg-white transition-colors"
            >
              <option value="All">
                {t.search.allCategories}
              </option>
              {categories.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {t.categories.names[cat.name]}
                </option>
              ))}
            </select>
          </div>

          {/* Match CTA */}
          <div className="lg:col-span-2">
            <button
              type="button"
              onClick={onShowResults}
              className="w-full h-11 bg-[#C1292E] hover:bg-[#9E1E22] text-white font-semibold text-sm px-4 rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <span>
                {hasActiveFilter ? t.search.viewResultsCta : t.search.browseCta}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Quick-Search Chips */}
        <div className="mt-4 pt-4 border-t border-[#DDD7C8]/80 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/55 mr-1">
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
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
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
      </div>
    </section>
  );
}
