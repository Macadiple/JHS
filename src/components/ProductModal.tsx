import { useEffect, useMemo, useRef, useState } from 'react';
import { BellPlus, Check, MapPin, Minus, Plus, X } from 'lucide-react';
import {
  STORE_INFO,
  getSizeSpecPresets,
  type BrandFilter,
  type CatalogItem,
  type GroupedCatalogProduct,
  type ProductVariant,
  type UnitOption,
} from '../data/catalog';
import type { Language, Translations } from '../data/translations';
import {
  areAvailableSizesCoveredByVariants,
  doesCardRequireModalSelection,
  getGroupColourOptions,
  getGroupMaterialOptions,
  getGroupOverviewStockStatus,
  getRelatedGroupedProducts,
  getVariantDisplayDetail,
  scopeGroupToBrand,
} from '../utils/productGrouping';
import { getAllowedUnitsForProduct } from '../utils/sheetSync';
import { ProductBadgePill } from './ProductBadgePill';
import { ProductImage } from './ProductImage';
import { StockStatusBadge } from './StockStatusBadge';
import { VariantSelector } from './VariantSelector';

interface ProductModalProps {
  t: Translations;
  language: Language;
  group: GroupedCatalogProduct | null;
  allGroups: GroupedCatalogProduct[];
  selectedBrand?: BrandFilter;
  initialVariantId?: string;
  selectedVariantId?: string | null;
  onSelectVariant: (groupId: string, variantId: string | null) => void;
  onClose: () => void;
  onSelectRelated: (group: GroupedCatalogProduct, initialVariantId?: string) => void;
  onAddToQuote: (
    item: CatalogItem,
    qty: number,
    unit: UnitOption,
    sizeSpec?: string,
    variant?: ProductVariant,
    sizeThickness?: { selectedSize?: string; selectedThickness?: string },
  ) => void;
  onImageError?: (failedUrl: string) => void;
}

