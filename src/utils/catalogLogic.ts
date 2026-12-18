import {
  CATALOG_BY_ID,
  CATALOG_ITEMS,
  CATEGORIES,
  PRIORITY_BRANDS,
  STANDARD_UNITS,
  STORE_INFO,
  type BrandFilter,
  type CatalogItem,
  type CategoryName,
  type GroupedCatalogProduct,
  type ProductVariant,
  type UnitOption,
} from '../data/catalog';
import { SHOP_INFO, buildShopWhatsAppUrl } from '../data/shopInfo';
import {
  getProductImageUrl,
  normalizeProductImageUrl,
  resolveVariantColourImage,
} from '../data/productImages';
import { formatDhakaDate } from './dhakaHours';

export type CustomerMode = 'retail' | 'trade';

export type StockAvailabilityFilter = 'all' | 'in-stock' | 'out-of-stock';

export interface QuoteEntry {
  itemId: string;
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
  unitPrice?: number | null;
  restockInquiry?: boolean;
  /** Snapshot fields so saved/reloaded quotes remain readable if removed or renamed in Sheet */
  savedName?: string;
  savedBrand?: string;
  unlisted?: boolean;
}

export type AnalyticsEventName =
  | 'add_to_quote'
  | 'send_quote_whatsapp'
  | 'send_quote_email'
  | 'search_no_results';

export function trackAnalyticsEvent(eventName: AnalyticsEventName): void {
  if (typeof window === 'undefined') return;
  try {
    const win = window as Window & {
      zaraz?: { track?: (name: string) => void };
    };
    if (typeof win.zaraz?.track === 'function') {
      win.zaraz.track(eventName);
    }
  } catch {
    // Skip safely if analytics custom event API is unavailable
  }
}

export function normalizeSearchQuery(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

export function parseSavedQuoteEntries(raw: string | null): QuoteEntry[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const validUnits = new Set<string>(STANDARD_UNITS);
    const cleaned: QuoteEntry[] = [];

    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const itemId = typeof entry.itemId === 'string' ? entry.itemId.trim() : '';
      if (!itemId || (!CATALOG_BY_ID[itemId] && !/^item-\d+$/i.test(itemId))) continue;
      if (typeof entry.qty !== 'number' || !Number.isFinite(entry.qty) || entry.qty < 1) continue;
      if (typeof entry.unit !== 'string' || !validUnits.has(entry.unit)) continue;

      const safeSpec = typeof entry.sizeSpec === 'string' ? entry.sizeSpec.trim() : '';
      const safeSelectedSize =
        typeof entry.selectedSize === 'string' ? entry.selectedSize.trim() : '';
      const safeSelectedThickness =
        typeof entry.selectedThickness === 'string' ? entry.selectedThickness.trim() : '';
      const safeMaterial = typeof entry.material === 'string' ? entry.material.trim() : '';
      const safeColour = typeof entry.colour === 'string' ? entry.colour.trim() : '';
      const safeFinish = typeof entry.finish === 'string' ? entry.finish.trim() : '';
      const safeSlNo = typeof entry.slNo === 'string' ? entry.slNo.trim() : '';
      const safeImageUrl =
        typeof entry.imageUrl === 'string' ? normalizeProductImageUrl(entry.imageUrl) : undefined;
      const safeSavedName = typeof entry.savedName === 'string' ? entry.savedName.trim() : '';
      const safeSavedBrand = typeof entry.savedBrand === 'string' ? entry.savedBrand.trim() : '';

      cleaned.push({
        itemId,
        qty: Math.max(1, Math.floor(entry.qty)),
        unit: entry.unit as UnitOption,
        ...(safeSpec ? { sizeSpec: safeSpec } : {}),
        ...(safeSelectedSize ? { selectedSize: safeSelectedSize } : {}),
        ...(safeSelectedThickness ? { selectedThickness: safeSelectedThickness } : {}),
        ...(safeMaterial ? { material: safeMaterial } : {}),
        ...(safeColour ? { colour: safeColour } : {}),
        ...(safeFinish ? { finish: safeFinish } : {}),
        ...(safeSlNo ? { slNo: safeSlNo } : {}),
        ...(safeImageUrl ? { imageUrl: safeImageUrl } : {}),
        ...(entry.restockInquiry === true ? { restockInquiry: true } : {}),
        ...(safeSavedName ? { savedName: safeSavedName } : {}),
        ...(safeSavedBrand ? { savedBrand: safeSavedBrand } : {}),
        ...(entry.unlisted === true ? { unlisted: true } : {}),
      });
    }

    return cleaned;
  } catch {
    return [];
  }
}

