import type { CatalogItem } from './catalog';

export function normalizeSlKey(rawCode?: string): string {
  const cleaned = (rawCode ?? '').trim().replace(/^#/, '').toUpperCase();
  if (!cleaned) return '';
  if (/^\d+$/.test(cleaned)) {
    return cleaned.length === 1 ? `0${cleaned}` : cleaned;
  }
  return cleaned;
}

export function normalizeProductNameKey(rawName?: string): string {
  return (rawName ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ');
}

/**
 * Converts common Google Drive share URLs into a direct-embeddable thumbnail URL
 * so shop owners can paste Drive links directly into the Google Sheet Image URL column.
 */
function normalizeGoogleDriveImageUrl(parsed: URL): string | null {
  const host = parsed.hostname.toLowerCase();
  if (host !== 'drive.google.com' && host !== 'docs.google.com') {
    return null;
  }

  const fileMatch = parsed.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  const fileId = fileMatch?.[1] ?? parsed.searchParams.get('id');
  if (!fileId || !/^[a-zA-Z0-9_-]+$/.test(fileId)) {
    return null;
  }

  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w800`;
}

const MISSING_IMAGE_PLACEHOLDER = /^(?:n\/?a|none|null|-+|—+)$/i;

/**
 * Accepts safe root-relative local image paths starting with `/`
 * (such as `/products/araldite.webp` or `/images/item.png`), while rejecting
 * protocol-relative URLs (`//...`), path traversal (`..`), and control characters.
 */
export function normalizeLocalProductImage(rawPath?: string | null): string | undefined {
  const trimmed = (rawPath ?? '').trim();
  if (!trimmed || trimmed.length < 2 || MISSING_IMAGE_PLACEHOLDER.test(trimmed)) return undefined;
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return undefined;
  if (trimmed.includes('..') || trimmed.includes('\\') || /[\r\n\t]/.test(trimmed)) {
    return undefined;
  }
  return trimmed;
}

/**
 * Accepts root-relative paths starting with `/` (e.g. `/products/araldite.webp`)
 * and safe external `http://` / `https://` image URLs from Google Sheets
 * (including automatic conversion of Google Drive share links). Rejects blank values,
 * null/undefined, `"N/A"`, `"none"`, `"-"`, unsafe schemes (`javascript:`, `data:`,
 * `ftp:`, `blob:`), protocol-relative URLs (`//...`), and traversal.
 */
export function normalizeProductImageUrl(rawUrl?: string | null): string | undefined {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed || MISSING_IMAGE_PLACEHOLDER.test(trimmed)) return undefined;

  const localPath = normalizeLocalProductImage(trimmed);
  if (localPath) return localPath;

  if (!/^https?:\/\//i.test(trimmed)) return undefined;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return undefined;
    }
    const driveUrl = normalizeGoogleDriveImageUrl(parsed);
    return driveUrl ?? parsed.href;
  } catch {
    return undefined;
  }
}

export function isValidProductImageUrl(rawUrl?: string | null): boolean {
  return Boolean(normalizeProductImageUrl(rawUrl));
}

export interface VariantImageConfig {
  overviewImage?: string;
  colours: Record<string, string>;
}

/**
 * Explicit Colour-to-Image mapping for single-row multi-colour sheet items
 * (and multi-row items whose variant cells omit a solo photo URL).
 * Keyed by normalized product name (and matched via SL code alias).
 */
export const VARIANT_IMAGE_MAP: Record<string, VariantImageConfig> = {
  'albion door cylinder lock': {
    overviewImage: '/products/albion-cylindrical-lock.jpg',
    colours: {
      'polished chrome': '/products/albion-lock-chrome.jpg',
      chrome: '/products/albion-lock-chrome.jpg',
      'polished brass': '/products/albion-lock-brass.jpg',
      brass: '/products/albion-lock-brass.jpg',
      'satin stainless steel': '/products/albion-lock-stainless.jpg',
      'stainless steel': '/products/albion-lock-stainless.jpg',
      ss: '/products/albion-lock-stainless.jpg',
      'antique copper': '/products/albion-lock-copper.jpg',
      copper: '/products/albion-lock-copper.jpg',
    },
  },
  'guli dead bolt lock': {
    overviewImage: '/products/guli-deadbolt-lock-default.jpg',
    colours: {
      brass: '/products/guli-deadbolt-lock-brass.webp',
      gold: '/products/guli-deadbolt-lock-brass.webp',
      golden: '/products/guli-deadbolt-lock-brass.webp',
      'stainless steel': '/products/guli-deadbolt-lock-ss.webp',
      ss: '/products/guli-deadbolt-lock-ss.webp',
      silver: '/products/guli-deadbolt-lock-ss.webp',
    },
  },
};

const SL_TO_VARIANT_MAP_KEY: Record<string, string> = {
  '01': 'albion door cylinder lock',
  '47': 'guli dead bolt lock',
};

const NAME_ALIAS_TO_VARIANT_MAP_KEY: Record<string, string> = {
  'albion door cylinder lock': 'albion door cylinder lock',
  'albion cylindrical door lock': 'albion door cylinder lock',
  'albion cylinder lock': 'albion door cylinder lock',
  'guli dead bolt lock': 'guli dead bolt lock',
  'guli deadbolt lock': 'guli dead bolt lock',
};

export function getVariantImageConfig(target: {
  itemCode?: string;
  slNo?: string;
  name?: string;
  parentProduct?: string;
}): VariantImageConfig | undefined {
  const parentKey = normalizeProductNameKey(target.parentProduct);
  if (parentKey) {
    const mapped = NAME_ALIAS_TO_VARIANT_MAP_KEY[parentKey] ?? parentKey;
    if (VARIANT_IMAGE_MAP[mapped]) return VARIANT_IMAGE_MAP[mapped];
  }

  const nameKey = normalizeProductNameKey(target.name);
  if (nameKey) {
    const mapped = NAME_ALIAS_TO_VARIANT_MAP_KEY[nameKey] ?? nameKey;
    if (VARIANT_IMAGE_MAP[mapped]) return VARIANT_IMAGE_MAP[mapped];
  }

  const sl = normalizeSlKey(target.itemCode ?? target.slNo);
  if (sl && SL_TO_VARIANT_MAP_KEY[sl]) {
    return VARIANT_IMAGE_MAP[SL_TO_VARIANT_MAP_KEY[sl]];
  }

  return undefined;
}

export function resolveGroupOverviewImage(target: {
  itemCode?: string;
  slNo?: string;
  name?: string;
  parentProduct?: string;
  overviewImage?: string;
}): string | undefined {
  const explicit = normalizeProductImageUrl(target.overviewImage);
  if (explicit) return explicit;
  const config = getVariantImageConfig(target);
  return config?.overviewImage ? normalizeProductImageUrl(config.overviewImage) : undefined;
}

export function resolveVariantColourImage(
  target: {
    itemCode?: string;
    slNo?: string;
    name?: string;
    parentProduct?: string;
    image?: string;
    imageUrl?: string;
  },
  colour?: string,
  options?: { isExpandedFromSingleRow?: boolean },
): string | undefined {
  const rowImage = normalizeProductImageUrl(target.image) ?? normalizeProductImageUrl(target.imageUrl);
  const config = getVariantImageConfig(target);
  const colourKey = normalizeProductNameKey(colour);
  const mappedColourImage =
    config && colourKey ? normalizeProductImageUrl(config.colours[colourKey]) : undefined;

  if (!mappedColourImage) {
    return rowImage;
  }

  // When a single Google Sheet row expands comma-separated Colour options (e.g. SL 01 or SL 47),
  // always use each colour's dedicated solo photo from VARIANT_IMAGE_MAP.
  if (options?.isExpandedFromSingleRow) {
    return mappedColourImage;
  }

  // For separate rows sharing Parent Product: prefer a row's own custom Image URL when it is
  // distinct from the group overview photo; otherwise fall back to the mapped solo photo.
  if (rowImage && (!config?.overviewImage || rowImage !== config.overviewImage)) {
    return rowImage;
  }

  return mappedColourImage;
}

/**
 * Resolves a product's image URL (from `item.image` or `item.imageUrl`, supporting
 * root-relative `/` paths as well as `http://` and `https://` URLs from Google Sheets).
 * Returns undefined when no valid product photo is configured.
 */
export function getProductImageUrl(
  item: Pick<CatalogItem, 'image' | 'imageUrl'>,
): string | undefined {
  return (
    normalizeProductImageUrl(item.image) ??
    normalizeProductImageUrl(item.imageUrl)
  );
}

/** @deprecated Prefer getProductImageUrl */
export const getLocalProductImage = getProductImageUrl;
