import type {
  BrandFilter,
  CatalogItem,
  CategoryName,
  GroupedCatalogProduct,
  ProductVariant,
} from '../data/catalog';
import { normalizeSlKey } from '../data/productImages';
import {
  matchesBrandFilter,
  matchesForgivingSearch,
  type StockAvailabilityFilter,
} from './catalogLogic';

export function formatBdtPrice(price: number | null | undefined): string | null {
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
    return null;
  }
  const hasDecimals = Math.round(price * 100) % 100 !== 0;
  const formatted = price.toLocaleString('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  });
  return `৳ ${formatted}`;
}

interface AutoGroupRuleMatch {
  groupKey: string;
  groupName: string;
  material: string;
  sortOrder: number;
  groupBrand?: string;
}

function matchAutoWarehouseGroup(item: CatalogItem): AutoGroupRuleMatch | null {
  const sl = normalizeSlKey(item.itemCode);
  const lower = item.name.trim().toLowerCase();

  // 1. Ladder: SL 57 (Aluminium) + SL 58 (Stainless Steel)
  if (sl === '57' || /^ladder\s*[-–—]\s*alumini?um$/i.test(lower)) {
    return {
      groupKey: 'auto::ladder',
      groupName: 'Ladder',
      material: 'Aluminium',
      sortOrder: 0,
      groupBrand: 'Standard',
    };
  }
  if (sl === '58' || /^ladder\s*[-–—]\s*stainless\s*steel$/i.test(lower)) {
    return {
      groupKey: 'auto::ladder',
      groupName: 'Ladder',
      material: 'Stainless Steel',
      sortOrder: 1,
      groupBrand: 'Standard',
    };
  }

  // 2. Tower Bolt: SL 78 (Stainless Steel), SL 80 (Brass), SL 79 (Salam)
  if (sl === '78' || /^tower\s*bolt\s*\(stainless\s*steel\)$/i.test(lower)) {
    return {
      groupKey: 'auto::tower-bolt',
      groupName: 'Tower Bolt',
      material: 'Stainless Steel',
      sortOrder: 0,
      groupBrand: 'Assorted',
    };
  }
  if (sl === '80' || /^tower\s*bolt\s*\(brass\)$/i.test(lower)) {
    return {
      groupKey: 'auto::tower-bolt',
      groupName: 'Tower Bolt',
      material: 'Brass',
      sortOrder: 1,
      groupBrand: 'Assorted',
    };
  }
  if (sl === '79' || /^tower\s*bolt\s*\(salam\)$/i.test(lower)) {
    return {
      groupKey: 'auto::tower-bolt',
      groupName: 'Tower Bolt',
      material: 'Salam',
      sortOrder: 2,
      groupBrand: 'Assorted',
    };
  }

  // 3. Door & Window Hinges: SL 51, 52, 53, 54 (keep SL 55 Piano Hinge separate!)
  if (sl === '51' || /^hinges\s*4"\s*stainless\s*steel\s*\(3mm\)$/i.test(lower)) {
    return {
      groupKey: 'auto::door-window-hinges',
      groupName: 'Door & Window Hinges',
      material: 'Stainless Steel 4" (3mm)',
      sortOrder: 0,
      groupBrand: 'Stainless Steel / Brass',
    };
  }
  if (sl === '52' || /^hinges\s*4"\s*stainless\s*steel\s*\(4mm\)$/i.test(lower)) {
    return {
      groupKey: 'auto::door-window-hinges',
      groupName: 'Door & Window Hinges',
      material: 'Stainless Steel 4" (4mm)',
      sortOrder: 1,
      groupBrand: 'Stainless Steel / Brass',
    };
  }
  if (sl === '53' || /^hinges\s*5"\s*stainless\s*steel$/i.test(lower)) {
    return {
      groupKey: 'auto::door-window-hinges',
      groupName: 'Door & Window Hinges',
      material: 'Stainless Steel 5"',
      sortOrder: 2,
      groupBrand: 'Stainless Steel / Brass',
    };
  }
  if (sl === '54' || /^hinges\s*\(brass\)$/i.test(lower)) {
    return {
      groupKey: 'auto::door-window-hinges',
      groupName: 'Door & Window Hinges',
      material: 'Brass',
      sortOrder: 3,
      groupBrand: 'Stainless Steel / Brass',
    };
  }

  return null;
}

function slugifyToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function deriveFallbackVariantLabel(item: CatalogItem, parentName: string): string {
  if (item.material && item.colour) {
    return `${item.material} · ${item.colour}`;
  }
  if (item.material) return item.material;
  if (item.colour) return item.colour;

  // Strip parent prefix if present (e.g. "Ladder - Aluminium" -> "Aluminium")
  const parentLower = parentName.trim().toLowerCase();
  const nameTrimmed = item.name.trim();
  if (nameTrimmed.toLowerCase().startsWith(parentLower)) {
    const suffix = nameTrimmed
      .slice(parentLower.length)
      .replace(/^[\s\-–—:()]+/, '')
      .replace(/\)+$/, '')
      .trim();
    if (suffix) return suffix;
  }

  return item.name;
}

interface PendingGroup {
  groupKey: string;
  groupId: string;
  name: string;
  brand: string;
  category: CategoryName;
  defaultUnit: CatalogItem['defaultUnit'];
  note?: string;
  isAutoGroup: boolean;
  entries: Array<{ variant: ProductVariant; sortOrder: number }>;
}

/**
 * Groups flat CatalogItem rows into unified GroupedCatalogProduct records:
 * 1. Explicit `Parent Product` column from Google Sheets (highest priority)
 * 2. Automatic Warehouse Stock Book groups (Ladder, Tower Bolt, Door & Window Hinges)
 * 3. Colour-capable single items with explicit sheet-listed colour options
 */
