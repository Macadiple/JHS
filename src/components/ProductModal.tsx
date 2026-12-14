import { useEffect, useMemo, useRef, useState } from 'react';
import { BellPlus, MapPin, Minus, Plus, X } from 'lucide-react';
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
import { formatBdtPrice } from '../utils/productGrouping';
import { ProductImage } from './ProductImage';
import { StockStatusBadge } from './StockStatusBadge';
import { VariantSelector } from './VariantSelector';

interface ProductModalProps {
  t: Translations;
  language: Language;
  group: GroupedCatalogProduct | null;
  initialVariantId?: string;
  onClose: () => void;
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
  initialVariantId,
  onClose,
  onAddToQuote,
}: ProductModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState<UnitOption>('Piece');
  const [selectedPreset, setSelectedPreset] = useState<string>('');
  const [isCustomSpec, setIsCustomSpec] = useState(false);
  const [customSpec, setCustomSpec] = useState('');
  const [pricePulse, setPricePulse] = useState(false);
  const pricePulseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pricePulseTimerRef.current !== null) {
        window.clearTimeout(pricePulseTimerRef.current);
      }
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
      imageUrl: activeVariant.imageUrl ?? group.imageUrl,
      material: activeVariant.material,
      colour: activeVariant.colour,
      price: activeVariant.price,
      currentStock: activeVariant.currentStock,
    };
  }, [group, activeVariant]);

  const presets = useMemo(
    () => (activeCatalogItem ? getSizeSpecPresets(activeCatalogItem) : []),
    [activeCatalogItem],
  );

  useEffect(() => {
    if (group) {
      const startVariant =
        group.variants.find((v) => v.id === initialVariantId) ?? group.variants[0];
      setSelectedVariantId(startVariant.id);
      setQty(1);
      setUnit(startVariant.defaultUnit);
      setSelectedPreset('');
      setIsCustomSpec(false);
      setCustomSpec('');
      setPricePulse(false);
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

  const isOutOfStock = Boolean(
    activeVariant.isOutOfStock || activeVariant.stockStatus === 'Out of Stock',
  );
  const resolvedSpec = isCustomSpec ? customSpec.trim() : selectedPreset;
  const formattedPrice = formatBdtPrice(activeVariant.price);

  const handleVariantChange = (nextVariant: ProductVariant) => {
    const priceChanged = nextVariant.price !== activeVariant.price;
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
    if (priceChanged && nextVariant.price !== null) {
      if (pricePulseTimerRef.current !== null) {
        window.clearTimeout(pricePulseTimerRef.current);
      }
      setPricePulse(true);
      pricePulseTimerRef.current = window.setTimeout(() => {
        setPricePulse(false);
        pricePulseTimerRef.current = null;
      }, 380);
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
              data-testid="modal-sl-code"
              className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F7F4EC]/75 tabular-nums"
            >
              {t.modal.stockCatalogPrefix} SL {activeVariant.slNo}
            </p>
            <h3
              id="product-modal-title"
              className="font-slab font-bold text-xl sm:text-2xl text-white mt-1 leading-snug"
            >
              {group.name}
            </h3>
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
            className="p-1.5 rounded-md text-[#F7F4EC]/80 hover:text-white hover:bg-[#122D21] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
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

            <div
              className={`bg-white border rounded-lg p-3.5 transition-colors duration-200 ${
                pricePulse ? 'border-[#1B4332] bg-[#1B4332]/5' : 'border-[#DDD7C8]'
              }`}
            >
              <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/55">
                {t.modal.pricingAvailability}
              </dt>
              <dd className="mt-1.5 flex flex-wrap items-center gap-2">
                <StockStatusBadge status={activeVariant.stockStatus} t={t} compact />
                {formattedPrice ? (
                  <span
                    data-testid="modal-variant-price"
                    className="text-sm font-bold text-[#1B4332] tabular-nums"
                  >
                    {formattedPrice} / {activeVariant.defaultUnit}
                  </span>
                ) : (
                  <span
                    data-testid="modal-variant-price"
                    className="text-xs font-medium text-[#161917]/75"
                  >
                    {t.catalog.quoteForRate}
                  </span>
                )}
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

          {/* Add to Quote Form with Size / Spec Selector */}
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-[#DDD7C8] rounded-lg p-4 space-y-4"
          >
            {/* Optional Size / Spec Selector */}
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
                  const active = !isCustomSpec && selectedPreset === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setIsCustomSpec(false);
                        setSelectedPreset((prev) => (prev === preset ? '' : preset));
                      }}
                      aria-pressed={active}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332]'
                          : 'bg-[#F7F4EC] text-[#161917] border-[#DDD7C8] hover:border-[#1B4332]'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    setIsCustomSpec((prev) => !prev);
                    setSelectedPreset('');
                  }}
                  aria-pressed={isCustomSpec}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                    isCustomSpec
                      ? 'bg-[#161917] text-[#F7F4EC] border-[#161917]'
                      : 'bg-white text-[#161917]/80 border-dashed border-[#161917]/35 hover:border-[#161917]'
                  }`}
                >
                  {t.modal.otherCustomSpec}
                </button>
              </div>

              {isCustomSpec && (
                <input
                  type="text"
                  value={customSpec}
                  onChange={(e) => setCustomSpec(e.target.value)}
                  aria-label="Custom size or specification"
                  placeholder={t.modal.customSpecPlaceholder}
                  className="mt-2.5 w-full h-9 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-3 text-xs text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332]"
                />
              )}
            </div>

            {/* Quantity & Unit */}
            <div className="grid grid-cols-2 gap-3 pt-1 border-t border-[#DDD7C8]/75">
              <div>
                <label
                  htmlFor="modal-qty-input"
                  className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#161917]/60 mb-1.5"
                >
                  {t.modal.quantity}
                </label>
                <div className="flex items-center border border-[#DDD7C8] rounded-md bg-[#F7F4EC]/70 overflow-hidden h-10">
                  <button
                    type="button"
                    onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                    aria-label="Decrease quantity"
                    className="px-2.5 h-full hover:bg-[#EFECE2] text-[#161917] transition-colors"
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
                    className="px-2.5 h-full hover:bg-[#EFECE2] text-[#161917] transition-colors"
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
                  className="w-full h-10 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-3 text-sm font-medium text-[#161917] focus:outline-none focus:border-[#1B4332]"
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
              className={`cursor-hammer w-full h-11 text-white font-semibold text-sm rounded-md transition-colors inline-flex items-center justify-center gap-2 ${
                isOutOfStock
                  ? 'bg-[#1B4332] hover:bg-[#122D21]'
                  : 'bg-[#C1292E] hover:bg-[#9E1E22]'
              }`}
            >
              {isOutOfStock && <BellPlus className="w-4 h-4 shrink-0" aria-hidden="true" />}
              <span>{isOutOfStock ? t.catalog.requestStock : t.modal.addToQuoteList}</span>
            </button>
          </form>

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