export function ProductModal({
  t,
  language,
  group: rawGroup,
  allGroups,
  selectedBrand = 'All Brands',
  initialVariantId,
  selectedVariantId,
  onSelectVariant,
  onClose,
  onSelectRelated,
  onAddToQuote,
  onImageError,
}: ProductModalProps) {
  const group = useMemo(
    () => (rawGroup ? (rawGroup.isBrandScoped ? rawGroup : scopeGroupToBrand(rawGroup, selectedBrand)) : null),
    [rawGroup, selectedBrand],
  );
  const [qty, setQty] = useState(1);
  const [qtyDraft, setQtyDraft] = useState('1');
  const [unit, setUnit] = useState<UnitOption>('Piece');
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedThickness, setSelectedThickness] = useState<string>('');
  const [addedRelatedIds, setAddedRelatedIds] = useState<Record<string, boolean>>({});
  const relatedTimersRef = useRef<Record<string, number>>({});
  const lastOpenedGroupIdRef = useRef<string | null>(null);

  useEffect(() => {
    const timers = relatedTimersRef.current;
    return () => {
      Object.values(timers).forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const hasOverview = Boolean(group?.overviewImage && group.variants.length > 1);
  const isOverviewMode =
    hasOverview && (selectedVariantId === null || selectedVariantId === undefined);

  const activeVariant = useMemo(() => {
    if (!group) return null;
    if (typeof selectedVariantId === 'string') {
      const matched = group.variants.find((v) => v.id === selectedVariantId);
      if (matched) return matched;
    }
    return (
      group.variants.find((v) => v.id === initialVariantId) ??
      group.variants[0]
    );
  }, [group, selectedVariantId, initialVariantId]);

  const displayStockStatus = useMemo(() => {
    if (!group || !activeVariant) return 'Call to Confirm' as const;
    return isOverviewMode ? getGroupOverviewStockStatus(group) : activeVariant.stockStatus;
  }, [group, activeVariant, isOverviewMode]);

  const isOutOfStock =
    displayStockStatus === 'Out of Stock' ||
    (!isOverviewMode && Boolean(activeVariant?.isOutOfStock));

  const activeCatalogItem = useMemo<CatalogItem | null>(() => {
    if (!group || !activeVariant) return null;
    const resolvedImage = isOverviewMode
      ? group.overviewImage
      : (activeVariant.image ?? group.overviewImage ?? group.image);
    const activeSizes = activeVariant.availableSizes ?? group.availableSizes;
    const activeThicknesses =
      activeVariant.availableThicknesses ?? group.availableThicknesses;
    return {
      id: activeVariant.itemId,
      itemCode: activeVariant.slNo,
      name: isOverviewMode ? group.name : activeVariant.name,
      brand: isOverviewMode ? group.brand : activeVariant.brand,
      category: group.category,
      defaultUnit: activeVariant.defaultUnit,
      stockStatus: displayStockStatus,
      isOutOfStock,
      note: activeVariant.note ?? group.note,
      image: resolvedImage,
      imageUrl: resolvedImage ?? activeVariant.imageUrl ?? group.imageUrl,
      material: isOverviewMode ? undefined : activeVariant.material,
      sizeSpecOptions: activeVariant.sizeSpecOptions,
      ...(activeSizes && activeSizes.length > 0 ? { availableSizes: activeSizes } : {}),
      ...(activeThicknesses && activeThicknesses.length > 0
        ? { availableThicknesses: activeThicknesses }
        : {}),
      colour: isOverviewMode ? undefined : activeVariant.colour,
      currentStock: isOverviewMode ? null : activeVariant.currentStock,
    };
  }, [group, activeVariant, isOverviewMode, displayStockStatus, isOutOfStock]);

  const availableSizes = useMemo(() => {
    const raw = activeCatalogItem?.availableSizes ?? [];
    if (group && areAvailableSizesCoveredByVariants(group, raw)) {
      return [];
    }
    return raw;
  }, [activeCatalogItem, group]);
  const availableThicknesses = useMemo(
    () => activeCatalogItem?.availableThicknesses ?? [],
    [activeCatalogItem],
  );
  const hasSizeOrThickness = availableSizes.length > 0 || availableThicknesses.length > 0;

  const presets = useMemo(() => {
    if (!activeCatalogItem || !group || hasSizeOrThickness) return [];
    // Multi-material groups already render their sheet Material / Spec buttons in VariantSelector above.
    if (group.hasMultipleMaterials) {
      return activeCatalogItem.sizeSpecOptions ?? [];
    }
    return getSizeSpecPresets(activeCatalogItem, group);
  }, [activeCatalogItem, group, hasSizeOrThickness]);

  const allowedUnits = useMemo<UnitOption[]>(
    () => (activeCatalogItem ? getAllowedUnitsForProduct(activeCatalogItem) : ['Piece']),
    [activeCatalogItem],
  );

  const effectiveUnit: UnitOption = allowedUnits.includes(unit) ? unit : allowedUnits[0];
  const effectiveSelectedSize =
    availableSizes.length > 0
      ? availableSizes.includes(selectedSize)
        ? selectedSize
        : availableSizes[0]
      : '';
  const effectiveSelectedThickness =
    availableThicknesses.length > 0
      ? availableThicknesses.includes(selectedThickness)
        ? selectedThickness
        : availableThicknesses[0]
      : '';

  const relatedSuggestions = useMemo(() => {
    if (!group) return [];
    return getRelatedGroupedProducts(group, allGroups, activeVariant ?? undefined, 3);
  }, [group, allGroups, activeVariant]);

  const currentGroupId = group?.groupId ?? null;

  useEffect(() => {
    if (!group) {
      lastOpenedGroupIdRef.current = null;
      return;
    }
    if (lastOpenedGroupIdRef.current === group.groupId) {
      return;
    }
    lastOpenedGroupIdRef.current = group.groupId;

    const startVariant =
      (typeof selectedVariantId === 'string'
        ? group.variants.find((v) => v.id === selectedVariantId)
        : undefined) ??
      group.variants.find((v) => v.id === initialVariantId) ??
      group.variants[0];
    const startAllowed = getAllowedUnitsForProduct({
      name: startVariant.name,
      category: group.category,
      defaultUnit: startVariant.defaultUnit,
    });
    const startSizes = startVariant.availableSizes ?? group.availableSizes ?? [];
    const startThicknesses =
      startVariant.availableThicknesses ?? group.availableThicknesses ?? [];
    setQty(1);
    setQtyDraft('1');
    setUnit(
      startAllowed.includes(startVariant.defaultUnit)
        ? startVariant.defaultUnit
        : startAllowed[0],
    );
    setSelectedPreset('');
    setSelectedSize(startSizes[0] ?? '');
    setSelectedThickness(startThicknesses[0] ?? '');
  }, [currentGroupId, group, initialVariantId, selectedVariantId]);

  useEffect(() => {
    if (!group) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [group, onClose]);

  if (!group || !activeVariant || !activeCatalogItem) return null;

  const handleAddRelated = (relGroup: GroupedCatalogProduct, relVariant: ProductVariant) => {
    if (
      doesCardRequireModalSelection({
        group: relGroup,
        activeVariant: relVariant,
        isOverviewMode: false,
      })
    ) {
      onSelectRelated(relGroup, relVariant.id);
      return;
    }
    const relItem: CatalogItem = {
      id: relVariant.itemId,
      itemCode: relVariant.slNo,
      name: relVariant.name,
      brand: relVariant.brand,
      category: relGroup.category,
      defaultUnit: relVariant.defaultUnit,
      stockStatus: relVariant.stockStatus,
      isOutOfStock: relVariant.isOutOfStock,
      note: relVariant.note ?? relGroup.note,
      image: relVariant.image ?? relGroup.image,
      imageUrl: relVariant.imageUrl ?? relGroup.imageUrl,
      material: relVariant.material,
      colour: relVariant.colour,
      currentStock: relVariant.currentStock,
    };
    const relAllowed = getAllowedUnitsForProduct(relItem);
    const relUnit: UnitOption = relAllowed.includes(relVariant.defaultUnit)
      ? relVariant.defaultUnit
      : relAllowed[0];
    onAddToQuote(relItem, 1, relUnit, undefined, relVariant);

    const key = relVariant.id;
    if (relatedTimersRef.current[key]) {
      window.clearTimeout(relatedTimersRef.current[key]);
    }
    setAddedRelatedIds((prev) => ({ ...prev, [key]: true }));
    relatedTimersRef.current[key] = window.setTimeout(() => {
      setAddedRelatedIds((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      delete relatedTimersRef.current[key];
    }, 1500);
  };

  const resolvedSpec = selectedPreset;

  const handleVariantChange = (nextVariant: ProductVariant) => {
    onSelectVariant(group.groupId, nextVariant.id);
    const nextAllowed = getAllowedUnitsForProduct({
      name: nextVariant.name,
      category: group.category,
      defaultUnit: nextVariant.defaultUnit,
    });
    setUnit(
      nextAllowed.includes(nextVariant.defaultUnit) ? nextVariant.defaultUnit : nextAllowed[0],
    );
    const nextSizes = nextVariant.availableSizes ?? group.availableSizes ?? [];
    if (nextSizes.length > 0 && !nextSizes.includes(selectedSize)) {
      setSelectedSize(nextSizes[0]);
    }
    const nextThicknesses =
      nextVariant.availableThicknesses ?? group.availableThicknesses ?? [];
    if (nextThicknesses.length > 0 && !nextThicknesses.includes(selectedThickness)) {
      setSelectedThickness(nextThicknesses[0]);
    }
    if (selectedPreset) {
      const nextPresets = group.hasMultipleMaterials
        ? (activeCatalogItem.sizeSpecOptions ?? [])
        : getSizeSpecPresets(
            {
              ...activeCatalogItem,
              id: nextVariant.itemId,
              itemCode: nextVariant.slNo,
              name: nextVariant.name,
              brand: nextVariant.brand,
              defaultUnit: nextVariant.defaultUnit,
              material: nextVariant.material,
              colour: nextVariant.colour,
            },
            group,
          );
      if (!nextPresets.includes(selectedPreset)) {
        setSelectedPreset('');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddToQuote(
      activeCatalogItem,
      Math.max(1, qty),
      effectiveUnit,
      resolvedSpec || undefined,
      isOverviewMode ? undefined : activeVariant,
      hasSizeOrThickness
        ? {
            selectedSize: effectiveSelectedSize || undefined,
            selectedThickness: effectiveSelectedThickness || undefined,
          }
        : undefined,
    );
    onClose();
  };

  const selectedVariantDetail =
    !isOverviewMode && (group.variants.length > 1 || Boolean(group.isBrandScoped))
      ? getVariantDisplayDetail(group, activeVariant)
      : undefined;
  const showDetailInTitle = Boolean(
    selectedVariantDetail &&
      !group.name.toLowerCase().includes(selectedVariantDetail.toLowerCase()),
  );
  const modalDisplayTitle = showDetailInTitle
    ? `${group.name} — ${selectedVariantDetail}`
    : group.name;
  const showModalVariantSelector =
    group.variants.length > 1 ||
    (Boolean(group.isBrandScoped) &&
      (getGroupColourOptions(group).length > 0 || getGroupMaterialOptions(group).length > 0));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="no-print fixed inset-0 z-50 bg-[#161917]/70 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-[#F7F4EC] text-[#161917] w-full max-w-lg max-h-[92vh] flex flex-col rounded-xl border border-[#DDD7C8] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#1B4332] text-[#F7F4EC] px-6 py-5 flex items-start justify-between gap-4 shrink-0">
          <div>
            <p
              data-sl-no={activeVariant.slNo}
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7F4EC]/75"
            >
              {t.modal.stockCatalogPrefix}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <h3
                id="product-modal-title"
                className="font-slab font-bold text-xl sm:text-2xl text-white leading-snug"
              >
                {modalDisplayTitle}
              </h3>
              <ProductBadgePill
                badge={activeVariant.badge ?? group.badge}
                t={t}
                onDarkHeader
              />
            </div>
            {group.variants.length > 1 && selectedVariantDetail && !showDetailInTitle && (
              <p className="text-xs text-[#F7F4EC]/80 mt-0.5">{selectedVariantDetail}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product specification modal"
            className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-[#F7F4EC]/80 hover:text-white hover:bg-[#122D21] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          <ProductImage
            item={{ ...activeCatalogItem, name: modalDisplayTitle }}
            variant="modal"
            onImageError={onImageError}
          />

          {/* Data-Driven Material / Colour Variant Selector (synced with Catalogue Card) */}
          {showModalVariantSelector && (
            <div className="bg-white border border-[#DDD7C8] rounded-lg px-4 py-3.5">
              <VariantSelector
                group={group}
                activeVariant={activeVariant}
                isOverviewMode={isOverviewMode}
                onSelectVariant={handleVariantChange}
                onResetOverview={
                  hasOverview ? () => onSelectVariant(group.groupId, null) : undefined
                }
                t={t}
                language={language}
                borderless
              />
            </div>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="bg-white border border-[#DDD7C8] rounded-lg p-3.5">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/55">
                {t.modal.category}
              </dt>
              <dd className="font-medium text-[#161917] mt-1">
                {t.categories.names[group.category]}
              </dd>
            </div>

            {activeCatalogItem.brand?.trim() && (
              <div
                data-testid="modal-brand-box"
                className="bg-white border border-[#DDD7C8] rounded-lg p-3.5"
              >
                <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/55">
                  {t.modal.brandType}
                </dt>
                <dd className="font-medium text-[#1B4332] mt-1">
                  {activeCatalogItem.brand.trim()}
                </dd>
              </div>
            )}

            <div className="bg-white border border-[#DDD7C8] rounded-lg p-3.5">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/55">
                {t.modal.standardUnit}
              </dt>
              <dd className="font-medium text-[#161917] mt-1">
                {language === 'bn'
                  ? (t.catalog.unitNames[activeVariant.defaultUnit] ?? activeVariant.defaultUnit)
                  : activeVariant.defaultUnit}
              </dd>
            </div>

            <div
              className={`bg-white border border-[#DDD7C8] rounded-lg p-3.5 ${
                activeCatalogItem.brand?.trim() ? '' : 'sm:col-span-2'
              }`}
            >
              <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/55">
                {t.modal.pricingAvailability}
              </dt>
              <dd className="mt-1.5 flex flex-wrap items-center gap-2">
                <StockStatusBadge status={displayStockStatus} t={t} variant="pill" compact />
                <span className="text-xs font-medium text-[#161917]/75">
                  {t.modal.pricingValue}
                </span>
              </dd>
            </div>
          </dl>

          {isOutOfStock && (
            <div className="bg-[#C1292E]/6 border border-[#C1292E]/30 rounded-lg px-4 py-2.5 text-xs text-[#161917]/85">
              {t.catalog.inquireRestockNote}
            </div>
          )}

          {activeCatalogItem.note && (
            <div className="bg-white border border-[#DDD7C8] rounded-lg px-4 py-3 text-xs text-[#161917]/80">
              <span className="font-semibold uppercase tracking-[0.1em] text-[#1B4332] mr-2">
                {t.modal.application}
              </span>
              <span>{activeCatalogItem.note}</span>
            </div>
          )}

          {/* Request Price Form with Size / Spec Selector */}
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#DDD7C8] rounded-lg p-4 space-y-4"
          >
            {/* Sheet-Driven Size & Thickness Pickers (only shown when defined in Google Sheet) */}
            {availableSizes.length > 0 && (
              <div data-testid="modal-size-group">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/65">
                    {t.modal.sizeLabel}
                  </span>
                </div>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label={`${t.modal.sizeLabel} — ${group.name}`}
                >
                  {availableSizes.map((size) => {
                    const active = effectiveSelectedSize === size;
                    return (
                      <button
                        key={size}
                        type="button"
                        data-testid="modal-size-option"
                        data-size-value={size}
                        onClick={() => setSelectedSize(size)}
                        aria-pressed={active}
                        className={`px-3.5 min-h-[38px] py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332] shadow-xs'
                            : 'bg-[#F7F4EC] text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:bg-white'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {availableThicknesses.length > 0 && (
              <div data-testid="modal-thickness-group">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/65">
                    {t.modal.thicknessLabel}
                  </span>
                </div>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label={`${t.modal.thicknessLabel} — ${group.name}`}
                >
                  {availableThicknesses.map((thickness) => {
                    const active = effectiveSelectedThickness === thickness;
                    return (
                      <button
                        key={thickness}
                        type="button"
                        data-testid="modal-thickness-option"
                        data-thickness-value={thickness}
                        onClick={() => setSelectedThickness(thickness)}
                        aria-pressed={active}
                        className={`px-3.5 min-h-[38px] py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332] shadow-xs'
                            : 'bg-[#F7F4EC] text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:bg-white'
                        }`}
                      >
                        {thickness}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Optional Size / Spec Selector (when not using structured Size / Thickness) */}
            {!hasSizeOrThickness && presets.length > 0 && (
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/65">
                    {t.modal.sizeSpecLabel}
                  </span>
                  <span className="text-[11px] text-[#161917]/45">
                    {t.modal.sizeSpecOptional}
                  </span>
                </div>

                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Size or specification presets"
                >
                  {presets.map((preset) => {
                    const active = selectedPreset === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setSelectedPreset((prev) => (prev === preset ? '' : preset))
                        }
                        aria-pressed={active}
                        className={`px-3 min-h-[36px] py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332]'
                            : 'bg-[#F7F4EC] text-[#161917] border-[#DDD7C8] hover:border-[#1B4332]'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity & Unit */}
            <div
              className={`grid grid-cols-2 gap-3 ${
                hasSizeOrThickness || presets.length > 0
                  ? 'pt-3 border-t border-[#DDD7C8]/75'
                  : ''
              }`}
            >
              <div>
                <label
                  htmlFor="modal-qty-input"
                  className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/60 mb-1.5"
                >
                  {t.modal.quantity}
                </label>
                <div className="flex items-center border border-[#DDD7C8] rounded-md bg-[#F7F4EC]/70 overflow-hidden h-11">
                  <button
                    type="button"
                    disabled={qty <= 1}
                    onClick={() => {
                      const next = Math.max(1, qty - 1);
                      setQty(next);
                      setQtyDraft(String(next));
                    }}
                    aria-label="Decrease quantity"
                    className="px-3 h-full hover:bg-[#EFECE2] text-[#161917] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    id="modal-qty-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={qtyDraft}
                    onChange={(e) => {
                      const digitsOnly = e.target.value.replace(/[^\d]/g, '');
                      setQtyDraft(digitsOnly);
                      if (digitsOnly !== '') {
                        const parsed = parseInt(digitsOnly, 10);
                        if (Number.isFinite(parsed) && parsed >= 1) {
                          setQty(parsed);
                        }
                      }
                    }}
                    onBlur={() => {
                      const parsed = parseInt(qtyDraft, 10);
                      const clamped = Number.isFinite(parsed) && parsed >= 1 ? parsed : Math.max(1, qty);
                      setQty(clamped);
                      setQtyDraft(String(clamped));
                    }}
                    className="w-full text-center text-sm font-semibold tabular-nums bg-transparent focus:outline-none focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = qty + 1;
                      setQty(next);
                      setQtyDraft(String(next));
                    }}
                    aria-label="Increase quantity"
                    className="px-3 h-full hover:bg-[#EFECE2] text-[#161917] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                {allowedUnits.length > 1 ? (
                  <>
                    <label
                      htmlFor="modal-unit-select"
                      className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/60 mb-1.5"
                    >
                      {t.modal.unit}
                    </label>
                    <select
                      id="modal-unit-select"
                      data-testid="modal-unit-select"
                      value={effectiveUnit}
                      onChange={(e) => setUnit(e.target.value as UnitOption)}
                      className="w-full h-11 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-3 text-sm font-medium text-[#161917] focus:outline-none focus:border-[#1B4332] cursor-pointer"
                    >
                      {allowedUnits.map((u) => (
                        <option key={u} value={u}>
                          {language === 'bn' ? (t.catalog.unitNames[u] ?? u) : u}
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <>
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/60 mb-1.5">
                      {t.modal.unit}
                    </span>
                    <div
                      data-testid="modal-unit-static"
                      className="w-full h-11 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-3 text-sm font-medium text-[#161917] inline-flex items-center"
                    >
                      {language === 'bn'
                        ? (t.catalog.unitNames[effectiveUnit] ?? effectiveUnit)
                        : effectiveUnit}
                    </div>
                  </>
                )}
              </div>
            </div>

            <button
              type="submit"
              data-testid={isOutOfStock ? 'modal-request-stock-btn' : 'modal-add-to-quote-btn'}
              className={`cursor-hammer w-full min-h-[44px] h-11 text-white font-semibold text-sm rounded-md transition-colors inline-flex items-center justify-center gap-2 ${
                isOutOfStock
                  ? 'bg-[#1B4332] hover:bg-[#122D21]'
                  : 'bg-[#C1292E] hover:bg-[#9E1E22]'
              }`}
            >
              {isOutOfStock && <BellPlus className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span>
                {isOutOfStock
                  ? t.catalog.requestStock
                  : hasSizeOrThickness
                    ? t.modal.addToQuoteListBtn
                    : t.modal.requestPriceBtn}
              </span>
            </button>
          </form>

          {/* Often Bought With (hidden completely when no related items exist) */}
          {relatedSuggestions.length > 0 && (
            <section
              data-testid="often-bought-with-section"
              aria-labelledby="often-bought-with-heading"
              className="bg-white border border-[#DDD7C8] rounded-lg p-3.5 space-y-2"
            >
              <h4
                id="often-bought-with-heading"
                className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#1B4332]"
              >
                {t.modal.oftenBoughtWith}
              </h4>
              <div className="divide-y divide-[#DDD7C8]/75">
                {relatedSuggestions.map(({ group: relGroup, variant: relVariant }) => {
                  const isAvailable =
                    !relVariant.isOutOfStock && relVariant.stockStatus !== 'Out of Stock';
                  const isAdded = Boolean(addedRelatedIds[relVariant.id]);
                  return (
                    <div
                      key={relGroup.groupId}
                      data-testid="related-product-row"
                      className="py-2 first:pt-1 last:pb-0 flex items-center justify-between gap-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => onSelectRelated(relGroup, relVariant.id)}
                        className="flex-1 min-w-0 min-h-[44px] text-left rounded-md px-1.5 py-1 hover:bg-[#F7F4EC] transition-colors cursor-pointer"
                      >
                        <div className="text-xs sm:text-[13px] font-semibold text-[#161917] leading-snug truncate">
                          {relGroup.name}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#161917]/65">
                          <span className="truncate">{relVariant.brand}</span>
                          {isAvailable && (
                            <span className="inline-flex items-center gap-1 text-[#1B4332] font-medium shrink-0">
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[#1B4332]"
                                aria-hidden="true"
                              />
                              <span>{t.modal.relatedInStock}</span>
                            </span>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        data-testid="related-add-btn"
                        data-added={isAdded ? 'true' : 'false'}
                        onClick={() => handleAddRelated(relGroup, relVariant)}
                        aria-label={`${isAdded ? t.modal.relatedAddedBtn : t.modal.relatedAddBtn} ${relGroup.name}`}
                        className={`shrink-0 min-h-[44px] min-w-[74px] px-3 rounded-md text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1 cursor-pointer ${
                          isAdded
                            ? 'bg-[#265843] text-[#F7F4EC]'
                            : 'bg-[#EFECE2] hover:bg-[#1B4332] text-[#161917] hover:text-[#F7F4EC] border border-[#DDD7C8] hover:border-[#1B4332]'
                        }`}
                      >
                        {isAdded ? (
                          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{isAdded ? t.modal.relatedAddedBtn : t.modal.relatedAddBtn}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <p className="flex items-start gap-2 text-xs text-[#161917]/65">
            <MapPin className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              {t.modal.walkInPickupPrefix}{' '}
              {language === 'bn' ? STORE_INFO.addressBn : STORE_INFO.address}.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
