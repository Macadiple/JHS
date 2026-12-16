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
      className="relative bg-[#1B4332] text-[#F7F4EC] overflow-hidden pt-5 sm:pt-7 pb-7 sm:pb-9"
    >
      {/* Full-bleed hardware store interior background photo */}
      <img
        src="/hero-bg.jpg"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
      />

      {/* Mobile top-to-bottom Deep Forest Green (#1B4332) readability overlay (~88% to ~58%) */}
      <div
        aria-hidden="true"
        className="md:hidden absolute inset-0 pointer-events-none bg-[linear-gradient(180deg,rgba(27,67,50,0.88)_0%,rgba(27,67,50,0.74)_56%,rgba(27,67,50,0.58)_100%)]"
      />

      {/* Desktop left-to-right Deep Forest Green (#1B4332) gradient (~95% left, ~75% middle, ~28% right) */}
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-0 pointer-events-none bg-[linear-gradient(90deg,rgba(27,67,50,0.95)_0%,rgba(27,67,50,0.90)_32%,rgba(27,67,50,0.75)_52%,rgba(27,67,50,0.36)_80%,rgba(27,67,50,0.28)_100%)]"
      />

      {/* Subtle bottom fade for clean transition into the section below */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[linear-gradient(0deg,rgba(27,67,50,0.62)_0%,rgba(27,67,50,0.16)_26%,rgba(27,67,50,0)_52%)]"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Metadata Line */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 pb-3 mb-4 border-b border-white/15 text-[11px] sm:text-xs tracking-[0.1em] uppercase text-[#F7F4EC]/80">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#F7F4EC]/80 shrink-0" aria-hidden="true" />
            <span>{t.hero.locationLine}</span>
          </div>
        </div>

        {/* Main Editorial Headline & Copy */}
        <div className="max-w-4xl">
          <h1 className="font-slab font-bold uppercase tracking-tight leading-[1.04] text-[40px] sm:text-[54px] lg:text-[72px]">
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
