import type { ReactNode } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import type { Translations } from '../data/translations';

interface HeroProps {
  t: Translations;
  children?: ReactNode;
}

export function Hero({ t, children }: HeroProps) {
  return (
    <section
      id="top"
      data-testid="hero-section"
      className="relative hero-backdrop text-[#F7F4EC] overflow-hidden pt-5 sm:pt-7 pb-7 sm:pb-9"
    >
      {/* Subtle architectural drafting grid overlays */}
      <div className="absolute inset-0 hero-drafting-subgrid pointer-events-none" />
      <div className="absolute inset-0 hero-drafting-grid pointer-events-none" />

      {/* Lower-contrast inline SVG hardware blueprint linework (desktop >= 1024px only) */}
      <svg
        className="hidden lg:block absolute right-6 top-6 w-[460px] h-[390px] text-[#F7F4EC]/[0.06] pointer-events-none"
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
        <circle cx="332" cy="172" r="22" stroke="#C1292E" strokeOpacity="0.28" strokeWidth="1.5" />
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
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 pb-3 mb-4 border-b border-white/15 text-[11px] sm:text-xs tracking-[0.1em] uppercase text-[#F7F4EC]/80">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#F7F4EC]/80 shrink-0" aria-hidden="true" />
            <span>{t.hero.locationLine}</span>
          </div>
        </div>

        {/* Main Editorial Headline & Copy */}
        <div className="max-w-3xl">
          <h1 className="font-slab font-bold uppercase tracking-tight leading-[1.06] text-3xl sm:text-5xl lg:text-[56px]">
            <span className="block text-[#F7F4EC]">{t.hero.headlineLine1}</span>
            <span className="inline-block text-[#F7F4EC] border-b-4 border-[#C1292E] pb-1 mt-1">
              {t.hero.headlineLine2}
            </span>
          </h1>

          <p className="mt-4 text-sm sm:text-base text-[#F7F4EC]/88 leading-relaxed max-w-2xl">
            {t.hero.subheadline}
          </p>

          {/* Quiet text/ghost secondary link (single primary #C1292E CTA lives inside FIND HARDWARE card) */}
          <div className="mt-4 flex items-center">
            <a
              href="#trade-enquiries"
              data-testid="hero-trade-link"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F7F4EC]/90 hover:text-white underline underline-offset-4 decoration-[#F7F4EC]/40 hover:decoration-white py-1 transition-colors"
            >
              <span>{t.hero.tradeEnquiryCta}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Embedded FIND HARDWARE Search Bar completely inside the green Hero */}
        {children}
      </div>
    </section>
  );
}
