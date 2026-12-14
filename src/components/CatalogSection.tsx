import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BellPlus,
  ChevronDown,
  Disc,
  DoorOpen,
  Droplets,
  Hammer,
  LayoutGrid,
  Lock,
  Plus,
  RefreshCw,
  SlidersHorizontal,
  Table2,
  Wrench,
  X,
} from 'lucide-react';
import {
  FEATURED_BRANDS,
  STANDARD_UNITS,
  type BrandFilter,
  type CatalogItem,
  type CategoryName,
  type GroupedCatalogProduct,
  type ProductVariant,
  type UnitOption,
} from '../data/catalog';
import type { Translations } from '../data/translations';
import type {
  CategoryWithCount,
  CustomerMode,
  StockAvailabilityFilter,
} from '../utils/catalogLogic';
import { formatBdtPrice, getPreferredVariant } from '../utils/productGrouping';
import type { CatalogSyncStatus } from '../utils/sheetSync';
import { ProductImage } from './ProductImage';
import { StockStatusBadge } from './StockStatusBadge';
import { VariantSelector } from './VariantSelector';

interface CatalogSectionProps {
  t: Translations;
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
  customerMode: CustomerMode;
  syncStatus: CatalogSyncStatus;
  onRefreshCatalog: () => void;
  onOpenDetails: (group: GroupedCatalogProduct, initialVariantId?: string) => void;
  onOpenItemDetails: (item: CatalogItem) => void;
  onAddToQuote: (
    item: CatalogItem,
    qty: number,
    unit: UnitOption,
    sizeSpec?: string,
    variant?: ProductVariant,
  ) => void;
}

function CategoryIcon({ category }: { category: CategoryName }) {
  switch (category) {
    case 'Locks, Latches & Security Hardware':
      return <Lock className="w-5 h-5" aria-hidden="true" />;
    case 'Door, Window & Furniture Fittings':
      return <DoorOpen className="w-5 h-5" aria-hidden="true" />;
    case 'Adhesives, Sealants, Waterproofing & Finishes':
      return <Droplets className="w-5 h-5" aria-hidden="true" />;
    case 'Cutting, Grinding & Abrasives':
      return <Disc className="w-5 h-5" aria-hidden="true" />;
    case 'Nails, Screws & Wire':
      return <Hammer className="w-5 h-5" aria-hidden="true" />;
    case 'Hand Tools, Welding, Ladders & Plumbing/Misc':
      return <Wrench className="w-5 h-5" aria-hidden="true" />;
  }
}

const INITIAL_VISIBLE_LIMIT = 18;

