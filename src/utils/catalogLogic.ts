import {
  CATALOG_BY_ID,
  CATALOG_ITEMS,
  CATEGORIES,
  STORE_INFO,
  type BrandFilter,
  type CatalogItem,
  type CategoryName,
  type UnitOption,
} from '../data/catalog';
import { SHOP_WHATSAPP_NUMBER } from '../config/store';

export type CustomerMode = 'retail' | 'trade';

export type StockAvailabilityFilter = 'all' | 'in-stock' | 'out-of-stock';

export interface QuoteEntry {
  itemId: string;
  qty: number;
  unit: UnitOption;
  sizeSpec?: string;
  material?: string;
  colour?: string;
  slNo?: string;
  unitPrice?: number | null;
  restockInquiry?: boolean;
}

export interface BulkMatchRow {
  lineId: string;
  rawLine: string;
  qty: number;
  matchedItem: CatalogItem | null;
  selected: boolean;
}

export interface CategoryWithCount {
  name: CategoryName;
  shortLabel: string;
  code: string;
  description: string;
  count: number;
}

interface SearchAliasRule {
  aliases: string[];
  matchKeywords: string[];
}

export const SEARCH_ALIAS_RULES: SearchAliasRule[] = [
  {
    aliases: ['tala', 'তালা', 'lock', 'locks', 'padlock'],
    matchKeywords: ['lock', 'padlock'],
  },
  {
    aliases: ['kobja', 'kabja', 'কব্জা', 'hinge', 'hinges'],
    matchKeywords: ['hinge', 'hinges'],
  },
  {
    aliases: ['perek', 'পেরেক', 'nail', 'nails'],
    matchKeywords: ['nail'],
  },
  {
    aliases: ['screw', 'screws', 'স্ক্রু'],
    matchKeywords: ['screw'],
  },
  {
    aliases: ['atha', 'আঠা', 'glue', 'gum'],
    matchKeywords: ['fevicol', 'araldite', 'fevi bond', 'pu foam', 'glue', 'adhesive'],
  },
  {
    aliases: ['tar', 'তার', 'wire'],
    matchKeywords: ['gi wire', 'wire'],
  },
  {
    aliases: ['chaka', 'disc', 'disk', 'ডিস্ক', 'cutting'],
    matchKeywords: ['disc', 'cutting', 'grinding', 'flap'],
  },
  {
    aliases: ['haturi', 'হাতুড়ি', 'হাতুরি', 'hammer'],
    matchKeywords: ['hammer'],
  },
  {
    aliases: ['moi', 'মই', 'ladder'],
    matchKeywords: ['ladder'],
  },
  {
    aliases: ['chitkini', 'ছিটকিনি', 'bolt', 'bolts'],
    matchKeywords: ['tower bolt', 'door bolt', 'with bolt'],
  },
  {
    aliases: ['kalam', 'কলম', 'putty', 'sealant'],
    matchKeywords: ['silicone sealant', 'fan putty', 'm-seal', 'sealant', 'putty'],
  },
  {
    aliases: ['pani', 'waterproof', 'ওয়াটারপ্রুফ', 'ওয়াটারপ্রুফিং'],
    matchKeywords: ['dr. fixit', 'alkatra', 'rooftex', 'waterproofing'],
  },
];

export function getCategoryCounts(items: CatalogItem[] = CATALOG_ITEMS): CategoryWithCount[] {
  const counts = new Map<CategoryName, number>();
  for (const item of items) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }
  return CATEGORIES.map((cat) => ({
    ...cat,
    count: counts.get(cat.name) ?? 0,
  }));
}