export function groupCatalogProducts(items: CatalogItem[]): GroupedCatalogProduct[] {
  const orderedKeys: string[] = [];
  const groupsByKey = new Map<string, PendingGroup>();

  const pushToGroup = (
    groupKey: string,
    groupId: string,
    groupName: string,
    groupBrand: string,
    item: CatalogItem,
    variants: Array<{ variant: ProductVariant; sortOrder: number }>,
    isAutoGroup: boolean,
  ) => {
    let group = groupsByKey.get(groupKey);
    if (!group) {
      group = {
        groupKey,
        groupId,
        name: groupName,
        brand: groupBrand,
        category: item.category,
        defaultUnit: item.defaultUnit,
        note: item.note,
        isAutoGroup,
        entries: [],
      };
      groupsByKey.set(groupKey, group);
      orderedKeys.push(groupKey);
    } else if (!group.note && item.note) {
      group.note = item.note;
    }

    group.entries.push(...variants);
  };

  items.forEach((item, index) => {
    const explicitParent = item.parentProduct?.trim();
    if (explicitParent) {
      const groupKey = `parent::${explicitParent.toLowerCase()}`;
      const groupId = `group-${slugifyToken(explicitParent) || item.id}`;
      const coloursToExpand =
        item.colourOptions && item.colourOptions.length > 1 ? item.colourOptions : [item.colour];

      const builtVariants = coloursToExpand.map((colourOpt, cIdx) => {
        const material = item.material?.trim() || undefined;
        const colour = colourOpt?.trim() || undefined;
        const label =
          material && colour
            ? `${material} · ${colour}`
            : material || colour || deriveFallbackVariantLabel(item, explicitParent);

        const variantId =
          coloursToExpand.length > 1 && colour
            ? `${item.id}::colour-${slugifyToken(colour)}`
            : item.id;

        return {
          sortOrder: index * 100 + cIdx,
          variant: {
            id: variantId,
            itemId: item.id,
            slNo: item.itemCode,
            name: item.name,
            brand: item.brand,
            material,
            colour,
            label,
            defaultUnit: item.defaultUnit,
            price: item.price ?? null,
            currentStock: item.currentStock ?? null,
            stockStatus: item.stockStatus,
            isOutOfStock: Boolean(item.isOutOfStock || item.stockStatus === 'Out of Stock'),
            image: item.image ?? item.imageUrl,
            imageUrl: item.image ?? item.imageUrl,
            keywords: item.keywords,
            note: item.note,
          },
        };
      });

      pushToGroup(groupKey, groupId, explicitParent, item.brand, item, builtVariants, false);
      return;
    }

    const autoMatch = matchAutoWarehouseGroup(item);
    if (autoMatch) {
      const material = item.material?.trim() || autoMatch.material;
      const colour = item.colour?.trim() || undefined;
      const variant: ProductVariant = {
        id: item.id,
        itemId: item.id,
        slNo: item.itemCode,
        name: item.name,
        brand: item.brand,
        material,
        colour,
        label: colour ? `${material} · ${colour}` : material,
        defaultUnit: item.defaultUnit,
        price: item.price ?? null,
        currentStock: item.currentStock ?? null,
        stockStatus: item.stockStatus,
        isOutOfStock: Boolean(item.isOutOfStock || item.stockStatus === 'Out of Stock'),
        image: item.image ?? item.imageUrl,
        imageUrl: item.image ?? item.imageUrl,
        keywords: item.keywords,
        note: item.note,
      };
      pushToGroup(
        autoMatch.groupKey,
        `group-${slugifyToken(autoMatch.groupName)}`,
        autoMatch.groupName,
        autoMatch.groupBrand ?? item.brand,
        item,
        [{ variant, sortOrder: autoMatch.sortOrder }],
        true,
      );
      return;
    }

    // Standalone item (with optional sheet-defined colourOptions expansion)
    if (item.colourOptions && item.colourOptions.length > 1) {
      const builtVariants = item.colourOptions.map((colourOpt, cIdx) => ({
        sortOrder: cIdx,
        variant: {
          id: `${item.id}::colour-${slugifyToken(colourOpt)}`,
          itemId: item.id,
          slNo: item.itemCode,
          name: item.name,
          brand: item.brand,
          material: item.material?.trim() || undefined,
          colour: colourOpt,
          label: colourOpt,
          defaultUnit: item.defaultUnit,
          price: item.price ?? null,
          currentStock: item.currentStock ?? null,
          stockStatus: item.stockStatus,
          isOutOfStock: Boolean(item.isOutOfStock || item.stockStatus === 'Out of Stock'),
          image: item.image ?? item.imageUrl,
          imageUrl: item.image ?? item.imageUrl,
          keywords: item.keywords,
          note: item.note,
        },
      }));
      pushToGroup(`single::${item.id}`, item.id, item.name, item.brand, item, builtVariants, false);
      return;
    }

    const singleVariant: ProductVariant = {
      id: item.id,
      itemId: item.id,
      slNo: item.itemCode,
      name: item.name,
      brand: item.brand,
      material: item.material?.trim() || undefined,
      colour: item.colour?.trim() || undefined,
      label: item.material?.trim() || item.colour?.trim() || item.name,
      defaultUnit: item.defaultUnit,
      price: item.price ?? null,
      currentStock: item.currentStock ?? null,
      stockStatus: item.stockStatus,
      isOutOfStock: Boolean(item.isOutOfStock || item.stockStatus === 'Out of Stock'),
      image: item.image ?? item.imageUrl,
      imageUrl: item.image ?? item.imageUrl,
      keywords: item.keywords,
      note: item.note,
    };

    pushToGroup(
      `single::${item.id}`,
      item.id,
      item.name,
      item.brand,
      item,
      [{ variant: singleVariant, sortOrder: 0 }],
      false,
    );
  });

  return orderedKeys.map((key) => {
    const g = groupsByKey.get(key)!;
    const sortedEntries = g.isAutoGroup
      ? [...g.entries].sort((a, b) => a.sortOrder - b.sortOrder)
      : g.entries;

    const rawVariants = sortedEntries.map((e) => e.variant);
    const parentImage = rawVariants.find((v) => Boolean(v.image ?? v.imageUrl));
    const parentImageUrl = parentImage?.image ?? parentImage?.imageUrl;
    const combinedKeywords = Array.from(
      new Set(rawVariants.flatMap((v) => v.keywords ?? [])),
    );

    // Ensure every variant falls back to parentImageUrl if it has no separate local photo
    const variants: ProductVariant[] = rawVariants.map((v) => ({
      ...v,
      image: v.image ?? parentImageUrl,
      imageUrl: v.imageUrl ?? parentImageUrl,
    }));

    const distinctMaterials = new Set(
      variants.map((v) => v.material?.trim()).filter((m): m is string => Boolean(m)),
    );
    const distinctColours = new Set(
      variants.map((v) => v.colour?.trim()).filter((c): c is string => Boolean(c)),
    );

    const distinctBrands = new Set(variants.map((v) => v.brand).filter(Boolean));
    const resolvedBrand =
      distinctBrands.size === 1 ? Array.from(distinctBrands)[0] : g.brand;

    // For a single-row group that came from an auto rule (e.g. if only SL 57 was in a custom test CSV),
    // keep the original row name so it still reads naturally.
    const resolvedName =
      g.isAutoGroup && variants.length === 1 ? variants[0].name : g.name;

    return {
      groupId: g.groupId,
      name: resolvedName,
      brand: resolvedBrand,
      category: g.category,
      defaultUnit: variants[0]?.defaultUnit ?? g.defaultUnit,
      ...(g.note ? { note: g.note } : {}),
      ...(parentImageUrl ? { image: parentImageUrl, imageUrl: parentImageUrl } : {}),
      ...(combinedKeywords.length > 0 ? { keywords: combinedKeywords } : {}),
      variants,
      hasMultipleMaterials: distinctMaterials.size > 1,
      hasMultipleColours: distinctColours.size > 1,
    };
  });
}

