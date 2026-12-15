import {
  CATALOG_BY_ID,
  CATALOG_ITEMS,
  CATEGORIES,
  PRIORITY_BRANDS,
  STORE_INFO,
  type BrandFilter,
  type CatalogItem,
  type CategoryName,
  type UnitOption,
} from '../data/catalog';
import { SHOP_INFO, buildShopWhatsAppUrl } from '../data/shopInfo';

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

export interface TradeEnquiryPayload {
  name: string;
  company?: string;
  phone: string;
  projectLocation?: string;
  itemsAndQuantities: string;
}

interface SearchAliasRule {
  aliases: string[];
  matchKeywords: string[];
}

export const SEARCH_ALIAS_RULES: SearchAliasRule[] = [
  {
    aliases: ['tala', 'taala', 'তালা', 'lock', 'locks', 'padlock', 'padlocks'],
    matchKeywords: ['lock', 'padlock'],
  },
  {
    aliases: ['kobja', 'kabja', 'কব্জা', 'hinge', 'hinges', 'sshinge', 'sshinges'],
    matchKeywords: ['hinge', 'hinges'],
  },
  {
    aliases: ['hatol', 'হাতল', 'handle', 'handles', 'lever'],
    matchKeywords: ['handle', 'lever'],
  },
  {
    aliases: ['dorja', 'darja', 'দরজা', 'door', 'doors'],
    matchKeywords: ['door', 'hinge', 'tower bolt', 'lock', 'closer'],
  },
  {
    aliases: ['perek', 'পেরেক', 'nail', 'nails'],
    matchKeywords: ['nail'],
  },
  {
    aliases: ['screw', 'screws', 'স্ক্রু', 'skru'],
    matchKeywords: ['screw'],
  },
  {
    aliases: ['atha', 'আঠা', 'glue', 'gum', 'adhesive', 'adhesives'],
    matchKeywords: ['fevicol', 'araldite', 'fevi bond', 'pu foam', 'glue', 'adhesive', 'sealant'],
  },
  {
    aliases: ['tar', 'তার', 'wire', 'wires'],
    matchKeywords: ['gi wire', 'wire'],
  },
  {
    aliases: ['chaka', 'disc', 'disk', 'discs', 'ডিস্ক', 'কাটিং', 'কাটিংডিস্ক', 'cutting', 'grinding'],
    matchKeywords: ['disc', 'cutting', 'grinding', 'flap'],
  },
  {
    aliases: ['haturi', 'হাতুড়ি', 'হাতুরি', 'hammer', 'hammers'],
    matchKeywords: ['hammer'],
  },
  {
    aliases: ['moi', 'মই', 'ladder', 'ladders'],
    matchKeywords: ['ladder'],
  },
  {
    aliases: ['boltu', 'বল্টু', 'chitkini', 'ছিটকিনি', 'bolt', 'bolts'],
    matchKeywords: ['tower bolt', 'door bolt', 'dead bolt', 'with bolt', 'bolt'],
  },
  {
    aliases: ['kalam', 'কলম', 'putty', 'sealant', 'silicone'],
    matchKeywords: ['silicone sealant', 'fan putty', 'm-seal', 'sealant', 'putty'],
  },
  {
    aliases: ['pani', 'waterproof', 'waterproofing', 'ওয়াটারপ্রুফ', 'ওয়াটারপ্রুফিং'],
    matchKeywords: ['dr. fixit', 'alkatra', 'rooftex', 'waterproofing'],
  },
  {
    aliases: ['ss', 'stainless', 'steel'],
    matchKeywords: ['stainless steel', 'ss'],
  },
];

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function toBengaliDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => BENGALI_DIGITS[Number(digit)] ?? digit);
}

const GENERIC_NON_BRANDS = new Set([
  'standard',
  'assorted',
  'stainless steel',
  'brass',
  'stainless steel / brass',
  'indian',
  'golden',
  'china & korea',
  'crystal',
  'salam',
]);

const BRAND_NORMALIZATION_MAP: Record<string, string> = {
  'golden tata': 'Tata',
  'fevi bond': 'Fevicol',
  'dr fixit': 'Dr. Fixit',
  'dr.fixit': 'Dr. Fixit',
  'tri circle': 'Tri-Circle',
  wd40: 'WD-40',
  'wd 40': 'WD-40',
};

