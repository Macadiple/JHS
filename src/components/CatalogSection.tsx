import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BellPlus,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  MessageCircle,
  Minus,
  Plus,
  RefreshCw,
  Table2,
} from 'lucide-react';
import {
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
  buildSendPhotoWhatsAppUrl,
  findMatchingQuoteEntryIndex,
  getOrderedBrands,
  matchesBrandFilter,
  normalizeSearchQuery,
  toBengaliDigits,
  type CategoryWithCount,
  type QuoteEntry,
  type StockAvailabilityFilter,
} from '../utils/catalogLogic';
import { formatSyncTimestamp } from '../utils/dhakaHours';
import {
  doesCardRequireModalSelection,
  getGroupOverviewStockStatus,
  getPreferredVariant,
  getVariantDisplayDetail,
  scopeGroupToBrand,
} from '../utils/productGrouping';
import { getAllowedUnitsForProduct, type CatalogSyncStatus } from '../utils/sheetSync';
import { ProductBadgePill } from './ProductBadgePill';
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
  popularOnly: boolean;
  onTogglePopularOnly: () => void;
  hasAnyPopularBadge: boolean;
  searchQuery: string;
  onClearFilters: () => void;
  syncStatus: CatalogSyncStatus;
  lastSyncedAt: Date | null;
  onRefreshCatalog: () => void;
  onOpenDetails: (group: GroupedCatalogProduct, initialVariantId?: string) => void;
  onAddToQuote: (
    item: CatalogItem,
    qty: number,
    unit: UnitOption,
    sizeSpec?: string,
    variant?: ProductVariant,
  ) => void;
  quoteEntries: QuoteEntry[];
  onAdjustQuoteEntryQty: (index: number, delta: number) => void;
  selectedVariantByGroup: Record<string, string | null>;
  onSelectVariant: (groupId: string, variantId: string | null) => void;
  onImageError?: (failedUrl: string) => void;
}