export function getGroupMaterialOptions(group: GroupedCatalogProduct): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const v of group.variants) {
    if (v.material && !seen.has(v.material)) {
      seen.add(v.material);
      result.push(v.material);
    }
  }
  return result;
}

export function getGroupColourOptions(group: GroupedCatalogProduct): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const v of group.variants) {
    if (v.colour && !seen.has(v.colour)) {
      seen.add(v.colour);
      result.push(v.colour);
    }
  }
  return result;
}

export function selectVariantByMaterial(
  group: GroupedCatalogProduct,
  material: string,
  currentColour?: string,
): ProductVariant {
  if (currentColour) {
    const exact = group.variants.find(
      (v) => v.material === material && v.colour === currentColour,
    );
    if (exact) return exact;
  }
  return group.variants.find((v) => v.material === material) ?? group.variants[0];
}

export function selectVariantByColour(
  group: GroupedCatalogProduct,
  colour: string,
  currentMaterial?: string,
): ProductVariant {
  if (currentMaterial) {
    const exact = group.variants.find(
      (v) => v.colour === colour && v.material === currentMaterial,
    );
    if (exact) return exact;
  }
  return group.variants.find((v) => v.colour === colour) ?? group.variants[0];
}

export function filterGroupedProducts(
  groups: GroupedCatalogProduct[],
  options: {
    category: CategoryName | 'All';
    searchQuery: string;
    brand?: BrandFilter;
    availability?: StockAvailabilityFilter;
  },
): GroupedCatalogProduct[] {
  const brand = options.brand ?? 'All Brands';
  const availability = options.availability ?? 'all';

  return groups.filter((group) => {
    if (options.category !== 'All' && group.category !== options.category) {
      return false;
    }

    if (brand !== 'All Brands') {
      const anyBrandMatch = group.variants.some((v) =>
        matchesBrandFilter(
          {
            id: v.itemId,
            itemCode: v.slNo,
            name: v.name,
            brand: v.brand,
            category: group.category,
            defaultUnit: v.defaultUnit,
            stockStatus: v.stockStatus,
            isOutOfStock: v.isOutOfStock,
          },
          brand,
        ),
      );
      if (!anyBrandMatch) return false;
    }

    if (availability === 'in-stock') {
      const hasInStock = group.variants.some((v) => !v.isOutOfStock);
      if (!hasInStock) return false;
    } else if (availability === 'out-of-stock') {
      const hasOutOfStock = group.variants.some((v) => v.isOutOfStock);
      if (!hasOutOfStock) return false;
    }

    if (!options.searchQuery.trim()) return true;

    const variantText = group.variants
      .map((v) => `${v.name} ${v.brand} ${v.slNo} ${v.material ?? ''} ${v.colour ?? ''} ${v.note ?? ''}`)
      .join(' ');
    const productText = `${group.name} ${group.brand} ${group.note ?? ''} ${variantText}`;

    return matchesForgivingSearch(options.searchQuery, {
      productText,
      category: group.category,
      keywords: group.keywords,
    });
  });
}

/**
 * Picks the smartest default variant for a grouped card given the current filters:
 * - If availability === 'out-of-stock', prefer the first out-of-stock variant.
 * - If availability === 'in-stock', prefer the first in-stock variant.
 * - If a search query specifically matches a variant's material, colour, or SL code, pre-select it.
 */
export function getPreferredVariant(
  group: GroupedCatalogProduct,
  options?: {
    searchQuery?: string;
    availability?: StockAvailabilityFilter;
  },
): ProductVariant {
  const availability = options?.availability ?? 'all';
  const q = (options?.searchQuery ?? '').trim().toLowerCase();

  let pool = group.variants;
  if (availability === 'out-of-stock') {
    const oos = pool.filter((v) => v.isOutOfStock);
    if (oos.length > 0) pool = oos;
  } else if (availability === 'in-stock') {
    const inStock = pool.filter((v) => !v.isOutOfStock);
    if (inStock.length > 0) pool = inStock;
  }

  if (q && pool.length > 1) {
    const tokens = q.split(/\s+/).filter(Boolean);
    const matched = pool.find((v) => {
      const text = `${v.slNo} ${v.material ?? ''} ${v.colour ?? ''} ${v.name}`.toLowerCase();
      return tokens.some((tok) => tok.length >= 2 && text.includes(tok));
    });
    if (matched) return matched;
  }

  return pool[0] ?? group.variants[0];
}