const SECONDARY_BRAND_ORDER = [
  'Fevicol',
  'Dr. Fixit',
  'Tata',
  'Tri-Circle',
  'Araldite',
  'WD-40',
  'Sigma',
  'Rasa',
  'Uberarch',
  'Gold Elephant',
  'China Star',
  'Crocodile & Konka',
  'Star',
  'Kiko',
  'HMBR',
  'Mobaj',
  'Rooftex',
  'Sprayway',
  'Linde',
];

function canonicalizeBrandName(rawBrand: string): string | null {
  const trimmed = rawBrand.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (GENERIC_NON_BRANDS.has(lower)) return null;
  const normalized = BRAND_NORMALIZATION_MAP[lower];
  return normalized ?? trimmed;
}

/**
 * Dynamically extracts stocked brands from the catalogue data, placing
 * 'All Brands' first, followed by priority brands (Guli, Yale, Albion) when
 * present in the catalogue, followed by the remaining stocked brands.
 */
export function getOrderedBrands(items: CatalogItem[] = CATALOG_ITEMS): string[] {
  const discoveredByLower = new Map<string, string>();

  for (const item of items) {
    const canonical = canonicalizeBrandName(item.brand);
    if (!canonical) continue;
    const key = canonical.toLowerCase();
    if (!discoveredByLower.has(key)) {
      discoveredByLower.set(key, canonical);
    }
  }

  const ordered: string[] = ['All Brands'];
  const used = new Set<string>(['all brands']);

  for (const priority of PRIORITY_BRANDS) {
    const key = priority.toLowerCase();
    if (discoveredByLower.has(key) && !used.has(key)) {
      ordered.push(priority);
      used.add(key);
    }
  }

  for (const secondary of SECONDARY_BRAND_ORDER) {
    const key = secondary.toLowerCase();
    if (discoveredByLower.has(key) && !used.has(key)) {
      ordered.push(discoveredByLower.get(key)!);
      used.add(key);
    }
  }

  const remaining = Array.from(discoveredByLower.entries())
    .filter(([key]) => !used.has(key))
    .map(([, label]) => label)
    .sort((a, b) => a.localeCompare(b));

  return [...ordered, ...remaining];
}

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

function containsWholeBrandToken(haystack: string, token: string): boolean {
  const escaped = token.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (!escaped) return false;
  const pattern = new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
  return pattern.test(haystack);
}

export function matchesBrandFilter(item: CatalogItem, brand: BrandFilter): boolean {
  if (brand === 'All Brands') return true;
  const brandLower = brand.trim().toLowerCase();
  const itemBrand = item.brand.trim().toLowerCase();

  // Support multi-match rules: e.g. "Tata" -> Tata + Golden Tata, "Fevicol" -> Fevicol + Fevi Bond
  if (brandLower === 'tata') {
    return (
      containsWholeBrandToken(item.brand, 'tata') ||
      containsWholeBrandToken(item.name, 'tata')
    );
  }
  if (brandLower === 'fevicol') {
    return (
      containsWholeBrandToken(item.brand, 'fevicol') ||
      containsWholeBrandToken(item.name, 'fevicol') ||
      containsWholeBrandToken(item.name, 'fevi bond') ||
      containsWholeBrandToken(item.name, 'fevibond')
    );
  }
  return (
    itemBrand === brandLower ||
    containsWholeBrandToken(item.brand, brandLower) ||
    containsWholeBrandToken(item.name, brandLower)
  );
}

export function getBrandCounts(
  brands: readonly BrandFilter[],
  items: CatalogItem[] = CATALOG_ITEMS,
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const brand of brands) {
    result[brand] =
      brand === 'All Brands'
        ? items.length
        : items.filter((item) => matchesBrandFilter(item, brand)).length;
  }
  return result;
}

export function normalizeCompact(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

function normalizeWords(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function singularizeEnglish(word: string): string {
  if (!/^[a-z]+$/.test(word) || word.length <= 3) return word;
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith('ches') || word.endsWith('shes') || word.endsWith('xes') || word.endsWith('zes')) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && !word.endsWith('ss')) {
    return word.slice(0, -1);
  }
  return word;
}

