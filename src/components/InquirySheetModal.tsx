import { useEffect, useRef, useState } from 'react';
import { Printer, X } from 'lucide-react';
import {
  CATALOG_BY_ID,
  type CatalogItem,
  type GroupedCatalogProduct,
} from '../data/catalog';
import { SHOP_INFO } from '../data/shopInfo';
import type { Language, Translations } from '../data/translations';
import {
  findGroupForQuoteEntry,
  findMatchingVariantInGroup,
  formatQuoteItemDisplayName,
  normalizeSizeSpec,
  resolveQuoteEntryBrand,
  resolveQuoteEntryThumbnailUrl,
  toBengaliDigits,
  type QuoteEntry,
} from '../utils/catalogLogic';
import { formatDhakaDate } from '../utils/dhakaHours';

interface InquirySheetModalProps {
  t: Translations;
  language: Language;
  catalogById: Record<string, CatalogItem>;
  allGroups?: GroupedCatalogProduct[];
  isOpen: boolean;
  onClose: () => void;
  entries: QuoteEntry[];
  referenceNumber: string;
  customerName: string;
  customerPhone: string;
  projectRef: string;
  notes: string;
  onNotify: (message: string) => void;
}

export interface ResolvedInquirySheetRow {
  rowKey: string;
  rowNumber: string;
  slNo: string;
  displayName: string;
  displayBrand: string;
  thumbnailUrl?: string;
  combinedSpecText: string;
  isUnlisted: boolean;
  isRestock: boolean;
  qtyDisplay: string;
  unitDisplay: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toStandaloneImageSrc(rawUrl: string): string {
  if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
  if (rawUrl.startsWith('/') && typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}${rawUrl}`;
  }
  return rawUrl;
}

export function resolveInquirySheetRow(options: {
  entry: QuoteEntry;
  idx: number;
  t: Translations;
  language: Language;
  catalogById: Record<string, CatalogItem>;
  allGroups: GroupedCatalogProduct[];
}): ResolvedInquirySheetRow | null {
  const { entry, idx, t, language, catalogById, allGroups } = options;
  const liveItem = entry.unlisted ? undefined : catalogById[entry.itemId];
  const fallbackItem = liveItem ?? (entry.savedName ? undefined : CATALOG_BY_ID[entry.itemId]);
  const isUnlisted = Boolean(entry.unlisted || (!liveItem && entry.savedName));
  const baseDisplayName = liveItem?.name ?? entry.savedName ?? fallbackItem?.name;
  if (!baseDisplayName) return null;

  const displayName = formatQuoteItemDisplayName(baseDisplayName, entry);
  const matchingGroup = !isUnlisted ? findGroupForQuoteEntry(entry, allGroups) : undefined;
  const multiVariantGroup =
    matchingGroup && matchingGroup.variants.length > 1 ? matchingGroup : undefined;
  const matchedVariant = multiVariantGroup
    ? findMatchingVariantInGroup(entry, multiVariantGroup)
    : undefined;
  const resolvedCatalogItem = liveItem ?? fallbackItem;

  const rawBrand = matchedVariant
    ? matchedVariant.brand
    : liveItem
      ? liveItem.brand
      : (entry.savedBrand ?? fallbackItem?.brand ?? '');
  const displayBrand = resolveQuoteEntryBrand(entry, { brand: rawBrand });

  const thumbnailUrl = !isUnlisted
    ? resolveQuoteEntryThumbnailUrl(entry, {
        catalogItem: resolvedCatalogItem,
        group: matchingGroup,
        matchedVariant,
      })
    : undefined;

  const isRestock =
    !isUnlisted &&
    Boolean(
      entry.restockInquiry ||
        liveItem?.isOutOfStock ||
        liveItem?.stockStatus === 'Out of Stock' ||
        fallbackItem?.isOutOfStock ||
        fallbackItem?.stockStatus === 'Out of Stock',
    );

  const specText = normalizeSizeSpec(entry.sizeSpec);
  const selectedSizeText = (entry.selectedSize ?? '').trim();
  const selectedThicknessText = (entry.selectedThickness ?? '').trim();
  const structuredSpecParts: string[] = [];
  if (entry.material?.trim()) {
    structuredSpecParts.push(`${t.catalog.materialLabel} ${entry.material.trim()}`);
  }
  if (entry.colour?.trim()) {
    structuredSpecParts.push(`${t.catalog.colourLabel} ${entry.colour.trim()}`);
  }
  if (selectedSizeText) {
    structuredSpecParts.push(`${t.drawer.sizeLabel}: ${selectedSizeText}`);
  }
  if (selectedThicknessText) {
    structuredSpecParts.push(`${t.drawer.thicknessLabel}: ${selectedThicknessText}`);
  }
  if (specText && specText.toLowerCase() !== selectedSizeText.toLowerCase()) {
    structuredSpecParts.push(selectedSizeText ? specText : `${t.drawer.sizeLabel}: ${specText}`);
  }

  return {
    rowKey: `${entry.itemId}-${entry.material ?? ''}-${entry.colour ?? ''}-${entry.finish ?? ''}-${entry.selectedSize ?? ''}-${entry.selectedThickness ?? ''}-${entry.unit}-${entry.sizeSpec ?? ''}-${idx}`,
    rowNumber: language === 'bn' ? toBengaliDigits(idx + 1) : String(idx + 1),
    slNo: entry.slNo || liveItem?.itemCode || fallbackItem?.itemCode || '',
    displayName,
    displayBrand,
    thumbnailUrl,
    combinedSpecText: structuredSpecParts.join(' · '),
    isUnlisted,
    isRestock,
    qtyDisplay: language === 'bn' ? toBengaliDigits(entry.qty) : String(entry.qty),
    unitDisplay: language === 'bn' ? (t.catalog.unitNames[entry.unit] ?? entry.unit) : entry.unit,
  };
}

export function buildStandalonePrintableHtml({
  t,
  language,
  catalogById,
  allGroups = [],
  entries,
  referenceNumber,
  customerName,
  customerPhone,
  projectRef,
  notes,
}: Omit<InquirySheetModalProps, 'isOpen' | 'onClose' | 'onNotify'>): string {
  const dateLabel = formatDhakaDate(new Date(), language);
  const shopName = language === 'bn' ? SHOP_INFO.shopNameBn : SHOP_INFO.shopName;
  const shopAddress = language === 'bn' ? SHOP_INFO.fullAddressBn : SHOP_INFO.fullAddress;

  const trimmedName = customerName.trim();
  const trimmedPhone = customerPhone.trim();
  const trimmedProject = projectRef.trim();
  const trimmedNotes = notes.trim();
  const hasCustomerDetails = Boolean(trimmedName || trimmedPhone || trimmedProject || trimmedNotes);

  const detailsHtml = hasCustomerDetails
    ? `<div class="details">
        ${trimmedName ? `<div><strong>${escapeHtml(t.inquirySheet.clientLabel)}</strong> ${escapeHtml(trimmedName)}</div>` : ''}
        ${trimmedPhone ? `<div><strong>${escapeHtml(t.inquirySheet.phoneLabel)}</strong> ${escapeHtml(trimmedPhone)}</div>` : ''}
        ${trimmedProject ? `<div><strong>${escapeHtml(t.inquirySheet.projectLabel)}</strong> ${escapeHtml(trimmedProject)}</div>` : ''}
        ${trimmedNotes ? `<div class="full"><strong>${escapeHtml(t.inquirySheet.colNote)}:</strong> ${escapeHtml(trimmedNotes)}</div>` : ''}
      </div>`
    : '';

  const rowsHtml = entries
    .map((entry, idx) => {
      const row = resolveInquirySheetRow({
        entry,
        idx,
        t,
        language,
        catalogById,
        allGroups,
      });
      if (!row) return '';

      const thumbHtml = row.thumbnailUrl
        ? `<div class="item-thumb"><img src="${escapeHtml(toStandaloneImageSrc(row.thumbnailUrl))}" alt="${escapeHtml(row.displayName)}" onerror="this.parentElement && this.parentElement.remove()" /></div>`
        : '';

      return `<tr>
        <td class="num">${escapeHtml(row.rowNumber)}</td>
        <td class="item">
          <div class="item-row">
            ${thumbHtml}
            <div class="item-meta">
              ${row.displayBrand ? `<div class="item-brand">${escapeHtml(row.displayBrand)}</div>` : ''}
              <div class="item-name">${escapeHtml(row.displayName)}</div>
              ${row.combinedSpecText ? `<div class="spec">${escapeHtml(row.combinedSpecText)}</div>` : ''}
              ${row.isUnlisted ? `<div class="unlisted">[${escapeHtml(t.drawer.unlistedItemTag)}]</div>` : ''}
              ${row.isRestock ? `<div class="restock">[${escapeHtml(t.catalog.stockRequestTag)}]</div>` : ''}
            </div>
          </div>
        </td>
        <td class="qty">${escapeHtml(row.qtyDisplay)}</td>
        <td class="unit">${escapeHtml(row.unitDisplay)}</td>
      </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="${language === 'bn' ? 'bn' : 'en'}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(shopName)} — ${escapeHtml(referenceNumber)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Roboto+Slab:wght@700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4; margin: 12mm; }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    body {
      margin: 0;
      padding: 20px;
      background: #EFECE2;
      color: #161917;
      font-family: "Inter", "Noto Sans Bengali", system-ui, -apple-system, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .toolbar {
      max-width: 820px;
      margin: 0 auto 14px;
      display: flex;
      justify-content: flex-end;
    }
    .print-btn {
      background: #1B4332;
      color: #FFFFFF;
      border: none;
      border-radius: 6px;
      padding: 10px 16px;
      font-size: 13px;
      font-weight: 600;
      font-family: inherit;
      cursor: pointer;
    }
    .print-btn:hover { background: #122D21; }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      background: #FFFFFF;
      border: 1px solid #DDD7C8;
      border-radius: 8px;
      padding: 24px 28px;
      font-size: 12px;
    }
    .header {
      border-bottom: 2px solid #1B4332;
      padding-bottom: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo {
      width: 44px;
      height: 40px;
      border-radius: 6px;
      background: #1B4332;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 6px;
      flex-shrink: 0;
    }
    .shop-name {
      font-family: "Roboto Slab", "Noto Sans Bengali", Georgia, serif;
      font-weight: 700;
      font-size: 19px;
      color: #1B4332;
      line-height: 1.2;
    }
    .shop-address {
      font-size: 11px;
      color: rgba(22, 25, 23, 0.8);
      margin-top: 2px;
    }
    .meta {
      text-align: right;
      font-size: 11px;
      line-height: 1.55;
      flex-shrink: 0;
    }
    .doc-title {
      font-family: "Roboto Slab", "Noto Sans Bengali", Georgia, serif;
      font-weight: 700;
      font-size: 18px;
      color: #161917;
    }
    .meta strong { color: #1B4332; }
    .ref { font-size: 10px; color: rgba(22, 25, 23, 0.7); }
    .ref span { font-family: monospace; font-weight: 600; }
    .details {
      background: #F7F4EC;
      border: 1px solid #DDD7C8;
      border-radius: 6px;
      padding: 9px 14px;
      margin-bottom: 14px;
      font-size: 11px;
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 5px 20px;
    }
    .details .full { grid-column: 1 / -1; }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11px;
    }
    thead { display: table-header-group; }
    th {
      background: #1B4332;
      color: #FFFFFF;
      text-align: left;
      padding: 7px 10px;
      font-weight: 600;
    }
    th.qty, td.qty { text-align: right; font-variant-numeric: tabular-nums; }
    td {
      padding: 6px 10px;
      border-bottom: 1px solid #DDD7C8;
      vertical-align: middle;
    }
    tr, td, th { break-inside: avoid; page-break-inside: avoid; }
    td.num { font-variant-numeric: tabular-nums; color: rgba(22, 25, 23, 0.7); width: 36px; vertical-align: top; padding-top: 8px; }
    td.item { color: #161917; }
    td.qty { font-weight: 600; width: 64px; vertical-align: top; padding-top: 8px; }
    td.unit { width: 88px; color: rgba(22, 25, 23, 0.82); vertical-align: top; padding-top: 8px; }
    .item-row {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .item-thumb {
      width: 36px;
      height: 36px;
      flex-shrink: 0;
      background: #FFFFFF;
      border: 1px solid #E5E7EB;
      border-radius: 4px;
      padding: 2px;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .item-thumb img {
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }
    .item-meta { min-width: 0; flex: 1; }
    .item-brand {
      font-size: 10px;
      font-weight: 600;
      color: #1B4332;
      line-height: 1.25;
      margin-bottom: 1px;
    }
    .item-name {
      font-weight: 600;
      color: #161917;
      line-height: 1.3;
    }
    .spec { font-size: 10px; font-weight: 500; color: rgba(22, 25, 23, 0.72); margin-top: 2px; line-height: 1.3; }
    .unlisted { font-size: 10px; font-weight: 600; color: #7A5410; margin-top: 2px; }
    .restock { font-size: 10px; font-weight: 600; color: #C1292E; margin-top: 2px; }
    .footer {
      margin-top: 18px;
      padding-top: 10px;
      border-top: 1px solid #DDD7C8;
      font-size: 11px;
      font-weight: 500;
      color: rgba(22, 25, 23, 0.8);
    }
    @media print {
      body { background: #FFFFFF; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { max-width: 100%; border: none; border-radius: 0; padding: 0; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <button type="button" class="print-btn" onclick="window.print()">${escapeHtml(t.inquirySheet.printOrPdfBtn)}</button>
  </div>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        <div class="logo">
          <svg width="32" height="28" viewBox="0 0 64 58" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M22 4H30V39C30 47.2843 24.4036 54 16.5 54C8.59644 54 4 47.8 4 39.5V34H12V39.2C12 43.4 13.9 46 17 46C20.1 46 22 43.4 22 39V4Z" fill="#FFFFFF" />
            <path d="M22 24H49V4H57V54H49V32H30L22 24Z" fill="#C1292E" />
          </svg>
        </div>
        <div>
          <div class="shop-name">${escapeHtml(shopName)}</div>
          <div class="shop-address">${escapeHtml(shopAddress)}</div>
        </div>
      </div>
      <div class="meta">
        <div class="doc-title">${escapeHtml(t.inquirySheet.docTitle)}</div>
        <div><strong>${escapeHtml(t.inquirySheet.dateLabel)}:</strong> ${escapeHtml(dateLabel)}</div>
        <div class="ref">${escapeHtml(t.inquirySheet.refLabel)}: <span>${escapeHtml(referenceNumber)}</span></div>
      </div>
    </div>
    ${detailsHtml}
    <table>
      <thead>
        <tr>
          <th>${escapeHtml(t.inquirySheet.colSl)}</th>
          <th>${escapeHtml(t.inquirySheet.colProduct)}</th>
          <th class="qty">${escapeHtml(t.inquirySheet.colQty)}</th>
          <th>${escapeHtml(t.inquirySheet.colUnit)}</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="footer">${escapeHtml(t.inquirySheet.printFooterLine)}</div>
  </div>
</body>
</html>`;
}

function InquirySheetDocument({
  t,
  language,
  catalogById,
  allGroups = [],
  entries,
  referenceNumber,
  customerName,
  customerPhone,
  projectRef,
  notes,
  failedThumbUrls,
  onThumbError,
}: Omit<InquirySheetModalProps, 'isOpen' | 'onClose' | 'onNotify'> & {
  failedThumbUrls: Record<string, boolean>;
  onThumbError: (url: string) => void;
}) {
  const dateLabel = formatDhakaDate(new Date(), language);
  const shopName = language === 'bn' ? SHOP_INFO.shopNameBn : SHOP_INFO.shopName;
  const shopAddress = language === 'bn' ? SHOP_INFO.fullAddressBn : SHOP_INFO.fullAddress;

  const hasCustomerDetails = Boolean(
    customerName.trim() || customerPhone.trim() || projectRef.trim() || notes.trim(),
  );

  return (
    <div className="bg-white text-[#161917] p-5 sm:p-7 print:p-0 text-xs">
      {/* 1. Shop Logo, Name, Address & Today's Date (Dhaka time) */}
      <div className="border-b-2 border-[#1B4332] pb-3.5 mb-4 flex flex-col sm:flex-row print:flex-row sm:items-start print:items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-10 rounded-md bg-[#1B4332] flex items-center justify-center p-1.5 shrink-0">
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
            <div className="font-slab font-bold text-lg sm:text-xl tracking-[0.03em] text-[#1B4332] leading-tight">
              {shopName}
            </div>
            <div className="text-[11px] text-[#161917]/80 mt-0.5">{shopAddress}</div>
          </div>
        </div>

        <div className="sm:text-right print:text-right text-[11px] leading-relaxed text-[#161917]/85 shrink-0">
          <div className="font-slab font-bold text-lg text-[#161917]">{t.inquirySheet.docTitle}</div>
          <div className="tabular-nums">
            <strong className="text-[#1B4332]">{t.inquirySheet.dateLabel}:</strong>{' '}
            <span data-testid="print-sheet-date">{dateLabel}</span>
          </div>
          <div className="tabular-nums text-[10px] text-[#161917]/70">
            {t.inquirySheet.refLabel}:{' '}
            <span data-testid="inquiry-sheet-ref" className="font-mono font-semibold">
              {referenceNumber}
            </span>
          </div>
        </div>
      </div>

      {/* Optional Customer Details (only shown when filled) */}
      {hasCustomerDetails && (
        <div className="bg-[#F7F4EC] border border-[#DDD7C8] rounded-md px-3.5 py-2 mb-4 text-[11px] grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-x-6 gap-y-1">
          {customerName.trim() && (
            <div>
              <strong className="text-[#161917]/75">{t.inquirySheet.clientLabel}</strong>{' '}
              <span>{customerName.trim()}</span>
            </div>
          )}
          {customerPhone.trim() && (
            <div>
              <strong className="text-[#161917]/75">{t.inquirySheet.phoneLabel}</strong>{' '}
              <span className="tabular-nums">{customerPhone.trim()}</span>
            </div>
          )}
          {projectRef.trim() && (
            <div>
              <strong className="text-[#161917]/75">{t.inquirySheet.projectLabel}</strong>{' '}
              <span>{projectRef.trim()}</span>
            </div>
          )}
          {notes.trim() && (
            <div className="sm:col-span-2 print:col-span-2">
              <strong className="text-[#161917]/75">{t.inquirySheet.colNote}:</strong>{' '}
              <span>{notes.trim()}</span>
            </div>
          )}
        </div>
      )}

      {/* 2. Clean 4-Column Item Table: #, Product (thumbnail + brand + name + specs), Qty, Unit */}
      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full min-w-[440px] print:min-w-0 border-collapse text-[11px]">
          <thead>
            <tr className="bg-[#1B4332] text-white text-left">
              <th className="py-1.5 px-2.5 font-semibold w-9">{t.inquirySheet.colSl}</th>
              <th className="py-1.5 px-2.5 font-semibold">{t.inquirySheet.colProduct}</th>
              <th className="py-1.5 px-2.5 font-semibold text-right w-16">{t.inquirySheet.colQty}</th>
              <th className="py-1.5 px-2.5 font-semibold w-24">{t.inquirySheet.colUnit}</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, idx) => {
              const row = resolveInquirySheetRow({
                entry,
                idx,
                t,
                language,
                catalogById,
                allGroups,
              });
              if (!row) return null;
              const showThumb = Boolean(row.thumbnailUrl && !failedThumbUrls[row.thumbnailUrl]);

              return (
                <tr
                  key={row.rowKey}
                  data-sl-no={row.slNo}
                  className="border-b border-[#DDD7C8]"
                >
                  <td className="py-1.5 px-2.5 tabular-nums font-medium text-[#161917]/70 whitespace-nowrap align-top pt-2">
                    {row.rowNumber}
                  </td>
                  <td className="py-1.5 px-2.5 align-middle">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {showThumb && row.thumbnailUrl && (
                        <div
                          data-testid="sheet-item-thumbnail"
                          className="w-9 h-9 shrink-0 rounded-[4px] border border-[#E5E7EB] bg-white p-0.5 overflow-hidden flex items-center justify-center"
                        >
                          <img
                            src={row.thumbnailUrl}
                            alt={row.displayName}
                            loading="eager"
                            decoding="sync"
                            onError={() => onThumbError(row.thumbnailUrl!)}
                            className="w-full h-full object-contain block"
                          />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        {row.displayBrand && (
                          <div
                            data-testid="sheet-item-brand"
                            className="text-[10px] font-semibold text-[#1B4332] leading-tight mb-0.5"
                          >
                            {row.displayBrand}
                          </div>
                        )}
                        <div className="font-semibold text-[#161917] leading-snug break-words">
                          {row.displayName}
                        </div>
                        {row.combinedSpecText && (
                          <div className="text-[10px] font-medium text-[#161917]/70 mt-0.5 leading-snug">
                            {row.combinedSpecText}
                          </div>
                        )}
                        {row.isUnlisted && (
                          <div
                            data-testid="sheet-unlisted-tag"
                            className="text-[10px] font-semibold text-[#7A5410] mt-0.5"
                          >
                            [{t.drawer.unlistedItemTag}]
                          </div>
                        )}
                        {row.isRestock && (
                          <div
                            data-testid="sheet-stock-request-tag"
                            className="text-[10px] font-semibold text-[#C1292E] mt-0.5"
                          >
                            [{t.catalog.stockRequestTag}]
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-1.5 px-2.5 text-right tabular-nums font-semibold align-top pt-2">
                    {row.qtyDisplay}
                  </td>
                  <td className="py-1.5 px-2.5 text-[#161917]/80 align-top pt-2">
                    {row.unitDisplay}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 3. Required Clean Print Footer */}
      <div className="mt-5 pt-2.5 border-t border-[#DDD7C8] flex items-center justify-between gap-4 text-[11px] font-medium text-[#161917]/80">
        <p data-testid="print-sheet-footer">{t.inquirySheet.printFooterLine}</p>
      </div>
    </div>
  );
}

export function InquirySheetModal({
  t,
  language,
  catalogById,
  allGroups = [],
  isOpen,
  onClose,
  entries,
  referenceNumber,
  customerName,
  customerPhone,
  projectRef,
  notes,
  onNotify,
}: InquirySheetModalProps) {
  const fallbackTimerRef = useRef<number | null>(null);
  const [failedThumbUrls, setFailedThumbUrls] = useState<Record<string, boolean>>({});

  const handleThumbError = (url: string) => {
    setFailedThumbUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const downloadPrintableQuoteHtml = () => {
    const html = buildStandalonePrintableHtml({
      t,
      language,
      catalogById,
      allGroups,
      entries,
      referenceNumber,
      customerName,
      customerPhone,
      projectRef,
      notes,
    });
    const safeRef = referenceNumber.replace(/[^a-zA-Z0-9_-]/g, '') || 'quote';
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `janata-quote-${safeRef}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePrint = () => {
    let beforePrintFired = false;
    const onBeforePrint = () => {
      beforePrintFired = true;
    };
    window.addEventListener('beforeprint', onBeforePrint);

    const startedAt = performance.now();
    let printThrew = false;
    try {
      window.print();
    } catch {
      printThrew = true;
    }
    const elapsed = performance.now() - startedAt;

    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
    }

    fallbackTimerRef.current = window.setTimeout(() => {
      window.removeEventListener('beforeprint', onBeforePrint);
      fallbackTimerRef.current = null;
      // Sandboxed preview iframes silently ignore window.print() in < 5ms without firing beforeprint
      if (printThrew || (!beforePrintFired && elapsed < 80)) {
        downloadPrintableQuoteHtml();
        onNotify(t.inquirySheet.printFallbackDownloadedToast);
      }
    }, 150);
  };

  return (
    <>
      {/* Dedicated print-only DOM node so window.print() outputs only the clean one-page quote sheet */}
      <div className="hidden print-only-sheet">
        <InquirySheetDocument
          t={t}
          language={language}
          catalogById={catalogById}
          allGroups={allGroups}
          entries={entries}
          referenceNumber={referenceNumber}
          customerName={customerName}
          customerPhone={customerPhone}
          projectRef={projectRef}
          notes={notes}
          failedThumbUrls={failedThumbUrls}
          onThumbError={handleThumbError}
        />
      </div>

      {/* On-screen Printable Quote Sheet Preview Modal */}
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
            <div className="bg-[#161917] text-[#F7F4EC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div>
                <h2
                  id="inquiry-sheet-modal-title"
                  className="font-slab font-bold text-lg sm:text-xl text-white"
                >
                  {t.inquirySheet.previewTitle}
                </h2>
                <p className="text-[11px] text-[#F7F4EC]/65 tabular-nums">
                  {referenceNumber} ·{' '}
                  {language === 'bn' ? toBengaliDigits(entries.length) : entries.length}{' '}
                  {entries.length === 1 ? t.drawer.lineItemSingular : t.drawer.lineItemPlural}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  data-testid="inquiry-sheet-print-btn"
                  onClick={handlePrint}
                  className="h-10 bg-[#1B4332] hover:bg-[#122D21] text-white font-semibold text-xs sm:text-sm px-4 rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.inquirySheet.printOrPdfBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.inquirySheet.closeBtn}
                  className="p-2 rounded-md text-[#F7F4EC]/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 sm:p-6">
              <div className="shadow-md border border-[#DDD7C8] rounded-md overflow-hidden">
                <InquirySheetDocument
                  t={t}
                  language={language}
                  catalogById={catalogById}
                  allGroups={allGroups}
                  entries={entries}
                  referenceNumber={referenceNumber}
                  customerName={customerName}
                  customerPhone={customerPhone}
                  projectRef={projectRef}
                  notes={notes}
                  failedThumbUrls={failedThumbUrls}
                  onThumbError={handleThumbError}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
