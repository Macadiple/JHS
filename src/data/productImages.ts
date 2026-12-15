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
 * Accepts only local static product photos served from /products/ (public/products/).
 * External hotlinked URLs (Wikimedia, third-party CDNs, data URLs) are rejected so
 * product cards never rely on external hotlinks.
 */
export function normalizeLocalProductImage(rawPath?: string): string | undefined {
  const trimmed = (rawPath ?? '').trim();
  if (!trimmed) return undefined;
  if (!/^\/products\/[^\s]+$/i.test(trimmed)) return undefined;
  if (trimmed.includes('..')) return undefined;
  return trimmed;
}

/**
 * Resolves a product's local static image path (from `item.image` or local `/products/` sheet value).
 * Returns undefined when no local product photo is configured so the UI renders the neutral placeholder.
 */
export function getLocalProductImage(
  item: Pick<CatalogItem, 'image' | 'imageUrl'>,
): string | undefined {
  return (
    normalizeLocalProductImage(item.image) ??
    normalizeLocalProductImage(item.imageUrl)
  );
}