export function CatalogSection({
  t,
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
  customerMode,
  syncStatus,
  onRefreshCatalog,
  onOpenDetails,
  onOpenItemDetails,
  onAddToQuote,
}: CatalogSectionProps) {
  const [activePreviewCategory, setActivePreviewCategory] = useState<CategoryName>(
    categories[0].name,
  );
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [showAll, setShowAll] = useState(false);
  const [selectedUnits, setSelectedUnits] = useState<Record<string, UnitOption>>({});
  const [selectedVariantIds, setSelectedVariantIds] = useState<Record<string, string>>({});
  const [pulsingPriceGroupId, setPulsingPriceGroupId] = useState<string | null>(null);
  const pricePulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pricePulseTimerRef.current !== null) {
        window.clearTimeout(pricePulseTimerRef.current);
      }
    };
  }, []);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.name === activePreviewCategory) ?? categories[0],
    [categories, activePreviewCategory],
  );

  const previewSamples = useMemo(
    () =>
      allItems.filter((item) => item.category === activeCategoryObj.name).slice(0, 5),
    [allItems, activeCategoryObj],
  );

  const hasOtherFilters =
    selectedBrand !== 'All Brands' ||
    availabilityFilter !== 'all' ||
    searchQuery.trim().length > 0;
  const hasFilters = selectedCategory !== 'All' || hasOtherFilters;
  const shouldSlice = !showAll && !hasFilters && filteredGroups.length > INITIAL_VISIBLE_LIMIT;
  const visibleGroups = shouldSlice
    ? filteredGroups.slice(0, INITIAL_VISIBLE_LIMIT)
    : filteredGroups;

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

  const handleSelectVariant = (
    group: GroupedCatalogProduct,
    nextVariant: ProductVariant,
    prevVariant: ProductVariant,
  ) => {
    setSelectedVariantIds((prev) => ({ ...prev, [group.groupId]: nextVariant.id }));
    if (nextVariant.price !== prevVariant.price && nextVariant.price !== null) {
      if (pricePulseTimerRef.current !== null) {
        window.clearTimeout(pricePulseTimerRef.current);
      }
      setPulsingPriceGroupId(group.groupId);
      pricePulseTimerRef.current = window.setTimeout(() => {
        setPulsingPriceGroupId((current) => (current === group.groupId ? null : current));
        pricePulseTimerRef.current = null;
      }, 380);
    }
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
    imageUrl: variant.imageUrl ?? group.imageUrl,
    material: variant.material,
    colour: variant.colour,
    price: variant.price,
    currentStock: variant.currentStock,
  });

  const handleBrowseCategoryClick = (categoryName: CategoryName) => {
    onSelectCategory(categoryName);
    const catalogEl = document.getElementById('catalog');
    catalogEl?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleBrandClick = (brand: BrandFilter) => {
    onSelectBrand(brand);
  };

  return (
    <>
      {/* 1. Browse by Category Architectural Switcher */}
      <section
        id="categories"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 border-t border-[#DDD7C8]"
      >
        <div className="mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1B4332]">
            {t.categories.eyebrow}
          </p>
          <h2 className="font-slab font-bold text-2xl sm:text-3xl text-[#161917] mt-1.5 tracking-tight">
            {t.categories.heading}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Typographic Category List */}
          <div className="lg:col-span-7 divide-y divide-[#DDD7C8] border-y border-[#DDD7C8]">
            {categories.map((cat) => {
              const isActive = cat.name === activeCategoryObj.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setActivePreviewCategory(cat.name)}
                  aria-pressed={isActive}
                  className={`w-full py-4 px-2 text-left flex items-center justify-between gap-4 transition-colors group ${
                    isActive ? 'bg-white/75' : 'hover:bg-white/45'
                  }`}
                >
                  <div className="flex items-baseline gap-3.5 min-w-0">
                    <span
                      className={`text-xs font-semibold tabular-nums shrink-0 ${
                        isActive ? 'text-[#C1292E]' : 'text-[#161917]/45'
                      }`}
                    >
                      {cat.code}
                    </span>
                    <span
                      className={`font-slab font-bold text-lg sm:text-xl md:text-2xl tracking-tight leading-snug transition-colors ${
                        isActive
                          ? 'text-[#161917]'
                          : 'text-[#161917]/55 group-hover:text-[#161917]'
                      }`}
                    >
                      {t.categories.names[cat.name]}
                    </span>
                  </div>

                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isActive
                        ? 'text-[#1B4332] translate-x-0.5'
                        : 'text-[#161917]/35 group-hover:text-[#1B4332] group-hover:translate-x-0.5'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          {/* Right: Active Category Preview Card */}
          <div className="lg:col-span-5">
            <div className="bg-white border border-[#DDD7C8] rounded-xl p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="w-11 h-11 rounded-md bg-[#F7F4EC] border border-[#DDD7C8] flex items-center justify-center text-[#1B4332]">
                  <CategoryIcon category={activeCategoryObj.name} />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#161917]/50 tabular-nums">
                  {t.categories.categoryOf} {activeCategoryObj.code}
                </span>
              </div>

              <h3 className="font-slab font-bold text-xl text-[#161917] leading-snug">
                {t.categories.names[activeCategoryObj.name]}
              </h3>

              <p className="text-sm text-[#161917]/70 mt-2 leading-relaxed">
                {activeCategoryObj.description}
              </p>

              <div className="mt-5 pt-4 border-t border-[#DDD7C8]/80">
                <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#161917]/55 mb-2.5">
                  {t.categories.sampleItems}
                </div>
                <ul className="space-y-2">
                  {previewSamples.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenItemDetails(item)}
                        className="text-left font-medium text-[#161917] hover:text-[#1B4332] hover:underline truncate"
                      >
                        {item.name}
                      </button>
                      <span className="text-xs text-[#161917]/50 tabular-nums shrink-0">
                        {item.defaultUnit}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleBrowseCategoryClick(activeCategoryObj.name)}
                className="mt-6 w-full bg-[#1B4332] hover:bg-[#122D21] text-[#F7F4EC] font-semibold text-sm py-3 px-4 rounded-md transition-colors inline-flex items-center justify-center gap-2"
              >
                <span>
                  {t.categories.viewAllIn} — {t.categories.shortLabels[activeCategoryObj.name]}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Architectural Brand Directory ("Brands We Stock") + Full Stock Catalogue */}
      <section
        id="catalog"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 border-t border-[#DDD7C8]"
      >
        {/* Brands We Stock Strip */}
        <div
          aria-label="Brands We Stock directory"
          className="mb-10 pb-8 border-b border-[#DDD7C8]"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1B4332]">
                {t.brands.eyebrow}
              </p>
              <h2 className="font-slab font-bold text-xl sm:text-2xl text-[#161917] mt-1 tracking-tight">
                {t.brands.heading}
              </h2>
            </div>

            {selectedBrand !== 'All Brands' && (
              <div
                data-testid="active-brand-indicator"
                className="inline-flex items-center gap-2.5 text-xs bg-white border border-[#1B4332] px-3 py-1.5 rounded-md"
              >
                <span className="text-[#161917]/70">{t.brands.activeFilterPrefix}</span>
                <strong className="font-slab font-bold text-[#1B4332]">
                  {selectedBrand}
                </strong>
                <button
                  type="button"
                  onClick={() => onSelectBrand('All Brands')}
                  className="inline-flex items-center gap-1 text-[#C1292E] font-semibold hover:underline ml-1"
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
            className="flex flex-nowrap md:flex-wrap items-stretch gap-2.5 overflow-x-auto md:overflow-visible pb-2 md:pb-0"
          >
            {FEATURED_BRANDS.map((brand) => {
              const active = selectedBrand === brand;
              const label = brand === 'All Brands' ? t.brands.allBrands : brand;
              return (
                <button
                  key={brand}
                  type="button"
                  onClick={() => handleBrandClick(brand)}
                  aria-pressed={active}
                  className={`px-4 py-2.5 rounded-md border text-left transition-colors whitespace-nowrap shrink-0 flex items-baseline gap-2 ${
                    active
                      ? 'bg-[#161917] text-[#F7F4EC] border-[#161917]'
                      : 'bg-white text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:bg-[#EFECE2]/50'
                  }`}
                >
                  <span className="font-slab font-bold text-xs sm:text-[13px] tracking-[0.04em] uppercase">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Catalog Header & View Controls */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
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
                  className="p-1 rounded-full hover:bg-black/8 disabled:opacity-50 transition-colors"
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
            <p
              data-testid="catalog-status-text"
              className="text-sm text-[#161917]/70 mt-1"
            >
              {customerMode === 'trade' ? t.catalog.tradeHint : t.catalog.retailHint}
            </p>
          </div>

          <div className="flex flex-wrap items-center lg:justify-end gap-2.5 sm:gap-3 shrink-0">
            {hasFilters && (
              <button
                type="button"
                onClick={onClearFilters}
                className="text-xs font-semibold text-[#C1292E] hover:underline px-2 py-1.5"
              >
                {t.catalog.clearFilters}
              </button>
            )}

            {/* Compact Stock Availability Filter Toggle */}
            <div
              role="group"
              aria-label="Filter catalogue by stock availability"
              data-testid="stock-availability-filter"
              className="inline-flex items-center bg-[#EFECE2] p-1 rounded-md border border-[#DDD7C8]"
            >
              {(
                [
                  {
                    value: 'all' as const,
                    label: t.catalog.availabilityAll,
                  },
                  {
                    value: 'in-stock' as const,
                    label: t.catalog.availabilityInStock,
                  },
                  {
                    value: 'out-of-stock' as const,
                    label: t.catalog.availabilityOutOfStock,
                  },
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
                    className={`inline-flex items-center px-2.5 py-1.5 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap ${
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap ${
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap ${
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

        {/* Category Filter Dropdown */}
        <div className="mb-7 flex flex-wrap items-center gap-3">
          <label
            htmlFor="catalog-category-filter"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#161917]/65 shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#1B4332]" aria-hidden="true" />
            <span>{t.search.categoryLabel}</span>
          </label>

          <div className="relative w-full sm:w-auto sm:min-w-[300px]">
            <select
              id="catalog-category-filter"
              data-testid="catalog-category-select"
              aria-label="Filter stock by category"
              value={selectedCategory}
              onChange={(e) => onSelectCategory(e.target.value as CategoryName | 'All')}
              className={`w-full h-10 appearance-none bg-white border rounded-md pl-3.5 pr-9 text-xs sm:text-sm font-semibold cursor-pointer transition-colors focus:outline-none focus:border-[#1B4332] ${
                selectedCategory !== 'All'
                  ? 'border-[#1B4332] text-[#1B4332]'
                  : 'border-[#DDD7C8] text-[#161917] hover:border-[#1B4332]/70'
              }`}
            >
              <option value="All">{t.search.allCategories}</option>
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

          {selectedCategory !== 'All' && hasOtherFilters && (
            <button
              type="button"
              onClick={() => onSelectCategory('All')}
              className="cursor-pointer inline-flex items-center gap-1 text-xs font-semibold text-[#C1292E] hover:underline px-1.5 py-1"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.brands.clearFilter}</span>
            </button>
          )}
        </div>

        {/* Empty Search State */}
        {filteredGroups.length === 0 ? (
          <div className="bg-white border border-[#DDD7C8] rounded-xl p-12 text-center">
            <h3 className="font-slab font-bold text-xl text-[#161917]">
              {t.catalog.emptyTitle}
            </h3>
            <p className="text-sm text-[#161917]/65 mt-1.5">
              {t.catalog.emptySubtext}
            </p>
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-5 bg-[#1B4332] hover:bg-[#122D21] text-[#F7F4EC] text-xs font-semibold px-5 py-2.5 rounded-md transition-colors"
            >
              {t.catalog.resetAllFilters}
            </button>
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
              const formattedPrice = formatBdtPrice(activeVariant.price);
              const isPricePulsing = pulsingPriceGroupId === group.groupId;

              return (
                <article
                  key={group.groupId}
                  data-group-id={group.groupId}
                  data-item-id={activeVariant.itemId}
                  data-sl-no={activeVariant.slNo}
                  data-out-of-stock={isOutOfStock ? 'true' : 'false'}
                  className={`bg-white border rounded-xl p-5 flex flex-col justify-between transition-colors ${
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
                        className="text-left hover:text-[#1B4332] hover:underline"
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

                    {/* Dynamic Variant Rate (live BDT rate if present in sheet, else Quote for Rate) */}
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      {formattedPrice ? (
                        <span
                          data-testid="card-variant-price"
                          className={`inline-flex items-baseline gap-1 text-sm font-bold text-[#1B4332] tabular-nums rounded px-1.5 py-0.5 -mx-1.5 transition-colors duration-300 ${
                            isPricePulsing ? 'bg-[#1B4332]/14' : 'bg-transparent'
                          }`}
                        >
                          <span>{formattedPrice}</span>
                          <span className="text-[11px] font-medium text-[#161917]/55">
                            / {activeVariant.defaultUnit}
                          </span>
                        </span>
                      ) : (
                        <span
                          data-testid="card-variant-price"
                          className="text-xs font-medium text-[#161917]/60"
                        >
                          {t.catalog.quoteForRate}
                        </span>
                      )}

                      {group.variants.length > 1 && (
                        <span className="text-[11px] font-medium text-[#161917]/50 tabular-nums">
                          {group.variants.length} {t.catalog.optionsSuffix}
                        </span>
                      )}
                    </div>

                    {/* Interactive Material / Colour Variant Pills */}
                    <VariantSelector
                      group={group}
                      activeVariant={activeVariant}
                      onSelectVariant={(next) => handleSelectVariant(group, next, activeVariant)}
                      t={t}
                    />
                  </div>

                  <div className="mt-5 pt-4 border-t border-[#DDD7C8]/80 space-y-3">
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
                        className="h-9 bg-[#F7F4EC] border border-[#DDD7C8] rounded-md px-2.5 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332]"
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
                        className="h-9 px-3 text-xs font-semibold text-[#161917]/80 hover:text-[#1B4332] border border-[#DDD7C8] hover:border-[#1B4332] rounded-md transition-colors whitespace-nowrap"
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
                            : `Add ${activeVariant.name} to Quote`
                        }
                        className={`cursor-hammer flex-1 h-9 px-3.5 text-xs font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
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
                          {isOutOfStock ? t.catalog.requestStock : t.catalog.addToQuote}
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
              <table className="w-full min-w-[860px] text-left text-xs">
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
                    const formattedPrice = formatBdtPrice(activeVariant.price);
                    const isPricePulsing = pulsingPriceGroupId === group.groupId;

                    return (
                      <tr
                        key={group.groupId}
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
                          <div className="flex items-start gap-3 min-w-[260px]">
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
                                className="font-semibold text-sm text-[#161917] hover:text-[#1B4332] hover:underline text-left"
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
                                onSelectVariant={(next) =>
                                  handleSelectVariant(group, next, activeVariant)
                                }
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
                          <div className="flex flex-col items-start gap-1">
                            <StockStatusBadge status={activeVariant.stockStatus} t={t} compact />
                            {formattedPrice ? (
                              <span
                                data-testid="table-variant-price"
                                className={`text-xs font-bold text-[#1B4332] tabular-nums rounded px-1 -mx-1 transition-colors duration-300 ${
                                  isPricePulsing ? 'bg-[#1B4332]/14' : 'bg-transparent'
                                }`}
                              >
                                {formattedPrice} / {activeVariant.defaultUnit}
                              </span>
                            ) : (
                              <span className="text-[11px] text-[#161917]/55">
                                {t.catalog.quoteForRate}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <select
                            aria-label={`Select unit for ${group.name}`}
                            value={currentUnit}
                            onChange={(e) =>
                              handleUnitChange(activeVariant.id, e.target.value as UnitOption)
                            }
                            className="h-8 bg-[#F7F4EC] border border-[#DDD7C8] rounded-md px-2 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332]"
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
                              className="h-8 px-3 text-xs font-semibold text-[#161917]/80 hover:text-[#1B4332] border border-[#DDD7C8] hover:border-[#1B4332] rounded-md transition-colors"
                            >
                              {t.catalog.details}
                            </button>
                            <button
                              type="button"
                              data-testid={
                                isOutOfStock ? 'request-stock-btn' : 'add-to-quote-btn'
                              }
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
                                  : `Add ${activeVariant.name} to Quote`
                              }
                              className={`cursor-hammer h-8 px-3 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-1 ${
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
                                {isOutOfStock
                                  ? t.catalog.requestStock
                                  : t.catalog.addToQuote}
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

        {/* Show All / Show Fewer Toggle */}
        {!hasFilters && filteredGroups.length > INITIAL_VISIBLE_LIMIT && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="inline-flex items-center gap-2 bg-white hover:bg-[#1B4332] text-[#161917] hover:text-[#F7F4EC] border border-[#DDD7C8] hover:border-[#1B4332] font-semibold text-sm px-6 py-3 rounded-md transition-colors"
            >
              {showAll ? t.catalog.showFewer : t.catalog.viewFullCatalog}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
