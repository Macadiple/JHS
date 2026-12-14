import { useEffect, useState } from 'react';
import {
  Copy,
  Mail,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATALOG_BY_ID,
  STANDARD_UNITS,
  STORE_INFO,
  getSizeSpecPresets,
  type CatalogItem,
  type UnitOption,
} from '../data/catalog';
import { SHOP_WHATSAPP_NUMBER } from '../config/store';
import type { Translations } from '../data/translations';
import {
  buildMailtoQuoteHref,
  buildWhatsAppQuoteMessage,
  buildWhatsAppUrl,
  formatBdtAmount,
  formatQuoteVariantLabel,
  type CustomerMode,
  type QuoteEntry,
} from '../utils/catalogLogic';

interface QuoteDrawerProps {
  t: Translations;
  catalogById: Record<string, CatalogItem>;
  isOpen: boolean;
  onClose: () => void;
  entries: QuoteEntry[];
  referenceNumber: string;
  customerMode: CustomerMode;
  customerName: string;
  onCustomerNameChange: (val: string) => void;
  projectRef: string;
  onProjectRefChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  onUpdateQty: (index: number, delta: number) => void;
  onUpdateUnit: (index: number, unit: UnitOption) => void;
  onUpdateSizeSpec: (index: number, sizeSpec: string) => void;
  onRemoveItem: (index: number) => void;
  onClearAll: () => void;
  onOpenInquirySheet: () => void;
  onCopyText: (text: string, successMessage: string) => void;
  onNotify: (message: string) => void;
}

const CUSTOM_SENTINEL = '__CUSTOM__';

