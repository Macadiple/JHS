import { useEffect, useMemo, useState } from 'react';
import {
  BellPlus,
  ChevronDown,
  ChevronUp,
  Info,
  LayoutGrid,
  MessageCircle,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Table2,
  X,
} from 'lucide-react';
import {
  STANDARD_UNITS,
  type BrandFilter,
  type CatalogItem,
  type CategoryName,
  type GroupedCatalogProduct,
  type ProductVariant,
  type UnitOption,
} from '../data/catalog';
import { buildShopWhatsAppUrl } from '../data/shopInfo';
import type { Language, Translations } from '../data/translations';
import {
  getOrderedBrands,
  toBengaliDigits,
  type CategoryWithCount,
  type StockAvailabilityFilter,
} from '../utils/catalogLogic';
import { getPreferredVariant } from '../utils/productGrouping';
import type { CatalogSyncStatus } from '../utils/sheetSync';
import { ProductImage } from './ProductImage';
import { StockStatusBadge } from './StockStatusBadge';
import { VariantSelector } from './VariantSelector';

interface CatalogSectionProps {
  t: Translations;
  language: Language;
  allItems: CatalogItem[];
  categories: CategoryWithCount[];
  filteredGroups: GroupedCatalogProduct[];
  selectedCategory: CategoryName | 'All';
  onSelectCategory: (category: CategoryName | 'All') => void;
  selectedBrand: BrandFilter;
  onSelectBrand: (brand: BrandFilter) => void;
  availabilityFilter: StockAvailabilityFilter;
  onSelectAvailability: (filter: StockAvailabilityFilter) => void;
  searchQuery: string;
  onClearFilters: () => void;
  syncStatus: CatalogSyncStatus;
  onRefreshCatalog: () => void;
  onOpenDetails: (group: GroupedCatalogProduct, initialVariantId?: string) => void;
  onAddToQuote: (
    item: CatalogItem,
    qty: number,
    unit: UnitOption,
    sizeSpec?: string,
    variant?: ProductVariant,
  ) => void;
}

const DESKTOP_INITIAL_COUNT = 9;
const MOBILE_INITIAL_COUNT = 6;
const BROWSE_MORE_STEP = 6;

function getInitialCountForViewport(): number {
  if (typeof window === 'undefined') return DESKTOP_INITIAL_COUNT;
  return window.innerWidth >= 1024 ? DESKTOP_INITIAL_COUNT : MOBILE_INITIAL_COUNT;
}