export const BUYER_DETAILS_STORAGE_KEY = 'jhs_buyer_details';

export interface BuyerDetails {
  customerName: string;
  customerPhone: string;
  projectRef: string;
  notes: string;
}

export const EMPTY_BUYER_DETAILS: BuyerDetails = {
  customerName: '',
  customerPhone: '',
  projectRef: '',
  notes: '',
};

export function parseSavedBuyerDetails(raw: string | null): BuyerDetails {
  if (!raw) return { ...EMPTY_BUYER_DETAILS };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...EMPTY_BUYER_DETAILS };
    return {
      customerName: typeof parsed.customerName === 'string' ? parsed.customerName.slice(0, 120) : '',
      customerPhone: typeof parsed.customerPhone === 'string' ? parsed.customerPhone.slice(0, 60) : '',
      projectRef: typeof parsed.projectRef === 'string' ? parsed.projectRef.slice(0, 140) : '',
      notes: typeof parsed.notes === 'string' ? parsed.notes.slice(0, 300) : '',
    };
  } catch {
    return { ...EMPTY_BUYER_DETAILS };
  }
}

export function hasAnyBuyerDetails(details: BuyerDetails): boolean {
  return Boolean(
    details.customerName.trim() ||
      details.customerPhone.trim() ||
      details.projectRef.trim() ||
      details.notes.trim(),
  );
}

export function loadSavedBuyerDetails(): BuyerDetails {
  try {
    if (typeof localStorage === 'undefined') return { ...EMPTY_BUYER_DETAILS };
    return parseSavedBuyerDetails(localStorage.getItem(BUYER_DETAILS_STORAGE_KEY));
  } catch {
    return { ...EMPTY_BUYER_DETAILS };
  }
}

export function saveBuyerDetails(details: BuyerDetails): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (!hasAnyBuyerDetails(details)) {
      localStorage.removeItem(BUYER_DETAILS_STORAGE_KEY);
      return;
    }
    localStorage.setItem(
      BUYER_DETAILS_STORAGE_KEY,
      JSON.stringify({
        customerName: details.customerName.slice(0, 120),
        customerPhone: details.customerPhone.slice(0, 60),
        projectRef: details.projectRef.slice(0, 140),
        notes: details.notes.slice(0, 300),
      }),
    );
  } catch {
    // Ignore blocked or full storage
  }
}

export function clearSavedBuyerDetails(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(BUYER_DETAILS_STORAGE_KEY);
  } catch {
    // Ignore blocked storage
  }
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

export function normalizeBengaliDigitsToAscii(value: string): string {
  return value.replace(/[০-৯]/g, (ch) => {
    const idx = BENGALI_DIGITS.indexOf(ch as (typeof BENGALI_DIGITS)[number]);
    return idx >= 0 ? String(idx) : ch;
  });
}

