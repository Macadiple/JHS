import type { GroupedCatalogProduct, ProductVariant } from '../data/catalog';
import type { Translations } from '../data/translations';
import {
  getGroupColourOptions,
  getGroupMaterialOptions,
  selectVariantByColour,
  selectVariantByMaterial,
} from '../utils/productGrouping';

interface VariantSelectorProps {
  group: GroupedCatalogProduct;
  activeVariant: ProductVariant;
  onSelectVariant: (variant: ProductVariant) => void;
  t: Translations;
  compact?: boolean;
  borderless?: boolean;
}

const COLOUR_SWATCH_MAP: Record<string, string> = {
  clear: 'linear-gradient(135deg, #ffffff 45%, #e5e7eb 55%)',
  transparent: 'linear-gradient(135deg, #ffffff 45%, #e5e7eb 55%)',
  white: '#FFFFFF',
  'gloss white': '#FFFFFF',
  black: '#161917',
  'matte black': '#262927',
  'gloss black': '#111312',
  red: '#C1292E',
  blue: '#1D4ED8',
  green: '#1B4332',
  yellow: '#EAB308',
  grey: '#6B7280',
  gray: '#6B7280',
  silver: '#CBD5E1',
  chrome: '#E2E8F0',
  gold: '#D4AF37',
  golden: '#D4AF37',
  brass: '#B89541',
  bronze: '#926239',
  copper: '#B87333',
  brown: '#7C4A2D',
  orange: '#EA580C',
  pink: '#EC4899',
  purple: '#7E22CE',
  cream: '#F7F4EC',
  ivory: '#FAF7EE',
};

export function VariantSelector({
  group,
  activeVariant,
  onSelectVariant,
  t,
  compact = false,
  borderless = false,
}: VariantSelectorProps) {
  if (group.variants.length <= 1) return null;

  const materialOptions = getGroupMaterialOptions(group);
  const colourOptions = getGroupColourOptions(group);

  const showMaterialRow =
    group.hasMultipleMaterials || (!group.hasMultipleColours && group.variants.length > 1);
  const showColourRow = group.hasMultipleColours;

  const buttonSizing = compact
    ? 'px-2 py-0.5 text-[11px] rounded-[5px]'
    : 'px-2.5 py-1 text-[11px] rounded-md';

  const labelSizing = compact
    ? 'text-[10px] font-semibold uppercase tracking-[0.08em] text-[#161917]/55 shrink-0'
    : 'text-[11px] font-semibold uppercase tracking-[0.08em] text-[#161917]/60 shrink-0';

  const containerClass = compact
    ? 'mt-2 space-y-1.5'
    : borderless
      ? 'space-y-2'
      : 'mt-3 pt-3 border-t border-[#DDD7C8]/75 space-y-2';

  return (
    <div
      data-testid="variant-selector"
      className={containerClass}
    >
      {showMaterialRow && (
        <div
          role="group"
          aria-label={`${t.catalog.materialLabel} ${group.name}`}
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className={labelSizing}>{t.catalog.materialLabel}</span>
          {materialOptions.length > 1
            ? materialOptions.map((material) => {
                const isSelected = activeVariant.material === material;
                const matchingVariants = group.variants.filter((v) => v.material === material);
                const allOutOfStock =
                  matchingVariants.length > 0 && matchingVariants.every((v) => v.isOutOfStock);

                return (
                  <button
                    key={material}
                    type="button"
                    data-testid="variant-pill"
                    data-variant-value={material}
                    aria-pressed={isSelected}
                    onClick={() =>
                      onSelectVariant(
                        selectVariantByMaterial(group, material, activeVariant.colour),
                      )
                    }
                    className={`cursor-pointer border font-semibold transition-all duration-150 whitespace-nowrap inline-flex items-center gap-1 ${buttonSizing} ${
                      isSelected
                        ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332]'
                        : allOutOfStock
                          ? 'bg-[#C1292E]/5 text-[#161917]/75 border-[#C1292E]/30 hover:border-[#C1292E]'
                          : 'bg-[#F7F4EC]/85 text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:bg-white'
                    }`}
                  >
                    <span>{material}</span>
                    {allOutOfStock && !isSelected && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-[#C1292E] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })
            : group.variants.map((variant) => {
                const isSelected = activeVariant.id === variant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    data-testid="variant-pill"
                    data-variant-value={variant.label}
                    aria-pressed={isSelected}
                    onClick={() => onSelectVariant(variant)}
                    className={`cursor-pointer border font-semibold transition-all duration-150 whitespace-nowrap inline-flex items-center gap-1 ${buttonSizing} ${
                      isSelected
                        ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332]'
                        : variant.isOutOfStock
                          ? 'bg-[#C1292E]/5 text-[#161917]/75 border-[#C1292E]/30 hover:border-[#C1292E]'
                          : 'bg-[#F7F4EC]/85 text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:bg-white'
                    }`}
                  >
                    <span>{variant.label}</span>
                  </button>
                );
              })}
        </div>
      )}

      {showColourRow && (
        <div
          role="group"
          aria-label={`${t.catalog.colourLabel} ${group.name}`}
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className={labelSizing}>{t.catalog.colourLabel}</span>
          {colourOptions.map((colour) => {
            const isSelected = activeVariant.colour === colour;
            const swatch = COLOUR_SWATCH_MAP[colour.toLowerCase()];
            const matchingVariants = group.variants.filter((v) => v.colour === colour);
            const allOutOfStock =
              matchingVariants.length > 0 && matchingVariants.every((v) => v.isOutOfStock);

            return (
              <button
                key={colour}
                type="button"
                data-testid="variant-colour-pill"
                data-variant-value={colour}
                aria-pressed={isSelected}
                onClick={() =>
                  onSelectVariant(selectVariantByColour(group, colour, activeVariant.material))
                }
                className={`cursor-pointer border font-semibold transition-all duration-150 whitespace-nowrap inline-flex items-center gap-1.5 ${buttonSizing} ${
                  isSelected
                    ? 'bg-[#161917] text-[#F7F4EC] border-[#161917]'
                    : allOutOfStock
                      ? 'bg-[#C1292E]/5 text-[#161917]/75 border-[#C1292E]/30 hover:border-[#C1292E]'
                      : 'bg-[#F7F4EC]/85 text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:bg-white'
                }`}
              >
                {swatch && (
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/20 shrink-0"
                    style={{ background: swatch }}
                    aria-hidden="true"
                  />
                )}
                <span>{colour}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
