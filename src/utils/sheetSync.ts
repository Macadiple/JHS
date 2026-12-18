import { GOOGLE_SHEET_CSV_URL } from '../config/store';
import {
  CATALOG_ITEMS,
  STANDARD_UNITS,
  type CatalogItem,
  type CategoryName,
  type ProductBadge,
  type StockStatus,
  type UnitOption,
} from '../data/catalog';
import {
  VARIANT_IMAGE_MAP,
  isValidProductImageUrl,
  normalizeProductImageUrl,
  normalizeSlKey,
  resolveGroupOverviewImage,
  resolveVariantColourImage,
} from '../data/productImages';

export {
  VARIANT_IMAGE_MAP,
  isValidProductImageUrl,
  resolveGroupOverviewImage,
  resolveVariantColourImage,
};

export type CatalogSyncStatus = 'syncing' | 'live' | 'offline';

export interface LiveCatalogResult {
  items: CatalogItem[];
  source: 'live' | 'offline';
  syncedAt?: Date;
}

/**
 * RFC-4180 compliant CSV parser that safely handles quoted fields containing
 * commas, escaped double quotes ("" -> "), inch (") and foot (') marks,
 * UTF-8 BOM, and CRLF / LF line endings.
 */
export function parseCsvRows(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"' && field.length === 0) {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

export function mapSheetCategory(rawCategory: string): CategoryName {
  const lower = rawCategory.trim().toLowerCase();

  if (lower.includes('lock') || lower.includes('latch') || lower.includes('security')) {
    return 'Locks, Latches & Security Hardware';
  }
  if (
    lower.includes('door') ||
    lower.includes('window') ||
    lower.includes('furniture') ||
    lower.includes('fitting') ||
    lower.includes('hinge')
  ) {
    return 'Door, Window & Furniture Fittings';
  }
  if (
    lower.includes('adhesive') ||
    lower.includes('sealant') ||
    lower.includes('waterproof') ||
    lower.includes('finish') ||
    lower.includes('glue')
  ) {
    return 'Adhesives, Sealants, Waterproofing & Finishes';
  }
  if (
    lower.includes('cutting') ||
    lower.includes('grinding') ||
    lower.includes('abrasive') ||
    lower.includes('disc')
  ) {
    return 'Cutting, Grinding & Abrasives';
  }
  if (lower.includes('nail') || lower.includes('screw') || lower.includes('wire')) {
    return 'Nails, Screws & Wire';
  }
  if (
    lower.includes('tool') ||
    lower.includes('welding') ||
    lower.includes('ladder') ||
    lower.includes('plumbing') ||
    lower.includes('misc')
  ) {
    return 'Hand Tools, Welding, Ladders & Plumbing/Misc';
  }

  return 'Hand Tools, Welding, Ladders & Plumbing/Misc';
}

const UNIT_ALIAS_MAP: Record<string, UnitOption> = {
  piece: 'Piece',
  pieces: 'Piece',
  pc: 'Piece',
  pcs: 'Piece',
  box: 'Box',
  boxes: 'Box',
  kg: 'Kg',
  kgs: 'Kg',
  kilogram: 'Kg',
  pack: 'Pack',
  packs: 'Pack',
  pkt: 'Pack',
  tin: 'Tin',
  tins: 'Tin',
  roll: 'Roll',
  rolls: 'Roll',
  pair: 'Pair',
  pairs: 'Pair',
  tube: 'Tube',
  tubes: 'Tube',
  can: 'Can',
  cans: 'Can',
  bottle: 'Bottle',
  bottles: 'Bottle',
  sheet: 'Sheet',
  sheets: 'Sheet',
  set: 'Set',
  sets: 'Set',
  jar: 'Jar',
  jars: 'Jar',
  carton: 'Carton',
  cartons: 'Carton',
  ctn: 'Carton',
};

export function mapSheetUnit(rawUnit: string): UnitOption {
  const cleaned = rawUnit.trim();
  if (!cleaned) return 'Piece';

  const exact = STANDARD_UNITS.find((u) => u.toLowerCase() === cleaned.toLowerCase());
  if (exact) return exact;

  const alias = UNIT_ALIAS_MAP[cleaned.toLowerCase()];
  if (alias) return alias;

  return 'Piece';
}

function dedupeUnits(units: UnitOption[]): UnitOption[] {
  const seen = new Set<UnitOption>();
  const result: UnitOption[] = [];
  for (const unit of units) {
    if (!seen.has(unit)) {
      seen.add(unit);
      result.push(unit);
    }
  }
  return result;
}

/**
 * Returns the sensible allowed units for a product based on its Google Sheet
 * defaultUnit, category, and product name so items can never be switched to
 * nonsensical units (e.g. Door Lock -> Kg or Sheet).
 */
export function getAllowedUnitsForProduct(
  item: Pick<CatalogItem, 'name' | 'category' | 'defaultUnit'>,
): UnitOption[] {
  const sheetUnit: UnitOption = item.defaultUnit || 'Piece';
  const name = item.name.trim();

  switch (item.category) {
    case 'Locks, Latches & Security Hardware': {
      if (/\bset\b/i.test(name)) {
        return dedupeUnits(sheetUnit === 'Set' ? ['Set', 'Piece'] : ['Piece', 'Set']);
      }
      return ['Piece'];
    }

    case 'Door, Window & Furniture Fittings': {
      return [sheetUnit];
    }

    case 'Cutting, Grinding & Abrasives': {
      if (/\bdiscs?\b/i.test(name)) {
        return dedupeUnits([sheetUnit, 'Box']);
      }
      return [sheetUnit];
    }

    case 'Nails, Screws & Wire': {
      if (/\bscrews?\b/i.test(name)) {
        return dedupeUnits(sheetUnit === 'Piece' ? ['Piece', 'Box'] : ['Box', 'Piece']);
      }
      return dedupeUnits(sheetUnit === 'Piece' ? ['Piece', 'Kg'] : ['Kg', 'Piece']);
    }

    case 'Adhesives, Sealants, Waterproofing & Finishes': {
      return dedupeUnits([sheetUnit, 'Box', 'Carton']);
    }

    case 'Hand Tools, Welding, Ladders & Plumbing/Misc': {
      return ['Piece'];
    }

    default:
      return [sheetUnit];
  }
}

export function mapSheetStockStatus(
  rawStatus: string,
  currentStockRaw?: string,
  reorderLevelRaw?: string,
): StockStatus {
  const trimmedStock = (currentStockRaw ?? '').trim();
  const stockNum = trimmedStock !== '' ? Number(trimmedStock) : NaN;

  // Treat item as Out of Stock if Current Stock / Stock Qty is 0 (or <= 0)
  if (Number.isFinite(stockNum) && stockNum <= 0) {
    return 'Out of Stock';
  }

  const lower = rawStatus.trim().toLowerCase();

  if (
    lower === 'out of stock' ||
    lower === 'out-of-stock' ||
    lower === 'outofstock' ||
    lower === 'out' ||
    lower === 'sold out' ||
    lower === 'unavailable' ||
    lower === 'restock' ||
    lower === '0'
  ) {
    return 'Out of Stock';
  }

  if (
    lower === 'in stock' ||
    lower === 'instock' ||
    lower === 'available' ||
    lower === 'stocked' ||
    lower === 'ready' ||
    lower === 'yes'
  ) {
    return 'In Stock';
  }

  if (
    lower === 'low stock' ||
    lower === 'lowstock' ||
    lower === 'low' ||
    lower === 'limited' ||
    lower === 'few left' ||
    lower === 'reorder'
  ) {
    return 'Low Stock';
  }

  if (
    lower === 'call to confirm' ||
    lower === 'call' ||
    lower === 'confirm' ||
    lower === 'pending' ||
    lower === 'pending count' ||
    lower === 'ask' ||
    lower === 'check' ||
    lower === 'tbd'
  ) {
    return 'Call to Confirm';
  }

  // If Status cell is blank, derive availability from positive numeric Current Stock
  if (Number.isFinite(stockNum)) {
    const reorderNum = reorderLevelRaw?.trim() ? Number(reorderLevelRaw.trim()) : NaN;
    if (Number.isFinite(reorderNum) && reorderNum > 0 && stockNum <= reorderNum) {
      return 'Low Stock';
    }
    return 'In Stock';
  }

  return 'Call to Confirm';
}

const KNOWN_BRAND_MATCHERS: Array<{ pattern: RegExp; brand: string }> = [
  { pattern: /\balbion\b/i, brand: 'Albion' },
  { pattern: /\byale\b/i, brand: 'Yale' },
  { pattern: /\bfevicol\b|\bfevi\s*bond\b/i, brand: 'Fevicol' },
  { pattern: /\bdr\.?\s*fixit\b/i, brand: 'Dr. Fixit' },
  { pattern: /\bgolden\s+tata\b/i, brand: 'Golden Tata' },
  { pattern: /\btata\b/i, brand: 'Tata' },
  { pattern: /\bgold\s+elephant\b/i, brand: 'Gold Elephant' },
  { pattern: /\bchina\s+star\b/i, brand: 'China Star' },
  { pattern: /\bcrocodile\b/i, brand: 'Crocodile & Konka' },
  { pattern: /\bstar\b/i, brand: 'Star' },
  { pattern: /\bguli\b/i, brand: 'Guli' },
  { pattern: /\btri[-\s]?circle\b/i, brand: 'Tri-Circle' },
  { pattern: /\baraldite\b/i, brand: 'Araldite' },
  { pattern: /\bwd[-\s]?40\b/i, brand: 'WD-40' },
  { pattern: /\bsigma\b/i, brand: 'Sigma' },
  { pattern: /\brasa\b/i, brand: 'Rasa' },
  { pattern: /\buberarch\b/i, brand: 'Uberarch' },
  { pattern: /\bboss\b/i, brand: 'Boss' },
  { pattern: /\bhmbr\s*\/\s*kiko\s*\/\s*mobaj\b/i, brand: 'HMBR / Kiko / Mobaj' },
  { pattern: /\bkiko\b/i, brand: 'Kiko' },
  { pattern: /\bhmbr\b/i, brand: 'HMBR' },
  { pattern: /\bmobaj\b/i, brand: 'Mobaj' },
  { pattern: /\brooftex\b/i, brand: 'Rooftex' },
  { pattern: /\bsprayway\b/i, brand: 'Sprayway' },
  { pattern: /\besab\b/i, brand: 'ESAB' },
  { pattern: /\btiger\b/i, brand: 'Tiger' },
  { pattern: /\bzebra\b/i, brand: 'Zebra' },
  { pattern: /\bsalam\b/i, brand: 'Salam' },
  { pattern: /\bcrystal\b/i, brand: 'Crystal' },
  { pattern: /\bchina\s*&\s*korea\b/i, brand: 'China & Korea' },
  { pattern: /\bgolden\b/i, brand: 'Golden' },
  { pattern: /\bindian\b/i, brand: 'Indian' },
];

const PLACEHOLDER_BRAND_VALUES = new Set([
  'standard',
  'assorted',
  'other',
  'others',
  'stainless steel',
  'brass',
]);

export function normalizeSheetBrand(rawBrand?: string | null): string {
  const trimmed = (rawBrand ?? '').trim();
  if (!trimmed || EMPTY_SPEC_PLACEHOLDER.test(trimmed)) {
    return '';
  }
  return trimmed;
}

export function inferBrandFromName(name: string): string {
  for (const matcher of KNOWN_BRAND_MATCHERS) {
    if (matcher.pattern.test(name)) {
      return matcher.brand;
    }
  }
  return '';
}

export function cleanCustomerNote(rawNote?: string): string | undefined {
  const cleaned = (rawNote ?? '').trim();
  if (!cleaned) return undefined;
  // Filter internal ledger/handwritten audit notes from customer-facing catalog cards
  if (/^(handwritten\b|ledger\s*page\b|warehouse\b|god[ao]wn\b|stock\s*book\b)/i.test(cleaned)) {
    return undefined;
  }
  return cleaned;
}

export function parseSheetBadge(rawBadge?: string): ProductBadge | undefined {
  const cleaned = (rawBadge ?? '').trim().toLowerCase();
  if (cleaned === 'new') return 'new';
  if (cleaned === 'popular') return 'popular';
  return undefined;
}

export function parseRelatedRefs(rawRelated?: string): string[] {
  const cleaned = (rawRelated ?? '').trim();
  if (!cleaned) return [];
  const seen = new Set<string>();
  const refs: string[] = [];
  for (const part of cleaned.split(/[,،]+/)) {
    const token = part.trim().replace(/\s+/g, ' ');
    if (!token) continue;
    const key = token.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      refs.push(token);
    }
  }
  return refs;
}