export function isValidPhoneInput(rawPhone: string): boolean {
  const asciiDigits = normalizeBengaliDigitsToAscii(rawPhone).replace(/\D/g, '');
  return asciiDigits.length >= 7;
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
  'Boss',
  'Tiger',
  'Zebra',
  'Gold Elephant',
  'China Star',
  'Crocodile & Konka',
  'Star',
  'Kiko',
  'HMBR',
  'Mobaj',
  'Rooftex',
  'Sprayway',
  'ESAB',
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
  if (tokenLength <= 4) return 0;
  if (tokenLength <= 7) return 1;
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
      if (compactToken.length >= 5 && compactAlias.length >= 5) {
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
      if (candidate.length > singular.length && singular.length >= 5) {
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
  const trimmed = normalizeSearchQuery(query).toLowerCase();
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

export function formatQuoteEntryNote(
  entry: Pick<QuoteEntry, 'material' | 'colour' | 'sizeSpec'>,
  options?: { omitVariant?: boolean },
): string {
  const parts: string[] = [];
  if (!options?.omitVariant) {
    const variant = formatQuoteVariantLabel(entry);
    if (variant) parts.push(variant);
  }
  const spec = normalizeSizeSpec(entry.sizeSpec);
  if (spec && !parts.some((p) => p.toLowerCase() === spec.toLowerCase())) {
    parts.push(spec);
  }
  return parts.join(', ');
}

export function formatCompactUnit(unit: UnitOption, qty: number): string {
  const plural = qty !== 1;
  switch (unit) {
    case 'Piece':
      return plural ? 'pcs' : 'pc';
    case 'Box':
      return plural ? 'boxes' : 'box';
    case 'Kg':
      return 'kg';
    case 'Pack':
      return plural ? 'packs' : 'pack';
    case 'Tin':
      return plural ? 'tins' : 'tin';
    case 'Roll':
      return plural ? 'rolls' : 'roll';
    case 'Pair':
      return plural ? 'pairs' : 'pair';
    case 'Tube':
      return plural ? 'tubes' : 'tube';
    case 'Can':
      return plural ? 'cans' : 'can';
    case 'Bottle':
      return plural ? 'bottles' : 'bottle';
    case 'Sheet':
      return plural ? 'sheets' : 'sheet';
    case 'Set':
      return plural ? 'sets' : 'set';
    case 'Jar':
      return plural ? 'jars' : 'jar';
    case 'Carton':
      return plural ? 'cartons' : 'carton';
    default:
      return String(unit).toLowerCase();
  }
}

export function formatQuoteItemDisplayName(
  baseName: string,
  variant?: string | Pick<QuoteEntry, 'finish' | 'material' | 'colour'>,
): string {
  let detail = '';
  if (typeof variant === 'string') {
    detail = variant.trim();
  } else if (variant) {
    const parts: string[] = [];
    const pushUnique = (val?: string) => {
      const cleaned = (val ?? '').trim();
      if (!cleaned) return;
      if (!parts.some((p) => p.toLowerCase() === cleaned.toLowerCase())) {
        parts.push(cleaned);
      }
    };
    pushUnique(variant.material);
    pushUnique(variant.colour);
    pushUnique(variant.finish);
    detail = parts.join(' / ');
  }

  if (!detail) return baseName;
  if (baseName.toLowerCase().includes(detail.toLowerCase())) return baseName;
  return `${baseName} — ${detail}`;
}

export function formatQuoteSizeThicknessLabel(
  entry: Pick<QuoteEntry, 'selectedSize' | 'selectedThickness'>,
): string {
  const parts: string[] = [];
  const size = normalizeVariantText(entry.selectedSize);
  const thickness = normalizeVariantText(entry.selectedThickness);
  if (size) parts.push(`Size: ${size}`);
  if (thickness) parts.push(`Thickness: ${thickness}`);
  return parts.join(', ');
}

export function resolveQuoteEntryBrand(
  entry: Pick<QuoteEntry, 'savedBrand' | 'unlisted'>,
  item?: { brand?: string } | null,
): string {
  const raw = entry.unlisted
    ? (entry.savedBrand ?? '')
    : typeof item?.brand === 'string'
      ? item.brand
      : (entry.savedBrand ?? '');
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes(' · ')) return '';
  if (GENERIC_NON_BRANDS.has(trimmed.toLowerCase())) return '';
  return trimmed;
}

export function formatQuoteLine(
  index: number,
  item: Pick<CatalogItem, 'name' | 'isOutOfStock' | 'stockStatus'> & { brand?: string },
  entry: QuoteEntry,
): string {
  const unitText = formatCompactUnit(entry.unit, entry.qty);
  const lineItemName = formatQuoteItemDisplayName(item.name, entry);
  const effectiveBrand = resolveQuoteEntryBrand(entry, item);
  const brandSuffix =
    effectiveBrand && !containsWholeBrandToken(lineItemName, effectiveBrand)
      ? ` (${effectiveBrand})`
      : '';
  const sizeThicknessText = formatQuoteSizeThicknessLabel(entry);
  const sizeThicknessSuffix = sizeThicknessText ? ` (${sizeThicknessText})` : '';
  const noteText = formatQuoteEntryNote(entry, { omitVariant: true });
  const noteSuffix = noteText ? ` (note: ${noteText})` : '';
  const unlistedTag = entry.unlisted ? " [No longer listed, we'll confirm on WhatsApp]" : '';
  const restockTag =
    !entry.unlisted &&
    (entry.restockInquiry || item.isOutOfStock || item.stockStatus === 'Out of Stock')
      ? ' [STOCK REQUEST - CURRENTLY OUT OF STOCK]'
      : '';
  return `${index + 1}. ${lineItemName}${brandSuffix}${sizeThicknessSuffix}, ${entry.qty} ${unitText}${noteSuffix}${unlistedTag}${restockTag}`;
}

export interface UpsertQuoteOptions {
  material?: string;
  colour?: string;
  finish?: string;
  selectedSize?: string;
  selectedThickness?: string;
  slNo?: string;
  imageUrl?: string;
  unitPrice?: number | null;
  savedName?: string;
  savedBrand?: string;
  unlisted?: boolean;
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
  const cleanFinish = normalizeVariantText(variantMeta?.finish);
  const cleanSelectedSize = normalizeVariantText(variantMeta?.selectedSize);
  const cleanSelectedThickness = normalizeVariantText(variantMeta?.selectedThickness);
  const cleanSlNo = normalizeVariantText(variantMeta?.slNo);
  const cleanImageUrl = normalizeProductImageUrl(variantMeta?.imageUrl);
  const cleanSavedName = (variantMeta?.savedName ?? '').trim();
  const cleanSavedBrand = (variantMeta?.savedBrand ?? '').trim();
  const isUnlisted = Boolean(variantMeta?.unlisted);

  const existingIndex = current.findIndex((entry) => {
    const sameProductVariant =
      entry.itemId === itemId &&
      Boolean(entry.unlisted) === isUnlisted &&
      (!isUnlisted || (entry.savedName ?? '').trim().toLowerCase() === cleanSavedName.toLowerCase()) &&
      normalizeVariantText(entry.material).toLowerCase() === cleanMaterial.toLowerCase() &&
      normalizeVariantText(entry.colour).toLowerCase() === cleanColour.toLowerCase() &&
      normalizeVariantText(entry.finish).toLowerCase() === cleanFinish.toLowerCase() &&
      normalizeVariantText(entry.selectedSize).toLowerCase() === cleanSelectedSize.toLowerCase() &&
      normalizeVariantText(entry.selectedThickness).toLowerCase() ===
        cleanSelectedThickness.toLowerCase();
    if (!sameProductVariant) return false;
    if (entry.unit !== unit) return false;
    if (!cleanSpec) return true;
    return normalizeSizeSpec(entry.sizeSpec) === cleanSpec;
  });

  if (existingIndex >= 0) {
    return current.map((entry, idx) =>
      idx === existingIndex
        ? {
            ...entry,
            qty: entry.qty + safeQty,
            ...(cleanSlNo ? { slNo: cleanSlNo } : {}),
            ...(cleanImageUrl ? { imageUrl: cleanImageUrl } : {}),
            ...(restockInquiry ? { restockInquiry: true } : {}),
            ...(cleanSavedName ? { savedName: cleanSavedName } : {}),
            ...(cleanSavedBrand ? { savedBrand: cleanSavedBrand } : {}),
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
      ...(cleanSelectedSize ? { selectedSize: cleanSelectedSize } : {}),
      ...(cleanSelectedThickness ? { selectedThickness: cleanSelectedThickness } : {}),
      ...(cleanMaterial ? { material: cleanMaterial } : {}),
      ...(cleanColour ? { colour: cleanColour } : {}),
      ...(cleanFinish ? { finish: cleanFinish } : {}),
      ...(cleanSlNo ? { slNo: cleanSlNo } : {}),
      ...(cleanImageUrl ? { imageUrl: cleanImageUrl } : {}),
      ...(restockInquiry ? { restockInquiry: true } : {}),
      ...(cleanSavedName ? { savedName: cleanSavedName } : {}),
      ...(cleanSavedBrand ? { savedBrand: cleanSavedBrand } : {}),
      ...(isUnlisted ? { unlisted: true } : {}),
    },
  ];
}

export interface QuoteEntryCardTarget {
  itemId: string;
  slNo?: string;
  material?: string;
  colour?: string;
  unit: UnitOption;
}

/**
 * Finds the matching line item in the Quote List for a catalogue card's active
 * `(productId or slNo) + normalized variant (material/colour) + unit`.
 * Prefers entries without a custom sizeSpec first so card steppers stay cleanly synced.
 */
export function findMatchingQuoteEntryIndex(
  entries: QuoteEntry[],
  target: QuoteEntryCardTarget,
): number {
  const targetMat = normalizeVariantText(target.material).toLowerCase();
  const targetColour = normalizeVariantText(target.colour).toLowerCase();
  const targetSl = normalizeVariantText(target.slNo).toLowerCase();

  const matchesVariantAndUnit = (entry: QuoteEntry): boolean =>
    !entry.unlisted &&
    !normalizeVariantText(entry.finish) &&
    !normalizeVariantText(entry.selectedSize) &&
    !normalizeVariantText(entry.selectedThickness) &&
    entry.unit === target.unit &&
    normalizeVariantText(entry.material).toLowerCase() === targetMat &&
    normalizeVariantText(entry.colour).toLowerCase() === targetColour;

  const matchesProduct = (entry: QuoteEntry): boolean =>
    entry.itemId === target.itemId ||
    (Boolean(targetSl) && normalizeVariantText(entry.slNo).toLowerCase() === targetSl);

  const exactNoSpec = entries.findIndex(
    (entry) =>
      matchesProduct(entry) && matchesVariantAndUnit(entry) && !normalizeSizeSpec(entry.sizeSpec),
  );
  if (exactNoSpec >= 0) return exactNoSpec;

  return entries.findIndex((entry) => matchesProduct(entry) && matchesVariantAndUnit(entry));
}

/**
 * Increments or decrements a quote entry's quantity by `delta`.
 * When the resulting quantity drops to 0 or below, removes that line item cleanly.
 */
export function adjustQuoteEntryQtyOrRemove(
  entries: QuoteEntry[],
  index: number,
  delta: number,
): QuoteEntry[] {
  if (index < 0 || index >= entries.length) return entries;
  const nextQty = entries[index].qty + delta;
  if (nextQty <= 0) {
    return entries.filter((_, idx) => idx !== index);
  }
  return entries.map((entry, idx) => (idx === index ? { ...entry, qty: nextQty } : entry));
}

function normalizeVariantSignature(material?: string, colour?: string): string {
  return `${normalizeVariantText(material).toLowerCase()}::${normalizeVariantText(colour).toLowerCase()}`;
}

export function findGroupForQuoteEntry(
  entry: QuoteEntry,
  groups: GroupedCatalogProduct[],
): GroupedCatalogProduct | undefined {
  if (entry.unlisted) return undefined;

  const byItemId = groups.find((group) =>
    group.variants.some((variant) => variant.itemId === entry.itemId),
  );
  if (byItemId) return byItemId;

  const slNo = normalizeVariantText(entry.slNo).toLowerCase();
  if (slNo) {
    const bySlNo = groups.find((group) =>
      group.variants.some((variant) => variant.slNo.trim().toLowerCase() === slNo),
    );
    if (bySlNo) return bySlNo;
  }

  const savedName = normalizeVariantText(entry.savedName).toLowerCase();
  if (savedName) {
    return groups.find((group) => group.name.trim().toLowerCase() === savedName);
  }

  return undefined;
}

export function findMatchingVariantInGroup(
  entry: QuoteEntry,
  group: GroupedCatalogProduct,
): ProductVariant | undefined {
  const entrySig = normalizeVariantSignature(entry.material, entry.colour);
  const byExactSig = group.variants.find(
    (v) => normalizeVariantSignature(v.material, v.colour) === entrySig,
  );
  if (byExactSig) return byExactSig;

  if (!entry.material && !entry.colour) {
    if (group.hasMultipleColours || group.hasMultipleMaterials) {
      return undefined;
    }
    return group.variants.find((v) => v.itemId === entry.itemId);
  }

  return undefined;
}

/**
 * Resolves the best thumbnail image URL for a Quote List line item:
 * 1. Exact matched variant photo (matching selected Colour / Material / Spec).
 * 2. Variant colour photo via VARIANT_IMAGE_MAP when entry.colour is set.
 * 3. Group overview/default image (for multi-variant items in overview mode).
 * 4. Parent product / live catalogue item image URL or persisted entry.imageUrl.
 */
export function resolveQuoteEntryThumbnailUrl(
  entry: QuoteEntry,
  options?: {
    catalogItem?: CatalogItem;
    group?: GroupedCatalogProduct;
    matchedVariant?: ProductVariant;
  },
): string | undefined {
  const matchedVariantImage = normalizeProductImageUrl(
    options?.matchedVariant?.image ?? options?.matchedVariant?.imageUrl,
  );
  if (matchedVariantImage) return matchedVariantImage;

  const catalogItem = options?.catalogItem;
  const group = options?.group;

  if (entry.colour?.trim()) {
    const colourResolved = resolveVariantColourImage(
      {
        itemCode: catalogItem?.itemCode ?? entry.slNo,
        slNo: entry.slNo,
        name: catalogItem?.name ?? group?.name ?? entry.savedName,
        parentProduct: catalogItem?.parentProduct ?? group?.name,
        image: catalogItem?.image ?? group?.image,
        imageUrl: catalogItem?.imageUrl ?? group?.imageUrl,
      },
      entry.colour,
      { isExpandedFromSingleRow: true },
    );
    if (colourResolved) return colourResolved;
  }

  if (group && group.variants.length > 1 && !entry.colour && !entry.material) {
    const overview = normalizeProductImageUrl(
      group.overviewImage ?? group.imageUrl ?? group.image,
    );
    if (overview) return overview;
  }

  return (
    normalizeProductImageUrl(group?.imageUrl ?? group?.image) ??
    (catalogItem ? getProductImageUrl(catalogItem) : undefined) ??
    normalizeProductImageUrl(entry.imageUrl)
  );
}

/**
 * Returns true only when a Quote List line item's underlying catalogue product or grouped
 * Parent Product has more than 1 selectable option across Colour, Material / Spec, or Size.
 * Safely defaults to false for standalone single-variant products or unlisted items.
 */
export function hasQuoteEntryMultipleVariants(options: {
  isUnlisted?: boolean;
  group?: GroupedCatalogProduct;
  catalogItem?: CatalogItem;
  sizePresets?: readonly string[];
}): boolean {
  if (options.isUnlisted) return false;
  if (options.group) {
    if (
      options.group.variants.length > 1 ||
      options.group.hasMultipleColours ||
      options.group.hasMultipleMaterials ||
      (options.group.availableSizes?.length ?? 0) > 1 ||
      (options.group.availableThicknesses?.length ?? 0) > 1
    ) {
      return true;
    }
  }
  const item = options.catalogItem;
  if (item) {
    if ((item.colourOptions?.length ?? 0) > 1) return true;
    if ((item.materialOptions?.length ?? 0) > 1) return true;
    if ((item.sizeSpecOptions?.length ?? 0) > 1) return true;
    if ((item.availableSizes?.length ?? 0) > 1) return true;
    if ((item.availableThicknesses?.length ?? 0) > 1) return true;
  }
  if ((options.sizePresets?.length ?? 0) > 1) {
    return true;
  }
  return false;
}

export function applyVariantToQuoteEntry(
  entries: QuoteEntry[],
  index: number,
  group: GroupedCatalogProduct,
  variant: ProductVariant,
): QuoteEntry[] {
  if (index < 0 || index >= entries.length) return entries;
  return entries.map((entry, idx) => {
    if (idx !== index) return entry;
    const resolvedImage = normalizeProductImageUrl(
      variant.image ?? variant.imageUrl ?? group.imageUrl ?? group.image,
    );
    const variantBrand = variant.brand.trim();
    const next: QuoteEntry = {
      ...entry,
      itemId: variant.itemId,
      slNo: variant.slNo,
      savedName: group.name,
      savedBrand: variantBrand || undefined,
      imageUrl: resolvedImage || undefined,
      restockInquiry: variant.isOutOfStock ? true : undefined,
      material: variant.material || undefined,
      colour: variant.colour || undefined,
      finish: undefined,
    };
    if (!next.savedBrand) delete next.savedBrand;
    if (!next.material) delete next.material;
    if (!next.colour) delete next.colour;
    if (!next.finish) delete next.finish;
    if (!next.imageUrl) delete next.imageUrl;
    if (!next.restockInquiry) delete next.restockInquiry;
    return next;
  });
}

export function buildDuplicateVariantQuoteEntry(
  entries: QuoteEntry[],
  index: number,
  groups: GroupedCatalogProduct[],
): { entries: QuoteEntry[]; insertedIndex: number; hasVariantSelect: boolean } {
  const source = entries[index];
  if (!source) {
    return { entries, insertedIndex: -1, hasVariantSelect: false };
  }

  const group = findGroupForQuoteEntry(source, groups);
  const insertedIndex = index + 1;

  if (group && group.variants.length > 1) {
    const groupItemIds = new Set(group.variants.map((v) => v.itemId));
    const groupNameLower = group.name.trim().toLowerCase();
    const usedVariantSigs = new Set<string>();

    for (const existing of entries) {
      if (existing.unlisted) continue;
      const belongsToGroup =
        groupItemIds.has(existing.itemId) ||
        (existing.savedName && existing.savedName.trim().toLowerCase() === groupNameLower);
      if (!belongsToGroup) continue;
      usedVariantSigs.add(normalizeVariantSignature(existing.material, existing.colour));
    }

    const nextUnselectedVariant = group.variants.find(
      (variant) => !usedVariantSigs.has(normalizeVariantSignature(variant.material, variant.colour)),
    );

    if (nextUnselectedVariant) {
      const variantImage = normalizeProductImageUrl(
        nextUnselectedVariant.image ??
          nextUnselectedVariant.imageUrl ??
          group.imageUrl ??
          group.image,
      );
      const nextEntry: QuoteEntry = {
        itemId: nextUnselectedVariant.itemId,
        qty: 1,
        unit: nextUnselectedVariant.defaultUnit,
        ...(nextUnselectedVariant.material ? { material: nextUnselectedVariant.material } : {}),
        ...(nextUnselectedVariant.colour ? { colour: nextUnselectedVariant.colour } : {}),
        ...(source.selectedSize ? { selectedSize: source.selectedSize } : {}),
        ...(source.selectedThickness ? { selectedThickness: source.selectedThickness } : {}),
        ...(nextUnselectedVariant.slNo ? { slNo: nextUnselectedVariant.slNo } : {}),
        ...(variantImage ? { imageUrl: variantImage } : {}),
        ...(nextUnselectedVariant.isOutOfStock ? { restockInquiry: true } : {}),
        savedName: group.name,
        ...(nextUnselectedVariant.brand.trim()
          ? { savedBrand: nextUnselectedVariant.brand.trim() }
          : {}),
      };
      const nextEntries = [
        ...entries.slice(0, insertedIndex),
        nextEntry,
        ...entries.slice(insertedIndex),
      ];
      return { entries: nextEntries, insertedIndex, hasVariantSelect: true };
    }
  }

  const duplicatedEntry: QuoteEntry = {
    itemId: source.itemId,
    qty: 1,
    unit: source.unit,
    ...(source.material ? { material: source.material } : {}),
    ...(source.colour ? { colour: source.colour } : {}),
    ...(source.finish ? { finish: source.finish } : {}),
    ...(source.selectedSize ? { selectedSize: source.selectedSize } : {}),
    ...(source.selectedThickness ? { selectedThickness: source.selectedThickness } : {}),
    ...(source.slNo ? { slNo: source.slNo } : {}),
    ...(source.imageUrl ? { imageUrl: source.imageUrl } : {}),
    ...(source.restockInquiry ? { restockInquiry: true } : {}),
    ...(source.savedName ? { savedName: source.savedName } : {}),
    ...(source.savedBrand ? { savedBrand: source.savedBrand } : {}),
    ...(source.unlisted ? { unlisted: true } : {}),
  };

  const nextEntries = [
    ...entries.slice(0, insertedIndex),
    duplicatedEntry,
    ...entries.slice(insertedIndex),
  ];

  return {
    entries: nextEntries,
    insertedIndex,
    hasVariantSelect: Boolean(group && group.variants.length > 1),
  };
}

export function generateInquiryRef(date: Date = new Date()): string {
  const year = date.getFullYear();
  const code = String(Math.floor(1000 + Math.random() * 9000));
  return `JHS-${year}-${code}`;
}

export function formatInquiryDate(date: Date = new Date()): string {
  return formatDhakaDate(date, 'en');
}

export function buildWhatsAppQuoteMessage(params: {
  entries: QuoteEntry[];
  referenceNumber: string;
  dateLabel?: string;
  customerMode?: CustomerMode;
  customerName?: string;
  customerPhone?: string;
  projectRef?: string;
  notes?: string;
  catalogById?: Record<string, CatalogItem>;
}): string {
  const {
    entries,
    referenceNumber,
    dateLabel,
    customerName,
    customerPhone,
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
  if (customerPhone?.trim()) {
    lines.push(`Phone: ${customerPhone.trim()}`);
  }
  if (projectRef?.trim()) {
    lines.push(`Project / Site Ref: ${projectRef.trim()}`);
  }
  if (notes?.trim()) {
    lines.push(`Notes: ${notes.trim()}`);
  }

  lines.push('');

  entries.forEach((entry, index) => {
    const liveItem = entry.unlisted ? undefined : catalogById[entry.itemId];
    const resolvedItem = liveItem
      ? liveItem
      : entry.savedName
        ? {
            name: entry.savedName,
            ...(entry.savedBrand ? { brand: entry.savedBrand } : {}),
            isOutOfStock: false,
            stockStatus: 'Call to Confirm' as const,
          }
        : CATALOG_BY_ID[entry.itemId];
    if (!resolvedItem) return;
    lines.push(
      formatQuoteLine(index, resolvedItem, {
        ...entry,
        ...(entry.unlisted || (!liveItem && Boolean(entry.savedName)) ? { unlisted: true } : {}),
      }),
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

export function buildSendPhotoWhatsAppMessage(
  language: 'en' | 'bn',
  searchQuery?: string,
): string {
  const term = normalizeSearchQuery(searchQuery ?? '');
  if (language === 'bn') {
    if (term) {
      return `হ্যালো জনতা হার্ডওয়্যার, একটি পার্টস চিনতে আমার সাহায্য দরকার (খুঁজেছি: "${term}")। আমি এখন ছবি পাঠাচ্ছি। (ঐচ্ছিক: কিসের জন্য দরকার: ...)`;
    }
    return 'হ্যালো জনতা হার্ডওয়্যার, একটি পার্টস চিনতে আমার সাহায্য দরকার। আমি এখন ছবি পাঠাচ্ছি। (ঐচ্ছিক: কিসের জন্য দরকার: ...)';
  }
  if (term) {
    return `Hello Janata Hardware, I need help identifying a part (searched: "${term}"). I'm sending a photo now. (Optional: what it's for: ...)`;
  }
  return "Hello Janata Hardware, I need help identifying a part. I'm sending a photo now. (Optional: what it's for: ...)";
}

export function buildSendPhotoWhatsAppUrl(
  language: 'en' | 'bn',
  searchQuery?: string,
): string {
  return buildShopWhatsAppUrl(
    buildSendPhotoWhatsAppMessage(language, searchQuery),
    SHOP_INFO.whatsappNumber,
  );
}

export function formatQuoteRequestText(params: {
  entries: QuoteEntry[];
  customerMode?: CustomerMode;
  referenceNumber?: string;
  customerName?: string;
  customerPhone?: string;
  projectRef?: string;
  notes?: string;
  catalogById?: Record<string, CatalogItem>;
}): string {
  const {
    entries,
    referenceNumber,
    customerName,
    customerPhone,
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
  if (customerPhone?.trim()) {
    lines.push(`Phone: ${customerPhone.trim()}`);
  }
  if (projectRef?.trim()) {
    lines.push(`Project / Site Ref: ${projectRef.trim()}`);
  }
  if (notes?.trim()) {
    lines.push(`Notes: ${notes.trim()}`);
  }

  lines.push('----------------------------------------');

  entries.forEach((entry, index) => {
    const liveItem = entry.unlisted ? undefined : catalogById[entry.itemId];
    const resolvedItem = liveItem
      ? liveItem
      : entry.savedName
        ? {
            name: entry.savedName,
            ...(entry.savedBrand ? { brand: entry.savedBrand } : {}),
            isOutOfStock: false,
            stockStatus: 'Call to Confirm' as const,
          }
        : CATALOG_BY_ID[entry.itemId];
    if (!resolvedItem) return;
    lines.push(
      formatQuoteLine(index, resolvedItem, {
        ...entry,
        ...(entry.unlisted || (!liveItem && Boolean(entry.savedName)) ? { unlisted: true } : {}),
      }),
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
  customerPhone?: string;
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
