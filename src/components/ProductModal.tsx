import { useEffect, useMemo, useRef, useState } from 'react';
import { BellPlus, Check, MapPin, Minus, Plus, X } from 'lucide-react';
import {
  STANDARD_UNITS,
  STORE_INFO,
  getSizeSpecPresets,
  type CatalogItem,
  type GroupedCatalogProduct,
  type ProductVariant,
  type UnitOption,
} from '../data/catalog';
import type { Language, Translations } from '../data/translations';
import { getRelatedGroupedProducts } from '../utils/productGrouping';
import { ProductBadgePill } from './ProductBadgePill';
import { ProductImage } from './ProductImage';
import { StockStatusBadge } from './StockStatusBadge';
import { VariantSelector } from './VariantSelector';

interface ProductModalProps {
  t: Translations;
  language: Language;
  group: GroupedCatalogProduct | null;
  allGroups: GroupedCatalogProduct[];
  initialVariantId?: string;
  onClose: () => void;
  onSelectRelated: (group: GroupedCatalogProduct, initialVariantId?: string) => void;
  onAddToQuote: (
    item: CatalogItem,
    qty: number,
    unit: UnitOption,
    sizeSpec?: string,
    variant?: ProductVariant,
  ) => void;
}

export function ProductModal({
  t,
  language,
  group,
  allGroups,
  initialVariantId,
  onClose,
  onSelectRelated,
  onAddToQuote,
}: ProductModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState<UnitOption>('Piece');
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [addedRelatedIds, setAddedRelatedIds] = useState<Record<string, boolean>>({});
  const relatedTimersRef = useRef<Record<string, number>>({});

  useEffect(() => {
    const timers = relatedTimersRef.current;
    return () => {
      Object.values(timers).forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const activeVariant = useMemo(() => {
    if (!group) return null;
    return (
      group.variants.find((v) => v.id === selectedVariantId) ??
      group.variants.find((v) => v.id === initialVariantId) ??
      group.variants[0]
    );
  }, [group, selectedVariantId, initialVariantId]);

  const activeCatalogItem = useMemo<CatalogItem | null>(() => {
    if (!group || !activeVariant) return null;
    return {
      id: activeVariant.itemId,
      itemCode: activeVariant.slNo,
      name: activeVariant.name,
      brand: activeVariant.brand,
      category: group.category,
      defaultUnit: activeVariant.defaultUnit,
      stockStatus: activeVariant.stockStatus,
      isOutOfStock: activeVariant.isOutOfStock,
      note: activeVariant.note ?? group.note,
      image: activeVariant.image ?? group.image,
      imageUrl: activeVariant.imageUrl ?? group.imageUrl,
      material: activeVariant.material,
      colour: activeVariant.colour,
      currentStock: activeVariant.currentStock,
    };
  }, [group, activeVariant]);

  const presets = useMemo(
    () => (activeCatalogItem ? getSizeSpecPresets(activeCatalogItem) : []),
    [activeCatalogItem],
  );

  const relatedSuggestions = useMemo(() => {
    if (!group) return [];
    return getRelatedGroupedProducts(group, allGroups, activeVariant ?? undefined, 3);
  }, [group, allGroups, activeVariant]);

  useEffect(() => {
    if (group) {
      const startVariant =
        group.variants.find((v) => v.id === initialVariantId) ?? group.variants[0];
      setSelectedVariantId(startVariant.id);
      setQty(1);
      setUnit(startVariant.defaultUnit);
      setSelectedPreset('');
    }
  }, [group, initialVariantId]);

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
    onAddToQuote(relItem, 1, relVariant.defaultUnit, undefined, relVariant);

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

  const isOutOfStock = Boolean(
    activeVariant.isOutOfStock || activeVariant.stockStatus === 'Out of Stock',
  );
  const resolvedSpec = selectedPreset;

  const handleVariantChange = (nextVariant: ProductVariant) => {
    setSelectedVariantId(nextVariant.id);
    setUnit(nextVariant.defaultUnit);
    if (selectedPreset) {
      const nextPresets = getSizeSpecPresets({
        ...activeCatalogItem,
        id: nextVariant.itemId,
        itemCode: nextVariant.slNo,
        name: nextVariant.name,
        brand: nextVariant.brand,
        defaultUnit: nextVariant.defaultUnit,
        material: nextVariant.material,
        colour: nextVariant.colour,
      });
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
      unit,
      resolvedSpec || undefined,
      activeVariant,
    );
    onClose();
  };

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
                {group.name}
              </h3>
              <ProductBadgePill
                badge={activeVariant.badge ?? group.badge}
                t={t}
                onDarkHeader
              />
            </div>
            {group.variants.length > 1 && (
              <p className="text-xs text-[#F7F4EC]/80 mt-0.5">
                {[activeVariant.material, activeVariant.colour].filter(Boolean).join(' · ') ||
                  activeVariant.label}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product specification modal"
            className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-[#F7F4EC]/80 hover:text-white hover:bg-[#122D21] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          <ProductImage item={activeCatalogItem} variant="modal" />

          {/* Interactive Material / Colour Variant Selector */}
          {group.variants.length > 1 && (
            <div className="bg-white border border-[#DDD7C8] rounded-lg px-4 py-3">
              <VariantSelector
                group={group}
                activeVariant={activeVariant}
                onSelectVariant={handleVariantChange}
                t={t}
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

            <div className="bg-white border border-[#DDD7C8] rounded-lg p-3.5">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/55">
                {t.modal.brandType}
              </dt>
              <dd className="font-medium text-[#1B4332] mt-1">{activeVariant.brand}</dd>
            </div>

            <div className="bg-white border border-[#DDD7C8] rounded-lg p-3.5">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/55">
                {t.modal.standardUnit}
              </dt>
              <dd className="font-medium text-[#161917] mt-1">{activeVariant.defaultUnit}</dd>
            </div>

            <div className="bg-white border border-[#DDD7C8] rounded-lg p-3.5">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/55">
                {t.modal.pricingAvailability}
              </dt>
              <dd className="mt-1.5 flex flex-wrap items-center gap-2">
                <StockStatusBadge status={activeVariant.stockStatus} t={t} variant="pill" compact />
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
            {/* Optional Size / Spec Selector */}
            {presets.length > 0 && (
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
                        className={`px-3 min-h-[36px] py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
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
            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#DDD7C8]/75">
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
                    onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                    aria-label="Decrease quantity"
                    className="px-3 h-full hover:bg-[#EFECE2] text-[#161917] transition-colors"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    id="modal-qty-input"
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setQty(Number.isFinite(val) && val > 0 ? val : 1);
                    }}
                    className="w-full text-center text-sm font-semibold tabular-nums bg-transparent focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQty((prev) => prev + 1)}
                    aria-label="Increase quantity"
                    className="px-3 h-full hover:bg-[#EFECE2] text-[#161917] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="modal-unit-select"
                  className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/60 mb-1.5"
                >
                  {t.modal.unit}
                </label>
                <select
                  id="modal-unit-select"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as UnitOption)}
                  className="w-full h-11 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-3 text-sm font-medium text-[#161917] focus:outline-none focus:border-[#1B4332]"
                >
                  {STANDARD_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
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
              <span>{isOutOfStock ? t.catalog.requestStock : t.modal.requestPriceBtn}</span>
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
