import { useEffect, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Camera,
  ChevronDown,
  ChevronUp,
  Copy,
  Mail,
  MessageCircle,
  Minus,
  Package,
  Plus,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATALOG_BY_ID,
  getSizeSpecPresets,
  type CatalogItem,
  type GroupedCatalogProduct,
  type ProductVariant,
  type UnitOption,
} from '../data/catalog';
import { SHOP_INFO } from '../data/shopInfo';
import type { Language, Translations } from '../data/translations';
import {
  buildMailtoQuoteHref,
  buildSendPhotoWhatsAppUrl,
  buildWhatsAppQuoteMessage,
  buildWhatsAppUrl,
  findGroupForQuoteEntry,
  findMatchingVariantInGroup,
  formatQuoteItemDisplayName,
  formatQuoteVariantLabel,
  hasQuoteEntryMultipleVariants,
  resolveQuoteEntryThumbnailUrl,
  toBengaliDigits,
  trackAnalyticsEvent,
  type QuoteEntry,
} from '../utils/catalogLogic';
import {
  areAvailableSizesCoveredByVariants,
  getVariantDisplayDetail,
} from '../utils/productGrouping';
import { getAllowedUnitsForProduct } from '../utils/sheetSync';
import {
  formatDefaultSavedQuoteLabel,
  type SavedQuote,
} from '../utils/savedQuotes';
import { SavedQuotesPanel } from './SavedQuotesPanel';

interface QuoteDrawerProps {
  t: Translations;
  language: Language;
  catalogById: Record<string, CatalogItem>;
  allGroups: GroupedCatalogProduct[];
  isOpen: boolean;
  onClose: () => void;
  entries: QuoteEntry[];
  referenceNumber: string;
  customerName: string;
  onCustomerNameChange: (val: string) => void;
  customerPhone: string;
  onCustomerPhoneChange: (val: string) => void;
  projectRef: string;
  onProjectRefChange: (val: string) => void;
  notes: string;
  onNotesChange: (val: string) => void;
  hasSavedBuyerDetails: boolean;
  onClearSavedBuyerDetails: () => void;
  onUpdateQty: (index: number, delta: number) => void;
  onSetQty: (index: number, qty: number) => void;
  onUpdateUnit: (index: number, unit: UnitOption) => void;
  onUpdateSizeSpec: (index: number, sizeSpec: string) => void;
  onUpdateSize: (index: number, selectedSize: string) => void;
  onUpdateThickness: (index: number, selectedThickness: string) => void;
  onDuplicateItem: (index: number) => { insertedIndex: number; hasVariantSelect: boolean };
  onUpdateVariant: (index: number, group: GroupedCatalogProduct, variant: ProductVariant) => void;
  onRemoveItem: (index: number) => void;
  onClearAll: () => void;
  onCopyText: (text: string, successMessage: string) => void;
  onOpenInquirySheet: () => void;
  savedQuotes: SavedQuote[];
  onSaveCurrentQuote: (label: string) => void;
  onAutoSaveSentQuote: () => void;
  onReorderSavedQuote: (quote: SavedQuote, mode: 'replace' | 'merge') => void;
  onRenameSavedQuote: (id: string, nextLabel: string) => void;
  onDeleteSavedQuote: (id: string) => void;
  onClearAllSavedQuotes: () => void;
  searchQuery?: string;
  onNotify: (message: string) => void;
}

