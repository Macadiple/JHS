import { ClipboardList, MessageCircle, Phone } from 'lucide-react';
import { SHOP_INFO, buildShopWhatsAppUrl } from '../data/shopInfo';
import type { Translations } from '../data/translations';

interface FloatingActionsProps {
  t: Translations;
  quoteCount: number;
  onOpenQuote: () => void;
}

export function FloatingActions({ t, quoteCount, onOpenQuote }: FloatingActionsProps) {
  const whatsAppHref = buildShopWhatsAppUrl(t.floating.whatsappGreeting);

  return (
    <>
      {/* Desktop (>= 768px): Clean Floating WhatsApp Button Bottom-Right */}
      <a
        href={whatsAppHref}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="desktop-floating-whatsapp"
        aria-label={t.floating.whatsappAria}
        className="no-print hidden md:inline-flex fixed bottom-6 right-6 z-40 items-center gap-2.5 bg-[#1B4332] hover:bg-[#122D21] text-white border border-white/25 shadow-xl shadow-[#161917]/25 px-4 py-3 rounded-full text-sm font-semibold transition-all hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4332]"
      >
        <MessageCircle className="w-5 h-5 text-[#7AD0A6] shrink-0" aria-hidden="true" />
        <span>{t.floating.whatsappLabel}</span>
      </a>

      {/* Mobile (< 768px): Sticky Bottom Action Bar (Call | WhatsApp | Quote List) */}
      <div
        data-testid="mobile-sticky-bar"
        aria-label="Quick contact and quote actions"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#1B4332]/98 backdrop-blur-sm border-t border-white/15 px-3 py-2 shadow-[0_-6px_20px_rgba(22,25,23,0.22)]"
      >
        <div className="grid grid-cols-3 gap-2 max-w-lg mx-auto">
          <a
            href={SHOP_INFO.callHref}
            className="min-h-[46px] inline-flex items-center justify-center gap-1.5 bg-[#122D21] active:bg-[#0D2118] text-[#F7F4EC] border border-white/18 rounded-md text-xs font-semibold px-2 whitespace-nowrap"
          >
            <Phone className="w-4 h-4 text-[#E35D61] shrink-0" aria-hidden="true" />
            <span>{t.floating.callLabel}</span>
          </a>

          <a
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[46px] inline-flex items-center justify-center gap-1.5 bg-[#122D21] active:bg-[#0D2118] text-[#F7F4EC] border border-white/18 rounded-md text-xs font-semibold px-2 whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4 text-[#7AD0A6] shrink-0" aria-hidden="true" />
            <span>{t.floating.whatsappLabel}</span>
          </a>

          <button
            type="button"
            onClick={onOpenQuote}
            aria-label={`Open Quote List (${quoteCount} ${quoteCount === 1 ? 'item' : 'items'})`}
            className="min-h-[46px] inline-flex items-center justify-center gap-1.5 bg-[#C1292E] active:bg-[#9E1E22] text-white rounded-md text-xs font-semibold px-2 whitespace-nowrap"
          >
            <ClipboardList className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t.floating.quoteLabel}</span>
            <span
              data-testid="mobile-quote-count-badge"
              className="tabular-nums bg-white text-[#C1292E] text-[10px] font-bold px-1.5 py-0.5 rounded min-w-[18px] text-center leading-none"
            >
              {quoteCount}
            </span>
          </button>
        </div>
      </div>
    </>
  );
}