/**
 * Computes Damerau-Levenshtein edit distance (adjacent transpositions count as 1 edit)
 * with early exit once distance exceeds maxAllowed.
 */
export function damerauLevenshtein(a: string, b: string, maxAllowed = 2): number {
  if (a === b) return 0;
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxAllowed) return maxAllowed + 1;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const dp: number[][] = Array.from({ length: lenA + 1 }, () => new Array<number>(lenB + 1).fill(0));
  for (let i = 0; i <= lenA; i += 1) dp[i][0] = i;
  for (let j = 0; j <= lenB; j += 1) dp[0][j] = j;

  for (let i = 1; i <= lenA; i += 1) {
    let rowMin = maxAllowed + 1;
    for (let j = 1; j <= lenB; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxAllowed) return maxAllowed + 1;
  }

  return dp[lenA][lenB];
}

function getAllowedTypos(tokenLength: number): number {
  if (tokenLength <= 3) return 0;
  if (tokenLength <= 6) return 1;
  return 2;
}

const CATEGORY_KEYWORDS_BY_NAME: Record<string, string[]> = Object.fromEntries(
  CATEGORIES.map((cat) => [cat.name, cat.keywords]),
);

function tokenMatchesForgiving(
  token: string,
  fullHaystack: string,
  compactHaystack: string,
  productText: string,
  haystackWords: string[],
): boolean {
  const lower = token.toLowerCase();
  const compactToken = normalizeCompact(lower);
  if (!compactToken) return true;

  const singular = singularizeEnglish(compactToken);

  // 1. Direct substring match or compact punctuation/space-stripped match
  if (
    fullHaystack.includes(lower) ||
    compactHaystack.includes(compactToken) ||
    (singular !== compactToken && compactHaystack.includes(singular))
  ) {
    return true;
  }

  // 2. Compound SS prefix (e.g., "sshinges", "sshinge", "sstowerbolt")
  if (compactToken.startsWith('ss') && compactToken.length > 4) {
    const rest = singularizeEnglish(compactToken.slice(2));
    if (
      (productText.includes('stainless steel') || compactHaystack.includes('stainlesssteel')) &&
      (compactHaystack.includes(rest) || haystackWords.some((w) => w.includes(rest)))
    ) {
      return true;
    }
  }

  // 3. Bangla / Banglish / English synonym rules (with exact, prefix, and 1-char typo tolerance)
  for (const rule of SEARCH_ALIAS_RULES) {
    const aliasMatched = rule.aliases.some((alias) => {
      const compactAlias = normalizeCompact(alias);
      if (!compactAlias) return false;
      if (compactAlias === compactToken || compactAlias === singular) return true;
      if (compactToken.length >= 3 && compactAlias.startsWith(compactToken)) return true;
      if (compactToken.length >= 4 && compactAlias.length >= 4) {
        return damerauLevenshtein(compactToken, compactAlias, 1) <= 1;
      }
      return false;
    });

    if (aliasMatched) {
      const matchesTarget = rule.matchKeywords.some((kw) => {
        const kwLower = kw.toLowerCase();
        const kwCompact = normalizeCompact(kwLower);
        return productText.includes(kwLower) || compactHaystack.includes(kwCompact);
      });
      if (matchesTarget) return true;
    }
  }

  // 4. Forgiving 1–2 char typo tolerance against individual words in the product record
  const maxTypos = getAllowedTypos(singular.length);
  if (maxTypos > 0) {
    for (const word of haystackWords) {
      if (word.length < 3) continue;
      const candidate = singularizeEnglish(word);
      if (damerauLevenshtein(singular, candidate, maxTypos) <= maxTypos) {
        return true;
      }
      // Prefix fuzzy check when typing a slightly misspelled longer word
      if (candidate.length > singular.length && singular.length >= 4) {
        const prefix = candidate.slice(0, singular.length);
        if (damerauLevenshtein(singular, prefix, 1) <= 1) {
          return true;
        }
      }
    }
  }

  return false;
}

export interface SearchableRecord {
  productText: string;
  category: CategoryName;
  keywords?: string[];
}