const DESKTOP_INITIAL_COUNT = 9;
const MOBILE_INITIAL_COUNT = 6;
const BROWSE_MORE_STEP = 6;
const INITIAL_BRAND_CHIP_LIMIT = 8;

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
  popularOnly,
  onTogglePopularOnly,
  hasAnyPopularBadge,
  searchQuery,
  onClearFilters,
  syncStatus,
  lastSyncedAt,
  onRefreshCatalog,
  onOpenDetails,
  onAddToQuote,
  quoteEntries,
  onAdjustQuoteEntryQty,
  selectedVariantByGroup,
  onSelectVariant,
  onImageError,
}: CatalogSectionProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [initialLimit, setInitialLimit] = useState<number>(getInitialCountForViewport);
  const [visibleCount, setVisibleCount] = useState<number>(getInitialCountForViewport);
  const [showAllBrands, setShowAllBrands] = useState(false);

  const handleCardRequestPrice = (
    item: CatalogItem,
    variant: ProductVariant | undefined,
    unit: UnitOption,
  ) => {
    onAddToQuote(item, 1, unit, undefined, variant);
  };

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
  }, [selectedCategory, selectedBrand, availabilityFilter, popularOnly, searchQuery, initialLimit]);

  const orderedBrands = useMemo(() => getOrderedBrands(allItems), [allItems]);

  const visibleBrandChips = useMemo(() => {
    if (showAllBrands || orderedBrands.length <= INITIAL_BRAND_CHIP_LIMIT) {
      return orderedBrands;
    }
    const base = orderedBrands.slice(0, INITIAL_BRAND_CHIP_LIMIT);
    if (selectedBrand !== 'All Brands' && !base.includes(selectedBrand)) {
      return [...base, selectedBrand];
    }
    return base;
  }, [orderedBrands, showAllBrands, selectedBrand]);

  const hasExtraBrands = orderedBrands.length > INITIAL_BRAND_CHIP_LIMIT;

  const hasFilters =
    selectedCategory !== 'All' ||
    selectedBrand !== 'All Brands' ||
    availabilityFilter !== 'all' ||
    popularOnly ||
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

  const syncTimestampLabel = useMemo(
    () => (lastSyncedAt ? formatSyncTimestamp(lastSyncedAt, language) : ''),
    [lastSyncedAt, language],
  );

  const resolveGroupState = (rawGroup: GroupedCatalogProduct) => {
    const group = rawGroup.isBrandScoped ? rawGroup : scopeGroupToBrand(rawGroup, selectedBrand);
    const storedSelection = selectedVariantByGroup[group.groupId];
    const hasOverview = Boolean(group.overviewImage && group.variants.length > 1);
    const preferred = getPreferredVariant(group, {
      searchQuery,
      availability: availabilityFilter,
      brand: selectedBrand,
    });
    const matchedStored =
      typeof storedSelection === 'string'
        ? group.variants.find((v) => v.id === storedSelection)
        : undefined;
    const activeVariant = matchedStored ?? preferred;
    const brandMatchesSpecificVariant = (() => {
      if (selectedBrand === 'All Brands' || group.variants.length <= 1) return false;
      const matchFlags = group.variants.map((v) =>
        matchesBrandFilter(
          {
            id: v.itemId,
            itemCode: v.slNo,
            name: v.name,
            brand: v.brand,
            category: group.category,
            defaultUnit: v.defaultUnit,
            stockStatus: v.stockStatus,
            isOutOfStock: v.isOutOfStock,
          },
          selectedBrand,
        ),
      );
      return matchFlags.some(Boolean) && !matchFlags.every(Boolean);
    })();
    const searchMatchesSpecificVariant = (() => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return false;
      const tokens = q.split(/\s+/).filter((tok) => tok.length >= 2);
      const matchesSpec = group.variants.some((v) => {
        const specText = `${v.material ?? ''} ${v.colour ?? ''}`.toLowerCase();
        return specText.trim().length > 0 && tokens.some((tok) => specText.includes(tok));
      });
      if (matchesSpec) return true;
      if (group.variants.length > 1) {
        const brandMatchFlags = group.variants.map((v) => {
          const b = (v.brand ?? '').trim().toLowerCase();
          return b.length > 0 && tokens.some((tok) => b.includes(tok));
        });
        if (brandMatchFlags.some(Boolean) && !brandMatchFlags.every(Boolean)) {
          return true;
        }
      }
      return false;
    })();

    const isOverviewMode =
      hasOverview &&
      (storedSelection === null ||
        (storedSelection === undefined &&
          availabilityFilter === 'all' &&
          !brandMatchesSpecificVariant &&
          !searchMatchesSpecificVariant));

    const displayImage = isOverviewMode
      ? group.overviewImage
      : (activeVariant.image ?? group.overviewImage ?? group.image);
    const displayStockStatus = isOverviewMode
      ? getGroupOverviewStockStatus(group)
      : activeVariant.stockStatus;
    const isOutOfStock =
      displayStockStatus === 'Out of Stock' ||
      (!isOverviewMode && Boolean(activeVariant.isOutOfStock));
    const selectedVariantDetail =
      !isOverviewMode && (group.variants.length > 1 || Boolean(group.isBrandScoped))
        ? getVariantDisplayDetail(group, activeVariant)
        : undefined;
    const showDetailInTitle = Boolean(
      selectedVariantDetail &&
        !group.name.toLowerCase().includes(selectedVariantDetail.toLowerCase()),
    );
    const displayProductTitle = showDetailInTitle
      ? `${group.name} — ${selectedVariantDetail}`
      : group.name;

    const activeSizes = activeVariant.availableSizes ?? group.availableSizes ?? [];
    const activeThicknesses =
      activeVariant.availableThicknesses ?? group.availableThicknesses ?? [];
    const needsModalSelection = doesCardRequireModalSelection({
      group,
      activeVariant,
      isOverviewMode,
    });

    const activeItem: CatalogItem = {
      id: activeVariant.itemId,
      itemCode: activeVariant.slNo,
      name: isOverviewMode ? group.name : activeVariant.name,
      brand: isOverviewMode ? group.brand : activeVariant.brand,
      category: group.category,
      defaultUnit: activeVariant.defaultUnit,
      stockStatus: displayStockStatus,
      isOutOfStock,
      note: activeVariant.note ?? group.note,
      image: displayImage,
      imageUrl: displayImage ?? activeVariant.imageUrl ?? group.imageUrl,
      material: isOverviewMode ? undefined : activeVariant.material,
      colour: isOverviewMode ? undefined : activeVariant.colour,
      ...(activeSizes.length > 0 ? { availableSizes: activeSizes } : {}),
      ...(activeThicknesses.length > 0 ? { availableThicknesses: activeThicknesses } : {}),
      currentStock: isOverviewMode ? null : activeVariant.currentStock,
    };

    const allowedUnits = getAllowedUnitsForProduct(activeItem);
    const cardUnit: UnitOption = allowedUnits.includes(activeItem.defaultUnit)
      ? activeItem.defaultUnit
      : allowedUnits[0];
    const matchingQuoteIndex = needsModalSelection
      ? -1
      : findMatchingQuoteEntryIndex(quoteEntries, {
          itemId: activeItem.id,
          slNo: activeItem.itemCode,
          material: activeItem.material,
          colour: activeItem.colour,
          unit: cardUnit,
        });
    const inQuoteQty = matchingQuoteIndex >= 0 ? quoteEntries[matchingQuoteIndex].qty : 0;

    return {
      activeVariant,
      hasOverview,
      isOverviewMode,
      displayStockStatus,
      isOutOfStock,
      selectedVariantDetail: showDetailInTitle ? selectedVariantDetail : undefined,
      displayProductTitle,
      activeItem,
      cardUnit,
      needsModalSelection,
      matchingQuoteIndex,
      inQuoteQty,
    };
  };

  const formatPerUnit = (unit: UnitOption): string => {
    const localizedUnit = t.catalog.unitNames[unit] ?? unit.toLowerCase();
    return `${t.catalog.perPrefix} ${localizedUnit}`;
  };

  const handleShowLess = () => {
    setVisibleCount(initialLimit);
    const el = document.getElementById('catalog');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const normalizedQuery = normalizeSearchQuery(searchQuery);
  const emptySearchTerm =
    normalizedQuery || (selectedBrand !== 'All Brands' ? selectedBrand : '');
  const isInitialLoading = syncStatus === 'syncing';
  const hasLoadFailed = syncStatus === 'offline';

  const emptySearchWhatsAppHref = buildShopWhatsAppUrl(
    emptySearchTerm
      ? language === 'bn'
        ? `আসসালামু আলাইকুম, জনতা হার্ডওয়্যার স্টোর। আমি "${emptySearchTerm}" পণ্যটি খুঁজছি—অনুগ্রহ করে প্রাপ্যতা ও দর জানাবেন।`
        : `Assalamu Alaikum, Janata Hardware Store. I am looking for "${emptySearchTerm}". Could you please confirm availability and current rate?`
      : t.floating.whatsappGreeting,
  );

  const sendPhotoWhatsAppHref = buildSendPhotoWhatsAppUrl(language, emptySearchTerm);
  const generalWhatsAppHref = buildShopWhatsAppUrl(t.floating.whatsappGreeting);

  return (
    <section
      id="catalog"
      data-testid="catalog-section"
      className="cv-auto scroll-mt-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12 pb-20 sm:pb-14"
    >
      {/* Heading + Sync Indicator + Single Muted Pricing Caption */}
      <div className="mb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1B4332]">
            {t.catalog.eyebrow}
          </p>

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
            <span className="tabular-nums">
              {syncStatus === 'live'
                ? syncTimestampLabel
                  ? `${t.catalog.syncLive} · ${syncTimestampLabel}`
                  : t.catalog.syncLive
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

        <h2 className="font-slab font-bold text-[28px] sm:text-[36px] text-[#161917] mt-1 tracking-tight">
          {t.catalog.heading}
        </h2>

        <p
          data-testid="catalog-rate-note"
          className="mt-1 text-xs sm:text-sm text-[#161917]/70 max-w-2xl"
        >
          {t.catalog.rateNote}
        </p>
      </div>

      {/* Single Compact Filter Toolbar Row */}
      <div
        data-testid="catalog-toolbar"
        className="mb-4 bg-white border border-[#DDD7C8] rounded-xl p-3 sm:p-3.5 flex flex-wrap items-center gap-2.5 sm:gap-3"
      >
        {/* Category Dropdown */}
        <div className="relative w-full sm:w-auto sm:min-w-[230px] lg:min-w-[250px]">
          <label htmlFor="catalog-category-filter" className="sr-only">
            {t.search.categoryLabel}
          </label>
          <select
            id="catalog-category-filter"
            data-testid="catalog-category-select"
            aria-label={t.search.categoryLabel}
            value={selectedCategory}
            onChange={(e) => onSelectCategory(e.target.value as CategoryName | 'All')}
            className={`w-full min-h-[40px] h-10 appearance-none bg-[#F7F4EC]/75 border rounded-md pl-3 pr-8 text-xs sm:text-sm font-semibold cursor-pointer transition-colors focus:outline-none focus:border-[#1B4332] ${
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
            className="w-4 h-4 text-[#161917]/55 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
        </div>

        {/* Stock Status Toggle */}
        <div
          role="group"
          aria-label="Filter catalogue by stock status"
          data-testid="stock-availability-filter"
          className="inline-flex items-center bg-[#EFECE2] p-0.5 rounded-md border border-[#DDD7C8] shrink-0"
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
                className={`inline-flex items-center min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? option.value === 'out-of-stock'
                      ? 'bg-[#161917] text-[#F7F4EC]'
                      : 'bg-[#1B4332] text-[#F7F4EC]'
                    : 'text-[#161917]/75 hover:text-[#161917]'
                }`}
              >
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>

        {/* Optional "Popular" Quick Filter Chip (hidden automatically if no product has Popular badge) */}
        {hasAnyPopularBadge && (
          <button
            type="button"
            data-testid="popular-filter-chip"
            aria-pressed={popularOnly}
            onClick={onTogglePopularOnly}
            className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
              popularOnly
                ? 'bg-[#7A5410] text-white border-[#7A5410]'
                : 'bg-[#F7F4EC] text-[#161917] border-[#DDD7C8] hover:border-[#7A5410] hover:text-[#7A5410]'
            }`}
          >
            {t.catalog.popularFilterChip}
          </button>
        )}

        {/* Grid / Table View Toggle */}
        <div
          role="group"
          aria-label="Catalogue view layout"
          className="inline-flex items-center bg-[#EFECE2] p-0.5 rounded-md border border-[#DDD7C8] shrink-0"
        >
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-pressed={viewMode === 'grid'}
            className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-[#161917] text-[#F7F4EC]'
                : 'text-[#161917]/75 hover:text-[#161917]'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.catalog.gridView}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            className={`inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 text-xs font-semibold rounded-[4px] transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'table'
                ? 'bg-[#161917] text-[#F7F4EC]'
                : 'text-[#161917]/75 hover:text-[#161917]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.catalog.tableView}</span>
          </button>
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="min-h-[36px] text-xs font-semibold text-[#C1292E] hover:underline px-2 py-1 cursor-pointer whitespace-nowrap"
          >
            {t.catalog.clearFilters}
          </button>
        )}

        {/* Single Right-Aligned Result Count */}
        <div
          data-testid="catalog-count-summary"
          className="w-full sm:w-auto sm:ml-auto text-xs font-semibold text-[#161917]/70 tabular-nums shrink-0 sm:text-right"
        >
          {counterLabel}
        </div>
      </div>

      {/* Compact Brand Filter Chips (No label; top 8 + More brands; single horizontal scroll row on mobile) */}
      <div
        data-testid="catalog-brand-chips"
        role="group"
        aria-label="Filter catalogue by brand"
        className="mb-6 flex flex-nowrap overflow-x-auto whitespace-nowrap gap-2 pb-1.5 md:flex-wrap md:overflow-visible md:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {visibleBrandChips.map((brand) => {
          const isActive = selectedBrand === brand;
          const label = brand === 'All Brands' ? t.brands.allBrands : brand;
          return (
            <button
              key={brand}
              type="button"
              data-brand-chip={brand}
              aria-pressed={isActive}
              onClick={() => onSelectBrand(brand)}
              className={`shrink-0 min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332]'
                  : 'bg-white text-[#161917]/85 border-[#DDD7C8] hover:border-[#1B4332] hover:text-[#1B4332]'
              }`}
            >
              {label}
            </button>
          );
        })}

        {hasExtraBrands && (
          <button
            type="button"
            data-testid="toggle-more-brands-btn"
            aria-expanded={showAllBrands}
            onClick={() => setShowAllBrands((prev) => !prev)}
            className="shrink-0 min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1B4332] bg-[#EFECE2]/80 hover:bg-[#EFECE2] border border-[#DDD7C8] rounded-md transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>{showAllBrands ? t.brands.lessBrands : t.brands.moreBrands}</span>
            {showAllBrands ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {selectedCategory !== 'All' && (
        <h3
          data-testid="catalog-active-category-heading"
          className="font-slab font-bold text-[20px] sm:text-[23px] tracking-tight text-[#1B4332] mb-4"
        >
          {t.categories.names[selectedCategory]}
        </h3>
      )}

      {/* Friendly Load-Error Banner when Google Sheet cannot be reached (never leaves a blank catalogue) */}
      {hasLoadFailed && (
        <div
          role="status"
          data-testid="catalog-load-error-banner"
          className="mb-5 bg-white border border-[#C1292E]/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs sm:text-sm text-[#161917]/85">
            <AlertCircle className="w-4 h-4 text-[#C1292E] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {allItems.length === 0 ? t.catalog.loadErrorEmptyMessage : t.catalog.loadErrorMessage}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="catalog-try-again-btn"
              onClick={onRefreshCatalog}
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#1B4332] hover:bg-[#122D21] text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.catalog.tryAgain}</span>
            </button>
            <a
              href={generalWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="catalog-error-whatsapp-btn"
              className="min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#EFECE2] hover:bg-[#DDD7C8] text-[#161917] border border-[#DDD7C8] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#1B4332] shrink-0" aria-hidden="true" />
              <span>{t.catalog.askOnWhatsApp}</span>
            </a>
          </div>
        </div>
      )}

      {/* Skeleton Loaders while Google Sheet data is loading (6 on desktop, 3 on mobile) */}
      {isInitialLoading ? (
        viewMode === 'grid' ? (
          <div
            data-testid="catalog-skeleton-grid"
            aria-busy="true"
            aria-label={t.catalog.loadingCatalogLabel}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={`skeleton-card-${idx}`}
                data-testid="catalog-skeleton-card"
                aria-hidden="true"
                className={`h-full bg-white border border-[#DDD7C8] rounded-xl p-4 sm:p-5 flex-col justify-between ${
                  idx >= 3 ? 'hidden md:flex' : 'flex'
                }`}
              >
                <div>
                  <div className="w-full aspect-[4/3] rounded-lg skeleton-shimmer mb-3.5" />
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-3 w-20 rounded skeleton-shimmer" />
                    <div className="h-3 w-16 rounded skeleton-shimmer" />
                  </div>
                  <div className="h-5 w-4/5 rounded skeleton-shimmer mt-2" />
                  <div className="h-3 w-3/5 rounded skeleton-shimmer mt-2.5" />
                </div>
                <div className="mt-4 pt-3.5 border-t border-[#DDD7C8]/75 flex flex-col items-center gap-2">
                  <div className="w-full h-[42px] rounded-md skeleton-shimmer" />
                  <div className="h-3.5 w-14 rounded skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            data-testid="catalog-skeleton-table"
            aria-busy="true"
            aria-label={t.catalog.loadingCatalogLabel}
            className="bg-white border border-[#DDD7C8] rounded-xl overflow-hidden"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead className="bg-[#EFECE2] border-b border-[#DDD7C8] text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/70">
                  <tr>
                    <th className="px-4 py-3.5">{t.catalog.tableProduct}</th>
                    <th className="px-4 py-3.5">{t.catalog.tableCategory}</th>
                    <th className="px-4 py-3.5">{t.catalog.tableStatus}</th>
                    <th className="px-4 py-3.5">{t.catalog.tableUnit}</th>
                    <th className="px-4 py-3.5 text-right">{t.catalog.tableActions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDD7C8]/80">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <tr
                      key={`skeleton-row-${idx}`}
                      data-testid="catalog-skeleton-row"
                      aria-hidden="true"
                      className={idx >= 3 ? 'hidden md:table-row' : undefined}
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-md skeleton-shimmer shrink-0" />
                          <div className="space-y-2 flex-1">
                            <div className="h-2.5 w-16 rounded skeleton-shimmer" />
                            <div className="h-3.5 w-44 rounded skeleton-shimmer" />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="h-3 w-28 rounded skeleton-shimmer" />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="h-3 w-16 rounded skeleton-shimmer" />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="h-3 w-14 rounded skeleton-shimmer" />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-3">
                          <div className="h-3.5 w-12 rounded skeleton-shimmer" />
                          <div className="h-9 w-28 rounded-md skeleton-shimmer" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : filteredGroups.length === 0 ? (
        /* Empty Search State */
        <div
          data-testid="catalog-empty-state"
          className="bg-white border border-[#DDD7C8] rounded-xl p-8 sm:p-12 text-center max-w-2xl mx-auto"
        >
          <h3 className="font-slab font-bold text-lg sm:text-xl text-[#161917] leading-snug">
            {emptySearchTerm
              ? `${t.catalog.noMatchBefore}${emptySearchTerm}${t.catalog.noMatchAfter}`
              : t.catalog.comingSoonTitle}
          </h3>
          <p className="text-sm text-[#161917]/70 mt-2 leading-relaxed">
            {t.catalog.emptySubtext}
          </p>
          <div className="mt-6 flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3">
            <a
              href={emptySearchWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="empty-search-whatsapp-cta"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#1B4332] hover:bg-[#122D21] text-white text-sm font-semibold px-5 py-2.5 rounded-md transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{emptySearchTerm ? t.catalog.askOnWhatsApp : t.catalog.emptyWhatsAppCta}</span>
            </a>
            <a
              href={sendPhotoWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="empty-search-send-photo-link"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 bg-white hover:bg-[#F7F4EC] text-[#1B4332] border border-[#1B4332]/35 text-sm font-semibold px-4 py-2.5 rounded-md transition-colors"
            >
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.catalog.sendPhotoCta}</span>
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
        /* Equal-Height Product Card Grid */
        <div
          data-testid="catalog-grid"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {visibleGroups.map((group) => {
            const {
              activeVariant,
              hasOverview,
              isOverviewMode,
              displayStockStatus,
              isOutOfStock,
              selectedVariantDetail,
              displayProductTitle,
              activeItem,
              cardUnit,
              needsModalSelection,
              matchingQuoteIndex,
              inQuoteQty,
            } = resolveGroupState(group);
            if (!activeItem.image) return null;
            const isInQuote = !needsModalSelection && matchingQuoteIndex >= 0 && inQuoteQty > 0;
            const inQuoteQtyLabel =
              language === 'bn' ? toBengaliDigits(inQuoteQty) : String(inQuoteQty);

            return (
              <article
                key={group.groupId}
                data-testid="catalog-card"
                data-group-id={group.groupId}
                data-item-id={activeVariant.itemId}
                data-sl-no={activeVariant.slNo}
                data-out-of-stock={isOutOfStock ? 'true' : 'false'}
                className="h-full bg-white border border-[#DDD7C8] hover:border-[#1B4332]/65 hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#161917]/[0.05] rounded-xl p-4 sm:p-5 flex flex-col justify-between transition-all duration-200"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenDetails(group, activeVariant.id)}
                    aria-label={`View specifications for ${displayProductTitle}`}
                    className="group/media relative block w-full mb-3.5 text-left rounded-lg cursor-pointer"
                  >
                    <ProductBadgePill
                      badge={activeVariant.badge ?? group.badge}
                      t={t}
                      className="absolute top-2 left-2 z-20 pointer-events-none shadow-sm"
                    />
                    <ProductImage
                      item={{ ...activeItem, name: displayProductTitle }}
                      variant="card"
                      onImageError={onImageError}
                    />
                  </button>

                  {/* 1. Small Muted Brand + Clean Inline Stock Indicator */}
                  <div
                    className={`flex items-center gap-2 ${
                      activeItem.brand?.trim() ? 'justify-between' : 'justify-end'
                    }`}
                  >
                    {activeItem.brand?.trim() && (
                      <span
                        data-testid="card-brand-label"
                        className="text-xs font-medium text-[#161917]/65 truncate"
                      >
                        {activeItem.brand.trim()}
                      </span>
                    )}
                    <StockStatusBadge
                      status={displayStockStatus}
                      t={t}
                      variant="inline"
                      compact
                    />
                  </div>

                  {/* 2. Prominent Product Name (updates with selected variant) */}
                  <h3 className="font-slab font-bold text-base text-[#161917] mt-1 leading-snug">
                    <button
                      type="button"
                      onClick={() => onOpenDetails(group, activeVariant.id)}
                      className="text-left hover:text-[#1B4332] hover:underline cursor-pointer"
                    >
                      <span>{group.name}</span>
                      {selectedVariantDetail && (
                        <span
                          data-testid="card-selected-variant-title"
                          className="text-[#1B4332]"
                        >
                          {' '}
                          — {selectedVariantDetail}
                        </span>
                      )}
                    </button>
                  </h3>

                  {/* 3. Faint Tertiary Category Label + Muted Default Unit */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#161917]/55">
                    <span className="truncate">{t.categories.names[group.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">{formatPerUnit(cardUnit)}</span>
                  </div>

                  {group.variants.length > 1 && (
                    <div className="mt-2 text-[11px] font-medium text-[#161917]/55 tabular-nums">
                      {language === 'bn'
                        ? toBengaliDigits(group.variants.length)
                        : group.variants.length}{' '}
                      {t.catalog.optionsSuffix}
                    </div>
                  )}

                  {/* Data-Driven Interactive Material / Colour Variant Pills */}
                  <VariantSelector
                    group={group}
                    activeVariant={activeVariant}
                    isOverviewMode={isOverviewMode}
                    onSelectVariant={(next) => onSelectVariant(group.groupId, next.id)}
                    onResetOverview={
                      hasOverview ? () => onSelectVariant(group.groupId, null) : undefined
                    }
                    t={t}
                    language={language}
                  />
                </div>

                {/* Primary Request Price Button -> Transforms into Quote-Synced Inline Stepper */}
                <div className="mt-4 pt-3.5 border-t border-[#DDD7C8]/75 flex flex-col items-center gap-1.5">
                  {isInQuote ? (
                    <div
                      data-testid="card-qty-stepper"
                      className={`w-full min-h-[42px] h-[42px] rounded-md border overflow-hidden flex items-center justify-between transition-colors ${
                        isOutOfStock
                          ? 'border-[#C1292E] bg-[#C1292E]/8'
                          : 'border-[#1B4332] bg-[#1B4332]/8'
                      }`}
                    >
                      <button
                        type="button"
                        data-testid="card-qty-decrease"
                        onClick={() => onAdjustQuoteEntryQty(matchingQuoteIndex, -1)}
                        aria-label={
                          inQuoteQty <= 1
                            ? `${t.drawer.removeItem} ${displayProductTitle}`
                            : `${t.drawer.decreaseQtyAria} — ${displayProductTitle}`
                        }
                        className={`w-11 h-full inline-flex items-center justify-center text-[#F7F4EC] transition-colors shrink-0 cursor-pointer ${
                          isOutOfStock
                            ? 'bg-[#C1292E] hover:bg-[#9E1E22]'
                            : 'bg-[#1B4332] hover:bg-[#122D21]'
                        }`}
                      >
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      </button>

                      <div className="flex-1 min-w-0 px-2 flex items-center justify-center gap-1.5 select-none">
                        <Check
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isOutOfStock ? 'text-[#C1292E]' : 'text-[#1B4332]'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={`text-[11px] font-semibold truncate ${
                            isOutOfStock ? 'text-[#C1292E]' : 'text-[#1B4332]'
                          }`}
                        >
                          {t.catalog.inQuote}
                        </span>
                        <span className="text-[#161917]/35" aria-hidden="true">
                          ·
                        </span>
                        <span
                          data-testid="card-qty-value"
                          aria-label={`${t.drawer.qtyInputAria}: ${inQuoteQty}`}
                          className="text-sm font-bold tabular-nums text-[#161917] shrink-0"
                        >
                          {inQuoteQtyLabel}
                        </span>
                      </div>

                      <button
                        type="button"
                        data-testid="card-qty-increase"
                        onClick={() => onAdjustQuoteEntryQty(matchingQuoteIndex, 1)}
                        aria-label={`${t.drawer.increaseQtyAria} — ${displayProductTitle}`}
                        className={`w-11 h-full inline-flex items-center justify-center text-[#F7F4EC] transition-colors shrink-0 cursor-pointer ${
                          isOutOfStock
                            ? 'bg-[#C1292E] hover:bg-[#9E1E22]'
                            : 'bg-[#1B4332] hover:bg-[#122D21]'
                        }`}
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-testid={isOutOfStock ? 'request-stock-btn' : 'add-to-quote-btn'}
                      data-added="false"
                      onClick={() => {
                        if (needsModalSelection) {
                          onOpenDetails(group, isOverviewMode ? undefined : activeVariant.id);
                          return;
                        }
                        handleCardRequestPrice(
                          activeItem,
                          isOverviewMode ? undefined : activeVariant,
                          cardUnit,
                        );
                      }}
                      aria-label={`${
                        isOutOfStock ? t.catalog.requestStock : t.catalog.requestPrice
                      } for ${displayProductTitle}`}
                      className={`cursor-hammer w-full min-h-[42px] px-3.5 text-xs sm:text-[13px] font-semibold rounded-md text-[#F7F4EC] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        isOutOfStock
                          ? 'bg-[#C1292E] hover:bg-[#9E1E22]'
                          : 'bg-[#1B4332] hover:bg-[#C1292E]'
                      }`}
                    >
                      {isOutOfStock ? (
                        <BellPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">
                        {isOutOfStock ? t.catalog.requestStock : t.catalog.requestPrice}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenDetails(group, activeVariant.id)}
                    aria-label={`${t.catalog.details} for ${displayProductTitle}`}
                    className="min-h-[32px] px-2 text-xs font-medium text-[#161917]/70 hover:text-[#1B4332] underline-offset-4 hover:underline transition-colors cursor-pointer"
                  >
                    {t.catalog.details}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Clean Table View (No SL / Code column; horizontal scroll wrapper on mobile) */
        <div
          data-testid="catalog-table-wrapper"
          className="bg-white border border-[#DDD7C8] rounded-xl overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-[#EFECE2] border-b border-[#DDD7C8] text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/70">
                <tr>
                  <th className="px-4 py-3.5">{t.catalog.tableProduct}</th>
                  <th className="px-4 py-3.5">{t.catalog.tableCategory}</th>
                  <th className="px-4 py-3.5">{t.catalog.tableStatus}</th>
                  <th className="px-4 py-3.5">{t.catalog.tableUnit}</th>
                  <th className="px-4 py-3.5 text-right">{t.catalog.tableActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DDD7C8]/80">
                {visibleGroups.map((group) => {
                  const {
                    activeVariant,
                    hasOverview,
                    isOverviewMode,
                    displayStockStatus,
                    isOutOfStock,
                    selectedVariantDetail,
                    displayProductTitle,
                    activeItem,
                    cardUnit,
                    needsModalSelection,
                    matchingQuoteIndex,
                    inQuoteQty,
                  } = resolveGroupState(group);
                  if (!activeItem.image) return null;
                  const isInQuote =
                    !needsModalSelection && matchingQuoteIndex >= 0 && inQuoteQty > 0;
                  const inQuoteQtyLabel =
                    language === 'bn' ? toBengaliDigits(inQuoteQty) : String(inQuoteQty);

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
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-3 min-w-[230px]">
                          <button
                            type="button"
                            onClick={() => onOpenDetails(group, activeVariant.id)}
                            aria-label={`View specifications for ${displayProductTitle}`}
                            className="shrink-0 mt-0.5 rounded-md cursor-pointer"
                          >
                            <ProductImage
                              item={{ ...activeItem, name: displayProductTitle }}
                              variant="thumb"
                              onImageError={onImageError}
                            />
                          </button>
                          <div className="min-w-0">
                            {activeItem.brand?.trim() && (
                              <div className="text-[11px] font-medium text-[#161917]/65">
                                {activeItem.brand.trim()}
                              </div>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onOpenDetails(group, activeVariant.id)}
                                className="font-semibold text-sm text-[#161917] hover:text-[#1B4332] hover:underline text-left cursor-pointer"
                              >
                                <span>{group.name}</span>
                                {selectedVariantDetail && (
                                  <span className="text-[#1B4332]">
                                    {' '}
                                    — {selectedVariantDetail}
                                  </span>
                                )}
                              </button>
                              <ProductBadgePill
                                badge={activeVariant.badge ?? group.badge}
                                t={t}
                              />
                            </div>
                            <VariantSelector
                              group={group}
                              activeVariant={activeVariant}
                              isOverviewMode={isOverviewMode}
                              onSelectVariant={(next) =>
                                onSelectVariant(group.groupId, next.id)
                              }
                              onResetOverview={
                                hasOverview
                                  ? () => onSelectVariant(group.groupId, null)
                                  : undefined
                              }
                              t={t}
                              language={language}
                              compact
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-[#161917]/65 max-w-[200px]">
                        {t.categories.names[group.category]}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StockStatusBadge
                          status={displayStockStatus}
                          t={t}
                          variant="inline"
                          compact
                        />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-[#161917]/65">
                        {formatPerUnit(cardUnit)}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => onOpenDetails(group, activeVariant.id)}
                            aria-label={`${t.catalog.details} for ${displayProductTitle}`}
                            className="text-xs font-medium text-[#161917]/75 hover:text-[#1B4332] hover:underline underline-offset-4 cursor-pointer"
                          >
                            {t.catalog.details}
                          </button>
                          {isInQuote ? (
                            <div
                              data-testid="card-qty-stepper"
                              className={`inline-flex items-center h-9 rounded-md border overflow-hidden ${
                                isOutOfStock
                                  ? 'border-[#C1292E] bg-[#C1292E]/8'
                                  : 'border-[#1B4332] bg-[#1B4332]/8'
                              }`}
                            >
                              <button
                                type="button"
                                data-testid="card-qty-decrease"
                                onClick={() => onAdjustQuoteEntryQty(matchingQuoteIndex, -1)}
                                aria-label={
                                  inQuoteQty <= 1
                                    ? `${t.drawer.removeItem} ${displayProductTitle}`
                                    : `${t.drawer.decreaseQtyAria} — ${displayProductTitle}`
                                }
                                className={`w-8 h-full inline-flex items-center justify-center text-[#F7F4EC] transition-colors cursor-pointer ${
                                  isOutOfStock
                                    ? 'bg-[#C1292E] hover:bg-[#9E1E22]'
                                    : 'bg-[#1B4332] hover:bg-[#122D21]'
                                }`}
                              >
                                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <span
                                data-testid="card-qty-value"
                                aria-label={`${t.drawer.qtyInputAria}: ${inQuoteQty}`}
                                className="min-w-[44px] px-2 inline-flex items-center justify-center gap-1 text-xs font-bold tabular-nums text-[#161917] select-none"
                              >
                                <Check
                                  className={`w-3 h-3 shrink-0 ${
                                    isOutOfStock ? 'text-[#C1292E]' : 'text-[#1B4332]'
                                  }`}
                                  aria-hidden="true"
                                />
                                <span>{inQuoteQtyLabel}</span>
                              </span>
                              <button
                                type="button"
                                data-testid="card-qty-increase"
                                onClick={() => onAdjustQuoteEntryQty(matchingQuoteIndex, 1)}
                                aria-label={`${t.drawer.increaseQtyAria} — ${displayProductTitle}`}
                                className={`w-8 h-full inline-flex items-center justify-center text-[#F7F4EC] transition-colors cursor-pointer ${
                                  isOutOfStock
                                    ? 'bg-[#C1292E] hover:bg-[#9E1E22]'
                                    : 'bg-[#1B4332] hover:bg-[#122D21]'
                                }`}
                              >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              data-testid={isOutOfStock ? 'request-stock-btn' : 'add-to-quote-btn'}
                              data-added="false"
                              onClick={() => {
                                if (needsModalSelection) {
                                  onOpenDetails(
                                    group,
                                    isOverviewMode ? undefined : activeVariant.id,
                                  );
                                  return;
                                }
                                handleCardRequestPrice(
                                  activeItem,
                                  isOverviewMode ? undefined : activeVariant,
                                  cardUnit,
                                );
                              }}
                              aria-label={`${
                                isOutOfStock ? t.catalog.requestStock : t.catalog.requestPrice
                              } for ${displayProductTitle}`}
                              className={`cursor-hammer h-9 px-3.5 text-xs font-semibold rounded-md text-[#F7F4EC] transition-colors inline-flex items-center gap-1 cursor-pointer ${
                                isOutOfStock
                                  ? 'bg-[#C1292E] hover:bg-[#9E1E22]'
                                  : 'bg-[#1B4332] hover:bg-[#C1292E]'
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
                          )}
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

      {/* Clean Secondary Pagination Action (No duplicate item count) */}
      {!isInitialLoading && totalMatches > 0 && (hasMoreToLoad || canShowLess) && (
        <div
          data-testid="catalog-pagination"
          className="mt-8 flex items-center justify-center"
        >
          {hasMoreToLoad ? (
            <button
              type="button"
              data-testid="browse-more-btn"
              onClick={() => setVisibleCount((prev) => prev + BROWSE_MORE_STEP)}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-white hover:bg-[#1B4332] text-[#1B4332] hover:text-[#F7F4EC] border border-[#1B4332]/45 hover:border-[#1B4332] font-semibold text-sm px-7 py-2.5 rounded-md transition-colors cursor-pointer"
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
