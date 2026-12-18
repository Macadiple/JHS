import {
  CATALOG_BY_ID,
  STANDARD_UNITS,
  type CatalogItem,
  type UnitOption,
} from '../data/catalog';
import {
  getProductImageUrl,
  normalizeProductImageUrl,
} from '../data/productImages';
import {
  upsertQuoteEntry,
  type QuoteEntry,
} from './catalogLogic';
import { formatDhakaDate } from './dhakaHours';
import { getAllowedUnitsForProduct } from './sheetSync';

export const SAVED_QUOTES_STORAGE_KEY = 'janata_hardware_saved_quotes_v1';
export const SAVED_QUOTES_SCHEMA_VERSION = 1;
export const MAX_SAVED_QUOTES = 10;

export interface SavedQuoteItem {
  itemId: string;
  name: string;
  brand: string;
  qty: number;
  unit: UnitOption;
  sizeSpec?: string;
  selectedSize?: string;
  selectedThickness?: string;
  material?: string;
  colour?: string;
  finish?: string;
  slNo?: string;
  imageUrl?: string;
  restockInquiry?: boolean;
}

export interface SavedQuote {
  id: string;
  label: string;
  savedAt: string;
  sent: boolean;
  items: SavedQuoteItem[];
  customerName?: string;
  customerPhone?: string;
  projectRef?: string;
  notes?: string;
}

interface SavedQuotesPayload {
  version: number;
  quotes: SavedQuote[];
}

const VALID_UNITS = new Set<string>(STANDARD_UNITS);

function normalizeText(value: unknown, maxLen = 160): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function normalizeNameKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function buildSavedQuoteItems(
  entries: QuoteEntry[],
  catalogById: Record<string, CatalogItem>,
): SavedQuoteItem[] {
  const result: SavedQuoteItem[] = [];
  for (const entry of entries) {
    const liveItem = entry.unlisted ? undefined : catalogById[entry.itemId];
    const fallbackItem = liveItem ?? CATALOG_BY_ID[entry.itemId];
    const name = liveItem?.name ?? entry.savedName ?? fallbackItem?.name;
    if (!name) continue;
    const brand = liveItem?.brand ?? entry.savedBrand ?? fallbackItem?.brand ?? '';

    const resolvedImage =
      normalizeProductImageUrl(entry.imageUrl) ??
      (liveItem ? getProductImageUrl(liveItem) : undefined) ??
      (fallbackItem ? getProductImageUrl(fallbackItem) : undefined);

    result.push({
      itemId: entry.itemId,
      name,
      brand,
      qty: Math.max(1, Math.floor(entry.qty)),
      unit: entry.unit,
      ...(entry.sizeSpec?.trim() ? { sizeSpec: entry.sizeSpec.trim() } : {}),
      ...(entry.selectedSize?.trim() ? { selectedSize: entry.selectedSize.trim() } : {}),
      ...(entry.selectedThickness?.trim()
        ? { selectedThickness: entry.selectedThickness.trim() }
        : {}),
      ...(entry.material?.trim() ? { material: entry.material.trim() } : {}),
      ...(entry.colour?.trim() ? { colour: entry.colour.trim() } : {}),
      ...(entry.finish?.trim() ? { finish: entry.finish.trim() } : {}),
      ...(entry.slNo?.trim()
        ? { slNo: entry.slNo.trim() }
        : liveItem?.itemCode
          ? { slNo: liveItem.itemCode }
          : {}),
      ...(resolvedImage ? { imageUrl: resolvedImage } : {}),
      ...(entry.restockInquiry ? { restockInquiry: true } : {}),
    });
  }
  return result;
}

export function computeSavedQuoteFingerprint(params: {
  items: SavedQuoteItem[];
  customerName?: string;
  customerPhone?: string;
  projectRef?: string;
  notes?: string;
}): string {
  const normalizedItems = params.items.map((it) => ({
    itemId: it.itemId,
    name: normalizeNameKey(it.name),
    qty: it.qty,
    unit: it.unit,
    sizeSpec: (it.sizeSpec ?? '').trim().toLowerCase(),
    selectedSize: (it.selectedSize ?? '').trim().toLowerCase(),
    selectedThickness: (it.selectedThickness ?? '').trim().toLowerCase(),
    material: (it.material ?? '').trim().toLowerCase(),
    colour: (it.colour ?? '').trim().toLowerCase(),
    finish: (it.finish ?? '').trim().toLowerCase(),
  }));

  return JSON.stringify({
    items: normalizedItems,
    customerName: (params.customerName ?? '').trim().toLowerCase(),
    customerPhone: (params.customerPhone ?? '').trim().toLowerCase(),
    projectRef: (params.projectRef ?? '').trim().toLowerCase(),
    notes: (params.notes ?? '').trim().toLowerCase(),
  });
}

