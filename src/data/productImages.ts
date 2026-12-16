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