/**
 * Parses an optional BDT price cell (e.g. "৳ 4,500", "4500", "BDT 3,200.50").
 * Returns null if blank or non-numeric so the store never invents prices.
 */
export function parseBdtPrice(rawPrice?: string): number | null {
  const cleaned = (rawPrice ?? '').trim();
  if (!cleaned) return null;
  if (/^(call|quote|tbd|n\/?a|pending|-+|ask)$/i.test(cleaned)) return null;

  const stripped = cleaned
    .replace(/৳|bdt|tk\.?|taka|\/-|\s|,/gi, '')
    .replace(/\/(pc|piece|box|kg|pack|tin|roll|pair|tube|can|bottle|sheet)s?$/i, '');

  if (!/^\d+(?:\.\d{1,2})?$/.test(stripped)) return null;
  const num = Number(stripped);
  return Number.isFinite(num) && num > 0 ? num : null;
}

const KNOWN_COLOUR_TOKENS = new Set([
  'clear',
  'transparent',
  'white',
  'black',
  'red',
  'blue',
  'green',
  'yellow',
  'grey',
  'gray',
  'silver',
  'gold',
  'golden',
  'brown',
  'orange',
  'pink',
  'purple',
  'cream',
  'ivory',
  'matte black',
  'gloss black',
  'gloss white',
  'chrome',
  'bronze',
  'copper',
]);

