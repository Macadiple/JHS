import {
  CATEGORIES,
  PROJECT_BUNDLES,
  type BrandFilter,
  type CatalogItem,
  type CategoryName,
  type GroupedCatalogProduct,
  type ProductBadge,
  type ProductVariant,
  type StockStatus,
} from '../data/catalog';
import {
  normalizeProductImageUrl,
  normalizeSlKey,
  resolveGroupOverviewImage,
  resolveVariantColourImage,
} from '../data/productImages';
import {
  matchesBrandFilter,
  matchesForgivingSearch,
  type CategoryWithCount,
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
  overviewImage?: string;
  extraKeywords: string[];
  extraRelated: string[];
  extraBadges: ProductBadge[];
  isAutoGroup: boolean;
  entries: Array<{
    variant: ProductVariant;
    sortOrder: number;
    isPotentialOverviewRow?: boolean;
  }>;
}

/**
 * Returns true when a grouped product has multiple distinct `Material / Spec`
 * values and multiple distinct `Colour` values, every coloured variant also
 * carries a `Material / Spec`, and each distinct `Material / Spec` maps to at
 * most one unique colour (1-to-1 size-to-colour mapping, e.g. Pipe Wrench
 * 10" = Red, 14" = Yellow).
 */
export function hasRedundantColourMapping(variants: ProductVariant[]): boolean {
  const distinctMaterials = new Set<string>();
  const distinctColours = new Set<string>();
  const coloursByMaterial = new Map<string, Set<string>>();

  for (const variant of variants) {
    const matKey = variant.material?.trim().toLowerCase() ?? '';
    const colKey = variant.colour?.trim().toLowerCase() ?? '';

    if (matKey) {
      distinctMaterials.add(matKey);
      if (!coloursByMaterial.has(matKey)) {
        coloursByMaterial.set(matKey, new Set<string>());
      }
    }

    if (colKey) {
      distinctColours.add(colKey);
      if (!matKey) {
        return false;
      }
      coloursByMaterial.get(matKey)!.add(colKey);
    }
  }

  if (distinctMaterials.size <= 1 || distinctColours.size <= 1) {
    return false;
  }

  return Array.from(coloursByMaterial.values()).every((colours) => colours.size <= 1);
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
    variants: Array<{
      variant: ProductVariant;
      sortOrder: number;
      isPotentialOverviewRow?: boolean;
    }>,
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
        overviewImage: item.overviewImage,
        extraKeywords: [],
        extraRelated: [],
        extraBadges: [],
        isAutoGroup,
        entries: [],
      };
      groupsByKey.set(groupKey, group);
      orderedKeys.push(groupKey);
    } else {
      if (!group.note && item.note) {
        group.note = item.note;
      }
      if (!group.overviewImage && item.overviewImage) {
        group.overviewImage = item.overviewImage;
      }
    }

    group.entries.push(...variants);
  };

  items.forEach((item, index) => {
    const explicitParent = item.parentProduct?.trim();
    if (explicitParent) {
      const groupKey = `parent::${explicitParent.toLowerCase()}`;
      const groupId = `group-${slugifyToken(explicitParent) || item.id}`;
      const materialsToExpand =
        item.materialOptions && item.materialOptions.length > 1
          ? item.materialOptions
          : [item.material];
      const coloursToExpand =
        item.colourOptions && item.colourOptions.length > 1 ? item.colourOptions : [item.colour];
      const isPotentialOverviewRow =
        !item.material?.trim() &&
        !(item.materialOptions && item.materialOptions.length > 0) &&
        !item.colour?.trim() &&
        !(item.colourOptions && item.colourOptions.length > 0) &&
        normalizeLookupName(item.name) === normalizeLookupName(explicitParent);

      const builtVariants: Array<{
        variant: ProductVariant;
        sortOrder: number;
        isPotentialOverviewRow?: boolean;
      }> = [];

      const isExpandedFromSingleRow = coloursToExpand.length > 1;
      let comboIdx = 0;
      for (const matOpt of materialsToExpand) {
        for (const colourOpt of coloursToExpand) {
          const material = matOpt?.trim() || undefined;
          const colour = colourOpt?.trim() || undefined;
          const label =
            material && colour
              ? `${material} · ${colour}`
              : material || colour || deriveFallbackVariantLabel(item, explicitParent);

          const idParts = [item.id];
          if (materialsToExpand.length > 1 && material) {
            idParts.push(`mat-${slugifyToken(material)}`);
          }
          if (coloursToExpand.length > 1 && colour) {
            idParts.push(`colour-${slugifyToken(colour)}`);
          }
          const variantId = idParts.join('::');
          const resolvedVariantImage = colour
            ? resolveVariantColourImage(item, colour, { isExpandedFromSingleRow })
            : (item.image ?? item.imageUrl);

          builtVariants.push({
            sortOrder: index * 100 + comboIdx,
            isPotentialOverviewRow,
            variant: {
              id: variantId,
              itemId: item.id,
              slNo: item.itemCode,
              name: item.name,
              brand: item.brand,
              material,
              ...(item.sizeSpecOptions ? { sizeSpecOptions: item.sizeSpecOptions } : {}),
              ...(item.availableSizes ? { availableSizes: item.availableSizes } : {}),
              ...(item.availableThicknesses
                ? { availableThicknesses: item.availableThicknesses }
                : {}),
              colour,
              label,
              defaultUnit: item.defaultUnit,
              price: item.price ?? null,
              currentStock: item.currentStock ?? null,
              stockStatus: item.stockStatus,
              isOutOfStock: Boolean(item.isOutOfStock || item.stockStatus === 'Out of Stock'),
              image: resolvedVariantImage,
              imageUrl: resolvedVariantImage,
              keywords: item.keywords,
              related: item.related,
              badge: item.badge,
              note: item.note,
            },
          });
          comboIdx += 1;
        }
      }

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
        ...(item.sizeSpecOptions ? { sizeSpecOptions: item.sizeSpecOptions } : {}),
        ...(item.availableSizes ? { availableSizes: item.availableSizes } : {}),
        ...(item.availableThicknesses
          ? { availableThicknesses: item.availableThicknesses }
          : {}),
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
        related: item.related,
        badge: item.badge,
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

    // Standalone item (with optional sheet-defined materialOptions and/or colourOptions expansion)
    const hasMultiMaterials = Boolean(item.materialOptions && item.materialOptions.length > 1);
    const hasMultiColours = Boolean(item.colourOptions && item.colourOptions.length > 1);
    if (hasMultiMaterials || hasMultiColours) {
      const materialsToExpand = hasMultiMaterials ? item.materialOptions! : [item.material];
      const coloursToExpand = hasMultiColours ? item.colourOptions! : [item.colour];
      const builtVariants: Array<{ variant: ProductVariant; sortOrder: number }> = [];
      let comboIdx = 0;

      for (const matOpt of materialsToExpand) {
        for (const colourOpt of coloursToExpand) {
          const material = matOpt?.trim() || undefined;
          const colour = colourOpt?.trim() || undefined;
          const label =
            material && colour ? `${material} · ${colour}` : material || colour || item.name;
          const idParts = [item.id];
          if (hasMultiMaterials && material) {
            idParts.push(`mat-${slugifyToken(material)}`);
          }
          if (hasMultiColours && colour) {
            idParts.push(`colour-${slugifyToken(colour)}`);
          }
          const resolvedVariantImage = colour
            ? resolveVariantColourImage(item, colour, {
                isExpandedFromSingleRow: hasMultiColours,
              })
            : (item.image ?? item.imageUrl);
          builtVariants.push({
            sortOrder: comboIdx,
            variant: {
              id: idParts.join('::'),
              itemId: item.id,
              slNo: item.itemCode,
              name: item.name,
              brand: item.brand,
              material,
              ...(item.sizeSpecOptions ? { sizeSpecOptions: item.sizeSpecOptions } : {}),
              ...(item.availableSizes ? { availableSizes: item.availableSizes } : {}),
              ...(item.availableThicknesses
                ? { availableThicknesses: item.availableThicknesses }
                : {}),
              colour,
              label,
              defaultUnit: item.defaultUnit,
              price: item.price ?? null,
              currentStock: item.currentStock ?? null,
              stockStatus: item.stockStatus,
              isOutOfStock: Boolean(item.isOutOfStock || item.stockStatus === 'Out of Stock'),
              image: resolvedVariantImage,
              imageUrl: resolvedVariantImage,
              keywords: item.keywords,
              related: item.related,
              badge: item.badge,
              note: item.note,
            },
          });
          comboIdx += 1;
        }
      }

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
      ...(item.sizeSpecOptions ? { sizeSpecOptions: item.sizeSpecOptions } : {}),
      ...(item.availableSizes ? { availableSizes: item.availableSizes } : {}),
      ...(item.availableThicknesses
        ? { availableThicknesses: item.availableThicknesses }
        : {}),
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
      related: item.related,
      badge: item.badge,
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

    // If a Parent Product group includes a bare overview row (no material/colour, same name as parent)
    // alongside real variant rows, extract its image & metadata as the group's overviewImage.
    const hasExplicitVariantEntries = sortedEntries.some(
      (e) => !e.isPotentialOverviewRow && Boolean(e.variant.material || e.variant.colour),
    );
    const overviewRows = hasExplicitVariantEntries
      ? sortedEntries.filter((e) => e.isPotentialOverviewRow)
      : [];
    const activeEntries =
      overviewRows.length > 0
        ? sortedEntries.filter((e) => !e.isPotentialOverviewRow)
        : sortedEntries;

    let resolvedOverviewImage = g.overviewImage;
    for (const ov of overviewRows) {
      if (!resolvedOverviewImage && (ov.variant.image ?? ov.variant.imageUrl)) {
        resolvedOverviewImage = ov.variant.image ?? ov.variant.imageUrl;
      }
      if (ov.variant.keywords) g.extraKeywords.push(...ov.variant.keywords);
      if (ov.variant.related) g.extraRelated.push(...ov.variant.related);
      if (ov.variant.badge) g.extraBadges.push(ov.variant.badge);
    }

    const rawVariants = activeEntries.map((e) => e.variant);
    if (!resolvedOverviewImage && rawVariants.length > 1) {
      const hasAnyRealPhoto = rawVariants.some((v) => Boolean(v.image ?? v.imageUrl));
      if (hasAnyRealPhoto) {
        resolvedOverviewImage = resolveGroupOverviewImage({
          slNo: rawVariants[0]?.slNo,
          name: g.name,
          parentProduct: g.name,
        });
      }
    }
    const firstVariantWithImage = rawVariants.find((v) => Boolean(v.image ?? v.imageUrl));
    const parentImageUrl =
      resolvedOverviewImage ?? firstVariantWithImage?.image ?? firstVariantWithImage?.imageUrl;

    const combinedKeywords = Array.from(
      new Set([...g.extraKeywords, ...rawVariants.flatMap((v) => v.keywords ?? [])]),
    );
    const combinedRelated = Array.from(
      new Set([...g.extraRelated, ...rawVariants.flatMap((v) => v.related ?? [])]),
    );
    const allBadges = [
      ...g.extraBadges,
      ...rawVariants.map((v) => v.badge).filter((b): b is ProductBadge => Boolean(b)),
    ];
    const hasPopularBadge = allBadges.includes('popular');
    const resolvedBadge: ProductBadge | undefined = hasPopularBadge
      ? 'popular'
      : allBadges[0];

    // Ensure every variant falls back to parentImageUrl if it has no separate row image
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

    const resolvedBrand = formatGroupOverviewBrand(variants);

    // For a single-row group that came from an auto rule (e.g. if only SL 57 was in a custom test CSV),
    // keep the original row name so it still reads naturally.
    const resolvedName =
      g.isAutoGroup && variants.length === 1 ? variants[0].name : g.name;

    // Only expose overviewImage when the group has multiple selectable variants
    const finalOverviewImage = variants.length > 1 ? resolvedOverviewImage : undefined;

    const mergeOrderedUnique = (lists: Array<string[] | undefined>): string[] => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const list of lists) {
        if (!list) continue;
        for (const value of list) {
          const cleaned = value.trim();
          if (!cleaned) continue;
          const key = cleaned.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            out.push(cleaned);
          }
        }
      }
      return out;
    };

    const groupAvailableSizes = mergeOrderedUnique([
      ...overviewRows.map((ov) => ov.variant.availableSizes),
      ...variants.map((v) => v.availableSizes),
    ]);
    const groupAvailableThicknesses = mergeOrderedUnique([
      ...overviewRows.map((ov) => ov.variant.availableThicknesses),
      ...variants.map((v) => v.availableThicknesses),
    ]);

    return {
      groupId: g.groupId,
      name: resolvedName,
      brand: resolvedBrand,
      category: g.category,
      defaultUnit: variants[0]?.defaultUnit ?? g.defaultUnit,
      ...(g.note ? { note: g.note } : {}),
      ...(parentImageUrl ? { image: parentImageUrl, imageUrl: parentImageUrl } : {}),
      ...(finalOverviewImage ? { overviewImage: finalOverviewImage } : {}),
      ...(groupAvailableSizes.length > 0 ? { availableSizes: groupAvailableSizes } : {}),
      ...(groupAvailableThicknesses.length > 0
        ? { availableThicknesses: groupAvailableThicknesses }
        : {}),
      ...(combinedKeywords.length > 0 ? { keywords: combinedKeywords } : {}),
      ...(combinedRelated.length > 0 ? { related: combinedRelated } : {}),
      ...(resolvedBadge ? { badge: resolvedBadge } : {}),
      ...(hasPopularBadge ? { hasPopularBadge: true } : {}),
      variants,
      hasMultipleMaterials: distinctMaterials.size > 1,
      hasMultipleColours: distinctColours.size > 1,
      hasRedundantColours: hasRedundantColourMapping(variants),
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

/**
 * Returns true when every structured size listed in `availableSizes` (parsed from
 * sheet Notes, e.g. `Sizes: 10", 14"`) is already represented by the group's
 * `Material / Spec` variant pills on the card face.
 */
export function areAvailableSizesCoveredByVariants(
  group: GroupedCatalogProduct,
  availableSizes?: string[],
): boolean {
  if (!availableSizes || availableSizes.length === 0) return false;
  const materialOptions = getGroupMaterialOptions(group);
  if (materialOptions.length === 0) return false;
  const materialSet = new Set(materialOptions.map((m) => m.trim().toLowerCase()));
  return availableSizes.every((size) => materialSet.has(size.trim().toLowerCase()));
}

/**
 * Determines whether clicking "+ Request Price" on a catalogue card must open
 * `ProductModal` because required variant/size/thickness selections are still
 * missing, or whether all required choices are already selected on the card
 * so the item can be added directly to the Quote List.
 */
export function doesCardRequireModalSelection(options: {
  group: GroupedCatalogProduct;
  activeVariant: ProductVariant;
  isOverviewMode: boolean;
}): boolean {
  const { group, activeVariant, isOverviewMode } = options;

  // Still on default "All N" unselected overview state -> buyer hasn't chosen a variant yet
  if (isOverviewMode && group.variants.length > 1) {
    return true;
  }

  const activeSizes = activeVariant.availableSizes ?? group.availableSizes ?? [];
  const activeThicknesses =
    activeVariant.availableThicknesses ?? group.availableThicknesses ?? [];

  // Thickness is only selectable inside ProductModal (kept off card face)
  if (activeThicknesses.length > 0) {
    return true;
  }

  // Size requires ProductModal unless already covered by the card's Material / Spec pills
  // and matching the currently selected variant
  if (activeSizes.length > 0) {
    const coveredByMaterialPills = areAvailableSizesCoveredByVariants(group, activeSizes);
    const selectedMaterial = activeVariant.material?.trim().toLowerCase() ?? '';
    const matchesSelectedSize =
      Boolean(selectedMaterial) &&
      activeSizes.some((size) => size.trim().toLowerCase() === selectedMaterial);
    if (!coveredByMaterialPills || !matchesSelectedSize) {
      return true;
    }
  }

  return false;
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

/**
 * Narrows a grouped `Parent Product` to only the variants matching `brand` when
 * a specific brand filter is active (not `'All Brands'`).
 * - If all variants already match the brand (e.g. Albion Door Cylinder Lock) or
 *   no brand filter is active, returns `group` unchanged.
 * - If a proper subset of variants match (e.g. Door Hinges -> Albion = [Brass],
 *   Uberarch = [Black, Stainless Steel]; Ball Pein Hammer -> Zebra = [0.25LB, 1LB]):
 *   returns a brand-scoped group with only those variants, `overviewImage` cleared
 *   so the multi-brand group photo never shows, `image` set to the first matching
 *   variant's photo, and `isBrandScoped: true`.
 */
export function scopeGroupToBrand(
  group: GroupedCatalogProduct,
  brand?: BrandFilter,
): GroupedCatalogProduct {
  if (!brand || brand === 'All Brands') {
    return group;
  }

  const matchingVariants = group.variants.filter((v) =>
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

  if (matchingVariants.length === 0 || matchingVariants.length === group.variants.length) {
    return group;
  }

  const distinctMaterials = new Set(
    matchingVariants.map((v) => v.material?.trim()).filter((m): m is string => Boolean(m)),
  );
  const distinctColours = new Set(
    matchingVariants.map((v) => v.colour?.trim()).filter((c): c is string => Boolean(c)),
  );
  const firstVariant = matchingVariants[0];
  const resolvedImage =
    firstVariant?.image ?? firstVariant?.imageUrl ?? group.image ?? group.imageUrl;
  const scopedBadges = matchingVariants
    .map((v) => v.badge)
    .filter((b): b is ProductBadge => Boolean(b));
  const hasPopularBadge = scopedBadges.includes('popular') || group.hasPopularBadge;
  const resolvedBadge: ProductBadge | undefined = scopedBadges.includes('popular')
    ? 'popular'
    : (scopedBadges[0] ?? group.badge);

  const scopedSizes = Array.from(
    new Set(matchingVariants.flatMap((v) => v.availableSizes ?? [])),
  );
  const scopedThicknesses = Array.from(
    new Set(matchingVariants.flatMap((v) => v.availableThicknesses ?? [])),
  );
  const effectiveSizes = scopedSizes.length > 0 ? scopedSizes : group.availableSizes;
  const effectiveThicknesses =
    scopedThicknesses.length > 0 ? scopedThicknesses : group.availableThicknesses;

  const { overviewImage: _omitMultiBrandOverview, ...restGroup } = group;
  void _omitMultiBrandOverview;

  return {
    ...restGroup,
    brand: formatGroupOverviewBrand(matchingVariants),
    defaultUnit: firstVariant?.defaultUnit ?? group.defaultUnit,
    ...(resolvedImage ? { image: resolvedImage, imageUrl: resolvedImage } : {}),
    ...(effectiveSizes && effectiveSizes.length > 0 ? { availableSizes: effectiveSizes } : {}),
    ...(effectiveThicknesses && effectiveThicknesses.length > 0
      ? { availableThicknesses: effectiveThicknesses }
      : {}),
    ...(resolvedBadge ? { badge: resolvedBadge } : {}),
    ...(hasPopularBadge ? { hasPopularBadge: true } : {}),
    variants: matchingVariants,
    hasMultipleMaterials: distinctMaterials.size > 1,
    hasMultipleColours: distinctColours.size > 1,
    hasRedundantColours: hasRedundantColourMapping(matchingVariants),
    isBrandScoped: true,
  };
}

export function filterGroupedProducts(
  groups: GroupedCatalogProduct[],
  options: {
    category: CategoryName | 'All';
    searchQuery: string;
    brand?: BrandFilter;
    availability?: StockAvailabilityFilter;
    popularOnly?: boolean;
  },
): GroupedCatalogProduct[] {
  const brand = options.brand ?? 'All Brands';
  const availability = options.availability ?? 'all';
  const popularOnly = Boolean(options.popularOnly);

  const result: GroupedCatalogProduct[] = [];

  for (const rawGroup of groups) {
    if (options.category !== 'All' && rawGroup.category !== options.category) {
      continue;
    }

    if (brand !== 'All Brands') {
      const anyBrandMatch = rawGroup.variants.some((v) =>
        matchesBrandFilter(
          {
            id: v.itemId,
            itemCode: v.slNo,
            name: v.name,
            brand: v.brand,
            category: rawGroup.category,
            defaultUnit: v.defaultUnit,
            stockStatus: v.stockStatus,
            isOutOfStock: v.isOutOfStock,
          },
          brand,
        ),
      );
      if (!anyBrandMatch) continue;
    }

    const group = scopeGroupToBrand(rawGroup, brand);

    if (popularOnly && !group.hasPopularBadge && group.badge !== 'popular') {
      continue;
    }

    if (availability === 'in-stock') {
      const hasInStock = group.variants.some((v) => !v.isOutOfStock);
      if (!hasInStock) continue;
    } else if (availability === 'out-of-stock') {
      const hasOutOfStock = group.variants.some((v) => v.isOutOfStock);
      if (!hasOutOfStock) continue;
    }

    if (options.searchQuery.trim()) {
      const variantText = group.variants
        .map(
          (v) =>
            `${v.name} ${v.brand} ${v.slNo} ${v.material ?? ''} ${v.colour ?? ''} ${v.label} ${v.note ?? ''}`,
        )
        .join(' ');
      const productText = `${group.name} ${group.brand} ${group.note ?? ''} ${variantText}`;

      if (
        !matchesForgivingSearch(options.searchQuery, {
          productText,
          category: group.category,
          keywords: group.keywords,
        })
      ) {
        continue;
      }
    }

    result.push(group);
  }

  return result;
}

function normalizeLookupName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeSlRef(raw: string): string {
  const stripped = raw.trim().replace(/^sl\s*#?\s*/i, '');
  return normalizeSlKey(stripped);
}

/**
 * Resolves up to `maxCount` (default 3) "Often bought with" related products for a group:
 * 1. Explicit `related` column from Google Sheet (accepts product IDs, SL numbers, or exact names).
 * 2. Fallback to sibling items from `PROJECT_BUNDLES` when `related` is empty.
 * Excludes self/unknowns, deduplicates groups, and sorts in-stock items before out-of-stock ones.
 */
export function getRelatedGroupedProducts(
  targetGroup: GroupedCatalogProduct,
  allGroups: GroupedCatalogProduct[],
  activeVariant?: ProductVariant,
  maxCount = 3,
): Array<{ group: GroupedCatalogProduct; variant: ProductVariant }> {
  const byId = new Map<string, { group: GroupedCatalogProduct; variant: ProductVariant }>();
  const bySl = new Map<string, { group: GroupedCatalogProduct; variant: ProductVariant }>();
  const byName = new Map<string, { group: GroupedCatalogProduct; variant: ProductVariant }>();

  for (const group of allGroups) {
    const defaultVariant =
      group.variants.find((v) => !v.isOutOfStock) ?? group.variants[0];
    if (!defaultVariant) continue;

    const groupNameKey = normalizeLookupName(group.name);
    if (groupNameKey && !byName.has(groupNameKey)) {
      byName.set(groupNameKey, { group, variant: defaultVariant });
    }
    byId.set(group.groupId.toLowerCase(), { group, variant: defaultVariant });

    for (const v of group.variants) {
      byId.set(v.itemId.toLowerCase(), { group, variant: v });
      const slKey = normalizeSlRef(v.slNo);
      if (slKey && !bySl.has(slKey)) {
        bySl.set(slKey, { group, variant: v });
      }
      const varNameKey = normalizeLookupName(v.name);
      if (varNameKey && !byName.has(varNameKey)) {
        byName.set(varNameKey, { group, variant: v });
      }
    }
  }

  const explicitRefs =
    activeVariant?.related && activeVariant.related.length > 0
      ? activeVariant.related
      : (targetGroup.related ?? []);

  const candidates: Array<{ group: GroupedCatalogProduct; variant: ProductVariant }> = [];
  const seenGroupIds = new Set<string>([targetGroup.groupId]);

  const tryAddRef = (rawRef: string) => {
    const trimmed = rawRef.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    const slKey = normalizeSlRef(trimmed);
    const nameKey = normalizeLookupName(trimmed);

    const found =
      byId.get(lower) ??
      (slKey ? bySl.get(slKey) : undefined) ??
      byName.get(nameKey);

    if (!found || seenGroupIds.has(found.group.groupId)) return;
    seenGroupIds.add(found.group.groupId);
    candidates.push(found);
  };

  if (explicitRefs.length > 0) {
    for (const ref of explicitRefs) {
      tryAddRef(ref);
    }
  } else {
    // Fallback to sibling items from PROJECT_BUNDLES matched strictly by Product Name
    const targetNames = new Set(
      [
        normalizeLookupName(targetGroup.name),
        ...targetGroup.variants.map((v) => normalizeLookupName(v.name)),
      ].filter(Boolean),
    );

    for (const bundle of PROJECT_BUNDLES) {
      const inBundle = bundle.itemNames.some((candidates) =>
        candidates.some((candidate) => targetNames.has(normalizeLookupName(candidate))),
      );
      if (!inBundle) continue;

      for (const candidates of bundle.itemNames) {
        for (const candidate of candidates) {
          const prevResolved = seenGroupIds.size;
          tryAddRef(candidate);
          if (seenGroupIds.size > prevResolved) break;
        }
      }
    }
  }

  // Sort in-stock items before out-of-stock / unavailable items (stable order otherwise)
  const isAvailable = (entry: { group: GroupedCatalogProduct; variant: ProductVariant }) =>
    !entry.variant.isOutOfStock && entry.variant.stockStatus !== 'Out of Stock';

  return candidates
    .sort((a, b) => Number(isAvailable(b)) - Number(isAvailable(a)))
    .slice(0, maxCount);
}

/**
 * Formats the clean brand label for a grouped product's default / overview state:
 * - 0 non-empty brands -> '' (hidden cleanly)
 * - 1 unique brand -> that brand (e.g. 'Albion')
 * - 2+ unique brands -> deterministically sorted unique brands joined with ' · '
 *   (e.g. 'Albion · Boss · Uberarch' or 'Tiger · Zebra')
 */
export function formatGroupOverviewBrand(
  variants: readonly Pick<ProductVariant, 'brand'>[],
): string {
  const byLower = new Map<string, string>();
  for (const v of variants) {
    const trimmed = (v.brand ?? '').trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!byLower.has(key)) {
      byLower.set(key, trimmed);
    }
  }
  return Array.from(byLower.values())
    .sort((a, b) => a.localeCompare(b))
    .join(' · ');
}

/**
 * Picks the smartest default variant for a grouped card given the current filters:
 * - If availability === 'out-of-stock', prefer the first out-of-stock variant.
 * - If availability === 'in-stock', prefer the first in-stock variant.
 * - If a brand filter is active, prefer the first variant matching that brand.
 * - If a search query specifically matches a variant's brand, material, colour, or SL code, pre-select it.
 */
export function getPreferredVariant(
  group: GroupedCatalogProduct,
  options?: {
    searchQuery?: string;
    availability?: StockAvailabilityFilter;
    brand?: BrandFilter;
  },
): ProductVariant {
  const availability = options?.availability ?? 'all';
  const brand = options?.brand ?? 'All Brands';
  const q = (options?.searchQuery ?? '').trim().toLowerCase();

  let pool = group.variants;
  if (availability === 'out-of-stock') {
    const oos = pool.filter((v) => v.isOutOfStock);
    if (oos.length > 0) pool = oos;
  } else if (availability === 'in-stock') {
    const inStock = pool.filter((v) => !v.isOutOfStock);
    if (inStock.length > 0) pool = inStock;
  }

  if (brand !== 'All Brands' && pool.length > 1) {
    const brandMatched = pool.filter((v) =>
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
    if (brandMatched.length > 0) {
      pool = brandMatched;
    }
  }

  if (q && pool.length > 1) {
    const tokens = q.split(/\s+/).filter(Boolean);
    const matched = pool.find((v) => {
      const text = `${v.slNo} ${v.brand ?? ''} ${v.material ?? ''} ${v.colour ?? ''} ${v.name}`.toLowerCase();
      return tokens.some((tok) => tok.length >= 2 && text.includes(tok));
    });
    if (matched) return matched;
  }

  return pool[0] ?? group.variants[0];
}

export function getGroupOverviewStockStatus(group: GroupedCatalogProduct): StockStatus {
  if (group.variants.length === 0) return 'Call to Confirm';
  if (group.variants.every((v) => v.isOutOfStock || v.stockStatus === 'Out of Stock')) {
    return 'Out of Stock';
  }
  if (group.variants.some((v) => v.stockStatus === 'In Stock')) {
    return 'In Stock';
  }
  if (group.variants.some((v) => v.stockStatus === 'Low Stock')) {
    return 'Low Stock';
  }
  return group.variants[0].stockStatus;
}

export function getVariantDisplayDetail(
  group: GroupedCatalogProduct,
  variant: ProductVariant,
  options?: { includeRedundantColour?: boolean },
): string | undefined {
  const material = variant.material?.trim();
  const colour = variant.colour?.trim();
  const omitRedundantColour =
    Boolean(group.hasRedundantColours) &&
    Boolean(material) &&
    !options?.includeRedundantColour;
  const parts = [material, omitRedundantColour ? undefined : colour].filter(
    (p): p is string => Boolean(p),
  );
  if (parts.length > 0) {
    return parts.join(' / ');
  }
  if (
    (group.variants.length > 1 || group.isBrandScoped) &&
    variant.label.trim() &&
    variant.label.trim().toLowerCase() !== group.name.trim().toLowerCase()
  ) {
    return variant.label.trim();
  }
  return undefined;
}

/**
 * Filters grouped catalogue products for the storefront:
 * - Excludes any product group where neither `overviewImage` nor any variant
 *   has a valid, non-broken image URL.
 * - When a variant's own image is missing or failed to load (404), falls back
 *   to another valid non-broken image within the same `Parent Product` group.
 */
export function filterVisibleCatalogGroups(
  groups: GroupedCatalogProduct[],
  brokenImageUrls?: ReadonlySet<string>,
): GroupedCatalogProduct[] {
  const resolveUsable = (rawUrl?: string | null): string | undefined => {
    const normalized = normalizeProductImageUrl(rawUrl);
    if (!normalized) return undefined;
    if (brokenImageUrls?.has(normalized)) return undefined;
    return normalized;
  };

  const visibleGroups: GroupedCatalogProduct[] = [];

  for (const group of groups) {
    const usableOverview = resolveUsable(group.overviewImage);
    const usableVariantImages = group.variants
      .map((v) => resolveUsable(v.image ?? v.imageUrl))
      .filter((u): u is string => Boolean(u));
    const usableGroupImage = resolveUsable(group.image ?? group.imageUrl);

    const fallbackImage = usableOverview ?? usableVariantImages[0] ?? usableGroupImage;
    if (!fallbackImage) {
      continue;
    }

    const updatedVariants: ProductVariant[] = group.variants.map((v) => {
      const ownUsable = resolveUsable(v.image ?? v.imageUrl);
      const resolved = ownUsable ?? fallbackImage;
      return {
        ...v,
        image: resolved,
        imageUrl: resolved,
      };
    });

    visibleGroups.push({
      ...group,
      image: fallbackImage,
      imageUrl: fallbackImage,
      overviewImage: updatedVariants.length > 1 ? usableOverview : undefined,
      variants: updatedVariants,
    });
  }

  return visibleGroups;
}

/**
 * Computes category item counts strictly from the currently visible grouped
 * products so filter counts match the exact number of rendered cards.
 */
export function getGroupedCategoryCounts(
  groups: GroupedCatalogProduct[],
): CategoryWithCount[] {
  return CATEGORIES.map((def) => ({
    ...def,
    count: groups.filter((g) => g.category === def.name).length,
  }));
}


