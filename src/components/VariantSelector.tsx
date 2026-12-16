import { Check, RotateCcw } from 'lucide-react';
import type { GroupedCatalogProduct, ProductVariant } from '../data/catalog';
import type { Language, Translations } from '../data/translations';
import { toBengaliDigits } from '../utils/catalogLogic';
import {
  getGroupColourOptions,
  getGroupMaterialOptions,
  selectVariantByColour,
  selectVariantByMaterial,
} from '../utils/productGrouping';

interface VariantSelectorProps {
  group: GroupedCatalogProduct;
  activeVariant: ProductVariant;
  isOverviewMode?: boolean;
  onSelectVariant: (variant: ProductVariant) => void;
  onResetOverview?: () => void;
  t: Translations;
  language?: Language;
  compact?: boolean;
  borderless?: boolean;
}

const EXACT_COLOUR_SWATCH_MAP: Record<string, string> = {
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
  silver: 'linear-gradient(135deg, #F8FAFC 0%, #CBD5E1 55%, #94A3B8 100%)',
  chrome: 'linear-gradient(135deg, #FFFFFF 0%, #E2E8F0 45%, #CBD5E1 75%, #94A3B8 100%)',
  'polished chrome':
    'linear-gradient(135deg, #FFFFFF 0%, #E2E8F0 45%, #CBD5E1 75%, #94A3B8 100%)',
  gold: 'linear-gradient(135deg, #F7E79B 0%, #D4AF37 52%, #A67C1E 100%)',
  golden: 'linear-gradient(135deg, #F7E79B 0%, #D4AF37 52%, #A67C1E 100%)',
  brass: 'linear-gradient(135deg, #F7E79B 0%, #D4AF37 52%, #A67C1E 100%)',
  'polished brass': 'linear-gradient(135deg, #F7E79B 0%, #D4AF37 52%, #A67C1E 100%)',
  'antique brass': 'linear-gradient(135deg, #D9B768 0%, #9E7B2F 55%, #6B4F19 100%)',
  'stainless steel': 'linear-gradient(135deg, #E2E8F0 0%, #A0AEC0 50%, #718096 100%)',
  'satin stainless steel': 'linear-gradient(135deg, #E2E8F0 0%, #A0AEC0 50%, #718096 100%)',
  ss: 'linear-gradient(135deg, #E2E8F0 0%, #A0AEC0 50%, #718096 100%)',
  bronze: 'linear-gradient(135deg, #C79A6B 0%, #926239 55%, #5C3A1E 100%)',
  copper: 'linear-gradient(135deg, #DDA068 0%, #B87333 52%, #7D441A 100%)',
  'antique copper': 'linear-gradient(135deg, #DDA068 0%, #B87333 52%, #7D441A 100%)',
  brown: '#7C4A2D',
  orange: '#EA580C',
  pink: '#EC4899',
  purple: '#7E22CE',
  cream: '#F7F4EC',
  ivory: '#FAF7EE',
};

function resolveColourSwatch(rawColour: string): string | undefined {
  const lower = rawColour.trim().toLowerCase();
  if (!lower) return undefined;
  if (EXACT_COLOUR_SWATCH_MAP[lower]) return EXACT_COLOUR_SWATCH_MAP[lower];
  if (lower.includes('chrome')) return EXACT_COLOUR_SWATCH_MAP.chrome;
  if (lower.includes('brass') || lower.includes('gold')) return EXACT_COLOUR_SWATCH_MAP.brass;
  if (lower.includes('copper')) return EXACT_COLOUR_SWATCH_MAP.copper;
  if (lower.includes('bronze')) return EXACT_COLOUR_SWATCH_MAP.bronze;
  if (lower.includes('stainless') || lower.includes('steel') || /\bss\b/.test(lower)) {
    return EXACT_COLOUR_SWATCH_MAP['stainless steel'];
  }
  if (lower.includes('silver')) return EXACT_COLOUR_SWATCH_MAP.silver;
  if (lower.includes('black')) return EXACT_COLOUR_SWATCH_MAP.black;
  if (lower.includes('white')) return EXACT_COLOUR_SWATCH_MAP.white;
  if (lower.includes('red')) return EXACT_COLOUR_SWATCH_MAP.red;
  if (lower.includes('blue')) return EXACT_COLOUR_SWATCH_MAP.blue;
  if (lower.includes('green')) return EXACT_COLOUR_SWATCH_MAP.green;
  if (lower.includes('yellow')) return EXACT_COLOUR_SWATCH_MAP.yellow;
  if (lower.includes('grey') || lower.includes('gray')) return EXACT_COLOUR_SWATCH_MAP.grey;
  if (lower.includes('brown')) return EXACT_COLOUR_SWATCH_MAP.brown;
  if (lower.includes('clear') || lower.includes('transparent')) return EXACT_COLOUR_SWATCH_MAP.clear;
  return undefined;
}