export function parseSavedQuotesStorage(raw: string | null): {
  quotes: SavedQuote[];
  corrupted: boolean;
} {
  if (!raw) return { quotes: [], corrupted: false };
  try {
    const parsed = JSON.parse(raw) as Partial<SavedQuotesPayload>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.version !== SAVED_QUOTES_SCHEMA_VERSION ||
      !Array.isArray(parsed.quotes)
    ) {
      return { quotes: [], corrupted: true };
    }

    const cleanedQuotes: SavedQuote[] = [];
    for (const q of parsed.quotes) {
      if (!q || typeof q !== 'object') continue;
      const id = normalizeText(q.id, 80);
      const label = normalizeText(q.label, 120);
      const savedAtRaw = normalizeText(q.savedAt, 40);
      if (!id || !label || !savedAtRaw || Number.isNaN(Date.parse(savedAtRaw))) continue;
      if (!Array.isArray(q.items)) continue;

      const items: SavedQuoteItem[] = [];
      for (const rawItem of q.items) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const itemId = normalizeText(rawItem.itemId, 80);
        const name = normalizeText(rawItem.name, 160);
        const brand = normalizeText(rawItem.brand, 100);
        if (!itemId || !name) continue;
        if (typeof rawItem.qty !== 'number' || !Number.isFinite(rawItem.qty) || rawItem.qty < 1) {
          continue;
        }
        if (typeof rawItem.unit !== 'string' || !VALID_UNITS.has(rawItem.unit)) continue;

        const sizeSpec = normalizeText(rawItem.sizeSpec, 80);
        const selectedSize = normalizeText(rawItem.selectedSize, 60);
        const selectedThickness = normalizeText(rawItem.selectedThickness, 60);
        const material = normalizeText(rawItem.material, 80);
        const colour = normalizeText(rawItem.colour, 80);
        const finish = normalizeText(rawItem.finish, 80);
        const slNo = normalizeText(rawItem.slNo, 30);
        const imageUrl =
          typeof rawItem.imageUrl === 'string'
            ? normalizeProductImageUrl(rawItem.imageUrl)
            : undefined;

        items.push({
          itemId,
          name,
          brand,
          qty: Math.max(1, Math.floor(rawItem.qty)),
          unit: rawItem.unit as UnitOption,
          ...(sizeSpec ? { sizeSpec } : {}),
          ...(selectedSize ? { selectedSize } : {}),
          ...(selectedThickness ? { selectedThickness } : {}),
          ...(material ? { material } : {}),
          ...(colour ? { colour } : {}),
          ...(finish ? { finish } : {}),
          ...(slNo ? { slNo } : {}),
          ...(imageUrl ? { imageUrl } : {}),
          ...(rawItem.restockInquiry === true ? { restockInquiry: true } : {}),
        });
      }

      if (items.length === 0) continue;

      const customerName = normalizeText(q.customerName, 120);
      const customerPhone = normalizeText(q.customerPhone, 60);
      const projectRef = normalizeText(q.projectRef, 120);
      const notes = normalizeText(q.notes, 300);

      cleanedQuotes.push({
        id,
        label,
        savedAt: savedAtRaw,
        sent: q.sent === true,
        items,
        ...(customerName ? { customerName } : {}),
        ...(customerPhone ? { customerPhone } : {}),
        ...(projectRef ? { projectRef } : {}),
        ...(notes ? { notes } : {}),
      });
    }

    return {
      quotes: cleanedQuotes.slice(0, MAX_SAVED_QUOTES),
      corrupted: false,
    };
  } catch {
    return { quotes: [], corrupted: true };
  }
}