export function QuoteDrawer({
  t,
  catalogById,
  isOpen,
  onClose,
  entries,
  referenceNumber,
  customerMode,
  customerName,
  onCustomerNameChange,
  projectRef,
  onProjectRefChange,
  notes,
  onNotesChange,
  onUpdateQty,
  onUpdateUnit,
  onUpdateSizeSpec,
  onRemoveItem,
  onClearAll,
  onOpenInquirySheet,
  onCopyText,
  onNotify,
}: QuoteDrawerProps) {
  const [customSpecModeRows, setCustomSpecModeRows] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (entries.length === 0) {
      setCustomSpecModeRows({});
    }
  }, [entries.length]);

  const dropCustomSpecRowIndex = (removedIdx: number) => {
    setCustomSpecModeRows((prev) => {
      const next: Record<number, boolean> = {};
      for (const [key, val] of Object.entries(prev)) {
        const numKey = Number(key);
        if (!val || Number.isNaN(numKey) || numKey === removedIdx) continue;
        next[numKey > removedIdx ? numKey - 1 : numKey] = true;
      }
      return next;
    });
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const whatsAppMessage = buildWhatsAppQuoteMessage({
    entries,
    referenceNumber,
    customerMode,
    customerName,
    projectRef,
    notes,
    catalogById,
  });

  const whatsAppUrl = buildWhatsAppUrl(whatsAppMessage, SHOP_WHATSAPP_NUMBER);

  const mailtoHref = buildMailtoQuoteHref({
    entries,
    customerMode,
    referenceNumber,
    customerName,
    projectRef,
    notes,
    catalogById,
  });

  const handleCopyMessage = () => {
    if (entries.length === 0) {
      onNotify('Add at least one item before copying your Quote List.');
      return;
    }
    onCopyText(whatsAppMessage, 'Formatted quote message copied to clipboard.');
  };

  const handleWhatsAppFallbackClick = () => {
    if (entries.length === 0) {
      onNotify('Add at least one item before sending a quote.');
      return;
    }
    onCopyText(
      whatsAppMessage,
      'WhatsApp number not added yet — formatted quote copied to clipboard!',
    );
  };

  const handlePrintPreview = () => {
    if (entries.length === 0) {
      onNotify('Add at least one item before opening the Enquiry Sheet.');
      return;
    }
    onOpenInquirySheet();
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="no-print fixed inset-0 z-50 bg-[#161917]/65 backdrop-blur-[2px] flex justify-end"
    >
      <div className="bg-[#F7F4EC] text-[#161917] w-full max-w-md h-full flex flex-col border-l border-[#DDD7C8] shadow-2xl">
        {/* Drawer Header */}
        <div className="bg-[#1B4332] text-[#F7F4EC] px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="quote-drawer-title"
              className="font-slab font-bold text-xl text-white tracking-tight"
            >
              {t.drawer.title}
            </h2>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#F7F4EC]/75 mt-0.5 tabular-nums">
              {referenceNumber} ·{' '}
              {customerMode === 'trade' ? t.drawer.tradeBadge : t.drawer.retailBadge}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quote List drawer"
            className="p-2 rounded-md text-[#F7F4EC]/80 hover:text-white hover:bg-[#122D21] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items Container */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {entries.length === 0 ? (
            <div className="bg-white border border-dashed border-[#DDD7C8] rounded-xl p-8 text-center">
              <h3 className="font-slab font-bold text-lg text-[#161917]">
                {t.drawer.emptyTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#161917]/65 mt-2 leading-relaxed">
                {t.drawer.emptySubtext}
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-xs pb-1">
                <span className="font-medium text-[#161917]/70 tabular-nums">
                  {entries.length}{' '}
                  {entries.length === 1
                    ? t.drawer.lineItemSingular
                    : t.drawer.lineItemPlural}{' '}
                  {t.drawer.selectedWord}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCustomSpecModeRows({});
                    onClearAll();
                  }}
                  className="text-[#C1292E] font-semibold hover:underline"
                >
                  {t.drawer.clearAll}
                </button>
              </div>

              {entries.map((entry, idx) => {
                const item = catalogById[entry.itemId] ?? CATALOG_BY_ID[entry.itemId];
                if (!item) return null;
                const presets = getSizeSpecPresets(item);
                const currentSpec = entry.sizeSpec ?? '';
                const isCustomValue =
                  Boolean(customSpecModeRows[idx]) ||
                  (currentSpec.length > 0 && !presets.includes(currentSpec));
                const selectValue = isCustomValue ? CUSTOM_SENTINEL : currentSpec;
                const isRestock = Boolean(
                  entry.restockInquiry || item.isOutOfStock || item.stockStatus === 'Out of Stock',
                );
                const slCode = entry.slNo || item.itemCode;
                const variantLabel = formatQuoteVariantLabel(entry);
                const unitPrice =
                  typeof entry.unitPrice === 'number' && entry.unitPrice > 0
                    ? entry.unitPrice
                    : typeof item.price === 'number' && item.price > 0
                      ? item.price
                      : null;

                return (
                  <div
                    key={`${entry.itemId}-${entry.material ?? ''}-${entry.colour ?? ''}-${entry.unit}-${idx}`}
                    data-testid="quote-drawer-item"
                    className={`bg-white border rounded-lg p-3.5 space-y-2.5 ${
                      isRestock ? 'border-[#C1292E]/40' : 'border-[#DDD7C8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-[#1B4332] tabular-nums">
                          SL #{slCode} · {item.brand}
                        </div>
                        <div className="font-semibold text-sm text-[#161917] mt-0.5 leading-snug">
                          {item.name}
                        </div>
                        {variantLabel && (
                          <div
                            data-testid="drawer-variant-label"
                            className="text-[11px] font-semibold text-[#161917]/75 mt-0.5"
                          >
                            {entry.material && (
                              <span>
                                {t.catalog.materialLabel} {entry.material}
                              </span>
                            )}
                            {entry.material && entry.colour && <span> · </span>}
                            {entry.colour && (
                              <span>
                                {t.catalog.colourLabel} {entry.colour}
                              </span>
                            )}
                          </div>
                        )}
                        <div className="text-[11px] mt-1 tabular-nums">
                          {unitPrice !== null ? (
                            <span className="font-semibold text-[#1B4332]">
                              {formatBdtAmount(unitPrice)} / {entry.unit}
                              <span className="text-[#161917]/60 font-medium">
                                {' '}
                                · {t.catalog.estSubtotal}: {formatBdtAmount(unitPrice * entry.qty)}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[#161917]/55">{t.catalog.rateOnQuote}</span>
                          )}
                        </div>
                        {isRestock && (
                          <span
                            data-testid="drawer-restock-note"
                            className="inline-flex items-center mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#C1292E]/10 text-[#C1292E] border border-[#C1292E]/35"
                          >
                            {t.catalog.stockRequestTag}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          dropCustomSpecRowIndex(idx);
                          onRemoveItem(idx);
                        }}
                        aria-label={`Remove ${item.name} from Quote List`}
                        className="p-1.5 text-[#161917]/45 hover:text-[#C1292E] transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Editable Compact Size / Spec Control */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`drawer-spec-select-${idx}`}
                          className="text-[11px] font-medium text-[#161917]/60 shrink-0"
                        >
                          {t.drawer.sizeSpecLabel}
                        </label>
                        <select
                          id={`drawer-spec-select-${idx}`}
                          aria-label={`Size or spec for ${item.name}`}
                          value={selectValue}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === CUSTOM_SENTINEL) {
                              setCustomSpecModeRows((prev) => ({ ...prev, [idx]: true }));
                              if (presets.includes(currentSpec)) {
                                onUpdateSizeSpec(idx, '');
                              }
                            } else {
                              setCustomSpecModeRows((prev) => ({ ...prev, [idx]: false }));
                              onUpdateSizeSpec(idx, val);
                            }
                          }}
                          className="h-8 max-w-[205px] bg-[#F7F4EC]/80 border border-[#DDD7C8] rounded-md px-2 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332]"
                        >
                          <option value="">{t.drawer.standardAny}</option>
                          {presets.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                          <option value={CUSTOM_SENTINEL}>{t.drawer.customOption}</option>
                        </select>
                      </div>

                      {isCustomValue && (
                        <input
                          type="text"
                          value={currentSpec}
                          onChange={(e) => onUpdateSizeSpec(idx, e.target.value)}
                          aria-label={`Custom size or spec for ${item.name}`}
                          placeholder={t.drawer.customSpecPlaceholder}
                          className="w-full h-8 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-2.5 text-xs text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332]"
                        />
                      )}
                    </div>

                    {/* Quantity +/- and Unit */}
                    <div className="flex items-center justify-between gap-3 pt-1">
                      <div className="inline-flex items-center border border-[#DDD7C8] rounded-md bg-[#F7F4EC]/70">
                        <button
                          type="button"
                          onClick={() => {
                            if (entry.qty <= 1) {
                              dropCustomSpecRowIndex(idx);
                            }
                            onUpdateQty(idx, -1);
                          }}
                          aria-label={`Decrease quantity for ${item.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center hover:text-[#C1292E] transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold tabular-nums">
                          {entry.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(idx, 1)}
                          aria-label={`Increase quantity for ${item.name}`}
                          className="w-8 h-8 inline-flex items-center justify-center hover:text-[#1B4332] transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <select
                        aria-label={`Change unit for ${item.name}`}
                        value={entry.unit}
                        onChange={(e) => onUpdateUnit(idx, e.target.value as UnitOption)}
                        className="h-8 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-2 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332]"
                      >
                        {STANDARD_UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        {/* Footer Controls & Export Actions */}
        <div className="bg-white border-t border-[#DDD7C8] p-5 space-y-3 shrink-0">
          {(() => {
            let pricedSubtotal = 0;
            let pricedCount = 0;
            for (const entry of entries) {
              const item = catalogById[entry.itemId] ?? CATALOG_BY_ID[entry.itemId];
              const unitPrice =
                typeof entry.unitPrice === 'number' && entry.unitPrice > 0
                  ? entry.unitPrice
                  : typeof item?.price === 'number' && item.price > 0
                    ? item.price
                    : null;
              if (unitPrice !== null) {
                pricedSubtotal += unitPrice * entry.qty;
                pricedCount += 1;
              }
            }
            if (pricedCount === 0) return null;
            return (
              <div
                data-testid="drawer-estimated-subtotal"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#F7F4EC] border border-[#DDD7C8] text-xs"
              >
                <span className="font-medium text-[#161917]/75">
                  {t.catalog.estSubtotal}
                  {pricedCount < entries.length ? ` (${pricedCount}/${entries.length})` : ''}
                </span>
                <span className="font-slab font-bold text-sm text-[#1B4332] tabular-nums">
                  {formatBdtAmount(pricedSubtotal)}
                </span>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 gap-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => onCustomerNameChange(e.target.value)}
                aria-label="Client or company name"
                placeholder={t.drawer.companyPlaceholder}
                className="w-full h-9 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-3 text-xs text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332]"
              />
              <input
                type="text"
                value={projectRef}
                onChange={(e) => onProjectRefChange(e.target.value)}
                aria-label="Project or site reference"
                placeholder={t.drawer.projectRefPlaceholder}
                className="w-full h-9 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-3 text-xs text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332]"
              />
            </div>
            <input
              type="text"
              value={notes}
              onChange={(e) => onNotesChange(e.target.value)}
              aria-label="Additional quote notes"
              placeholder={t.drawer.notesPlaceholder}
              className="w-full h-9 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-3 text-xs text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332]"
            />
          </div>

          <div className="space-y-2">
            {/* Primary Row: Direct One-Tap WhatsApp Send + Copy Message */}
            <div className="flex items-stretch gap-2">
              {entries.length > 0 && whatsAppUrl ? (
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="whatsapp-direct-send-link"
                  onClick={() => onNotify('Opening WhatsApp with your formatted quote...')}
                  className="flex-1 h-11 bg-[#1B4332] hover:bg-[#122D21] text-white font-semibold text-xs sm:text-sm px-4 rounded-md transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.drawer.sendWhatsApp}</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={entries.length === 0}
                  onClick={handleWhatsAppFallbackClick}
                  className="flex-1 h-11 bg-[#1B4332] hover:bg-[#122D21] disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-xs sm:text-sm px-4 rounded-md transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.drawer.sendWhatsApp}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyMessage}
                aria-label={t.drawer.copyMessage}
                title={t.drawer.copyMessage}
                className="h-11 px-3 bg-[#EFECE2] hover:bg-[#DDD7C8] text-[#161917] border border-[#DDD7C8] rounded-md transition-colors inline-flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
              >
                <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{t.drawer.copyMessage}</span>
              </button>
            </div>

            {/* Secondary Row: Email Quote + Print Corporate Inquiry Sheet */}
            <div className="grid grid-cols-2 gap-2">
              {entries.length > 0 ? (
                <a
                  href={mailtoHref}
                  onClick={() => onNotify(`Opening email draft to ${STORE_INFO.email}`)}
                  className="h-10 bg-[#C1292E] hover:bg-[#9E1E22] text-white font-semibold text-xs px-3 rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.drawer.emailQuote}</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="h-10 bg-[#C1292E]/45 text-white font-semibold text-xs px-3 rounded-md cursor-not-allowed inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.drawer.emailQuote}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handlePrintPreview}
                className="h-10 bg-[#EFECE2] hover:bg-[#DDD7C8] text-[#161917] font-semibold text-xs px-3 rounded-md border border-[#DDD7C8] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.drawer.printInquirySheet}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