export function VariantSelector({
  group,
  activeVariant,
  isOverviewMode = false,
  onSelectVariant,
  onResetOverview,
  t,
  language = 'en',
  compact = false,
  borderless = false,
}: VariantSelectorProps) {
  if (group.variants.length <= 1) return null;

  const materialOptions = getGroupMaterialOptions(group);
  const colourOptions = getGroupColourOptions(group);

  const hasDistinctVariantLabels =
    new Set(
      group.variants
        .map((v) => v.label.trim().toLowerCase())
        .filter((lbl) => Boolean(lbl) && lbl !== group.name.trim().toLowerCase()),
    ).size > 1;

  const showMaterialRow =
    group.hasMultipleMaterials ||
    (!group.hasMultipleColours && group.variants.length > 1 && hasDistinctVariantLabels);
  const showColourRow = group.hasMultipleColours;
  if (!showMaterialRow && !showColourRow) return null;
  const showResetButton = Boolean(group.overviewImage && !isOverviewMode && onResetOverview);

  const buttonSizing = compact
    ? 'px-2 py-0.5 text-[11px] rounded-[5px]'
    : 'px-2.5 py-1 text-[11px] rounded-md';

  const labelSizing = compact
    ? 'text-[10px] font-semibold uppercase tracking-[0.08em] text-[#161917]/55 shrink-0'
    : 'text-[11px] font-semibold uppercase tracking-[0.08em] text-[#161917]/60 shrink-0';

  const containerClass = compact
    ? 'mt-2 space-y-1.5'
    : borderless
      ? 'space-y-2.5'
      : 'mt-3 pt-3 border-t border-[#DDD7C8]/75 space-y-2';

  const optionCount = showColourRow ? colourOptions.length : group.variants.length;
  const resetPillLabel =
    language === 'bn'
      ? optionCount === 2
        ? 'উভয়'
        : `সব ${toBengaliDigits(optionCount)}টি`
      : `All ${optionCount}`;

  const resetButtonNode = showResetButton ? (
    <button
      type="button"
      data-testid="variant-reset-btn"
      onClick={onResetOverview}
      className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[#C1292E]/40 bg-[#C1292E]/6 hover:bg-[#C1292E] hover:text-white text-[11px] font-semibold text-[#C1292E] transition-colors shrink-0 cursor-pointer"
    >
      <RotateCcw className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
      <span>{resetPillLabel}</span>
    </button>
  ) : null;

  return (
    <div
      data-testid="variant-selector"
      data-overview-mode={isOverviewMode ? 'true' : 'false'}
      className={containerClass}
    >
      {showMaterialRow && (
        <div
          role="group"
          aria-label={`${t.catalog.materialLabel} ${group.name}`}
          className="space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className={labelSizing}>{t.catalog.materialLabel}</span>
            {!showColourRow && resetButtonNode}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {materialOptions.length > 1
              ? materialOptions.map((material) => {
                  const isSelected = !isOverviewMode && activeVariant.material === material;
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
                          selectVariantByMaterial(
                            group,
                            material,
                            isOverviewMode ? undefined : activeVariant.colour,
                          ),
                        )
                      }
                      className={`cursor-pointer border font-semibold transition-all duration-150 whitespace-nowrap inline-flex items-center gap-1 ${buttonSizing} ${
                        isSelected
                          ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332] shadow-xs'
                          : allOutOfStock
                            ? 'bg-[#C1292E]/5 text-[#161917]/75 border-[#C1292E]/30 hover:border-[#C1292E]'
                            : 'bg-[#F7F4EC]/85 text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:bg-white'
                      }`}
                    >
                      <span>{material}</span>
                      {isSelected && (
                        <Check className="w-3 h-3 text-[#F7F4EC] shrink-0" aria-hidden="true" />
                      )}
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
                  const isSelected = !isOverviewMode && activeVariant.id === variant.id;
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
                          ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332] shadow-xs'
                          : variant.isOutOfStock
                            ? 'bg-[#C1292E]/5 text-[#161917]/75 border-[#C1292E]/30 hover:border-[#C1292E]'
                            : 'bg-[#F7F4EC]/85 text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:bg-white'
                      }`}
                    >
                      <span>{variant.label}</span>
                      {isSelected && (
                        <Check className="w-3 h-3 text-[#F7F4EC] shrink-0" aria-hidden="true" />
                      )}
                      {variant.isOutOfStock && !isSelected && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#C1292E] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
          </div>
        </div>
      )}

      {showColourRow && (
        <div
          role="group"
          aria-label={`${t.catalog.colourLabel} ${group.name}`}
          className="space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className={labelSizing}>{t.catalog.colourLabel}</span>
            {resetButtonNode}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {colourOptions.map((colour) => {
              const isSelected = !isOverviewMode && activeVariant.colour === colour;
              const swatch = resolveColourSwatch(colour);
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
                    onSelectVariant(
                      selectVariantByColour(
                        group,
                        colour,
                        isOverviewMode ? undefined : activeVariant.material,
                      ),
                    )
                  }
                  className={`cursor-pointer border font-semibold transition-all duration-150 whitespace-nowrap inline-flex items-center gap-1.5 ${buttonSizing} ${
                    isSelected
                      ? 'bg-[#1B4332] text-[#F7F4EC] border-[#1B4332] shadow-xs ring-1 ring-[#1B4332]/20'
                      : allOutOfStock
                        ? 'bg-[#C1292E]/5 text-[#161917]/75 border-[#C1292E]/30 hover:border-[#C1292E]'
                        : 'bg-[#F7F4EC]/85 text-[#161917] border-[#DDD7C8] hover:border-[#1B4332] hover:bg-white'
                  }`}
                >
                  {swatch && (
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        isSelected
                          ? 'border border-white/80 shadow-xs'
                          : 'border border-black/25'
                      }`}
                      style={{ background: swatch }}
                      aria-hidden="true"
                    />
                  )}
                  <span>{colour}</span>
                  {isSelected && (
                    <Check className="w-3 h-3 text-[#F7F4EC] shrink-0" aria-hidden="true" />
                  )}
                  {allOutOfStock && !isSelected && (
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-[#C1292E] shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
