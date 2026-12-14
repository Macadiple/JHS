import { useState } from 'react';
import { ClipboardList, Menu, X } from 'lucide-react';
import type { Language, Translations } from '../data/translations';
import type { CustomerMode } from '../utils/catalogLogic';
import { JHLogo } from './JHLogo';

interface NavbarProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  t: Translations;
  customerMode: CustomerMode;
  onModeChange: (mode: CustomerMode) => void;
  quoteCount: number;
  onOpenQuote: () => void;
}

export function Navbar({
  language,
  onLanguageChange,
  t,
  customerMode,
  onModeChange,
  quoteCount,
  onOpenQuote,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: t.nav.catalog, href: '#catalog' },
    { label: t.nav.categories, href: '#categories' },
    { label: t.nav.trade, href: '#trade' },
    { label: t.nav.clients, href: '#clients' },
    { label: t.nav.visit, href: '#visit' },
  ];

  return (
    <header className="no-print sticky top-0 z-30 bg-[#1B4332] text-[#F7F4EC] border-b border-white/12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Left: Brand Lockup */}
        <a
          href="#top"
          aria-label="Janata Hardware Store home"
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F7F4EC] rounded-sm"
        >
          <JHLogo size="sm" />
        </a>

        {/* Center: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden xl:flex items-center gap-6 text-[13px] font-medium text-[#F7F4EC]/85"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 border-b border-transparent hover:text-white hover:border-[#F7F4EC]/70 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F7F4EC]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: EN | বাং toggle + Retail | Trade toggle + Quote List CTA + Mobile Menu */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* EN | বাং Single-Click Smooth Sliding Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={language === 'bn'}
            aria-label={
              language === 'en' ? 'Switch language to Bangla' : 'Switch language to English'
            }
            onClick={() => onLanguageChange(language === 'en' ? 'bn' : 'en')}
            className="relative grid grid-cols-2 items-center min-w-[78px] bg-[#122D21] p-0.5 rounded-full border border-white/18 cursor-pointer hover:border-white/35 active:scale-[0.96] transition-[transform,border-color] duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F4EC]"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-[#F7F4EC] shadow-[0_1px_3px_rgba(0,0,0,0.28)] will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                language === 'bn' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <span
              className={`relative z-10 px-2.5 py-1 text-center text-[11px] font-semibold transition-colors duration-200 whitespace-nowrap ${
                language === 'en' ? 'text-[#161917]' : 'text-[#F7F4EC]/80'
              }`}
            >
              EN
            </span>
            <span
              className={`relative z-10 px-2.5 py-1 text-center text-[11px] font-semibold transition-colors duration-200 whitespace-nowrap ${
                language === 'bn' ? 'text-[#161917]' : 'text-[#F7F4EC]/80'
              }`}
            >
              বাং
            </span>
          </button>

          {/* Retail | Trade Single-Click Smooth Sliding Switch */}
          <button
            type="button"
            role="switch"
            aria-checked={customerMode === 'trade'}
            aria-label={
              customerMode === 'retail'
                ? 'Switch buyer mode to Trade'
                : 'Switch buyer mode to Retail'
            }
            onClick={() => onModeChange(customerMode === 'retail' ? 'trade' : 'retail')}
            className="hidden md:grid relative grid-cols-2 items-center min-w-[118px] bg-[#122D21] p-0.5 rounded-md border border-white/15 cursor-pointer hover:border-white/35 active:scale-[0.96] transition-[transform,border-color] duration-150 select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F4EC]"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-[4px] bg-[#F7F4EC] shadow-[0_1px_3px_rgba(0,0,0,0.28)] will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                customerMode === 'trade' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <span
              className={`relative z-10 px-2.5 py-1 text-center text-xs font-medium transition-colors duration-200 whitespace-nowrap ${
                customerMode === 'retail' ? 'text-[#161917]' : 'text-[#F7F4EC]/75'
              }`}
            >
              {t.nav.retail}
            </span>
            <span
              className={`relative z-10 px-2.5 py-1 text-center text-xs font-medium transition-colors duration-200 whitespace-nowrap ${
                customerMode === 'trade' ? 'text-[#161917]' : 'text-[#F7F4EC]/75'
              }`}
            >
              {t.nav.tradeMode}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenQuote}
            aria-label={`Open Quote List (${quoteCount} ${quoteCount === 1 ? 'item' : 'items'})`}
            className="inline-flex items-center gap-2 bg-[#C1292E] hover:bg-[#9E1E22] text-white text-xs sm:text-[13px] font-semibold px-3 sm:px-3.5 py-2 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F4EC]"
          >
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t.nav.quoteList}</span>
            <span
              data-testid="quote-count-badge"
              className="tabular-nums bg-white text-[#C1292E] text-[11px] font-bold px-1.5 py-0.5 rounded min-w-[20px] text-center leading-none"
            >
              {quoteCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="xl:hidden inline-flex items-center justify-center w-10 h-10 rounded-md text-[#F7F4EC] hover:bg-[#122D21] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F4EC]"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden z-40 bg-[#122D21] border-t border-white/10 px-4 py-4 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10 md:hidden">
            <span className="text-xs font-medium text-[#F7F4EC]/75">{t.nav.buyerMode}</span>
            <button
              type="button"
              role="switch"
              aria-checked={customerMode === 'trade'}
              aria-label={
                customerMode === 'retail'
                  ? 'Switch buyer mode to Trade'
                  : 'Switch buyer mode to Retail'
              }
              onClick={() => onModeChange(customerMode === 'retail' ? 'trade' : 'retail')}
              className="relative grid grid-cols-2 items-center min-w-[124px] bg-[#1B4332] p-0.5 rounded-md border border-white/15 cursor-pointer hover:border-white/35 active:scale-[0.96] transition-[transform,border-color] duration-150 select-none"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-[4px] bg-[#F7F4EC] shadow-[0_1px_3px_rgba(0,0,0,0.28)] will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  customerMode === 'trade' ? 'translate-x-full' : 'translate-x-0'
                }`}
              />
              <span
                className={`relative z-10 px-3 py-1.5 text-center text-xs font-medium transition-colors duration-200 whitespace-nowrap ${
                  customerMode === 'retail' ? 'text-[#161917]' : 'text-[#F7F4EC]/80'
                }`}
              >
                {t.nav.retail}
              </span>
              <span
                className={`relative z-10 px-3 py-1.5 text-center text-xs font-medium transition-colors duration-200 whitespace-nowrap ${
                  customerMode === 'trade' ? 'text-[#161917]' : 'text-[#F7F4EC]/80'
                }`}
              >
                {t.nav.tradeMode}
              </span>
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2.5 text-sm font-medium text-[#F7F4EC] bg-white/5 hover:bg-white/10 rounded-md transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
