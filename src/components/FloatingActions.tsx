import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { buildShopWhatsAppUrl } from '../data/shopInfo';
import type { Translations } from '../data/translations';

interface FloatingActionsProps {
  t: Translations;
}

export function FloatingActions({ t }: FloatingActionsProps) {
  const [tradeInView, setTradeInView] = useState(false);
  const whatsAppHref = buildShopWhatsAppUrl(t.floating.whatsappGreeting);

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

  return (
    <a
      href={whatsAppHref}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="floating-whatsapp-btn"
      data-hidden-by-trade={tradeInView ? 'true' : 'false'}
      aria-label={t.floating.whatsappAria}
      aria-hidden={tradeInView}
      tabIndex={tradeInView ? -1 : 0}
      className={`no-print fixed bottom-4 right-4 md:bottom-6 md:right-6 z-40 inline-flex items-center justify-center w-12 h-12 md:w-auto md:h-auto md:gap-2.5 md:px-4 md:py-3 rounded-full bg-[#1B4332] hover:bg-[#122D21] text-white border border-white/25 shadow-xl shadow-[#161917]/25 text-sm font-semibold transition-all duration-250 ${
        tradeInView
          ? 'opacity-0 pointer-events-none translate-y-2'
          : 'opacity-100 translate-y-0 hover:-translate-y-0.5'
      }`}
    >
      <MessageCircle className="w-5 h-5 text-[#7AD0A6] shrink-0" aria-hidden="true" />
      <span className="hidden md:inline">{t.floating.whatsappLabel}</span>
    </a>
  );
}