function titleCaseColour(token: string): string {
  return token
    .trim()
    .split(/\s+/)
    .map((word) => {
      if (!word) return '';
      if (word.length <= 4 && word === word.toUpperCase() && /^[A-Z0-9]+$/.test(word)) {
        return word;
      }
      return word[0].toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

/**
 * Extracts explicit colour values from a dedicated Colour column, or from
 * Notes / Size-Spec ONLY when explicit colour tokens are listed in the sheet.
 */
export function extractSheetColours(
  rawColourCol?: string,
  rawNotesOrSpec?: string,
  allowNoteColourScan = false,
): { colour?: string; colourOptions?: string[] } {
  const colTrimmed = (rawColourCol ?? '').trim();
  if (colTrimmed) {
    const parts = colTrimmed
      .split(/\s*[/,|]\s*/)
      .map((p) => p.trim())
      .filter(Boolean);
    const unique = Array.from(new Set(parts.map(titleCaseColour)));
    if (unique.length === 1) {
      return { colour: unique[0] };
    }
    if (unique.length > 1) {
      return { colourOptions: unique };
    }
  }

  if (allowNoteColourScan && rawNotesOrSpec?.trim()) {
    const text = rawNotesOrSpec.trim();
    // Look for "Colours: Clear / White / Black" or plain slash/comma lists of known colours
    const prefixed = text.match(/(?:colou?rs?|shades?)\s*[:\-]\s*([^.;\n]+)/i);
    const candidateSegment = prefixed ? prefixed[1] : text;
    const parts = candidateSegment
      .split(/\s*[/,|]\s*/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (parts.length >= 2) {
      const matched = parts.filter((p) => KNOWN_COLOUR_TOKENS.has(p.toLowerCase()));
      if (matched.length === parts.length) {
        const unique = Array.from(new Set(matched.map(titleCaseColour)));
        if (unique.length > 1) {
          return { colourOptions: unique };
        }
      }
    }
  }

  return {};
}

const EMPTY_SPEC_PLACEHOLDER = /^(?:-+|—+|n\/?a|none|null)$/i;

function dedupeOrderedTokens(rawList: string): string[] | undefined {
  const parts = rawList
    .split(/\s*[,،]\s*/)
    .map((p) => p.trim().replace(/\s+/g, ' '))
    .filter((p) => Boolean(p) && !EMPTY_SPEC_PLACEHOLDER.test(p));

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(part);
    }
  }
  return unique.length > 0 ? unique : undefined;
}

export interface ParsedSheetNoteSpecs {
  availableSizes?: string[];
  availableThicknesses?: string[];
  groupOverviewImage?: string;
  cleanedNote?: string;
  hasStructuredTokens: boolean;
}

/**
 * Parses optional pipe-separated structured metadata tokens from a Google Sheet
 * Notes (or Material / Spec) cell, such as:
 *   `Sizes: 3", 4", 5", 6", 8" | Thickness: 3mm, 4mm, 5mm | Group photo: /products/door-hinges-all.jpg`
 * Returns structured `availableSizes`, `availableThicknesses`, `groupOverviewImage`,
 * and the remaining customer-facing `cleanedNote` with metadata tokens stripped.
 * Never invents defaults for products that do not list Sizes or Thickness.
 */
export function parseSheetNoteSpecs(rawNote?: string): ParsedSheetNoteSpecs {
  const trimmed = (rawNote ?? '').trim();
  if (!trimmed) {
    return { hasStructuredTokens: false };
  }

  const segments = trimmed
    .split(/\s*\|\s*/)
    .map((segment) => segment.trim())
    .filter(Boolean);

  let availableSizes: string[] | undefined;
  let availableThicknesses: string[] | undefined;
  let groupOverviewImage: string | undefined;
  let hasStructuredTokens = false;
  const remaining: string[] = [];

  for (const segment of segments) {
    const sizesMatch = segment.match(/^sizes?\s*:\s*(.+)$/i);
    if (sizesMatch) {
      const parsed = dedupeOrderedTokens(sizesMatch[1]);
      if (parsed) {
        availableSizes = availableSizes
          ? Array.from(new Set([...availableSizes, ...parsed]))
          : parsed;
      }
      hasStructuredTokens = true;
      continue;
    }

    const thicknessMatch = segment.match(/^thickness(?:es)?\s*:\s*(.+)$/i);
    if (thicknessMatch) {
      const parsed = dedupeOrderedTokens(thicknessMatch[1]);
      if (parsed) {
        availableThicknesses = availableThicknesses
          ? Array.from(new Set([...availableThicknesses, ...parsed]))
          : parsed;
      }
      hasStructuredTokens = true;
      continue;
    }

    const groupPhotoMatch = segment.match(/^(?:group|overview)\s*(?:photo|image)\s*:\s*(.+)$/i);
    if (groupPhotoMatch) {
      const normalized = normalizeProductImageUrl(groupPhotoMatch[1]);
      if (normalized) {
        groupOverviewImage = normalized;
      }
      hasStructuredTokens = true;
      continue;
    }

    remaining.push(segment);
  }

  const cleanedNote =
    remaining.length > 0 ? cleanCustomerNote(remaining.join(' | ')) : undefined;

  return {
    ...(availableSizes ? { availableSizes } : {}),
    ...(availableThicknesses ? { availableThicknesses } : {}),
    ...(groupOverviewImage ? { groupOverviewImage } : {}),
    ...(cleanedNote ? { cleanedNote } : {}),
    hasStructuredTokens,
  };
}

/**
 * Extracts explicit non-empty Material / Spec values from the sheet.
 * Supports single values (e.g. `Stainless Steel 4" (3mm)`) or comma/pipe-separated
 * lists (e.g. `32mm, 50mm, 63mm`). Strips structured `Sizes:` / `Thickness:` /
 * `Group photo:` metadata if ever pasted into `Material / Spec` and returns them
 * separately so they never clutter card Material / Spec chips.
 */
export function extractSheetMaterialSpecs(rawMaterial?: string): {
  material?: string;
  materialOptions?: string[];
  availableSizes?: string[];
  availableThicknesses?: string[];
  groupOverviewImage?: string;
} {
  const trimmed = (rawMaterial ?? '').trim();
  if (!trimmed || EMPTY_SPEC_PLACEHOLDER.test(trimmed)) {
    return {};
  }

  const noteParsed = parseSheetNoteSpecs(trimmed);
  const materialSource = noteParsed.hasStructuredTokens
    ? (noteParsed.cleanedNote ?? '')
    : trimmed;

  const extraSpecs = {
    ...(noteParsed.availableSizes ? { availableSizes: noteParsed.availableSizes } : {}),
    ...(noteParsed.availableThicknesses
      ? { availableThicknesses: noteParsed.availableThicknesses }
      : {}),
    ...(noteParsed.groupOverviewImage
      ? { groupOverviewImage: noteParsed.groupOverviewImage }
      : {}),
  };

  if (!materialSource || EMPTY_SPEC_PLACEHOLDER.test(materialSource)) {
    return extraSpecs;
  }

  const parts = materialSource
    .split(/\s*[,|]\s*/)
    .map((p) => p.trim())
    .filter((p) => Boolean(p) && !EMPTY_SPEC_PLACEHOLDER.test(p));

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(part);
    }
  }

  if (unique.length === 1) {
    return { material: unique[0], ...extraSpecs };
  }
  if (unique.length > 1) {
    return { materialOptions: unique, ...extraSpecs };
  }
  return extraSpecs;
}