export function QuoteDrawer({
  t,
  language,
  catalogById,
  allGroups,
  isOpen,
  onClose,
  entries,
  referenceNumber,
  customerName,
  onCustomerNameChange,
  customerPhone,
  onCustomerPhoneChange,
  projectRef,
  onProjectRefChange,
  notes,
  onNotesChange,
  hasSavedBuyerDetails,
  onClearSavedBuyerDetails,
  onUpdateQty,
  onSetQty,
  onUpdateUnit,
  onUpdateSizeSpec,
  onUpdateSize,
  onUpdateThickness,
  onDuplicateItem,
  onUpdateVariant,
  onRemoveItem,
  onClearAll,
  onCopyText,
  onOpenInquirySheet,
  savedQuotes,
  onSaveCurrentQuote,
  onAutoSaveSentQuote,
  onReorderSavedQuote,
  onRenameSavedQuote,
  onDeleteSavedQuote,
  onClearAllSavedQuotes,
  searchQuery = '',
  onNotify,
}: QuoteDrawerProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [qtyDrafts, setQtyDrafts] = useState<Record<number, string>>({});
  const [failedThumbUrls, setFailedThumbUrls] = useState<Record<string, boolean>>({});
  const [saveFormOpen, setSaveFormOpen] = useState(false);
  const [saveLabelDraft, setSaveLabelDraft] = useState('');
  const clearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      setQtyDrafts({});
      setSaveFormOpen(false);
      if (clearTimerRef.current) {
        window.clearTimeout(clearTimerRef.current);
        clearTimerRef.current = null;
      }
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) {
        window.clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const whatsAppMessage = buildWhatsAppQuoteMessage({
    entries,
    referenceNumber,
    customerName,
    customerPhone,
    projectRef,
    notes,
    catalogById,
  });

  const whatsAppUrl = buildWhatsAppUrl(whatsAppMessage, SHOP_INFO.whatsappNumber);

  const mailtoHref = buildMailtoQuoteHref({
    entries,
    referenceNumber,
    customerName,
    customerPhone,
    projectRef,
    notes,
    catalogById,
  });

  const handleCopyMessage = () => {
    if (entries.length === 0) {
      onNotify(t.drawer.emptyActionToast);
      return;
    }
    onCopyText(whatsAppMessage, t.drawer.copiedToast);
  };

  const handleWhatsAppFallbackClick = () => {
    if (entries.length === 0) {
      onNotify(t.drawer.emptyActionToast);
      return;
    }
    trackAnalyticsEvent('send_quote_whatsapp');
    onCopyText(whatsAppMessage, t.drawer.copiedToast);
  };

  const handlePrintQuote = () => {
    if (entries.length === 0) {
      onNotify(t.drawer.emptyActionToast);
      return;
    }
    onAutoSaveSentQuote();
    onOpenInquirySheet();
  };

  const handleOpenSaveForm = () => {
    if (entries.length === 0) {
      onNotify(t.drawer.emptyActionToast);
      return;
    }
    setSaveLabelDraft(formatDefaultSavedQuoteLabel(referenceNumber, language));
    setSaveFormOpen(true);
  };

  const handleConfirmSaveQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      saveLabelDraft.trim() || formatDefaultSavedQuoteLabel(referenceNumber, language);
    onSaveCurrentQuote(label);
    setSaveFormOpen(false);
  };

  const handleClearClick = () => {
    if (confirmClear) {
      if (clearTimerRef.current) {
        window.clearTimeout(clearTimerRef.current);
        clearTimerRef.current = null;
      }
      setConfirmClear(false);
      setQtyDrafts({});
      onClearAll();
      return;
    }
    setConfirmClear(true);
    clearTimerRef.current = window.setTimeout(() => {
      setConfirmClear(false);
      clearTimerRef.current = null;
    }, 3000);
  };

  const handleQtyInputChange = (idx: number, raw: string) => {
    const digitsOnly = raw.replace(/[^\d]/g, '');
    setQtyDrafts((prev) => ({ ...prev, [idx]: digitsOnly }));
    if (digitsOnly !== '') {
      const parsed = parseInt(digitsOnly, 10);
      if (Number.isFinite(parsed) && parsed >= 1) {
        onSetQty(idx, parsed);
      }
    }
  };

  const handleQtyInputBlur = (idx: number, currentQty: number) => {
    const draft = qtyDrafts[idx];
    if (draft !== undefined) {
      const parsed = parseInt(draft, 10);
      if (Number.isFinite(parsed) && parsed >= 1) {
        onSetQty(idx, parsed);
      } else {
        onSetQty(idx, Math.max(1, currentQty));
      }
      setQtyDrafts((prev) => {
        const next = { ...prev };
        delete next[idx];
        return next;
      });
    }
  };

  if (!isOpen) return null;

  const formattedCount = language === 'bn' ? toBengaliDigits(entries.length) : String(entries.length);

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
              className="font-slab font-bold text-[22px] sm:text-[25px] text-white tracking-tight"
            >
              {t.drawer.title}
            </h2>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#F7F4EC]/75 mt-0.5 tabular-nums">
              {referenceNumber} · {t.drawer.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.drawer.closeDrawerAria}
            className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-md text-[#F7F4EC]/80 hover:text-white hover:bg-[#122D21] transition-colors cursor-pointer"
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
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pb-1">
                <span className="font-medium text-[#161917]/70 tabular-nums">
                  {formattedCount}{' '}
                  {entries.length === 1
                    ? t.drawer.lineItemSingular
                    : t.drawer.lineItemPlural}{' '}
                  {t.drawer.selectedWord}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="quote-save-btn"
                    onClick={handleOpenSaveForm}
                    className="min-h-[44px] sm:min-h-[36px] inline-flex items-center gap-1 font-semibold text-[#1B4332] hover:underline px-2 py-1 rounded cursor-pointer"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{t.drawer.saveThisQuote}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="quote-clear-all-btn"
                    data-confirming={confirmClear ? 'true' : 'false'}
                    onClick={handleClearClick}
                    className={`min-h-[44px] sm:min-h-[36px] font-semibold transition-colors cursor-pointer rounded px-2 py-1 ${
                      confirmClear
                        ? 'bg-[#C1292E] text-white'
                        : 'text-[#C1292E] hover:underline'
                    }`}
                  >
                    {confirmClear ? t.drawer.clearAllConfirm : t.drawer.clearAll}
                  </button>
                </div>
              </div>

              {saveFormOpen && (
                <form
                  onSubmit={handleConfirmSaveQuote}
                  data-testid="save-quote-form"
                  className="bg-white border border-[#1B4332]/35 rounded-lg p-3 space-y-2"
                >
                  <label
                    htmlFor="save-quote-label-input"
                    className="block text-[11px] font-semibold text-[#1B4332]"
                  >
                    {t.drawer.saveThisQuote}
                  </label>
                  <input
                    id="save-quote-label-input"
                    type="text"
                    maxLength={120}
                    value={saveLabelDraft}
                    onChange={(e) => setSaveLabelDraft(e.target.value)}
                    placeholder={t.drawer.saveLabelPlaceholder}
                    className="w-full min-h-[44px] bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-3 text-xs text-[#161917] focus:outline-none focus:border-[#1B4332]"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      data-testid="confirm-save-quote-btn"
                      className="min-h-[44px] px-3.5 rounded-md bg-[#1B4332] hover:bg-[#122D21] text-white text-xs font-semibold cursor-pointer"
                    >
                      {t.drawer.saveBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSaveFormOpen(false)}
                      className="min-h-[44px] px-3 rounded-md bg-[#EFECE2] hover:bg-[#DDD7C8] text-[#161917] text-xs font-medium cursor-pointer"
                    >
                      {t.drawer.cancelBtn}
                    </button>
                  </div>
                </form>
              )}

              {entries.map((entry, idx) => {
                const liveItem = entry.unlisted ? undefined : catalogById[entry.itemId];
                const fallbackItem = liveItem ?? (entry.savedName ? undefined : CATALOG_BY_ID[entry.itemId]);
                const isUnlisted = Boolean(entry.unlisted || (!liveItem && entry.savedName));
                const baseDisplayName = liveItem?.name ?? entry.savedName ?? fallbackItem?.name;
                if (!baseDisplayName) return null;
                const displayName = formatQuoteItemDisplayName(baseDisplayName, entry);
                const rawPresets = liveItem
                  ? getSizeSpecPresets(liveItem)
                  : fallbackItem
                    ? getSizeSpecPresets(fallbackItem)
                    : [];
                const presets =
                  entry.material &&
                  rawPresets.length === 1 &&
                  rawPresets[0].toLowerCase() === entry.material.trim().toLowerCase()
                    ? []
                    : rawPresets;
                const currentSpec = entry.sizeSpec ?? '';
                const selectValue = presets.includes(currentSpec) ? currentSpec : '';
                const isRestock =
                  !isUnlisted &&
                  Boolean(
                    entry.restockInquiry ||
                      liveItem?.isOutOfStock ||
                      liveItem?.stockStatus === 'Out of Stock' ||
                      fallbackItem?.isOutOfStock ||
                      fallbackItem?.stockStatus === 'Out of Stock',
                  );
                const variantLabel = formatQuoteVariantLabel(entry);
                const displayedQty = qtyDrafts[idx] ?? String(entry.qty);
                const matchingGroup = !isUnlisted
                  ? findGroupForQuoteEntry(entry, allGroups)
                  : undefined;
                const multiVariantGroup =
                  matchingGroup && matchingGroup.variants.length > 1 ? matchingGroup : undefined;
                const matchedVariant = multiVariantGroup
                  ? findMatchingVariantInGroup(entry, multiVariantGroup)
                  : undefined;
                const displayBrand = (
                  matchedVariant
                    ? matchedVariant.brand
                    : liveItem
                      ? liveItem.brand
                      : (entry.savedBrand ?? fallbackItem?.brand ?? '')
                ).trim();
                const hasDistinctVariantBrands = Boolean(
                  multiVariantGroup &&
                    new Set(
                      multiVariantGroup.variants
                        .map((v) => v.brand.trim().toLowerCase())
                        .filter(Boolean),
                    ).size > 1,
                );
                const resolvedCatalogItem = liveItem ?? fallbackItem;
                const rawAvailableSizes = !isUnlisted
                  ? (matchedVariant?.availableSizes ??
                      resolvedCatalogItem?.availableSizes ??
                      matchingGroup?.availableSizes ??
                      [])
                  : [];
                const availableSizes =
                  matchingGroup &&
                  areAvailableSizesCoveredByVariants(matchingGroup, rawAvailableSizes)
                    ? []
                    : rawAvailableSizes;
                const availableThicknesses = !isUnlisted
                  ? (matchedVariant?.availableThicknesses ??
                      resolvedCatalogItem?.availableThicknesses ??
                      matchingGroup?.availableThicknesses ??
                      [])
                  : [];
                const hasStructuredSizeOrThickness =
                  availableSizes.length > 0 || availableThicknesses.length > 0;
                const hasMultipleVariants = hasQuoteEntryMultipleVariants({
                  isUnlisted,
                  group: matchingGroup,
                  catalogItem: resolvedCatalogItem,
                  sizePresets: hasStructuredSizeOrThickness ? [] : presets,
                });
                const thumbnailUrl = resolveQuoteEntryThumbnailUrl(entry, {
                  catalogItem: resolvedCatalogItem,
                  group: matchingGroup,
                  matchedVariant,
                });
                const showThumbImage = Boolean(thumbnailUrl && !failedThumbUrls[thumbnailUrl]);
                const allowedUnits: UnitOption[] =
                  !isUnlisted && resolvedCatalogItem
                    ? getAllowedUnitsForProduct(resolvedCatalogItem)
                    : [entry.unit];
                const effectiveUnit: UnitOption = allowedUnits.includes(entry.unit)
                  ? entry.unit
                  : allowedUnits[0];
                const formatUnitDisplay = (u: UnitOption) =>
                  language === 'bn' ? (t.catalog.unitNames[u] ?? u) : u;
                const specSubtitleParts: string[] = [];
                if (entry.material) {
                  specSubtitleParts.push(`${t.catalog.materialLabel} ${entry.material}`);
                }
                if (entry.colour) {
                  specSubtitleParts.push(`${t.catalog.colourLabel} ${entry.colour}`);
                }
                if (entry.selectedSize) {
                  specSubtitleParts.push(`${t.drawer.sizeLabel}: ${entry.selectedSize}`);
                }
                if (entry.selectedThickness) {
                  specSubtitleParts.push(`${t.drawer.thicknessLabel}: ${entry.selectedThickness}`);
                }
                const showSpecSubtitle = Boolean(variantLabel || specSubtitleParts.length > 0);

                return (
                  <div
                    key={`${entry.itemId}-${entry.material ?? ''}-${entry.colour ?? ''}-${entry.finish ?? ''}-${entry.selectedSize ?? ''}-${entry.selectedThickness ?? ''}-${entry.sizeSpec ?? ''}-${idx}`}
                    data-testid="quote-drawer-item"
                    data-unlisted={isUnlisted ? 'true' : 'false'}
                    data-sl-no={entry.slNo || liveItem?.itemCode || fallbackItem?.itemCode || ''}
                    className={`bg-white border rounded-lg p-3.5 space-y-2.5 ${
                      isUnlisted
                        ? 'border-[#7A5410]/45'
                        : isRestock
                          ? 'border-[#C1292E]/40'
                          : 'border-[#DDD7C8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          data-testid="quote-item-thumbnail"
                          className={`w-11 h-11 rounded-md border border-[#1B4332]/10 shrink-0 overflow-hidden flex items-center justify-center ${
                            showThumbImage ? 'bg-white' : 'bg-[#F7F4EC]'
                          }`}
                        >
                          {showThumbImage && thumbnailUrl ? (
                            <img
                              src={thumbnailUrl}
                              alt={displayName}
                              loading="lazy"
                              onError={() =>
                                setFailedThumbUrls((prev) =>
                                  prev[thumbnailUrl] ? prev : { ...prev, [thumbnailUrl]: true },
                                )
                              }
                              className="w-full h-full object-contain p-0.5"
                            />
                          ) : (
                            <Package
                              className="w-5 h-5 text-[#1B4332]/35"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          {displayBrand && (
                            <div className="text-[11px] font-medium text-[#1B4332] truncate">
                              {displayBrand}
                            </div>
                          )}
                          <div
                            className={`font-semibold text-sm text-[#161917] leading-snug break-words ${
                              displayBrand ? 'mt-0.5' : ''
                            }`}
                          >
                            {displayName}
                          </div>
                          {showSpecSubtitle && (
                            <div
                              data-testid="drawer-variant-label"
                              className="text-[11px] font-semibold text-[#161917]/75 mt-0.5 break-words"
                            >
                              {specSubtitleParts.join(' · ')}
                            </div>
                          )}
                          {isUnlisted && (
                            <span
                              data-testid="drawer-unlisted-note"
                              className="inline-flex items-center mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#7A5410]/12 text-[#7A5410] border border-[#7A5410]/30"
                            >
                              {t.drawer.unlistedItemTag}
                            </span>
                          )}
                          {isRestock && (
                            <span
                              data-testid="drawer-restock-note"
                              className="inline-flex items-center mt-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#C1292E]/10 text-[#C1292E] border border-[#C1292E]/35"
                            >
                              {t.catalog.stockRequestTag}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="quote-remove-item-btn"
                        onClick={() => {
                          setQtyDrafts({});
                          onRemoveItem(idx);
                        }}
                        aria-label={`${t.drawer.removeItem} ${displayName}`}
                        title={t.drawer.removeItem}
                        className="p-2 min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#C1292E]/80 hover:text-[#C1292E] hover:bg-[#C1292E]/8 rounded-md transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Variant switcher for grouped multi-colour / multi-spec products */}
                    {multiVariantGroup && (
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`drawer-variant-select-${idx}`}
                          className="text-[11px] font-semibold text-[#161917]/65 shrink-0"
                        >
                          {t.drawer.variantLabel}
                        </label>
                        <select
                          id={`drawer-variant-select-${idx}`}
                          data-testid="quote-variant-select"
                          aria-label={`${t.drawer.variantLabel} — ${displayName}`}
                          value={matchedVariant?.id ?? ''}
                          onChange={(e) => {
                            const nextVariant = multiVariantGroup.variants.find(
                              (v) => v.id === e.target.value,
                            );
                            if (nextVariant) {
                              onUpdateVariant(idx, multiVariantGroup, nextVariant);
                            }
                          }}
                          className="h-9 max-w-[215px] bg-[#F7F4EC]/80 border border-[#DDD7C8] rounded-md px-2 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332] cursor-pointer"
                        >
                          {!matchedVariant && (
                            <option value="">{t.drawer.standardAny}</option>
                          )}
                          {multiVariantGroup.variants.map((variant) => {
                            const baseOptionText =
                              getVariantDisplayDetail(multiVariantGroup, variant, {
                                includeRedundantColour: true,
                              }) || variant.name;
                            const variantBrandTrimmed = variant.brand.trim();
                            const optionText =
                              hasDistinctVariantBrands &&
                              variantBrandTrimmed &&
                              !baseOptionText.toLowerCase().includes(variantBrandTrimmed.toLowerCase())
                                ? `${baseOptionText} (${variantBrandTrimmed})`
                                : baseOptionText;
                            return (
                              <option key={variant.id} value={variant.id}>
                                {optionText}
                              </option>
                            );
                          })}
                        </select>
                      </div>
                    )}

                    {/* Sheet-driven Size & Thickness dropdowns (only rendered when defined in sheet) */}
                    {hasStructuredSizeOrThickness && (
                      <div
                        className={
                          availableSizes.length > 0 && availableThicknesses.length > 0
                            ? 'grid grid-cols-2 gap-2'
                            : 'space-y-2'
                        }
                      >
                        {availableSizes.length > 0 && (
                          <div
                            className={
                              availableThicknesses.length > 0
                                ? 'space-y-1'
                                : 'flex items-center justify-between gap-2'
                            }
                          >
                            <label
                              htmlFor={`drawer-size-select-${idx}`}
                              className="block text-[11px] font-semibold text-[#161917]/65 shrink-0"
                            >
                              {t.drawer.sizeLabel}
                            </label>
                            <select
                              id={`drawer-size-select-${idx}`}
                              data-testid="quote-size-select"
                              aria-label={`${t.drawer.sizeLabel} — ${displayName}`}
                              value={entry.selectedSize ?? ''}
                              onChange={(e) => onUpdateSize(idx, e.target.value)}
                              className={`${
                                availableThicknesses.length > 0 ? 'w-full' : 'max-w-[205px]'
                              } h-9 bg-[#F7F4EC]/80 border border-[#DDD7C8] rounded-md px-2 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332] cursor-pointer`}
                            >
                              <option value="">{t.drawer.standardAny}</option>
                              {availableSizes.map((sz) => (
                                <option key={sz} value={sz}>
                                  {sz}
                                </option>
                              ))}
                              {entry.selectedSize &&
                                !availableSizes.includes(entry.selectedSize) && (
                                  <option value={entry.selectedSize}>{entry.selectedSize}</option>
                                )}
                            </select>
                          </div>
                        )}

                        {availableThicknesses.length > 0 && (
                          <div
                            className={
                              availableSizes.length > 0
                                ? 'space-y-1'
                                : 'flex items-center justify-between gap-2'
                            }
                          >
                            <label
                              htmlFor={`drawer-thickness-select-${idx}`}
                              className="block text-[11px] font-semibold text-[#161917]/65 shrink-0"
                            >
                              {t.drawer.thicknessLabel}
                            </label>
                            <select
                              id={`drawer-thickness-select-${idx}`}
                              data-testid="quote-thickness-select"
                              aria-label={`${t.drawer.thicknessLabel} — ${displayName}`}
                              value={entry.selectedThickness ?? ''}
                              onChange={(e) => onUpdateThickness(idx, e.target.value)}
                              className={`${
                                availableSizes.length > 0 ? 'w-full' : 'max-w-[205px]'
                              } h-9 bg-[#F7F4EC]/80 border border-[#DDD7C8] rounded-md px-2 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332] cursor-pointer`}
                            >
                              <option value="">{t.drawer.standardAny}</option>
                              {availableThicknesses.map((th) => (
                                <option key={th} value={th}>
                                  {th}
                                </option>
                              ))}
                              {entry.selectedThickness &&
                                !availableThicknesses.includes(entry.selectedThickness) && (
                                  <option value={entry.selectedThickness}>
                                    {entry.selectedThickness}
                                  </option>
                                )}
                            </select>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Legacy Size / Spec control (hidden when structured Size / Thickness dropdowns are shown) */}
                    {!hasStructuredSizeOrThickness &&
                      (presets.length > 1 ? (
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={`drawer-spec-select-${idx}`}
                            className="text-[11px] font-semibold text-[#161917]/65 shrink-0"
                          >
                            {t.drawer.sizeLabel}
                          </label>
                          <select
                            id={`drawer-spec-select-${idx}`}
                            aria-label={`${t.drawer.sizeLabel} — ${displayName}`}
                            value={selectValue}
                            onChange={(e) => onUpdateSizeSpec(idx, e.target.value)}
                            className="h-9 max-w-[205px] bg-[#F7F4EC]/80 border border-[#DDD7C8] rounded-md px-2 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332] cursor-pointer"
                          >
                            <option value="">{t.drawer.standardAny}</option>
                            {presets.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : presets.length === 1 ? (
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-[11px] font-semibold text-[#161917]/65">
                            {t.drawer.sizeLabel}
                          </span>
                          <span className="font-medium text-[#161917]">{presets[0]}</span>
                        </div>
                      ) : null)}

                    {/* Quantity (-, editable number input, +, min 1) + clearly labelled Unit */}
                    <div className="flex items-center justify-between gap-3 pt-0.5">
                      <div className="inline-flex items-center border border-[#DDD7C8] rounded-md bg-[#F7F4EC]/70">
                        <button
                          type="button"
                          disabled={entry.qty <= 1}
                          onClick={() => {
                            setQtyDrafts((prev) => {
                              const next = { ...prev };
                              delete next[idx];
                              return next;
                            });
                            onUpdateQty(idx, -1);
                          }}
                          aria-label={`${t.drawer.decreaseQtyAria} — ${displayName}`}
                          className="w-9 h-9 inline-flex items-center justify-center hover:text-[#1B4332] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          id={`drawer-qty-input-${idx}`}
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          data-testid="quote-qty-input"
                          aria-label={`${t.drawer.qtyInputAria} — ${displayName}`}
                          value={displayedQty}
                          onChange={(e) => handleQtyInputChange(idx, e.target.value)}
                          onBlur={() => handleQtyInputBlur(idx, entry.qty)}
                          className="w-12 h-9 text-center text-xs font-semibold tabular-nums bg-transparent text-[#161917] focus:outline-none focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setQtyDrafts((prev) => {
                              const next = { ...prev };
                              delete next[idx];
                              return next;
                            });
                            onUpdateQty(idx, 1);
                          }}
                          aria-label={`${t.drawer.increaseQtyAria} — ${displayName}`}
                          className="w-9 h-9 inline-flex items-center justify-center hover:text-[#1B4332] transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {allowedUnits.length > 1 ? (
                          <>
                            <label
                              htmlFor={`drawer-unit-select-${idx}`}
                              className="text-[11px] font-semibold text-[#161917]/65 shrink-0"
                            >
                              {t.drawer.unitLabel}
                            </label>
                            <select
                              id={`drawer-unit-select-${idx}`}
                              data-testid="drawer-unit-select"
                              aria-label={`${t.drawer.unitLabel} — ${displayName}`}
                              value={effectiveUnit}
                              onChange={(e) => onUpdateUnit(idx, e.target.value as UnitOption)}
                              className="h-9 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-2.5 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332] cursor-pointer"
                            >
                              {allowedUnits.map((u) => (
                                <option key={u} value={u}>
                                  {formatUnitDisplay(u)}
                                </option>
                              ))}
                            </select>
                          </>
                        ) : (
                          <div
                            data-testid="drawer-unit-static"
                            className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-md bg-[#F7F4EC]/70 border border-[#DDD7C8] text-xs"
                          >
                            <span className="text-[11px] font-semibold text-[#161917]/65">
                              {t.drawer.unitLabel}:
                            </span>
                            <span className="font-medium text-[#161917]">
                              {formatUnitDisplay(effectiveUnit)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* One-tap duplicate for another finish / colour / size — only shown when product has multiple variants */}
                    {hasMultipleVariants && (
                      <div className="pt-0.5 flex items-center justify-start">
                        <button
                          type="button"
                          data-testid="quote-add-another-variant-btn"
                          onClick={() => {
                            setQtyDrafts({});
                            const { insertedIndex, hasVariantSelect } = onDuplicateItem(idx);
                            if (insertedIndex >= 0) {
                              window.requestAnimationFrame(() => {
                                const candidateIds = hasVariantSelect
                                  ? [
                                      `drawer-variant-select-${insertedIndex}`,
                                      `drawer-size-select-${insertedIndex}`,
                                      `drawer-qty-input-${insertedIndex}`,
                                    ]
                                  : [
                                      `drawer-size-select-${insertedIndex}`,
                                      `drawer-thickness-select-${insertedIndex}`,
                                      `drawer-spec-select-${insertedIndex}`,
                                      `drawer-qty-input-${insertedIndex}`,
                                    ];
                                for (const targetId of candidateIds) {
                                  const el = document.getElementById(targetId);
                                  if (el instanceof HTMLElement) {
                                    el.focus();
                                    break;
                                  }
                                }
                              });
                            }
                          }}
                          className="min-h-[32px] inline-flex items-center text-[11px] font-semibold text-[#1B4332] hover:text-[#C1292E] hover:underline underline-offset-4 transition-colors cursor-pointer"
                        >
                          {t.drawer.addAnotherVariant}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}

          {/* Collapsible Saved Quotes Section (closed by default; works even when live list is empty) */}
          <SavedQuotesPanel
            t={t}
            language={language}
            savedQuotes={savedQuotes}
            currentEntryCount={entries.length}
            onReorderQuote={onReorderSavedQuote}
            onRenameQuote={onRenameSavedQuote}
            onDeleteQuote={onDeleteSavedQuote}
            onClearAllSaved={onClearAllSavedQuotes}
          />
        </div>

        {/* Footer Controls & Export Actions */}
        <div className="bg-white border-t border-[#DDD7C8] p-4 sm:p-5 space-y-3 shrink-0">
          {/* Collapsible Optional Details Toggle (closed by default) */}
          <div className="border border-[#DDD7C8] rounded-lg bg-[#F7F4EC]/55">
            <button
              type="button"
              data-testid="quote-details-toggle"
              aria-expanded={detailsOpen}
              onClick={() => setDetailsOpen((prev) => !prev)}
              className="w-full min-h-[38px] px-3 py-2 flex items-center justify-between gap-2 text-xs font-semibold text-[#161917]/80 hover:text-[#1B4332] transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <span>{t.drawer.addDetailsToggle}</span>
                {hasSavedBuyerDetails && (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1B4332]"
                    aria-label={language === 'bn' ? 'তথ্য সংরক্ষিত আছে' : 'Saved details attached'}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1B4332]" aria-hidden="true" />
                    <span>{language === 'bn' ? 'সংরক্ষিত' : 'Saved'}</span>
                  </span>
                )}
              </span>
              {detailsOpen ? (
                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            {detailsOpen && (
              <div
                data-testid="quote-optional-details"
                className="px-3 pb-3 pt-1 grid grid-cols-1 gap-2 border-t border-[#DDD7C8]/75"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => onCustomerNameChange(e.target.value)}
                    aria-label={t.drawer.companyPlaceholder}
                    placeholder={t.drawer.companyPlaceholder}
                    className="w-full h-9 bg-white border border-[#DDD7C8] rounded-md px-3 text-xs text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332]"
                  />
                  <input
                    type="tel"
                    data-testid="quote-phone-input"
                    value={customerPhone}
                    onChange={(e) => onCustomerPhoneChange(e.target.value)}
                    aria-label={t.drawer.phonePlaceholder}
                    placeholder={t.drawer.phonePlaceholder}
                    className="w-full h-9 bg-white border border-[#DDD7C8] rounded-md px-3 text-xs text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332]"
                  />
                </div>
                <input
                  type="text"
                  value={projectRef}
                  onChange={(e) => onProjectRefChange(e.target.value)}
                  aria-label={t.drawer.projectRefPlaceholder}
                  placeholder={t.drawer.projectRefPlaceholder}
                  className="w-full h-9 bg-white border border-[#DDD7C8] rounded-md px-3 text-xs text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332]"
                />
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => onNotesChange(e.target.value)}
                  aria-label={t.drawer.notesPlaceholder}
                  placeholder={t.drawer.notesPlaceholder}
                  className="w-full h-9 bg-white border border-[#DDD7C8] rounded-md px-3 text-xs text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332]"
                />
                {hasSavedBuyerDetails && (
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      data-testid="quote-clear-saved-details-btn"
                      onClick={onClearSavedBuyerDetails}
                      className="text-[11px] font-semibold text-[#C1292E] hover:underline underline-offset-4 py-1 cursor-pointer"
                    >
                      {t.drawer.clearSavedInfo}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-2">
            {/* Only Strong Primary Button: Full-Width Green WhatsApp CTA */}
            {entries.length > 0 && whatsAppUrl ? (
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="whatsapp-direct-send-link"
                onClick={() => {
                  onAutoSaveSentQuote();
                  trackAnalyticsEvent('send_quote_whatsapp');
                  onNotify(t.drawer.openingWhatsAppToast);
                }}
                className="w-full min-h-[46px] bg-[#1B4332] hover:bg-[#122D21] text-white font-semibold text-sm px-4 py-2.5 rounded-md transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.drawer.sendWhatsApp}</span>
              </a>
            ) : (
              <button
                type="button"
                disabled={entries.length === 0}
                onClick={handleWhatsAppFallbackClick}
                className="w-full min-h-[46px] bg-[#1B4332] hover:bg-[#122D21] disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-sm px-4 py-2.5 rounded-md transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t.drawer.sendWhatsApp}</span>
              </button>
            )}

            {/* Single Row of Three Equal, Smaller Neutral Outline Buttons (No red fill on Email) */}
            <div className="grid grid-cols-3 gap-2">
              {entries.length > 0 ? (
                <a
                  href={mailtoHref}
                  data-testid="quote-email-btn"
                  onClick={() => {
                    onAutoSaveSentQuote();
                    trackAnalyticsEvent('send_quote_email');
                    onNotify(t.drawer.openingEmailToast);
                  }}
                  className="min-h-[42px] bg-white hover:bg-[#EFECE2] text-[#161917] font-medium text-[11px] leading-tight px-2 py-2 rounded-md border border-[#DDD7C8] transition-colors inline-flex flex-col sm:flex-row items-center justify-center gap-1 text-center"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
                  <span>{t.drawer.emailQuote}</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  data-testid="quote-email-btn"
                  className="min-h-[42px] bg-white text-[#161917]/40 font-medium text-[11px] leading-tight px-2 py-2 rounded-md border border-[#DDD7C8] cursor-not-allowed inline-flex flex-col sm:flex-row items-center justify-center gap-1 text-center"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{t.drawer.emailQuote}</span>
                </button>
              )}

              <button
                type="button"
                data-testid="quote-copy-btn"
                disabled={entries.length === 0}
                onClick={handleCopyMessage}
                className="min-h-[42px] bg-white hover:bg-[#EFECE2] disabled:opacity-45 disabled:cursor-not-allowed text-[#161917] font-medium text-[11px] leading-tight px-2 py-2 rounded-md border border-[#DDD7C8] transition-colors inline-flex flex-col sm:flex-row items-center justify-center gap-1 text-center cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
                <span>{t.drawer.copyMessage}</span>
              </button>

              <button
                type="button"
                data-testid="quote-print-btn"
                disabled={entries.length === 0}
                onClick={handlePrintQuote}
                className="min-h-[42px] bg-white hover:bg-[#EFECE2] disabled:opacity-45 disabled:cursor-not-allowed text-[#161917] font-medium text-[11px] leading-tight px-2 py-2 rounded-md border border-[#DDD7C8] transition-colors inline-flex flex-col sm:flex-row items-center justify-center gap-1 text-center cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 shrink-0 text-[#1B4332]" aria-hidden="true" />
                <span>{t.drawer.printInquirySheet}</span>
              </button>
            </div>

            {/* Small muted assurance line + quiet Send a Photo link at bottom of Quote List */}
            <div className="pt-0.5 text-center space-y-1">
              <p className="text-[11px] text-[#161917]/60">{t.drawer.replyRatesNote}</p>
              <a
                href={buildSendPhotoWhatsAppUrl(language, searchQuery)}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="drawer-send-photo-link"
                className="min-h-[44px] inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#1B4332] hover:text-[#122D21] hover:underline underline-offset-4 transition-colors px-2"
              >
                <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.catalog.sendPhotoCta}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
