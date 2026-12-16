import { useEffect, useRef, useState } from 'react';
import { ClipboardList, Menu, Phone, X } from 'lucide-react';
import { SHOP_INFO } from '../data/shopInfo';
import type { Language, Translations } from '../data/translations';
import { toBengaliDigits } from '../utils/catalogLogic';
import { JHLogo } from './JHLogo';

interface NavbarProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  t: Translations;
  quoteCount: number;
  onOpenQuote: () => void;
}

export function Navbar({
  language,
  onLanguageChange,
  t,
  quoteCount,
  onOpenQuote,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [mobileMenuOpen]);

  const formattedQuoteCount =
    language === 'bn' ? toBengaliDigits(quoteCount) : String(quoteCount);

  const navLinks = [
    { label: t.nav.catalog, href: '#catalog' },
    { label: t.nav.clients, href: '#clients' },
    { label: t.nav.trade, href: '#trade-enquiries' },
    { label: t.nav.visit, href: '#visit' },
  ];

  return (
    <header
      ref={headerRef}
      className="no-print sticky top-0 z-30 bg-[#1B4332] text-[#F7F4EC] border-b border-white/12"
    >
      <div className="max-w-7xl mx-auto px-3 md:px-4 lg:px-8 h-16 max-h-16 flex items-center justify-between gap-2 lg:gap-4">
        {/* Left: Brand Lockup */}
        <a
          href="#top"
          aria-label="Janata Hardware Store home"
          className="shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F7F4EC] rounded-sm"
        >
          <JHLogo size="sm" />
        </a>

        {/* Center: Single-row navigation links (Desktop & Tablet >= 768px) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-3 lg:gap-6 text-xs lg:text-[13px] font-medium text-[#F7F4EC]/85"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1.5 border-b border-transparent hover:text-white hover:border-[#F7F4EC]/75 transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right: EN/বাং Toggle + Quote List + Mobile Hamburger */}
        <div className="flex items-center gap-1.5 lg:gap-2.5 shrink-0">

          {/* EN | বাং Single-Click Smooth Sliding Switch */}
          <button
            type="button"
            role="switch"
            data-testid="lang-toggle-btn"
            aria-checked={language === 'bn'}
            aria-label={
              language === 'en' ? 'Switch language to Bangla' : 'Switch language to English'
            }
            onClick={() => onLanguageChange(language === 'en' ? 'bn' : 'en')}
            className="relative grid grid-cols-2 items-center min-w-[64px] lg:min-w-[76px] min-h-[36px] bg-[#122D21] p-0.5 rounded-full border border-white/20 cursor-pointer hover:border-white/40 active:scale-[0.96] transition-[transform,border-color] duration-150 select-none"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-[#F7F4EC] shadow-[0_1px_3px_rgba(0,0,0,0.28)] will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                language === 'bn' ? 'translate-x-full' : 'translate-x-0'
              }`}
            />
            <span
              className={`relative z-10 px-1.5 lg:px-2.5 py-1 text-center text-[11px] font-semibold transition-colors duration-200 whitespace-nowrap ${
                language === 'en' ? 'text-[#161917]' : 'text-[#F7F4EC]/85'
              }`}
            >
              EN
            </span>
            <span
              className={`relative z-10 px-1.5 lg:px-2.5 py-1 text-center text-[11px] font-semibold transition-colors duration-200 whitespace-nowrap ${
                language === 'bn' ? 'text-[#161917]' : 'text-[#F7F4EC]/85'
              }`}
            >
              বাং
            </span>
          </button>

          <button
            type="button"
            data-testid="header-quote-btn"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenQuote();
            }}
            aria-label={`Open Quote List (${quoteCount} ${quoteCount === 1 ? 'item' : 'items'})`}
            className="inline-flex items-center gap-1.5 min-h-[38px] lg:min-h-[40px] bg-[#C1292E] hover:bg-[#9E1E22] text-white text-xs lg:text-[13px] font-semibold px-2.5 lg:px-3.5 py-1.5 lg:py-2 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden lg:inline">{t.nav.quoteList}</span>
            <span
              data-testid="quote-count-badge"
              className="tabular-nums bg-white text-[#C1292E] text-[11px] font-bold px-1.5 py-0.5 rounded min-w-[20px] text-center leading-none"
            >
              {formattedQuoteCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t.nav.closeMenu : t.nav.openMenu}
            className="md:hidden inline-flex items-center justify-center w-10 min-h-[44px] rounded-md text-[#F7F4EC] hover:bg-[#122D21] transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer (< 768px) */}
      {mobileMenuOpen && (
        <div
          data-testid="mobile-nav-drawer"
          className="md:hidden z-40 bg-[#122D21] border-t border-white/10 px-4 py-4 space-y-3"
        >
          <nav aria-label="Mobile navigation" className="grid grid-cols-1 gap-2">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[44px] flex items-center px-3.5 py-2.5 text-sm font-medium text-[#F7F4EC] bg-white/8 hover:bg-white/14 rounded-md transition-colors"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="pt-2 border-t border-white/10">
            <a
              href={SHOP_INFO.callHref}
              data-testid="mobile-drawer-call-link"
              className="min-h-[44px] w-full flex items-center justify-center gap-2 bg-[#1B4332] hover:bg-[#1B4332]/80 border border-white/20 text-[#F7F4EC] font-semibold text-sm px-4 py-2.5 rounded-md transition-colors tabular-nums"
            >
              <Phone className="w-4 h-4 text-[#F7F4EC]/85" aria-hidden="true" />
              <span>
                {t.nav.callShop}: {SHOP_INFO.callNumber}
              </span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