export function loadSavedQuotesFromStorage(): SavedQuote[] {
  try {
    const raw = localStorage.getItem(SAVED_QUOTES_STORAGE_KEY);
    const { quotes, corrupted } = parseSavedQuotesStorage(raw);
    if (corrupted) {
      try {
        localStorage.removeItem(SAVED_QUOTES_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      return [];
    }
    return quotes;
  } catch {
    return [];
  }
}

export function persistSavedQuotesToStorage(quotes: SavedQuote[]): void {
  try {
    const payload: SavedQuotesPayload = {
      version: SAVED_QUOTES_SCHEMA_VERSION,
      quotes: quotes.slice(0, MAX_SAVED_QUOTES),
    };
    localStorage.setItem(SAVED_QUOTES_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function formatDefaultSavedQuoteLabel(
  referenceNumber: string,
  language: 'en' | 'bn',
  date: Date = new Date(),
): string {
  return `${referenceNumber}, ${formatDhakaDate(date, language)}`;
}

export function formatSentSavedQuoteLabel(
  language: 'en' | 'bn',
  date: Date = new Date(),
): string {
  const prefix = language === 'bn' ? 'পাঠানো হয়েছে' : 'Sent';
  return `${prefix} — ${formatDhakaDate(date, language)}`;
}

export interface SaveQuoteResult {
  quotes: SavedQuote[];
  status: 'saved' | 'duplicate' | 'upgraded-sent';
  evicted: SavedQuote | null;
}

export function addOrUpdateSavedQuote(
  current: SavedQuote[],
  input: {
    label: string;
    sent: boolean;
    items: SavedQuoteItem[];
    customerName?: string;
    customerPhone?: string;
    projectRef?: string;
    notes?: string;
    now?: Date;
  },
): SaveQuoteResult {
  if (input.items.length === 0) {
    return { quotes: current, status: 'duplicate', evicted: null };
  }

  const now = input.now ?? new Date();
  const nextFingerprint = computeSavedQuoteFingerprint(input);

  const duplicateIdx = current.findIndex(
    (q) => computeSavedQuoteFingerprint(q) === nextFingerprint,
  );

  if (duplicateIdx >= 0) {
    const existing = current[duplicateIdx];
    // If auto-saving a sent copy of an existing unsent identical quote, upgrade it cleanly
    if (input.sent && !existing.sent) {
      const upgraded: SavedQuote = {
        ...existing,
        sent: true,
        savedAt: now.toISOString(),
      };
      const rest = current.filter((_, i) => i !== duplicateIdx);
      return { quotes: [upgraded, ...rest], status: 'upgraded-sent', evicted: null };
    }
    return { quotes: current, status: 'duplicate', evicted: null };
  }

  const newQuote: SavedQuote = {
    id: `sq-${now.getTime()}-${Math.floor(1000 + Math.random() * 9000)}`,
    label: input.label.trim().slice(0, 120) || formatDefaultSavedQuoteLabel('Quote', 'en', now),
    savedAt: now.toISOString(),
    sent: input.sent,
    items: input.items,
    ...(input.customerName?.trim() ? { customerName: input.customerName.trim() } : {}),
    ...(input.customerPhone?.trim() ? { customerPhone: input.customerPhone.trim() } : {}),
    ...(input.projectRef?.trim() ? { projectRef: input.projectRef.trim() } : {}),
    ...(input.notes?.trim() ? { notes: input.notes.trim() } : {}),
  };

  let working = [...current];
  let evicted: SavedQuote | null = null;

  if (working.length >= MAX_SAVED_QUOTES) {
    // Evict oldest unsent first, otherwise oldest overall
    const pickOldestIndex = (candidates: SavedQuote[]): number => {
      let oldestIdx = -1;
      let oldestTime = Infinity;
      for (let i = 0; i < candidates.length; i += 1) {
        const ts = Date.parse(candidates[i].savedAt);
        const safeTs = Number.isFinite(ts) ? ts : 0;
        if (safeTs < oldestTime) {
          oldestTime = safeTs;
          oldestIdx = i;
        }
      }
      return oldestIdx;
    };

    const unsentIndices = working
      .map((q, idx) => ({ q, idx }))
      .filter((entry) => !entry.q.sent);

    let removeIdx = -1;
    if (unsentIndices.length > 0) {
      let oldestTime = Infinity;
      for (const entry of unsentIndices) {
        const ts = Date.parse(entry.q.savedAt);
        const safeTs = Number.isFinite(ts) ? ts : 0;
        if (safeTs < oldestTime) {
          oldestTime = safeTs;
          removeIdx = entry.idx;
        }
      }
    } else {
      removeIdx = pickOldestIndex(working);
    }

    if (removeIdx >= 0) {
      evicted = working[removeIdx];
      working = working.filter((_, i) => i !== removeIdx);
    }
  }

  return {
    quotes: [newQuote, ...working],
    status: 'saved',
    evicted,
  };
}

/**
 * Re-checks each saved quote line against the currently loaded catalogue:
 * - If an item still exists with the same name, uses its current ID, current name,
 *   and current stock status while preserving the saved qty, unit, size/spec, and note.
 * - If the product was deleted from the Sheet or its name changed, preserves the line
 *   marked as `unlisted: true` ("No longer listed, we'll confirm on WhatsApp").
 */
export function reconcileSavedQuoteItems(
  savedItems: SavedQuoteItem[],
  currentCatalogItems: CatalogItem[],
): QuoteEntry[] {
  const byId = new Map<string, CatalogItem>();
  const byName = new Map<string, CatalogItem>();
  for (const item of currentCatalogItems) {
    byId.set(item.id, item);
    const key = normalizeNameKey(item.name);
    if (key && !byName.has(key)) {
      byName.set(key, item);
    }
  }

  return savedItems.map((saved): QuoteEntry => {
    const savedNameKey = normalizeNameKey(saved.name);
    const byIdMatch = byId.get(saved.itemId);
    const exactIdAndNameMatch =
      byIdMatch && normalizeNameKey(byIdMatch.name) === savedNameKey ? byIdMatch : undefined;
    const exactNameMatch = exactIdAndNameMatch ?? byName.get(savedNameKey);

    if (exactNameMatch) {
      const isOutOfStock = Boolean(
        exactNameMatch.isOutOfStock || exactNameMatch.stockStatus === 'Out of Stock',
      );
      const allowedUnits = getAllowedUnitsForProduct(exactNameMatch);
      const validUnit: UnitOption = allowedUnits.includes(saved.unit)
        ? saved.unit
        : allowedUnits[0];
      const resolvedImage =
        normalizeProductImageUrl(saved.imageUrl) ?? getProductImageUrl(exactNameMatch);
      return {
        itemId: exactNameMatch.id,
        qty: Math.max(1, Math.floor(saved.qty)),
        unit: validUnit,
        ...(saved.sizeSpec ? { sizeSpec: saved.sizeSpec } : {}),
        ...(saved.selectedSize ? { selectedSize: saved.selectedSize } : {}),
        ...(saved.selectedThickness ? { selectedThickness: saved.selectedThickness } : {}),
        ...(saved.material ? { material: saved.material } : {}),
        ...(saved.colour ? { colour: saved.colour } : {}),
        ...(saved.finish ? { finish: saved.finish } : {}),
        slNo: exactNameMatch.itemCode,
        ...(resolvedImage ? { imageUrl: resolvedImage } : {}),
        ...(isOutOfStock ? { restockInquiry: true } : {}),
        savedName: exactNameMatch.name,
        savedBrand: exactNameMatch.brand,
      };
    }

    // Product no longer exists in the Sheet or its name changed
    const savedImage = normalizeProductImageUrl(saved.imageUrl);
    return {
      itemId: saved.itemId,
      qty: Math.max(1, Math.floor(saved.qty)),
      unit: saved.unit,
      ...(saved.sizeSpec ? { sizeSpec: saved.sizeSpec } : {}),
      ...(saved.selectedSize ? { selectedSize: saved.selectedSize } : {}),
      ...(saved.selectedThickness ? { selectedThickness: saved.selectedThickness } : {}),
      ...(saved.material ? { material: saved.material } : {}),
      ...(saved.colour ? { colour: saved.colour } : {}),
      ...(saved.finish ? { finish: saved.finish } : {}),
      ...(saved.slNo ? { slNo: saved.slNo } : {}),
      ...(savedImage ? { imageUrl: savedImage } : {}),
      savedName: saved.name,
      savedBrand: saved.brand,
      unlisted: true,
    };
  });
}

export function mergeReconciledQuoteEntries(
  current: QuoteEntry[],
  incoming: QuoteEntry[],
): QuoteEntry[] {
  return incoming.reduce(
    (acc, entry) =>
      upsertQuoteEntry(
        acc,
        entry.itemId,
        entry.qty,
        entry.unit,
        entry.sizeSpec,
        entry.restockInquiry,
        {
          material: entry.material,
          colour: entry.colour,
          finish: entry.finish,
          selectedSize: entry.selectedSize,
          selectedThickness: entry.selectedThickness,
          slNo: entry.slNo,
          imageUrl: entry.imageUrl,
          savedName: entry.savedName,
          savedBrand: entry.savedBrand,
          unlisted: entry.unlisted,
        },
      ),
    current,
  );
}
