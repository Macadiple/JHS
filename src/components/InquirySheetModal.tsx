import { useEffect } from 'react';
import { Printer, X } from 'lucide-react';
import { CATALOG_BY_ID, STORE_INFO, type CatalogItem } from '../data/catalog';
import type { Translations } from '../data/translations';
import {
  displaySizeSpec,
  formatBdtAmount,
  formatInquiryDate,
  formatQuoteVariantLabel,
  type QuoteEntry,
} from '../utils/catalogLogic';

interface InquirySheetModalProps {
  t: Translations;
  catalogById: Record<string, CatalogItem>;
  isOpen: boolean;
  onClose: () => void;
  entries: QuoteEntry[];
  referenceNumber: string;
  customerName: string;
  projectRef: string;
  notes: string;
}

function InquirySheetDocument({
  t,
  catalogById,
  entries,
  referenceNumber,
  customerName,
  projectRef,
  notes,
}: Omit<InquirySheetModalProps, 'isOpen' | 'onClose'>) {
  const dateLabel = formatInquiryDate();

  let estimatedSubtotal = 0;
  let pricedLineCount = 0;
  for (const entry of entries) {
    const item = catalogById[entry.itemId] ?? CATALOG_BY_ID[entry.itemId];
    const unitPrice =
      typeof entry.unitPrice === 'number' && entry.unitPrice > 0
        ? entry.unitPrice
        : typeof item?.price === 'number' && item.price > 0
          ? item.price
          : null;
    if (unitPrice !== null) {
      estimatedSubtotal += unitPrice * entry.qty;
      pricedLineCount += 1;
    }
  }

  return (
    <div className="bg-white text-[#161917] p-6 sm:p-10 text-xs">
      {/* 1. Official Letterhead */}
      <div className="border-b-2 border-[#1B4332] pb-5 mb-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-11 rounded-md bg-[#1B4332] flex items-center justify-center p-1.5 shrink-0 print:border print:border-[#1B4332]">
            <svg
              className="w-full h-full"
              viewBox="0 0 64 58"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M22 4H30V39C30 47.2843 24.4036 54 16.5 54C8.59644 54 4 47.8 4 39.5V34H12V39.2C12 43.4 13.9 46 17 46C20.1 46 22 43.4 22 39V4Z"
                fill="#FFFFFF"
              />
              <path d="M22 24H49V4H57V54H49V32H30L22 24Z" fill="#C1292E" />
            </svg>
          </div>
          <div>
            <div className="font-slab font-bold text-xl sm:text-2xl tracking-[0.04em] text-[#1B4332] leading-none">
              JANATA HARDWARE STORE
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#161917]/60 mt-1.5">
              Karwan Bazar · Dhaka
            </p>
          </div>
        </div>

        <div className="sm:text-right text-[11px] leading-relaxed text-[#161917]/85">
          <div className="font-semibold text-[#161917]">{STORE_INFO.address}</div>
          <div>
            Email:{' '}
            <a
              href={`mailto:${STORE_INFO.email}`}
              className="font-medium hover:underline cursor-pointer"
            >
              {STORE_INFO.email}
            </a>
          </div>
          <div>
            Phone / WhatsApp:{' '}
            {STORE_INFO.whatsAppDirectUrl ? (
              <a
                href={STORE_INFO.whatsAppDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium tabular-nums hover:underline cursor-pointer"
              >
                {STORE_INFO.phoneDisplay}
              </a>
            ) : (
              <span className="font-medium">{STORE_INFO.phoneDisplay}</span>
            )}
          </div>
          <div>
            Shop Hours: <span className="font-medium">{STORE_INFO.hoursLetterheadEn}</span>
          </div>
        </div>
      </div>

      {/* 2. Document Metadata Bar */}
      <div className="bg-[#F7F4EC] border border-[#DDD7C8] rounded-md p-4 mb-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#DDD7C8]">
          <div className="font-slab font-bold text-sm sm:text-base tracking-wide text-[#161917]">
            {t.inquirySheet.docTitle}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[11px] tabular-nums">
            <span>
              <strong className="text-[#1B4332]">{t.inquirySheet.refLabel}:</strong>{' '}
              <span data-testid="inquiry-sheet-ref" className="font-mono font-semibold">
                {referenceNumber}
              </span>
            </span>
            <span>
              <strong className="text-[#1B4332]">{t.inquirySheet.dateLabel}:</strong>{' '}
              <span>{dateLabel}</span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 text-[11px]">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-[#161917]/75 shrink-0">
              {t.inquirySheet.clientLabel}
            </span>
            <span className="flex-1 border-b border-[#161917]/35 pb-0.5 min-h-[18px] font-medium text-[#161917]">
              {customerName.trim() || ''}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-semibold text-[#161917]/75 shrink-0">
              {t.inquirySheet.projectLabel}
            </span>
            <span className="flex-1 border-b border-[#161917]/35 pb-0.5 min-h-[18px] font-medium text-[#161917]">
              {projectRef.trim() || ''}
            </span>
          </div>
        </div>

        {notes.trim() && (
          <div className="text-[11px] pt-1 text-[#161917]/80">
            <strong>Notes:</strong> {notes.trim()}
          </div>
        )}
      </div>

      {/* 3. Clean 8-Column Itemized Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[660px] border-collapse text-[11px]">
          <thead>
            <tr className="bg-[#1B4332] text-white text-left">
              <th className="py-2.5 px-2.5 font-semibold w-11">{t.inquirySheet.colSl}</th>
              <th className="py-2.5 px-2.5 font-semibold">{t.inquirySheet.colProduct}</th>
              <th className="py-2.5 px-2.5 font-semibold">{t.inquirySheet.colBrand}</th>
              <th className="py-2.5 px-2.5 font-semibold">{t.inquirySheet.colSpec}</th>
              <th className="py-2.5 px-2.5 font-semibold text-right w-14">{t.inquirySheet.colQty}</th>
              <th className="py-2.5 px-2.5 font-semibold w-16">{t.inquirySheet.colUnit}</th>
              <th className="py-2.5 px-2.5 font-semibold text-right w-28">
                {t.inquirySheet.colUnitRate}
              </th>
              <th className="py-2.5 px-2.5 font-semibold text-right w-28">
                {t.inquirySheet.colTotal}
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, idx) => {
              const item = catalogById[entry.itemId] ?? CATALOG_BY_ID[entry.itemId];
              if (!item) return null;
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
                <tr
                  key={`${entry.itemId}-${entry.material ?? ''}-${entry.colour ?? ''}-${entry.unit}-${entry.sizeSpec ?? ''}-${idx}`}
                  className="border-b border-[#DDD7C8]"
                >
                  <td className="py-2.5 px-2.5 tabular-nums font-medium text-[#161917]/70 whitespace-nowrap">
                    SL {slCode}
                  </td>
                  <td className="py-2.5 px-2.5 font-semibold text-[#161917]">
                    <div>{item.name}</div>
                    {variantLabel && (
                      <div className="text-[10px] font-medium text-[#1B4332] mt-0.5">
                        {variantLabel}
                      </div>
                    )}
                    {isRestock && (
                      <div
                        data-testid="sheet-stock-request-tag"
                        className="text-[10px] font-semibold text-[#C1292E] mt-0.5"
                      >
                        [STOCK REQUEST - CURRENTLY OUT OF STOCK]
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-2.5 text-[#161917]/80">{item.brand}</td>
                  <td className="py-2.5 px-2.5 text-[#161917]/85">
                    {displaySizeSpec(entry.sizeSpec)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right tabular-nums font-semibold">
                    {entry.qty}
                  </td>
                  <td className="py-2.5 px-2.5 text-[#161917]/80">{entry.unit}</td>
                  <td className="py-2.5 px-2.5 text-right tabular-nums">
                    {unitPrice !== null ? (
                      <span className="font-semibold text-[#161917]">
                        {formatBdtAmount(unitPrice)}
                      </span>
                    ) : (
                      <span className="text-[10px] text-[#161917]/55">Rate on Quote</span>
                    )}
                  </td>
                  <td className="py-2.5 px-2.5 text-right tabular-nums">
                    {unitPrice !== null ? (
                      <span className="font-semibold text-[#1B4332]">
                        {formatBdtAmount(unitPrice * entry.qty)}
                      </span>
                    ) : (
                      <div className="border-b border-[#161917]/25 h-4 w-full" />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 4. Footer Sign-Off */}
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-12 gap-6 items-end">
        <div className="sm:col-span-7 space-y-5">
          <div className="pt-8">
            <div className="w-64 border-b border-[#161917]/50" />
            <div className="text-[11px] font-medium text-[#161917]/75 mt-1.5">
              {t.inquirySheet.preparedByLabel}
            </div>
          </div>
          <p className="text-[11px] italic text-[#161917]/65">
            {t.inquirySheet.footerNote}
          </p>
        </div>

        <div className="sm:col-span-5">
          <div className="border border-[#1B4332]/40 rounded-md p-3.5 bg-[#F7F4EC]/50 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#161917]">
              <span>{t.inquirySheet.subtotalLabel}</span>
            </div>
            <div className="h-7 border-b border-[#161917]/40 bg-white/80 rounded-sm px-2 flex items-center justify-end tabular-nums">
              {pricedLineCount > 0 ? (
                <span className="font-slab font-bold text-sm text-[#1B4332]">
                  {formatBdtAmount(estimatedSubtotal)}
                  {pricedLineCount < entries.length ? ' + Quoted Items' : ''}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function InquirySheetModal({
  t,
  catalogById,
  isOpen,
  onClose,
  entries,
  referenceNumber,
  customerName,
  projectRef,
  notes,
}: InquirySheetModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Dedicated print-only DOM node so window.print() outputs the pure A4 sheet */}
      <div className="hidden print-only-sheet">
        <InquirySheetDocument
          t={t}
          catalogById={catalogById}
          entries={entries}
          referenceNumber={referenceNumber}
          customerName={customerName}
          projectRef={projectRef}
          notes={notes}
        />
      </div>

      {/* On-screen Corporate Inquiry Sheet Preview Modal */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inquiry-sheet-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="no-print fixed inset-0 z-50 bg-[#161917]/75 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
        >
          <div className="bg-[#EFECE2] w-full max-w-4xl max-h-[92vh] rounded-xl border border-[#DDD7C8] shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Toolbar */}
            <div className="bg-[#161917] text-[#F7F4EC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div>
                <h2
                  id="inquiry-sheet-modal-title"
                  className="font-slab font-bold text-base sm:text-lg text-white"
                >
                  {t.inquirySheet.previewTitle}
                </h2>
                <p className="text-[11px] text-[#F7F4EC]/65 tabular-nums">
                  {referenceNumber} · {entries.length}{' '}
                  {entries.length === 1 ? 'item' : 'items'}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-9 bg-[#C1292E] hover:bg-[#9E1E22] text-white font-semibold text-xs sm:text-sm px-4 rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.inquirySheet.printOrPdfBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Official Enquiry Sheet preview"
                  className="p-2 rounded-md text-[#F7F4EC]/75 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Sheet Preview Area */}
            <div className="flex-1 overflow-y-auto p-3 sm:p-6">
              <div className="shadow-md border border-[#DDD7C8] rounded-md overflow-hidden">
                <InquirySheetDocument
                  t={t}
                  catalogById={catalogById}
                  entries={entries}
                  referenceNumber={referenceNumber}
                  customerName={customerName}
                  projectRef={projectRef}
                  notes={notes}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