export function CatalogSection({
  t,
  language,
  allItems,
  categories,
  filteredGroups,
  selectedCategory,
  onSelectCategory,
  selectedBrand,
  onSelectBrand,
  availabilityFilter,
  onSelectAvailability,
  searchQuery,
  onClearFilters,
  syncStatus,
  onRefreshCatalog,
  onOpenDetails,
  onAddToQuote,
}: CatalogSectionProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [initialLimit, setInitialLimit] = useState<number>(getInitialCountForViewport);
  const [visibleCount, setVisibleCount] = useState<number>(getInitialCountForViewport);
  const [selectedUnits, setSelectedUnits] = useState<Record<string, UnitOption>>({});
  const [selectedVariantIds, setSelectedVariantIds] = useState<Record<string, string>>({});

  // Keep initial page size responsive when crossing the 1024px breakpoint
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const handleViewportChange = () => {
      const nextInitial = mq.matches ? DESKTOP_INITIAL_COUNT : MOBILE_INITIAL_COUNT;
      setInitialLimit(nextInitial);
      setVisibleCount((prev) => (prev <= DESKTOP_INITIAL_COUNT ? nextInitial : prev));
    };
    mq.addEventListener('change', handleViewportChange);
    return () => mq.removeEventListener('change', handleViewportChange);
  }, []);

  // Reset pagination whenever filters or search query change
  useEffect(() => {
    setVisibleCount(initialLimit);
  }, [selectedCategory, selectedBrand, availabilityFilter, searchQuery, initialLimit]);

  const orderedBrands = useMemo(() => getOrderedBrands(allItems), [allItems]);

  const hasFilters =
    selectedCategory !== 'All' ||
    selectedBrand !== 'All Brands' ||
    availabilityFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const visibleGroups = useMemo(
    () => filteredGroups.slice(0, visibleCount),
    [filteredGroups, visibleCount],
  );

  const totalMatches = filteredGroups.length;
  const shownCount = visibleGroups.length;
  const hasMoreToLoad = shownCount < totalMatches;
  const canShowLess = !hasMoreToLoad && totalMatches > initialLimit;

  const counterLabel =
    language === 'bn'
      ? `${toBengaliDigits(totalMatches)} ${t.catalog.itemsWord} ${t.catalog.ofWord} ${toBengaliDigits(shownCount)}টি ${t.catalog.showingPrefix}`
      : `${t.catalog.showingPrefix} ${shownCount} ${t.catalog.ofWord} ${totalMatches} ${t.catalog.itemsWord}`;

  const getActiveVariant = (group: GroupedCatalogProduct): ProductVariant => {
    const manualId = selectedVariantIds[group.groupId];
    if (manualId) {
      const found = group.variants.find((v) => v.id === manualId);
      if (found) return found;
    }
    return getPreferredVariant(group, {
      searchQuery,
      availability: availabilityFilter,
    });
  };

  const handleSelectVariant = (group: GroupedCatalogProduct, nextVariant: ProductVariant) => {
    setSelectedVariantIds((prev) => ({ ...prev, [group.groupId]: nextVariant.id }));
  };

  const getVariantUnit = (variant: ProductVariant): UnitOption =>
    selectedUnits[variant.id] ?? variant.defaultUnit;

  const handleUnitChange = (variantId: string, unit: UnitOption) => {
    setSelectedUnits((prev) => ({ ...prev, [variantId]: unit }));
  };

  const toCatalogItem = (
    group: GroupedCatalogProduct,
    variant: ProductVariant,
  ): CatalogItem => ({
    id: variant.itemId,
    itemCode: variant.slNo,
    name: variant.name,
    brand: variant.brand,
    category: group.category,
    defaultUnit: variant.defaultUnit,
    stockStatus: variant.stockStatus,
    isOutOfStock: variant.isOutOfStock,
    note: variant.note ?? group.note,
    image: variant.image ?? group.image,
    imageUrl: variant.imageUrl ?? group.imageUrl,
    material: variant.material,
    colour: variant.colour,
    currentStock: variant.currentStock,
  });

  const handleShowLess = () => {
    setVisibleCount(initialLimit);
    const el = document.getElementById('catalog');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const emptySearchWhatsAppHref = buildShopWhatsAppUrl(
    searchQuery.trim()
      ? language === 'bn'
        ? `আসসালামু আলাইকুম, জনতা হার্ডওয়্যার স্টোর। আমি "${searchQuery.trim()}" পণ্যটি খুঁজছি—অনুগ্রহ করে প্রাপ্যতা ও দর জানাবেন।`
        : `Assalamu Alaikum, Janata Hardware Store. I am looking for "${searchQuery.trim()}". Could you please confirm availability and current rate?`
      : t.floating.whatsappGreeting,
  );

  return (
    <section
      id="catalog"
      data-testid="catalog-section"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16"
    >
      {/* Catalogue Header & View Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1B4332]">
              {t.catalog.eyebrow}
            </p>

            {/* Subtle Live Sheet Sync Status + Refresh Button */}
            <div
              data-testid="catalog-sync-indicator"
              data-sync-status={syncStatus}
              className={`inline-flex items-center gap-1.5 rounded-full border pl-2.5 pr-1.5 py-0.5 text-[11px] font-medium ${
                syncStatus === 'live'
                  ? 'bg-[#1B4332]/8 text-[#1B4332] border-[#1B4332]/20'
                  : syncStatus === 'syncing'
                    ? 'bg-[#EFECE2] text-[#161917]/75 border-[#DDD7C8]'
                    : 'bg-[#161917]/6 text-[#161917]/65 border-[#161917]/15'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  syncStatus === 'live'
                    ? 'bg-[#1B4332]'
                    : syncStatus === 'syncing'
                      ? 'bg-[#C1292E] animate-pulse'
                      : 'bg-[#161917]/40'
                }`}
                aria-hidden="true"
              />
              <span>
                {syncStatus === 'live'
                  ? t.catalog.syncLive
                  : syncStatus === 'syncing'
                    ? t.catalog.syncing
                    : t.catalog.syncOffline}
              </span>
              <button
                type="button"
                onClick={onRefreshCatalog}
                disabled={syncStatus === 'syncing'}
                aria-label={t.catalog.refreshStock}
                title={t.catalog.refreshStock}
                className="p-1 rounded-full hover:bg-black/8 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          <h2 className="font-slab font-bold text-2xl sm:text-3xl text-[#161917] mt-1.5 tracking-tight">
            {t.catalog.heading}
          </h2>
        </div>

        <div className="flex flex-wrap items-center lg:justify-end gap-2.5 sm:gap-3 shrink-0">
          {hasFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="min-h-[38px] text-xs font-semibold text-[#C1292E] hover:underline px-2.5 py-1.5 cursor-pointer"
            >
              {t.catalog.clearFilters}
            </button>
          )}

          {/* Stock Availability Filter Toggle */}
          <div
            role="group"
            aria-label="Filter catalogue by stock availability"
            data-testid="stock-availability-filter"
            className="inline-flex items-center bg-[#EFECE2] p-1 rounded-md border border-[#DDD7C8]"
          >
            {(
              [
                { value: 'all' as const, label: t.catalog.availabilityAll },
                { value: 'in-stock' as const, label: t.catalog.availabilityInStock },
                { value: 'out-of-stock' as const, label: t.catalog.availabilityOutOfStock },
              ]
            ).map((option) => {
              const active = availabilityFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  data-availability={option.value}
                  aria-pressed={active}
                  onClick={() => onSelectAvailability(option.value)}
                  className={`inline-flex items-center min-h-[34px] px-2.5 py-1.5 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? option.value === 'out-of-stock'
                        ? 'bg-[#C1292E] text-white'
                        : 'bg-[#1B4332] text-[#F7F4EC]'
                      : 'text-[#161917]/75 hover:text-[#161917]'
                  }`}
                >
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>

          {/* Grid / Table View Toggle */}
          <div
            role="group"
            aria-label="Catalogue view layout"
            className="inline-flex items-center bg-[#EFECE2] p-1 rounded-md border border-[#DDD7C8]"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#161917] text-[#F7F4EC]'
                  : 'text-[#161917]/70 hover:text-[#161917]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.catalog.gridView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-[#161917] text-[#F7F4EC]'
                  : 'text-[#161917]/70 hover:text-[#161917]'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.catalog.tableView}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pricing / Market Rate Note */}
      <div
        data-testid="catalog-rate-note"
        className="mb-6 bg-white border border-[#DDD7C8] border-l-4 border-l-[#1B4332] rounded-lg px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#161917]/85"
      >
        <Info className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" aria-hidden="true" />
        <p>{t.catalog.rateNote}</p>
      </div>

      {/* Integrated Filters: Category Dropdown + Brands We Stock Pills */}
      <div className="mb-7 bg-white border border-[#DDD7C8] rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
            <label
              htmlFor="catalog-category-filter"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#161917]/65 shrink-0"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
              <span>{t.search.categoryLabel}</span>
            </label>

            <div className="relative w-full sm:w-auto sm:min-w-[290px]">
              <select
                id="catalog-category-filter"
                data-testid="catalog-category-select"
                aria-label="Filter stock by category"
                value={selectedCategory}
                onChange={(e) => onSelectCategory(e.target.value as CategoryName | 'All')}
                className={`w-full min-h-[42px] h-10 appearance-none bg-[#F7F4EC]/60 border rounded-md pl-3.5 pr-9 text-xs sm:text-sm font-semibold cursor-pointer transition-colors focus:outline-none focus:border-[#1B4332] ${
                  selectedCategory !== 'All'
                    ? 'border-[#1B4332] text-[#1B4332]'
                    : 'border-[#DDD7C8] text-[#161917] hover:border-[#1B4332]/70'
                }`}
              >
                <option value="All">{t.catalog.allCategoriesOption}</option>
                {categories.map((cat) => (
                  <option key={cat.name} value={cat.name}>
                    {t.categories.names[cat.name]}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-[#161917]/55 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
            </div>
          </div>

          <div
            data-testid="catalog-count-summary"
            className="text-xs font-semibold text-[#161917]/70 tabular-nums shrink-0"
          >
            {counterLabel}
          </div>
        </div>

        {/* Integrated Brands We Stock Pills (dynamically ordered: Guli, Yale, Albion first) */}
        <div className="pt-3.5 border-t border-[#DDD7C8]/80">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
              {t.brands.heading}
            </span>
            {selectedBrand !== 'All Brands' && (
              <div
                data-testid="active-brand-indicator"
                className="inline-flex items-center gap-2 text-xs"
              >
                <span className="text-[#161917]/65">{t.brands.activeFilterPrefix}</span>
                <strong className="font-slab font-bold text-[#1B4332]">{selectedBrand}</strong>
                <button
                  type="button"
                  onClick={() => onSelectBrand('All Brands')}
                  className="inline-flex items-center gap-0.5 text-[#C1292E] font-semibold hover:underline cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.brands.clearFilter}</span>
                </button>
              </div>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter catalogue by brand"
            data-testid="brands-filter-group"
            className="flex flex-nowrap md:flex-wrap items-center gap-2 overflow-x-auto md:overflow-visible pb-1.5 md:pb-0 -mx-1 px-1"
          >
            {orderedBrands.map((brand) => {
              const active = selectedBrand === brand;
              const label = brand === 'All Brands' ? t.brands.allBrands : brand;
              return (
                <button
                  key={brand}
                  type="button"
                  data-brand-pill={brand}
                  onClick={() => onSelectBrand(brand)}
                  aria-pressed={active}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#161917] text-[#F7F4EC] border-[#161917]'
                      : 'bg-[#F7F4EC]/75 text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:bg-[#EFECE2]'
                  }`}
                >
                  <span className="font-slab font-bold text-xs tracking-[0.04em] uppercase">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty Search State */}
      {filteredGroups.length === 0 ? (
        <div
          data-testid="catalog-empty-state"
          className="bg-white border border-[#DDD7C8] rounded-xl p-8 sm:p-12 text-center max-w-2xl mx-auto"
        >
          <h3 className="font-slab font-bold text-lg sm:text-xl text-[#161917] leading-snug">
            {t.catalog.emptyTitle}
          </h3>
          <p className="text-sm text-[#161917]/70 mt-2 leading-relaxed">
            {t.catalog.emptySubtext}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={emptySearchWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="empty-search-whatsapp-cta"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#1B4332] hover:bg-[#122D21] text-white text-sm font-semibold px-5 py-2.5 rounded-md transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.catalog.emptyWhatsAppCta}</span>
            </a>
            <button
              type="button"
              onClick={onClearFilters}
              className="w-full sm:w-auto min-h-[44px] bg-[#EFECE2] hover:bg-[#DDD7C8] text-[#161917] border border-[#DDD7C8] text-sm font-semibold px-5 py-2.5 rounded-md transition-colors cursor-pointer"
            >
              {t.catalog.resetAllFilters}
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid View */
        <div
          data-testid="catalog-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {visibleGroups.map((group) => {
            const activeVariant = getActiveVariant(group);
            const currentUnit = getVariantUnit(activeVariant);
            const isOutOfStock = Boolean(
              activeVariant.isOutOfStock || activeVariant.stockStatus === 'Out of Stock',
            );
            const activeItem = toCatalogItem(group, activeVariant);

            return (
              <article
                key={group.groupId}
                data-testid="catalog-card"
                data-group-id={group.groupId}
                data-item-id={activeVariant.itemId}
                data-sl-no={activeVariant.slNo}
                data-out-of-stock={isOutOfStock ? 'true' : 'false'}
                className={`bg-white border rounded-xl p-4 sm:p-5 flex flex-col justify-between transition-colors ${
                  isOutOfStock
                    ? 'border-[#C1292E]/35 hover:border-[#C1292E]/65'
                    : 'border-[#DDD7C8] hover:border-[#1B4332]/65'
                }`}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenDetails(group, activeVariant.id)}
                    aria-label={`View specifications for ${group.name}`}
                    className="group/media block w-full mb-3.5 text-left rounded-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] focus-visible:ring-offset-2"
                  >
                    <ProductImage item={activeItem} variant="card" />
                  </button>

                  <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#161917]/55">
                    <span className="truncate">{t.categories.names[group.category]}</span>
                    <span
                      data-testid="card-sl-code"
                      className="tabular-nums shrink-0 font-semibold"
                    >
                      SL {activeVariant.slNo}
                    </span>
                  </div>

                  <h3 className="font-slab font-bold text-base text-[#161917] mt-1.5 leading-snug">
                    <button
                      type="button"
                      onClick={() => onOpenDetails(group, activeVariant.id)}
                      className="text-left hover:text-[#1B4332] hover:underline cursor-pointer"
                    >
                      {group.name}
                    </button>
                  </h3>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#161917]/65 flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                      <span className="font-medium text-[#1B4332]">{activeVariant.brand}</span>
                      {activeItem.note && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{activeItem.note}</span>
                        </>
                      )}
                    </div>
                    <StockStatusBadge status={activeVariant.stockStatus} t={t} compact />
                  </div>

                  {group.variants.length > 1 && (
                    <div className="mt-2 text-[11px] font-medium text-[#161917]/55 tabular-nums">
                      {group.variants.length} {t.catalog.optionsSuffix}
                    </div>
                  )}

                  {/* Interactive Material / Colour Variant Pills */}
                  <VariantSelector
                    group={group}
                    activeVariant={activeVariant}
                    onSelectVariant={(next) => handleSelectVariant(group, next)}
                    t={t}
                  />
                </div>

                <div className="mt-4 pt-3.5 border-t border-[#DDD7C8]/80 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`unit-${group.groupId}`}
                      className="text-xs font-medium text-[#161917]/65"
                    >
                      {t.catalog.unitLabel}
                    </label>
                    <select
                      id={`unit-${group.groupId}`}
                      aria-label={`Select unit for ${group.name}`}
                      value={currentUnit}
                      onChange={(e) =>
                        handleUnitChange(activeVariant.id, e.target.value as UnitOption)
                      }
                      className="min-h-[38px] h-9 bg-[#F7F4EC] border border-[#DDD7C8] rounded-md px-2.5 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332]"
                    >
                      {STANDARD_UNITS.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenDetails(group, activeVariant.id)}
                      aria-label={`Details for ${group.name}`}
                      className="min-h-[44px] sm:min-h-[38px] px-3 text-xs font-semibold text-[#161917]/80 hover:text-[#1B4332] border border-[#DDD7C8] hover:border-[#1B4332] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {t.catalog.details}
                    </button>

                    <button
                      type="button"
                      data-testid={isOutOfStock ? 'request-stock-btn' : 'add-to-quote-btn'}
                      onClick={() =>
                        onAddToQuote(activeItem, 1, currentUnit, undefined, activeVariant)
                      }
                      aria-label={
                        isOutOfStock
                          ? `Request Stock for ${activeVariant.name}`
                          : `Request Price for ${activeVariant.name}`
                      }
                      className={`cursor-hammer flex-1 min-h-[44px] sm:min-h-[38px] px-3.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        isOutOfStock
                          ? 'bg-[#1B4332] hover:bg-[#122D21] text-[#F7F4EC]'
                          : 'bg-[#161917] hover:bg-[#C1292E] text-[#F7F4EC]'
                      }`}
                    >
                      {isOutOfStock ? (
                        <BellPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {isOutOfStock ? t.catalog.requestStock : t.catalog.requestPrice}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Table View (Horizontal scroll wrapper on mobile) */
        <div
          data-testid="catalog-table-wrapper"
          className="bg-white border border-[#DDD7C8] rounded-xl overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="bg-[#EFECE2] border-b border-[#DDD7C8] text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/70">
                <tr>
                  <th className="px-4 py-3.5">{t.catalog.tableCode}</th>
                  <th className="px-4 py-3.5">{t.catalog.tableProduct}</th>
                  <th className="px-4 py-3.5">{t.catalog.tableCategory}</th>
                  <th className="px-4 py-3.5">{t.catalog.tableStatus}</th>
                  <th className="px-4 py-3.5">{t.catalog.tableUnit}</th>
                  <th className="px-4 py-3.5 text-right">{t.catalog.tableActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD7C8]/80">
                {visibleGroups.map((group) => {
                  const activeVariant = getActiveVariant(group);
                  const currentUnit = getVariantUnit(activeVariant);
                  const isOutOfStock = Boolean(
                    activeVariant.isOutOfStock || activeVariant.stockStatus === 'Out of Stock',
                  );
                  const activeItem = toCatalogItem(group, activeVariant);

                  return (
                    <tr
                      key={group.groupId}
                      data-testid="catalog-table-row"
                      data-group-id={group.groupId}
                      data-item-id={activeVariant.itemId}
                      data-sl-no={activeVariant.slNo}
                      data-out-of-stock={isOutOfStock ? 'true' : 'false'}
                      className="hover:bg-[#F7F4EC]/60 transition-colors align-top"
                    >
                      <td
                        data-testid="table-sl-code"
                        className="px-4 py-3.5 font-medium tabular-nums text-[#161917]/60 whitespace-nowrap"
                      >
                        SL {activeVariant.slNo}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-3 min-w-[240px]">
                          <button
                            type="button"
                            onClick={() => onOpenDetails(group, activeVariant.id)}
                            aria-label={`View specifications for ${group.name}`}
                            className="shrink-0 mt-0.5 rounded-md cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
                          >
                            <ProductImage item={activeItem} variant="thumb" />
                          </button>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onOpenDetails(group, activeVariant.id)}
                              className="font-semibold text-sm text-[#161917] hover:text-[#1B4332] hover:underline text-left cursor-pointer"
                            >
                              {group.name}
                            </button>
                            <div className="text-[11px] text-[#1B4332] mt-0.5">
                              {activeVariant.brand}
                              {activeItem.note ? ` · ${activeItem.note}` : ''}
                            </div>
                            <VariantSelector
                              group={group}
                              activeVariant={activeVariant}
                              onSelectVariant={(next) => handleSelectVariant(group, next)}
                              t={t}
                              compact
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#161917]/75 max-w-[200px]">
                        {t.categories.names[group.category]}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StockStatusBadge status={activeVariant.stockStatus} t={t} compact />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <select
                          aria-label={`Select unit for ${group.name}`}
                          value={currentUnit}
                          onChange={(e) =>
                            handleUnitChange(activeVariant.id, e.target.value as UnitOption)
                          }
                          className="h-9 bg-[#F7F4EC] border border-[#DDD7C8] rounded-md px-2 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332]"
                        >
                          {STANDARD_UNITS.map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenDetails(group, activeVariant.id)}
                            aria-label={`Details for ${group.name}`}
                            className="h-9 px-3 text-xs font-semibold text-[#161917]/80 hover:text-[#1B4332] border border-[#DDD7C8] hover:border-[#1B4332] rounded-md transition-colors cursor-pointer"
                          >
                            {t.catalog.details}
                          </button>
                          <button
                            type="button"
                            data-testid={isOutOfStock ? 'request-stock-btn' : 'add-to-quote-btn'}
                            onClick={() =>
                              onAddToQuote(
                                activeItem,
                                1,
                                currentUnit,
                                undefined,
                                activeVariant,
                              )
                            }
                            aria-label={
                              isOutOfStock
                                ? `Request Stock for ${activeVariant.name}`
                                : `Request Price for ${activeVariant.name}`
                            }
                            className={`cursor-hammer h-9 px-3 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1 cursor-pointer ${
                              isOutOfStock
                                ? 'bg-[#1B4332] hover:bg-[#122D21] text-[#F7F4EC]'
                                : 'bg-[#161917] hover:bg-[#C1292E] text-[#F7F4EC]'
                            }`}
                          >
                            {isOutOfStock ? (
                              <BellPlus className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {isOutOfStock ? t.catalog.requestStock : t.catalog.requestPrice}
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Incremental Pagination: Showing X of Y + Browse More (+6) / Show Less */}
      {totalMatches > 0 && (hasMoreToLoad || canShowLess) && (
        <div
          data-testid="catalog-pagination"
          className="mt-9 flex flex-col items-center justify-center gap-3 text-center"
        >
          <p
            data-testid="catalog-pagination-counter"
            className="text-xs sm:text-sm font-medium text-[#161917]/70 tabular-nums"
          >
            {counterLabel}
          </p>

          {hasMoreToLoad ? (
            <button
              type="button"
              data-testid="browse-more-btn"
              onClick={() => setVisibleCount((prev) => prev + BROWSE_MORE_STEP)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#1B4332] hover:bg-[#122D21] text-[#F7F4EC] font-semibold text-sm px-7 py-2.5 rounded-md transition-colors cursor-pointer"
            >
              <span>{t.catalog.browseMore}</span>
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              data-testid="show-less-btn"
              onClick={handleShowLess}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-white hover:bg-[#161917] text-[#161917] hover:text-[#F7F4EC] border border-[#DDD7C8] hover:border-[#161917] font-semibold text-sm px-7 py-2.5 rounded-md transition-colors cursor-pointer"
            >
              <span>{t.catalog.showLess}</span>
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