export function extractSheetSizeSpecs(rawSizeSpec?: string): string[] | undefined {
  const trimmed = (rawSizeSpec ?? '').trim();
  if (!trimmed || EMPTY_SPEC_PLACEHOLDER.test(trimmed)) {
    return undefined;
  }

  const parts = trimmed
    .split(/\s*[,|]\s*/)
    .map((p) => p.trim())
    .filter((p) => Boolean(p) && !EMPTY_SPEC_PLACEHOLDER.test(p));

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const key = part.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(part);
    }
  }

  return unique.length > 0 ? unique : undefined;
}

function normalizeHeader(header: string): string {
  return header.trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeNameKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

interface HeaderColumnMap {
  headerRowIndex: number;
  codeIdx: number;
  ledgerPageIdx: number;
  nameIdx: number;
  categoryIdx: number;
  unitIdx: number;
  statusIdx: number;
  brandIdx: number;
  notesIdx: number;
  currentStockIdx: number;
  reorderLevelIdx: number;
  imageUrlIdx: number;
  overviewImageIdx: number;
  parentProductIdx: number;
  materialIdx: number;
  colourIdx: number;
  priceIdx: number;
  sizeSpecIdx: number;
  aliasesIdx: number;
  relatedIdx: number;
  badgeIdx: number;
}

function detectHeaderColumns(rows: string[][]): HeaderColumnMap | null {
  const scanLimit = Math.min(rows.length, 15);

  for (let r = 0; r < scanLimit; r += 1) {
    const normalized = rows[r].map(normalizeHeader);
    const nameIdx = normalized.findIndex(
      (h) =>
        h === 'product name (cleaned)' ||
        h === 'product name' ||
        h.startsWith('product name') ||
        h === 'item name' ||
        h === 'product' ||
        h === 'name',
    );
    const categoryIdx = normalized.findIndex(
      (h) => h === 'category' || h.includes('category'),
    );
    const unitIdx = normalized.findIndex(
      (h) =>
        h === 'unit' ||
        h === 'default unit' ||
        h === 'uom' ||
        (h.includes('unit') && !h.includes('price') && !h.includes('rate')),
    );
    const statusIdx = normalized.findIndex(
      (h) => h === 'status' || h.includes('stock status') || h.includes('availability'),
    );

    if (nameIdx !== -1 && (categoryIdx !== -1 || unitIdx !== -1 || statusIdx !== -1)) {
      const codeIdx = normalized.findIndex(
        (h) =>
          h === 'sl no' ||
          h === 'sl' ||
          h === 'sl #' ||
          h === 'code' ||
          h === 'item code' ||
          h === 'no',
      );
      const ledgerPageIdx = normalized.findIndex(
        (h) =>
          h === 'warehouse ledger page' ||
          h === 'ledger page' ||
          h.includes('ledger page'),
      );
      const brandIdx = normalized.findIndex((h) => h === 'brand' || h.includes('brand'));
      const notesIdx = normalized.findIndex(
        (h) => h === 'notes' || h === 'note' || h.includes('application'),
      );
      const currentStockIdx = normalized.findIndex(
        (h) =>
          h === 'current stock' ||
          h === 'stock qty' ||
          h === 'stock quantity' ||
          h === 'qty in stock' ||
          h === 'stock' ||
          h === 'qty',
      );
      const reorderLevelIdx = normalized.findIndex(
        (h) => h === 'reorder level' || h.includes('reorder'),
      );
      const imageUrlIdx = normalized.findIndex(
        (h) =>
          h === 'image url' ||
          h === 'image_url' ||
          h === 'imageurl' ||
          h === 'image' ||
          h === 'photo url' ||
          h === 'photo' ||
          h === 'picture' ||
          h === 'img url',
      );
      const overviewImageIdx = normalized.findIndex(
        (h) =>
          h === 'overview image' ||
          h === 'overview image url' ||
          h === 'overview_image' ||
          h === 'group image' ||
          h === 'group image url' ||
          h === 'group_image' ||
          h === 'default image' ||
          h === 'default image url' ||
          h === 'parent image' ||
          h === 'parent image url',
      );
      const parentProductIdx = normalized.findIndex(
        (h) =>
          h === 'parent product' ||
          h === 'parent_product' ||
          h === 'parent' ||
          h === 'product group' ||
          h === 'base product',
      );
      const materialIdx = normalized.findIndex(
        (h) =>
          h === 'material / spec' ||
          h === 'material/spec' ||
          h === 'material spec' ||
          h === 'material' ||
          h === 'material / type' ||
          h === 'material/type' ||
          h === 'material / variety' ||
          h === 'material/variety' ||
          h === 'variety' ||
          h === 'variant' ||
          h === 'type / spec',
      );
      const colourIdx = normalized.findIndex(
        (h) =>
          h === 'colour' ||
          h === 'color' ||
          h === 'colours' ||
          h === 'colors' ||
          h === 'colour / finish' ||
          h === 'color / finish' ||
          h === 'finish' ||
          h === 'shade',
      );
      const priceIdx = normalized.findIndex(
        (h) =>
          h === 'unit price (bdt)' ||
          h === 'price (bdt)' ||
          h === 'unit price' ||
          h === 'unit_price' ||
          h === 'price' ||
          h === 'rate' ||
          h === 'unit rate' ||
          h === 'bdt',
      );
      const sizeSpecIdx = normalized.findIndex(
        (h) => h === 'size/spec' || h === 'size / spec' || h === 'spec' || h === 'specification',
      );
      const aliasesIdx = normalized.findIndex(
        (h) =>
          h === 'aliases' ||
          h === 'alias' ||
          h === 'search aliases' ||
          h === 'keywords' ||
          h === 'tags',
      );
      const relatedIdx = normalized.findIndex(
        (h) =>
          h === 'related' ||
          h === 'related products' ||
          h === 'related items' ||
          h === 'often bought with',
      );
      const badgeIdx = normalized.findIndex(
        (h) => h === 'badge' || h === 'badges' || h === 'product badge',
      );

      return {
        headerRowIndex: r,
        codeIdx,
        ledgerPageIdx,
        nameIdx,
        categoryIdx,
        unitIdx,
        statusIdx,
        brandIdx,
        notesIdx,
        currentStockIdx,
        reorderLevelIdx,
        imageUrlIdx,
        overviewImageIdx,
        parentProductIdx,
        materialIdx,
        colourIdx,
        priceIdx,
        sizeSpecIdx,
        aliasesIdx,
        relatedIdx,
        badgeIdx,
      };
    }
  }

  return null;
}

/**
 * Parses a published Google Sheet CSV feed into clean CatalogItem records with
 * dynamic alphanumeric IDs (`item-01`, `item-02`, ...), mapped categories,
 * normalized units, and stock statuses.
 */
export function parseGoogleSheetCsv(
  csvText: string,
  fallbackCatalog: CatalogItem[] = CATALOG_ITEMS,
): CatalogItem[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const cols = detectHeaderColumns(rows);
  if (!cols) return [];

  const fallbackByName = new Map<string, CatalogItem>();
  for (const item of fallbackCatalog) {
    fallbackByName.set(normalizeNameKey(item.name), item);
  }

  const parsedItems: CatalogItem[] = [];

  for (let r = cols.headerRowIndex + 1; r < rows.length; r += 1) {
    const row = rows[r];
    const rawName = (row[cols.nameIdx] ?? '').trim();
    if (!rawName) continue;

    // Skip accidental summary/footer rows
    if (/^(total|summary|grand total)\b/i.test(rawName)) continue;

    const rawCode = cols.codeIdx >= 0 ? (row[cols.codeIdx] ?? '').trim() : '';
    const itemIndex = parsedItems.length + 1;
    const paddedIndex = String(itemIndex).padStart(2, '0');
    // Preserve two-digit SL padding (e.g. "1" -> "01", "57" -> "57")
    const normalizedSl =
      rawCode && /^\d+$/.test(rawCode) && rawCode.length < 2
        ? rawCode.padStart(2, '0')
        : rawCode;
    const itemCode = normalizedSl || paddedIndex;

    const rawLedgerPage =
      cols.ledgerPageIdx >= 0 ? (row[cols.ledgerPageIdx] ?? '').trim() : '';
    const ledgerPage = rawLedgerPage && rawLedgerPage !== '-' ? rawLedgerPage : undefined;

    // Match fallback seed strictly by exact normalized product name — never by SL No,
    // because renumbered Google Sheet rows (e.g. SL 79 Pipe Wrench vs old SL 79 Tower Bolt)
    // must never inherit an unrelated product's brand, keywords, or notes.
    const matchedSeed = fallbackByName.get(normalizeNameKey(rawName));

    const rawCategory = cols.categoryIdx >= 0 ? (row[cols.categoryIdx] ?? '').trim() : '';
    const category = rawCategory
      ? mapSheetCategory(rawCategory)
      : (matchedSeed?.category ?? 'Hand Tools, Welding, Ladders & Plumbing/Misc');

    const rawUnit = cols.unitIdx >= 0 ? (row[cols.unitIdx] ?? '').trim() : '';
    const defaultUnit = rawUnit
      ? mapSheetUnit(rawUnit)
      : (matchedSeed?.defaultUnit ?? 'Piece');

    const rawStatus = cols.statusIdx >= 0 ? (row[cols.statusIdx] ?? '').trim() : '';
    const rawCurrentStock =
      cols.currentStockIdx >= 0 ? (row[cols.currentStockIdx] ?? '').trim() : '';
    const parsedStockNum = rawCurrentStock !== '' ? Number(rawCurrentStock) : NaN;
    const currentStock = Number.isFinite(parsedStockNum) ? parsedStockNum : null;

    const rawReorderLevel =
      cols.reorderLevelIdx >= 0 ? (row[cols.reorderLevelIdx] ?? '').trim() : '';
    const parsedReorderNum = rawReorderLevel !== '' ? Number(rawReorderLevel) : NaN;
    const reorderLevel = Number.isFinite(parsedReorderNum) ? parsedReorderNum : null;

    const stockStatus = mapSheetStockStatus(rawStatus, rawCurrentStock, rawReorderLevel);
    const isOutOfStock = stockStatus === 'Out of Stock';

    const matchedSeedBrand =
      matchedSeed?.brand && !PLACEHOLDER_BRAND_VALUES.has(matchedSeed.brand.trim().toLowerCase())
        ? matchedSeed.brand.trim()
        : '';
    const rawBrandCell = cols.brandIdx >= 0 ? (row[cols.brandIdx] ?? '').trim() : '';
    const brand =
      cols.brandIdx >= 0
        ? rawBrandCell
          ? normalizeSheetBrand(rawBrandCell)
          : inferBrandFromName(rawName)
        : inferBrandFromName(rawName) || matchedSeedBrand;

    const rawNote = cols.notesIdx >= 0 ? row[cols.notesIdx] : undefined;
    const parsedNoteSpecs = parseSheetNoteSpecs(rawNote);
    const note =
      parsedNoteSpecs.cleanedNote ??
      (parsedNoteSpecs.hasStructuredTokens ? undefined : matchedSeed?.note);

    const rawImageUrl = cols.imageUrlIdx >= 0 ? row[cols.imageUrlIdx] : undefined;
    const image = normalizeProductImageUrl(rawImageUrl);

    const rawOverviewImage =
      cols.overviewImageIdx >= 0 ? row[cols.overviewImageIdx] : undefined;
    const explicitOverviewImage = normalizeProductImageUrl(rawOverviewImage);

    const parentProduct =
      cols.parentProductIdx >= 0 ? (row[cols.parentProductIdx] ?? '').trim() || undefined : undefined;
    const rawMaterial = cols.materialIdx >= 0 ? row[cols.materialIdx] : undefined;
    const {
      material,
      materialOptions,
      availableSizes: materialSizes,
      availableThicknesses: materialThicknesses,
      groupOverviewImage: materialOverviewImage,
    } = extractSheetMaterialSpecs(rawMaterial);
    const availableSizes = parsedNoteSpecs.availableSizes ?? materialSizes;
    const availableThicknesses =
      parsedNoteSpecs.availableThicknesses ?? materialThicknesses;
    const overviewImage =
      explicitOverviewImage ??
      parsedNoteSpecs.groupOverviewImage ??
      materialOverviewImage ??
      (image
        ? resolveGroupOverviewImage({
            itemCode,
            name: rawName,
            parentProduct,
          })
        : undefined);
    const rawColour = cols.colourIdx >= 0 ? row[cols.colourIdx] : undefined;
    const rawSizeSpec = cols.sizeSpecIdx >= 0 ? row[cols.sizeSpecIdx] : undefined;
    const sizeSpecOptions = extractSheetSizeSpecs(rawSizeSpec);
    const isColourCapable =
      itemCode === '70' ||
      itemCode === '71' ||
      /\b(colour|color|spray\s*paint|silicone\s*sealant)\b/i.test(rawName);
    const { colour, colourOptions } = extractSheetColours(
      rawColour,
      [rawSizeSpec, note].filter(Boolean).join(' | '),
      isColourCapable,
    );

    const rawPrice = cols.priceIdx >= 0 ? row[cols.priceIdx] : undefined;
    const price = parseBdtPrice(rawPrice);

    const rawAliases = cols.aliasesIdx >= 0 ? (row[cols.aliasesIdx] ?? '') : '';
    const sheetAliases = rawAliases
      .split(/[,،]+/)
      .map((token) => token.trim().replace(/\s+/g, ' '))
      .filter(Boolean);
    const mergedKeywords = Array.from(
      new Set([...(matchedSeed?.keywords ?? []), ...sheetAliases]),
    );

    const rawRelated = cols.relatedIdx >= 0 ? row[cols.relatedIdx] : undefined;
    const related = parseRelatedRefs(rawRelated);

    const rawBadge = cols.badgeIdx >= 0 ? row[cols.badgeIdx] : undefined;
    const badge = parseSheetBadge(rawBadge);

    parsedItems.push({
      id: `item-${paddedIndex}`,
      itemCode,
      name: rawName,
      brand,
      category,
      defaultUnit,
      stockStatus,
      isOutOfStock,
      currentStock,
      reorderLevel,
      price,
      ...(ledgerPage ? { ledgerPage } : {}),
      ...(note ? { note } : {}),
      ...(image ? { image, imageUrl: image } : {}),
      ...(overviewImage ? { overviewImage } : {}),
      ...(mergedKeywords.length > 0 ? { keywords: mergedKeywords } : {}),
      ...(related.length > 0 ? { related } : {}),
      ...(badge ? { badge } : {}),
      ...(parentProduct ? { parentProduct } : {}),
      ...(material ? { material } : {}),
      ...(materialOptions ? { materialOptions } : {}),
      ...(sizeSpecOptions ? { sizeSpecOptions } : {}),
      ...(availableSizes ? { availableSizes } : {}),
      ...(availableThicknesses ? { availableThicknesses } : {}),
      ...(colour ? { colour } : {}),
      ...(colourOptions ? { colourOptions } : {}),
    });
  }

  return parsedItems;
}

function getAutoGroupImageKey(item: CatalogItem): string | null {
  const sl = normalizeSlKey(item.itemCode);
  const lower = item.name.trim().toLowerCase();
  if (sl === '57' || sl === '58' || /^ladder\s*[-–—]\s*(alumini?um|stainless\s*steel)$/i.test(lower)) {
    return 'auto::ladder';
  }
  if (sl === '78' || sl === '79' || sl === '80' || /^tower\s*bolt\s*\((stainless\s*steel|brass|salam)\)$/i.test(lower)) {
    return 'auto::tower-bolt';
  }
  if (
    sl === '51' ||
    sl === '52' ||
    sl === '53' ||
    sl === '54' ||
    /^hinges\s*(?:4"\s*stainless\s*steel\s*\((?:3|4)mm\)|5"\s*stainless\s*steel|\(brass\))$/i.test(lower)
  ) {
    return 'auto::door-window-hinges';
  }
  return null;
}

function resolveItemValidImage(item: CatalogItem): string | undefined {
  return (
    normalizeProductImageUrl(item.image) ??
    normalizeProductImageUrl(item.imageUrl) ??
    normalizeProductImageUrl(item.overviewImage)
  );
}

/**
 * Filters parsed catalogue items for the public storefront so only items with a
 * valid `Image URL` (`/` or `http://` / `https://`) are shown:
 * - Single-row products without a valid `Image URL` are excluded.
 * - Grouped `Parent Product` items (and auto-grouped variants) stay visible if
 *   at least one row in the group has a valid `Image URL`, using that image as
 *   fallback for sibling rows whose own `Image URL` is blank.
 * - If none of the rows in a group have a valid `Image URL`, the entire group
 *   is hidden until at least one photo is added in the Google Sheet.
 */
export function filterStorefrontItemsWithImages(items: CatalogItem[]): CatalogItem[] {
  const groupFallbackImage = new Map<string, string>();

  for (const item of items) {
    const validImage = resolveItemValidImage(item);
    if (!validImage) continue;

    const explicitParent = item.parentProduct?.trim();
    const groupKey = explicitParent
      ? `parent::${explicitParent.toLowerCase()}`
      : getAutoGroupImageKey(item);
    if (groupKey && !groupFallbackImage.has(groupKey)) {
      groupFallbackImage.set(groupKey, validImage);
    }
  }

  const visible: CatalogItem[] = [];
  for (const item of items) {
    const ownValidImage = resolveItemValidImage(item);
    const explicitParent = item.parentProduct?.trim();
    const groupKey = explicitParent
      ? `parent::${explicitParent.toLowerCase()}`
      : getAutoGroupImageKey(item);
    const groupImage = groupKey ? groupFallbackImage.get(groupKey) : undefined;

    if (!ownValidImage && !groupImage) {
      continue;
    }

    const resolvedImage = ownValidImage ?? groupImage!;
    visible.push({
      ...item,
      image: resolvedImage,
      imageUrl: resolvedImage,
      ...(item.overviewImage && isValidProductImageUrl(item.overviewImage)
        ? { overviewImage: normalizeProductImageUrl(item.overviewImage) }
        : {}),
    });
  }

  return visible;
}

export const SHEET_CACHE_TTL_MS = 5 * 60 * 1000;

interface SheetCacheEntry {
  result: LiveCatalogResult;
  cachedAt: number;
}

const liveCatalogCache = new Map<string, SheetCacheEntry>();
const inFlightRevalidations = new Map<string, Promise<LiveCatalogResult>>();

export function clearLiveCatalogCache(): void {
  liveCatalogCache.clear();
  inFlightRevalidations.clear();
}

export function getCachedLiveCatalog(
  url: string = GOOGLE_SHEET_CSV_URL,
  now: number = Date.now(),
): { result: LiveCatalogResult; isStale: boolean } | null {
  const entry = liveCatalogCache.get(url);
  if (!entry) return null;
  return {
    result: entry.result,
    isStale: now - entry.cachedAt >= SHEET_CACHE_TTL_MS,
  };
}

export function buildCacheBustedSheetUrl(
  baseUrl: string = GOOGLE_SHEET_CSV_URL,
  timestamp: number = Date.now(),
): string {
  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}t=${timestamp}`;
}

async function performLiveFetch(options: {
  baseUrl: string;
  fetchFn: typeof fetch;
  timeoutMs: number;
  nowFn: () => number;
  useCache: boolean;
}): Promise<LiveCatalogResult> {
  const { baseUrl, fetchFn, timeoutMs, nowFn, useCache } = options;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer =
    controller && timeoutMs > 0
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const requestUrl = buildCacheBustedSheetUrl(baseUrl, nowFn());
    const response = await fetchFn(requestUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: controller?.signal,
    });

    if (!response.ok) {
      return { items: CATALOG_ITEMS, source: 'offline' };
    }

    const csvText = await response.text();
    const parsed = parseGoogleSheetCsv(csvText, CATALOG_ITEMS);

    if (parsed.length === 0) {
      return { items: CATALOG_ITEMS, source: 'offline' };
    }

    const fetchedAt = nowFn();
    const liveResult: LiveCatalogResult = {
      items: parsed,
      source: 'live',
      syncedAt: new Date(fetchedAt),
    };

    if (useCache) {
      liveCatalogCache.set(baseUrl, { result: liveResult, cachedAt: fetchedAt });
    }

    return liveResult;
  } catch {
    return { items: CATALOG_ITEMS, source: 'offline' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function fetchLiveCatalog(options?: {
  url?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  forceRefresh?: boolean;
  useCache?: boolean;
  nowFn?: () => number;
  onBackgroundUpdate?: (result: LiveCatalogResult) => void;
}): Promise<LiveCatalogResult> {
  const baseUrl = options?.url ?? GOOGLE_SHEET_CSV_URL;
  const fetchFn = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? 8000;
  const nowFn = options?.nowFn ?? Date.now;
  // Default to caching in real browser runtime; allow explicit opt-in/out in tests
  const useCache = options?.useCache ?? !options?.fetchImpl;
  const forceRefresh = Boolean(options?.forceRefresh);

  if (!baseUrl.trim()) {
    return { items: CATALOG_ITEMS, source: 'offline' };
  }

  if (useCache && !forceRefresh) {
    const cached = getCachedLiveCatalog(baseUrl, nowFn());
    if (cached) {
      if (!cached.isStale) {
        return cached.result;
      }

      // Stale-while-revalidate: return stale cache immediately and refresh in background
      if (!inFlightRevalidations.has(baseUrl)) {
        const bgPromise = performLiveFetch({
          baseUrl,
          fetchFn,
          timeoutMs,
          nowFn,
          useCache: true,
        })
          .then((fresh) => {
            if (fresh.source === 'live') {
              options?.onBackgroundUpdate?.(fresh);
            }
            return fresh;
          })
          .finally(() => {
            inFlightRevalidations.delete(baseUrl);
          });
        inFlightRevalidations.set(baseUrl, bgPromise);
      }

      return cached.result;
    }
  }

  return performLiveFetch({
    baseUrl,
    fetchFn,
    timeoutMs,
    nowFn,
    useCache,
  });
}