export function matchesBrandFilter(item: CatalogItem, brand: BrandFilter): boolean {
  if (brand === 'All Brands') return true;
  const brandLower = brand.toLowerCase();
  const itemBrand = item.brand.toLowerCase();
  const itemName = item.name.toLowerCase();

  // Support multi-match rules: e.g. "Tata" -> Tata + Golden Tata, "Fevicol" -> Fevicol + Fevi Bond
  if (brandLower === 'tata') {
    return itemBrand.includes('tata') || itemName.includes('tata');
  }
  if (brandLower === 'fevicol') {
    return itemBrand.includes('fevicol') || itemName.includes('fevicol') || itemName.includes('fevi bond');
  }
  return itemBrand === brandLower || itemBrand.includes(brandLower) || itemName.includes(brandLower);
}

export function getBrandCounts(
  brands: readonly BrandFilter[],
  items: CatalogItem[] = CATALOG_ITEMS,
): Record<BrandFilter, number> {
  const result = {} as Record<BrandFilter, number>;
  for (const brand of brands) {
    result[brand] =
      brand === 'All Brands'
        ? items.length
        : items.filter((item) => matchesBrandFilter(item, brand)).length;
  }
  return result;
}

function tokenMatchesItem(token: string, fullHaystack: string, productText: string): boolean {
  if (fullHaystack.includes(token)) return true;

  for (const rule of SEARCH_ALIAS_RULES) {
    const aliasMatched = rule.aliases.some(
      (alias) => alias === token || (token.length >= 3 && alias.startsWith(token)),
    );
    if (aliasMatched) {
      if (rule.matchKeywords.some((kw) => productText.includes(kw))) {
        return true;
      }
    }
  }

  return false;
}

export function filterCatalogItems(
  items: CatalogItem[],
  options: {
    category: CategoryName | 'All';
    searchQuery: string;
    brand?: BrandFilter;
    availability?: StockAvailabilityFilter;
  },
): CatalogItem[] {
  const q = options.searchQuery.trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const brand = options.brand ?? 'All Brands';
  const availability = options.availability ?? 'all';

  return items.filter((item) => {
    if (options.category !== 'All' && item.category !== options.category) {
      return false;
    }
    if (!matchesBrandFilter(item, brand)) {
      return false;
    }
    const itemOutOfStock = Boolean(item.isOutOfStock || item.stockStatus === 'Out of Stock');
    if (availability === 'in-stock' && itemOutOfStock) {
      return false;
    }
    if (availability === 'out-of-stock' && !itemOutOfStock) {
      return false;
    }
    if (tokens.length === 0) {
      return true;
    }
    const fullHaystack = `${item.name} ${item.brand} ${item.category} ${item.itemCode} ${item.note ?? ''}`.toLowerCase();
    const productText = `${item.name} ${item.brand} ${item.note ?? ''}`.toLowerCase();
    return tokens.every((token) => tokenMatchesItem(token, fullHaystack, productText));
  });
}

