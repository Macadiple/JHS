import { useState } from 'react';
import { X } from 'lucide-react';
import { FEATURED_BRAND_LOGOS, type BrandLogoItem } from '../data/brandLogos';
import type { BrandFilter } from '../data/catalog';
import type { Translations } from '../data/translations';

interface BrandLogoMarqueeProps {
  t: Translations;
  selectedBrand: BrandFilter;
  onSelectBrand: (brand: BrandFilter) => void;
}

export function BrandLogoMarquee({
  t,
  selectedBrand,
  onSelectBrand,
}: BrandLogoMarqueeProps) {
  const [failedLogos, setFailedLogos] = useState<Record<string, boolean>>({});

  if (FEATURED_BRAND_LOGOS.length === 0) {
    return null;
  }

  // Repeat logos inside each half-track so even ultrawide viewports (1440px+)
  // stay completely filled with zero gap during the seamless -50% left loop.
  const repeatCount =
    FEATURED_BRAND_LOGOS.length <= 4
      ? 3
      : FEATURED_BRAND_LOGOS.length <= 8
        ? 2
        : 1;

  const halfTrackItems: BrandLogoItem[] = [];
  for (let i = 0; i < repeatCount; i += 1) {
    halfTrackItems.push(...FEATURED_BRAND_LOGOS);
  }

  const isFeaturedActive = FEATURED_BRAND_LOGOS.some(
    (item) => item.filterKey.toLowerCase() === selectedBrand.toLowerCase(),
  );

  const renderTile = (item: BrandLogoItem, key: string, isDuplicate: boolean) => {
    const isActive = selectedBrand.toLowerCase() === item.filterKey.toLowerCase();
    const hasError = Boolean(failedLogos[item.logo]);

    return (
      <button
        key={key}
        type="button"
        tabIndex={isDuplicate ? -1 : 0}
        data-testid={isDuplicate ? undefined : `brand-marquee-btn-${item.filterKey.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
        aria-pressed={isActive}
        aria-label={`${item.name} — ${t.brands.heading}`}
        onClick={() => onSelectBrand(isActive ? 'All Brands' : item.filterKey)}
        className={`group shrink-0 w-40 sm:w-48 h-20 sm:h-24 bg-white rounded-xl px-3.5 py-2.5 flex items-center justify-center overflow-hidden border transition-all duration-200 cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332] ${
          isActive
            ? 'border-[#1B4332] ring-2 ring-[#1B4332]/20 shadow-md -translate-y-0.5'
            : 'border-[#DDD7C8] hover:border-[#1B4332]/65 hover:shadow-md hover:-translate-y-0.5'
        }`}
      >
        {hasError ? (
          <span className="font-slab font-bold text-sm sm:text-base text-[#161917] tracking-tight text-center">
            {item.name}
          </span>
        ) : (
          <span className="w-full h-full flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.04]">
            <img
              src={item.logo}
              alt={item.name}
              width={160}
              height={72}
              loading="eager"
              decoding="async"
              draggable={false}
              style={{ transform: `scale(${item.scale ?? 1})` }}
              onError={() =>
                setFailedLogos((prev) => ({
                  ...prev,
                  [item.logo]: true,
                }))
              }
              className="max-h-full max-w-full w-auto h-auto object-contain mix-blend-multiply"
            />
          </span>
        )}
      </button>
    );
  };

  return (
    <section
      aria-label={t.brands.heading}
      data-testid="brand-logo-marquee"
      className="no-print bg-[#F7F4EC] border-b border-[#DDD7C8]/80 pt-8 pb-7 sm:pt-10 sm:pb-9"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 mb-5">
          <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
            <h2 className="font-slab font-bold text-xl sm:text-2xl text-[#161917] tracking-tight">
              {t.brands.heading}
            </h2>
            <span className="text-xs sm:text-sm text-[#161917]/60">
              {t.brands.marqueeHint}
            </span>
          </div>

          {isFeaturedActive && (
            <button
              type="button"
              onClick={() => onSelectBrand('All Brands')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C1292E] hover:text-[#9E1E22] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>
                {t.brands.activeFilterPrefix} {selectedBrand}
              </span>
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="underline underline-offset-2">{t.brands.clearFilter}</span>
            </button>
          )}
        </div>

        {/* Seamless Left-Sliding Marquee Viewport with Soft Cream Edge Fades */}
        <div className="relative overflow-hidden py-1.5 -my-1.5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-16 z-10 bg-gradient-to-r from-[#F7F4EC] to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-16 z-10 bg-gradient-to-l from-[#F7F4EC] to-transparent"
          />

          <div className="brand-marquee-track flex w-max items-center">
            <div className="flex items-center gap-3.5 sm:gap-5 pr-3.5 sm:pr-5">
              {halfTrackItems.map((item, idx) =>
                renderTile(item, `primary-${item.filterKey}-${idx}`, idx >= FEATURED_BRAND_LOGOS.length),
              )}
            </div>
            <div
              aria-hidden="true"
              className="flex items-center gap-3.5 sm:gap-5 pr-3.5 sm:pr-5"
            >
              {halfTrackItems.map((item, idx) =>
                renderTile(item, `clone-${item.filterKey}-${idx}`, true),
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
