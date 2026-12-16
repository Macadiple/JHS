import { useEffect, useState } from 'react';
import { ArrowUp, ClipboardList, MessageCircle } from 'lucide-react';
import { buildShopWhatsAppUrl } from '../data/shopInfo';
import type { Language, Translations } from '../data/translations';
import { toBengaliDigits } from '../utils/catalogLogic';

interface FloatingActionsProps {
  t: Translations;
  language: Language;
  quoteCount: number;
  onOpenQuote: () => void;
}

export function FloatingActions({
  t,
  language,
  quoteCount,
  onOpenQuote,
}: FloatingActionsProps) {
  const [tradeInView, setTradeInView] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const whatsAppHref = buildShopWhatsAppUrl(t.floating.whatsappGreeting);
  const hasQuoteItems = quoteCount > 0;

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const tradeEl = document.getElementById('trade-enquiries');
    if (!tradeEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setTradeInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.15 },
    );

    observer.observe(tradeEl);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => {
      const threshold = window.innerHeight * 1.5;
      setShowBackToTop(window.scrollY > threshold);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const handleBackToTop = () => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const formattedCount = language === 'bn' ? toBengaliDigits(quoteCount) : String(quoteCount);

  return (
    <>
      {/* Right-hand stacked floating actions: Back to Top above WhatsApp, lifted on mobile when sticky quote bar is active */}
      <div
        className={`no-print fixed right-4 md:right-6 z-40 flex flex-col items-end gap-2.5 transition-[bottom] duration-200 ${
          hasQuoteItems ? 'bottom-[74px] md:bottom-6' : 'bottom-4 md:bottom-6'
        }`}
      >
        <button
          type="button"
          onClick={handleBackToTop}
          data-testid="back-to-top-btn"
          aria-label={t.floating.backToTopAria}
          title={t.floating.backToTopAria}
          aria-hidden={!showBackToTop}
          tabIndex={showBackToTop ? 0 : -1}
          className={`inline-flex items-center justify-center w-11 h-11 rounded-full bg-white hover:bg-[#1B4332] text-[#1B4332] hover:text-[#F7F4EC] border border-[#DDD7C8] shadow-lg shadow-[#161917]/15 transition-all duration-200 cursor-pointer ${
            showBackToTop
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 pointer-events-none translate-y-2'
          }`}
        >
          <ArrowUp className="w-5 h-5 shrink-0" aria-hidden="true" />
        </button>

        <a
          href={whatsAppHref}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="floating-whatsapp-btn"
          data-hidden-by-trade={tradeInView ? 'true' : 'false'}
          aria-label={t.floating.whatsappAria}
          aria-hidden={tradeInView}
          tabIndex={tradeInView ? -1 : 0}
          className={`inline-flex items-center justify-center w-12 h-12 md:w-auto md:h-auto md:gap-2.5 md:px-4 md:py-3 rounded-full bg-[#1B4332] hover:bg-[#122D21] text-white border border-white/25 shadow-xl shadow-[#161917]/25 text-sm font-semibold transition-all duration-250 ${
            tradeInView
              ? 'opacity-0 pointer-events-none translate-y-2'
              : 'opacity-100 translate-y-0 hover:-translate-y-0.5'
          }`}
        >
          <MessageCircle className="w-5 h-5 text-[#7AD0A6] shrink-0" aria-hidden="true" />
          <span className="hidden md:inline">{t.floating.whatsappLabel}</span>
        </a>
      </div>

      {/* Mobile Sticky Bottom Quote Bar (< 768px, visible once Quote List has >= 1 item) */}
      {hasQuoteItems && (
        <div
          data-testid="mobile-quote-bar"
          className="no-print fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#1B4332] border-t border-white/15 shadow-[0_-4px_16px_rgba(22,25,23,0.2)] px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]"
        >
          <button
            type="button"
            onClick={onOpenQuote}
            className="w-full min-h-[44px] bg-[#C1292E] hover:bg-[#9E1E22] text-white font-semibold text-sm rounded-md px-4 py-2.5 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer tabular-nums"
          >
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {t.floating.viewQuoteBar} ({formattedCount})
            </span>
          </button>
        </div>
      )}
    </>
  );
}
