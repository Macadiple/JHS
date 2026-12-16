import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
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
  getSizeSpecPresets,
  type CatalogItem,
  type UnitOption,
} from '../data/catalog';
import { SHOP_INFO } from '../data/shopInfo';
import type { Language, Translations } from '../data/translations';
import {
  MAX_ITEM_NOTE_LENGTH,
  buildMailtoQuoteHref,
  buildWhatsAppQuoteMessage,
  buildWhatsAppUrl,
  formatQuoteVariantLabel,
  toBengaliDigits,
  trackAnalyticsEvent,
  type QuoteEntry,
} from '../utils/catalogLogic';

interface QuoteDrawerProps {
  t: Translations;
  language: Language;
  catalogById: Record<string, CatalogItem>;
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
  onUpdateQty: (index: number, delta: number) => void;
  onSetQty: (index: number, qty: number) => void;
  onUpdateUnit: (index: number, unit: UnitOption) => void;
  onUpdateSizeSpec: (index: number, sizeSpec: string) => void;
  onUpdateItemNote: (index: number, itemNote: string) => void;
  onRemoveItem: (index: number) => void;
  onClearAll: () => void;
  onCopyText: (text: string, successMessage: string) => void;
  onOpenInquirySheet: () => void;
  onNotify: (message: string) => void;
}

export function QuoteDrawer({
  t,
  language,
  catalogById,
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
  onUpdateQty,
  onSetQty,
  onUpdateUnit,
  onUpdateSizeSpec,
  onUpdateItemNote,
  onRemoveItem,
  onClearAll,
  onCopyText,
  onOpenInquirySheet,
  onNotify,
}: QuoteDrawerProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [qtyDrafts, setQtyDrafts] = useState<Record<number, string>>({});
  const clearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmClear(false);
      setQtyDrafts({});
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
    onOpenInquirySheet();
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
              className="font-slab font-bold text-xl text-white tracking-tight"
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
              <div className="flex items-center justify-between text-xs pb-1">
                <span className="font-medium text-[#161917]/70 tabular-nums">
                  {formattedCount}{' '}
                  {entries.length === 1
                    ? t.drawer.lineItemSingular
                    : t.drawer.lineItemPlural}{' '}
                  {t.drawer.selectedWord}
                </span>
                <button
                  type="button"
                  data-testid="quote-clear-all-btn"
                  data-confirming={confirmClear ? 'true' : 'false'}
                  onClick={handleClearClick}
                  className={`font-semibold transition-colors cursor-pointer rounded px-2 py-1 ${
                    confirmClear
                      ? 'bg-[#C1292E] text-white'
                      : 'text-[#C1292E] hover:underline'
                  }`}
                >
                  {confirmClear ? t.drawer.clearAllConfirm : t.drawer.clearAll}
                </button>
              </div>

              {entries.map((entry, idx) => {
                const item = catalogById[entry.itemId] ?? CATALOG_BY_ID[entry.itemId];
                if (!item) return null;
                const presets = getSizeSpecPresets(item);
                const currentSpec = entry.sizeSpec ?? '';
                const selectValue = presets.includes(currentSpec) ? currentSpec : '';
                const isRestock = Boolean(
                  entry.restockInquiry || item.isOutOfStock || item.stockStatus === 'Out of Stock',
                );
                const variantLabel = formatQuoteVariantLabel(entry);
                const displayedQty = qtyDrafts[idx] ?? String(entry.qty);

                return (
                  <div
                    key={`${entry.itemId}-${entry.material ?? ''}-${entry.colour ?? ''}-${entry.sizeSpec ?? ''}-${idx}`}
                    data-testid="quote-drawer-item"
                    data-sl-no={entry.slNo || item.itemCode}
                    className={`bg-white border rounded-lg p-3.5 space-y-2.5 ${
                      isRestock ? 'border-[#C1292E]/40' : 'border-[#DDD7C8]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-[#1B4332]">
                          {item.brand}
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
                        data-testid="quote-remove-item-btn"
                        onClick={() => {
                          setQtyDrafts({});
                          onRemoveItem(idx);
                        }}
                        aria-label={`${t.drawer.removeItem} ${item.name}`}
                        title={t.drawer.removeItem}
                        className="p-2 text-[#C1292E]/80 hover:text-[#C1292E] hover:bg-[#C1292E]/8 rounded-md transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Clearly labelled Size control: dropdown if >1 options, plain text if 1 option */}
                    {presets.length > 1 ? (
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`drawer-spec-select-${idx}`}
                          className="text-[11px] font-semibold text-[#161917]/65 shrink-0"
                        >
                          {t.drawer.sizeLabel}
                        </label>
                        <select
                          id={`drawer-spec-select-${idx}`}
                          aria-label={`${t.drawer.sizeLabel} — ${item.name}`}
                          value={selectValue}
                          onChange={(e) => onUpdateSizeSpec(idx, e.target.value)}
                          className="h-9 max-w-[205px] bg-[#F7F4EC]/80 border border-[#DDD7C8] rounded-md px-2 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332]"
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
                    ) : null}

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
                          aria-label={`${t.drawer.decreaseQtyAria} — ${item.name}`}
                          className="w-9 h-9 inline-flex items-center justify-center hover:text-[#1B4332] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          data-testid="quote-qty-input"
                          aria-label={`${t.drawer.qtyInputAria} — ${item.name}`}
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
                          aria-label={`${t.drawer.increaseQtyAria} — ${item.name}`}
                          className="w-9 h-9 inline-flex items-center justify-center hover:text-[#1B4332] transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`drawer-unit-select-${idx}`}
                          className="text-[11px] font-semibold text-[#161917]/65 shrink-0"
                        >
                          {t.drawer.unitLabel}
                        </label>
                        {STANDARD_UNITS.length > 1 ? (
                          <select
                            id={`drawer-unit-select-${idx}`}
                            aria-label={`${t.drawer.unitLabel} — ${item.name}`}
                            value={entry.unit}
                            onChange={(e) => onUpdateUnit(idx, e.target.value as UnitOption)}
                            className="h-9 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-2.5 text-xs font-medium text-[#161917] focus:outline-none focus:border-[#1B4332]"
                          >
                            {STANDARD_UNITS.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-xs font-medium text-[#161917]">{entry.unit}</span>
                        )}
                      </div>
                    </div>

                    {/* Optional short per-item note (max 100 chars) */}
                    <div>
                      <label htmlFor={`drawer-item-note-${idx}`} className="sr-only">
                        {t.drawer.itemNoteLabel} — {item.name}
                      </label>
                      <input
                        id={`drawer-item-note-${idx}`}
                        type="text"
                        maxLength={MAX_ITEM_NOTE_LENGTH}
                        data-testid="quote-item-note-input"
                        value={entry.itemNote ?? ''}
                        onChange={(e) => onUpdateItemNote(idx, e.target.value)}
                        placeholder={t.drawer.itemNotePlaceholder}
                        className="w-full h-9 bg-[#F7F4EC]/70 border border-[#DDD7C8] rounded-md px-2.5 text-xs text-[#161917] placeholder:text-[#161917]/45 focus:outline-none focus:border-[#1B4332]"
                      />
                    </div>
                  </div>
                );
              })}
            </>
          )}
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
              <span>{t.drawer.addDetailsToggle}</span>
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

            {/* Small muted assurance line under buttons */}
            <p className="text-[11px] text-center text-[#161917]/60 pt-0.5">
              {t.drawer.replyRatesNote}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