function normalizeForMatch(input: string): string {
  return input
    .toLowerCase()
    .replace(/["'()/-]/g, ' ')
    .replace(/[^\p{L}\p{N}.\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findBestCatalogMatch(
  query: string,
  items: CatalogItem[] = CATALOG_ITEMS,
): CatalogItem | null {
  const cleaned = normalizeForMatch(query);
  if (!cleaned) return null;

  const tokens = cleaned.split(' ').filter((t) => t.length > 1);
  if (tokens.length === 0) return null;

  let bestItem: CatalogItem | null = null;
  let bestScore = 0;

  for (const item of items) {
    const normalizedName = normalizeForMatch(item.name);
    const productText = normalizeForMatch(`${item.name} ${item.brand} ${item.note ?? ''}`);
    const target = normalizeForMatch(`${item.name} ${item.brand} ${item.category} ${item.note ?? ''}`);

    let score = 0;
    if (normalizedName === cleaned) {
      score += 50;
    } else if (normalizedName.includes(cleaned)) {
      score += 20;
    } else if (target.includes(cleaned)) {
      score += 12;
    }

    let matchedTokenCount = 0;
    for (const token of tokens) {
      if (normalizedName.includes(token)) {
        score += 4;
        matchedTokenCount += 1;
      } else if (target.includes(token)) {
        score += 2;
        matchedTokenCount += 1;
      } else if (tokenMatchesItem(token, target, productText)) {
        score += 4;
        matchedTokenCount += 1;
      }
    }

    if (matchedTokenCount === tokens.length && tokens.length > 1) {
      score += 6;
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  return bestScore >= 4 ? bestItem : null;
}

export function parseBulkMaterialList(
  rawText: string,
  items: CatalogItem[] = CATALOG_ITEMS,
): BulkMatchRow[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line, index) => {
    let qty = 1;
    let queryPart = line;

    const trailingQtyMatch = line.match(
      /(?:\s*[xX*]\s*(\d+)|\s+(\d+)\s*(?:pcs?|pieces?|boxes?|box|kg|kgs?|packs?|tins?|rolls?|pairs?|tubes?|cans?|sheets?)?)\s*$/i,
    );

    if (trailingQtyMatch) {
      const parsedQty = parseInt(trailingQtyMatch[1] ?? trailingQtyMatch[2] ?? '1', 10);
      if (Number.isFinite(parsedQty) && parsedQty > 0) {
        qty = parsedQty;
        queryPart = line.slice(0, trailingQtyMatch.index).trim();
      }
    }

    const matchedItem = findBestCatalogMatch(queryPart, items);

    return {
      lineId: `bulk-line-${index + 1}`,
      rawLine: line,
      qty,
      matchedItem,
      selected: Boolean(matchedItem),
    };
  });
}

export function normalizeSizeSpec(sizeSpec?: string): string {
  return (sizeSpec ?? '').trim();
}

export function displaySizeSpec(sizeSpec?: string): string {
  const cleaned = normalizeSizeSpec(sizeSpec);
  return cleaned || 'Standard / Any';
}

export function normalizeVariantText(value?: string): string {
  return (value ?? '').trim();
}

export function formatQuoteVariantLabel(entry: Pick<QuoteEntry, 'material' | 'colour'>): string {
  const parts = [entry.material?.trim(), entry.colour?.trim()].filter(Boolean);
  return parts.join(' / ');
}

export function formatBdtAmount(amount: number): string {
  const hasDecimals = Math.round(amount * 100) % 100 !== 0;
  return `৳ ${amount.toLocaleString('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`;
}

export interface UpsertQuoteOptions {
  material?: string;
  colour?: string;
  slNo?: string;
  unitPrice?: number | null;
}

export function upsertQuoteEntry(
  current: QuoteEntry[],
  itemId: string,
  qty: number,
  unit: UnitOption,
  sizeSpec?: string,
  restockInquiry?: boolean,
  variantMeta?: UpsertQuoteOptions,
): QuoteEntry[] {
  const safeQty = Math.max(1, Math.floor(qty));
  const cleanSpec = normalizeSizeSpec(sizeSpec);
  const cleanMaterial = normalizeVariantText(variantMeta?.material);
  const cleanColour = normalizeVariantText(variantMeta?.colour);
  const cleanSlNo = normalizeVariantText(variantMeta?.slNo);
  const resolvedPrice =
    typeof variantMeta?.unitPrice === 'number' &&
    Number.isFinite(variantMeta.unitPrice) &&
    variantMeta.unitPrice > 0
      ? variantMeta.unitPrice
      : null;

  const existingIndex = current.findIndex(
    (entry) =>
      entry.itemId === itemId &&
      entry.unit === unit &&
      normalizeSizeSpec(entry.sizeSpec) === cleanSpec &&
      normalizeVariantText(entry.material) === cleanMaterial &&
      normalizeVariantText(entry.colour) === cleanColour,
  );

  if (existingIndex >= 0) {
    return current.map((entry, idx) =>
      idx === existingIndex
        ? {
            ...entry,
            qty: entry.qty + safeQty,
            ...(cleanSlNo ? { slNo: cleanSlNo } : {}),
            ...(resolvedPrice !== null ? { unitPrice: resolvedPrice } : {}),
            ...(restockInquiry ? { restockInquiry: true } : {}),
          }
        : entry,
    );
  }

  return [
    ...current,
    {
      itemId,
      qty: safeQty,
      unit,
      sizeSpec: cleanSpec || undefined,
      ...(cleanMaterial ? { material: cleanMaterial } : {}),
      ...(cleanColour ? { colour: cleanColour } : {}),
      ...(cleanSlNo ? { slNo: cleanSlNo } : {}),
      ...(resolvedPrice !== null ? { unitPrice: resolvedPrice } : {}),
      ...(restockInquiry ? { restockInquiry: true } : {}),
    },
  ];
}

export function generateInquiryRef(date: Date = new Date()): string {
  const year = date.getFullYear();
  const code = String(Math.floor(1000 + Math.random() * 9000));
  return `JHS-${year}-${code}`;
}

export function formatInquiryDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function buildWhatsAppQuoteMessage(params: {
  entries: QuoteEntry[];
  referenceNumber: string;
  dateLabel?: string;
  customerMode: CustomerMode;
  customerName?: string;
  projectRef?: string;
  notes?: string;
  catalogById?: Record<string, CatalogItem>;
}): string {
  const {
    entries,
    referenceNumber,
    dateLabel,
    customerMode,
    customerName,
    projectRef,
    notes,
    catalogById = CATALOG_BY_ID,
  } = params;
  const formattedDate = dateLabel ?? formatInquiryDate();
  const lines: string[] = [
    `*${STORE_INFO.name} — Quote Request*`,
    `Ref: ${referenceNumber} | Date: ${formattedDate}`,
    `Mode: ${customerMode === 'trade' ? 'Trade / Contractor' : 'Retail'}`,
  ];

  if (customerName?.trim()) {
    lines.push(`Client / Company: ${customerName.trim()}`);
  }
  if (projectRef?.trim()) {
    lines.push(`Project / Site Ref: ${projectRef.trim()}`);
  }
  if (notes?.trim()) {
    lines.push(`Notes: ${notes.trim()}`);
  }

  lines.push('');

  let estimatedTotal = 0;
  let hasPricedItem = false;

  entries.forEach((entry, index) => {
    const item = catalogById[entry.itemId] ?? CATALOG_BY_ID[entry.itemId];
    if (!item) return;
    const spec = displaySizeSpec(entry.sizeSpec);
    const slCode = entry.slNo || item.itemCode;
    const variantLabel = formatQuoteVariantLabel(entry);
    const variantTag = variantLabel ? ` [${variantLabel}]` : '';
    const unitPrice =
      typeof entry.unitPrice === 'number' && entry.unitPrice > 0
        ? entry.unitPrice
        : typeof item.price === 'number' && item.price > 0
          ? item.price
          : null;
    let priceSegment = ' | Rate on Quote';
    if (unitPrice !== null) {
      hasPricedItem = true;
      const lineTotal = unitPrice * entry.qty;
      estimatedTotal += lineTotal;
      priceSegment = ` | Rate: ${formatBdtAmount(unitPrice)}/${entry.unit} (Est. ${formatBdtAmount(lineTotal)})`;
    }
    const restockTag =
      entry.restockInquiry || item.isOutOfStock || item.stockStatus === 'Out of Stock'
        ? ' [STOCK REQUEST - CURRENTLY OUT OF STOCK]'
        : '';
    lines.push(
      `${index + 1}. ${item.name}${variantTag} (SL ${slCode}) | Spec: ${spec} | Qty: ${entry.qty} ${entry.unit}${priceSegment}${restockTag}`,
    );
  });

  if (hasPricedItem) {
    lines.push('');
    lines.push(`Estimated Subtotal (priced items): ${formatBdtAmount(estimatedTotal)}`);
  }

  lines.push('');
  lines.push('Shop # 71, KBBS Super Market, 3/D Karwan Bazar, Dhaka');

  return lines.join('\n');
}

export function buildWhatsAppUrl(
  message: string,
  whatsappNumber: string = SHOP_WHATSAPP_NUMBER,
): string | null {
  const digitsOnly = whatsappNumber.replace(/[^\d]/g, '');
  if (!digitsOnly) return null;
  return `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`;
}

export function formatQuoteRequestText(params: {
  entries: QuoteEntry[];
  customerMode: CustomerMode;
  referenceNumber?: string;
  customerName?: string;
  projectRef?: string;
  notes?: string;
  catalogById?: Record<string, CatalogItem>;
}): string {
  const {
    entries,
    customerMode,
    referenceNumber,
    customerName,
    projectRef,
    notes,
    catalogById = CATALOG_BY_ID,
  } = params;
  const lines: string[] = [
    `${STORE_INFO.name.toUpperCase()} — QUOTE REQUEST`,
    STORE_INFO.address,
    `Enquiry Type: ${customerMode === 'trade' ? 'Trade / Contractor' : 'Retail'}`,
  ];

  if (referenceNumber) {
    lines.push(`Reference #: ${referenceNumber} | Date: ${formatInquiryDate()}`);
  }
  if (customerName?.trim()) {
    lines.push(`Client / Company: ${customerName.trim()}`);
  }
  if (projectRef?.trim()) {
    lines.push(`Project / Site Ref: ${projectRef.trim()}`);
  }
  if (notes?.trim()) {
    lines.push(`Notes: ${notes.trim()}`);
  }

  lines.push('----------------------------------------');

  let estimatedTotal = 0;
  let hasPricedItem = false;

  entries.forEach((entry, index) => {
    const item = catalogById[entry.itemId] ?? CATALOG_BY_ID[entry.itemId];
    if (!item) return;
    const slCode = entry.slNo || item.itemCode;
    const variantLabel = formatQuoteVariantLabel(entry);
    const variantTag = variantLabel ? ` [${variantLabel}]` : '';
    const unitPrice =
      typeof entry.unitPrice === 'number' && entry.unitPrice > 0
        ? entry.unitPrice
        : typeof item.price === 'number' && item.price > 0
          ? item.price
          : null;
    let priceSegment = ' | Rate on Quote';
    if (unitPrice !== null) {
      hasPricedItem = true;
      const lineTotal = unitPrice * entry.qty;
      estimatedTotal += lineTotal;
      priceSegment = ` | Rate: ${formatBdtAmount(unitPrice)}/${entry.unit} (Est. ${formatBdtAmount(lineTotal)})`;
    }
    const restockTag =
      entry.restockInquiry || item.isOutOfStock || item.stockStatus === 'Out of Stock'
        ? ' [STOCK REQUEST - CURRENTLY OUT OF STOCK]'
        : '';
    lines.push(
      `${index + 1}. ${item.name}${variantTag} (SL #${slCode}) | Spec: ${displaySizeSpec(entry.sizeSpec)} | Qty: ${entry.qty} ${entry.unit}${priceSegment}${restockTag}`,
    );
  });

  if (hasPricedItem) {
    lines.push(`Estimated Subtotal (priced items): ${formatBdtAmount(estimatedTotal)}`);
  }

  lines.push('----------------------------------------');
  lines.push('Please confirm current counter rates and in-shop stock availability.');

  return lines.join('\n');
}

export function buildMailtoQuoteHref(params: {
  entries: QuoteEntry[];
  customerMode: CustomerMode;
  referenceNumber?: string;
  customerName?: string;
  projectRef?: string;
  notes?: string;
  catalogById?: Record<string, CatalogItem>;
}): string {
  const refSuffix = params.referenceNumber ? ` [${params.referenceNumber}]` : '';
  const subject = encodeURIComponent(
    `Quote Request${refSuffix} — ${STORE_INFO.name} (${params.entries.length} ${params.entries.length === 1 ? 'item' : 'items'})`,
  );
  const body = encodeURIComponent(formatQuoteRequestText(params));
  return `mailto:${STORE_INFO.email}?subject=${subject}&body=${body}`;
}
