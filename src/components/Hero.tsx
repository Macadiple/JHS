import { ArrowRight, MapPin } from 'lucide-react';
import type { Translations } from '../data/translations';
import type { CustomerMode } from '../utils/catalogLogic';

interface HeroProps {
  t: Translations;
  customerMode: CustomerMode;
}

export function Hero({ t, customerMode }: HeroProps) {
  return (
    <section
      id="top"
      className="relative hero-backdrop text-[#F7F4EC] overflow-hidden pt-10 sm:pt-14 pb-24 sm:pb-28 md:pb-32"
    >
      {/* Subtle architectural drafting grid overlays */}
      <div className="absolute inset-0 hero-drafting-subgrid pointer-events-none" />
      <div className="absolute inset-0 hero-drafting-grid pointer-events-none" />

      {/* Precision inline SVG hardware blueprint linework */}
      <svg
        className="hidden lg:block absolute right-6 top-8 w-[490px] h-[430px] text-[#F7F4EC]/12 pointer-events-none"
        viewBox="0 0 500 440"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          x="18"
          y="18"
          width="464"
          height="404"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="6 6"
        />
        <circle cx="332" cy="172" r="102" stroke="currentColor" strokeWidth="1.5" />
        <circle
          cx="332"
          cy="172"
          r="76"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <circle cx="332" cy="172" r="22" stroke="#C1292E" strokeOpacity="0.65" strokeWidth="2" />
        <line x1="208" y1="172" x2="456" y2="172" stroke="currentColor" strokeWidth="1" />
        <line x1="332" y1="48" x2="332" y2="296" stroke="currentColor" strokeWidth="1" />

        <rect x="64" y="96" width="112" height="224" stroke="currentColor" strokeWidth="1.5" />
        <line x1="120" y1="96" x2="120" y2="320" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="92" cy="138" r="7.5" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="92" cy="208" r="7.5" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="92" cy="278" r="7.5" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="148" cy="138" r="7.5" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="148" cy="208" r="7.5" stroke="currentColor" strokeWidth="1.2" />
        <circle cx="148" cy="278" r="7.5" stroke="currentColor" strokeWidth="1.2" />

        <line x1="64" y1="346" x2="176" y2="346" stroke="currentColor" strokeWidth="1" />
        <line x1="64" y1="338" x2="64" y2="354" stroke="currentColor" strokeWidth="1" />
        <line x1="176" y1="338" x2="176" y2="354" stroke="currentColor" strokeWidth="1" />
        <line x1="226" y1="346" x2="442" y2="346" stroke="currentColor" strokeWidth="1" />
        <line x1="226" y1="338" x2="226" y2="354" stroke="currentColor" strokeWidth="1" />
        <line x1="442" y1="338" x2="442" y2="354" stroke="currentColor" strokeWidth="1" />
      </svg>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Metadata Line */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 pb-6 mb-7 border-b border-white/15 text-xs tracking-[0.1em] uppercase text-[#F7F4EC]/75">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#E35D61] shrink-0" aria-hidden="true" />
            <span>{t.hero.locationLine}</span>
          </div>
          <span className="text-[#F7F4EC]/70">
            {t.hero.stockedBadge}
          </span>
        </div>

        {/* Main Editorial Headline & Copy */}
        <div className="max-w-3xl">
          <h1 className="font-slab font-bold uppercase tracking-tight leading-[1.06] text-4xl sm:text-5xl md:text-6xl lg:text-[64px]">
            <span className="block text-[#F7F4EC]">{t.hero.headlineLine1}</span>
            <span className="block text-stroke-cream mt-1">{t.hero.headlineLine2}</span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-[#F7F4EC]/85 leading-relaxed max-w-2xl">
            {customerMode === 'trade' ? t.hero.tradeSubheadline : t.hero.retailSubheadline}
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href="#catalog"
              className="inline-flex items-center gap-2.5 bg-[#C1292E] hover:bg-[#9E1E22] text-white font-semibold text-sm px-6 py-3.5 rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F4EC]"
            >
              <span>{t.hero.browseCatalogCta}</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            <a
              href="#trade"
              className="inline-flex items-center gap-2 bg-white/8 hover:bg-white/15 text-[#F7F4EC] border border-[#F7F4EC]/35 font-semibold text-sm px-6 py-3.5 rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F4EC]"
            >
              <span>{t.hero.bulkListCta}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