/**
 * Forgiving bilingual search matcher:
 * - Case-insensitive
 * - Ignores spaces, hyphens, and punctuation ("ss hinge", "SS-Hinges", "sshinges")
 * - Handles 1–2 character typos ("fevcol", "alboin", "henges")
 * - Matches Bangla / Banglish / English synonyms and product/category keywords
 */
export function matchesForgivingSearch(query: string, record: SearchableRecord): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;

  const categoryKeywords = CATEGORY_KEYWORDS_BY_NAME[record.category] ?? [];
  const extraKeywords = [...(record.keywords ?? []), ...categoryKeywords].join(' ');
  const productText = `${record.productText} ${(record.keywords ?? []).join(' ')}`.toLowerCase();
  const fullHaystack = `${productText} ${record.category} ${extraKeywords}`.toLowerCase();
  const compactHaystack = normalizeCompact(fullHaystack);
  const compactQuery = normalizeCompact(trimmed);

  // Full compact phrase shortcut (handles "dr fixit" / "dr.fixit" / "wd-40" / "wd40" / "ss-hinges" / "কাটিং ডিস্ক")
  if (compactQuery.length >= 2 && compactHaystack.includes(compactQuery)) {
    return true;
  }

  const tokens = normalizeWords(trimmed);
  if (tokens.length === 0) return true;

  // Check if entire compact query matches a multi-word synonym like "কাটিং ডিস্ক" or "ss hinges"
  if (tokens.length > 1) {
    for (const rule of SEARCH_ALIAS_RULES) {
      if (rule.aliases.some((alias) => normalizeCompact(alias) === compactQuery)) {
        if (
          rule.matchKeywords.some((kw) => {
            const kwLower = kw.toLowerCase();
            return productText.includes(kwLower) || compactHaystack.includes(normalizeCompact(kwLower));
          })
        ) {
          return true;
        }
      }
    }
  }

  const haystackWords = normalizeWords(fullHaystack);

  return tokens.every((token) =>
    tokenMatchesForgiving(token, fullHaystack, compactHaystack, productText, haystackWords),
  );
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
    if (!options.searchQuery.trim()) {
      return true;
    }
    return matchesForgivingSearch(options.searchQuery, {
      productText: `${item.name} ${item.brand} ${item.itemCode} ${item.material ?? ''} ${item.colour ?? ''} ${item.note ?? ''}`,
      category: item.category,
      keywords: item.keywords,
    });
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
    const compactTarget = normalizeCompact(target);
    const targetWords = normalizeWords(target);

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
      } else if (tokenMatchesForgiving(token, target, compactTarget, productText, targetWords)) {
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
  customerMode?: CustomerMode;
  customerName?: string;
  projectRef?: string;
  notes?: string;
  catalogById?: Record<string, CatalogItem>;
}): string {
  const {
    entries,
    referenceNumber,
    dateLabel,
    customerName,
    projectRef,
    notes,
    catalogById = CATALOG_BY_ID,
  } = params;
  const formattedDate = dateLabel ?? formatInquiryDate();
  const lines: string[] = [
    `*${SHOP_INFO.shopName} — Quote Request*`,
    `Ref: ${referenceNumber} | Date: ${formattedDate}`,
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

  entries.forEach((entry, index) => {
    const item = catalogById[entry.itemId] ?? CATALOG_BY_ID[entry.itemId];
    if (!item) return;
    const spec = displaySizeSpec(entry.sizeSpec);
    const slCode = entry.slNo || item.itemCode;
    const variantLabel = formatQuoteVariantLabel(entry);
    const variantTag = variantLabel ? ` [${variantLabel}]` : '';
    const restockTag =
      entry.restockInquiry || item.isOutOfStock || item.stockStatus === 'Out of Stock'
        ? ' [STOCK REQUEST - CURRENTLY OUT OF STOCK]'
        : '';
    lines.push(
      `${index + 1}. ${item.name}${variantTag} (SL ${slCode}) | Spec: ${spec} | Qty: ${entry.qty} ${entry.unit}${restockTag}`,
    );
  });

  lines.push('');
  lines.push('Please confirm current counter rate and availability.');
  lines.push(SHOP_INFO.fullAddress);

  return lines.join('\n');
}

export function buildWhatsAppUrl(
  message: string,
  whatsappNumber: string = SHOP_INFO.whatsappNumber,
): string | null {
  const digitsOnly = whatsappNumber.replace(/[^\d]/g, '');
  if (!digitsOnly) return null;
  return buildShopWhatsAppUrl(message, digitsOnly);
}

export function formatQuoteRequestText(params: {
  entries: QuoteEntry[];
  customerMode?: CustomerMode;
  referenceNumber?: string;
  customerName?: string;
  projectRef?: string;
  notes?: string;
  catalogById?: Record<string, CatalogItem>;
}): string {
  const {
    entries,
    referenceNumber,
    customerName,
    projectRef,
    notes,
    catalogById = CATALOG_BY_ID,
  } = params;
  const lines: string[] = [
    `${STORE_INFO.name.toUpperCase()} — QUOTE REQUEST`,
    SHOP_INFO.fullAddress,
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

  entries.forEach((entry, index) => {
    const item = catalogById[entry.itemId] ?? CATALOG_BY_ID[entry.itemId];
    if (!item) return;
    const slCode = entry.slNo || item.itemCode;
    const variantLabel = formatQuoteVariantLabel(entry);
    const variantTag = variantLabel ? ` [${variantLabel}]` : '';
    const restockTag =
      entry.restockInquiry || item.isOutOfStock || item.stockStatus === 'Out of Stock'
        ? ' [STOCK REQUEST - CURRENTLY OUT OF STOCK]'
        : '';
    lines.push(
      `${index + 1}. ${item.name}${variantTag} (SL #${slCode}) | Spec: ${displaySizeSpec(entry.sizeSpec)} | Qty: ${entry.qty} ${entry.unit}${restockTag}`,
    );
  });

  lines.push('----------------------------------------');
  lines.push('Please confirm current market rates and in-shop stock availability.');

  return lines.join('\n');
}

export function buildMailtoQuoteHref(params: {
  entries: QuoteEntry[];
  customerMode?: CustomerMode;
  referenceNumber?: string;
  customerName?: string;
  projectRef?: string;
  notes?: string;
  catalogById?: Record<string, CatalogItem>;
}): string {
  const refSuffix = params.referenceNumber ? ` [${params.referenceNumber}]` : '';
  const subject = encodeURIComponent(
    `Quote Request${refSuffix} — ${SHOP_INFO.shopName} (${params.entries.length} ${params.entries.length === 1 ? 'item' : 'items'})`,
  );
  const body = encodeURIComponent(formatQuoteRequestText(params));
  return `mailto:${SHOP_INFO.email}?subject=${subject}&body=${body}`;
}

export function buildTradeEnquiryMessage(payload: TradeEnquiryPayload): string {
  const lines: string[] = [
    `*${SHOP_INFO.shopName} — Trade & Contractor Enquiry*`,
    `Name: ${payload.name.trim()}`,
  ];

  if (payload.company?.trim()) {
    lines.push(`Company / Organisation: ${payload.company.trim()}`);
  }
  lines.push(`Phone: ${payload.phone.trim()}`);
  if (payload.projectLocation?.trim()) {
    lines.push(`Project / Site Location: ${payload.projectLocation.trim()}`);
  }

  lines.push('');
  lines.push('Items & Quantities:');
  lines.push(payload.itemsAndQuantities.trim());
  lines.push('');
  lines.push(SHOP_INFO.fullAddress);

  return lines.join('\n');
}

export function buildTradeEnquiryWhatsAppUrl(payload: TradeEnquiryPayload): string {
  return buildShopWhatsAppUrl(buildTradeEnquiryMessage(payload));
}

export function buildTradeEnquiryMailtoHref(payload: TradeEnquiryPayload): string {
  const subject = encodeURIComponent(
    `Trade Enquiry — ${payload.company?.trim() || payload.name.trim()} | ${SHOP_INFO.shopName}`,
  );
  const body = encodeURIComponent(buildTradeEnquiryMessage(payload).replace(/\*/g, ''));
  return `mailto:${SHOP_INFO.email}?subject=${subject}&body=${body}`;
}
