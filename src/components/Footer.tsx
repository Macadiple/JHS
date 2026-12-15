import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { SHOP_INFO, getGoogleMapsEmbedUrl } from '../data/shopInfo';
import type { Language, Translations } from '../data/translations';
import { JHLogo } from './JHLogo';

interface FooterProps {
  t: Translations;
  language: Language;
}

export function Footer({ t, language }: FooterProps) {
  const shopName = language === 'bn' ? SHOP_INFO.shopNameBn : SHOP_INFO.shopName;
  const fullAddress = language === 'bn' ? SHOP_INFO.fullAddressBn : SHOP_INFO.fullAddress;
  const openDaysText = language === 'bn' ? SHOP_INFO.openDaysBn : SHOP_INFO.openDaysEn;
  const hoursText = language === 'bn' ? SHOP_INFO.hoursBn : SHOP_INFO.hoursEn;
  const closedDayText = language === 'bn' ? SHOP_INFO.closedDayBn : SHOP_INFO.closedDayEn;
  const closedLabelText = language === 'bn' ? SHOP_INFO.closedLabelBn : SHOP_INFO.closedLabelEn;
  const mapEmbedUrl = getGoogleMapsEmbedUrl();

  return (
    <footer
      id="visit"
      data-testid="visit-shop-footer"
      className="no-print bg-[#1B4332] text-[#F7F4EC] border-t border-white/12 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24 sm:pt-12 md:pb-12 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          {/* Left Column (5 cols on desktop): Brand + Unified Hairline-Divided Contact Panel */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <JHLogo size="sm" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E35D61]">
                  {t.footer.eyebrow}
                </p>
                <h2 className="font-slab font-bold text-2xl sm:text-[28px] text-white mt-0.5 tracking-tight leading-tight">
                  {t.footer.heading}
                </h2>
              </div>
            </div>

            {/* Unified Contact Panel: Opening Hours -> Phone & Email -> Shop Address */}
            <div className="bg-[#122D21]/90 border border-white/12 rounded-xl divide-y divide-white/10 text-sm">
              {/* Row 1: Opening Hours */}
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F7F4EC]/60">
                  <Clock className="w-3.5 h-3.5 text-[#E35D61] shrink-0" aria-hidden="true" />
                  <span>{t.footer.hoursLabel}</span>
                </div>
                <dl className="mt-2 space-y-1.5 text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[#F7F4EC]/80 shrink-0">{openDaysText}</dt>
                    <dd className="font-semibold text-white tabular-nums text-right">
                      {hoursText}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[#F7F4EC]/60 shrink-0">{closedDayText}</dt>
                    <dd className="font-semibold text-[#E35D61] text-right">
                      {closedLabelText}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Row 2: Phone & Email */}
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F7F4EC]/60">
                    <Phone className="w-3.5 h-3.5 text-[#E35D61] shrink-0" aria-hidden="true" />
                    <span>{t.footer.phoneLabel}</span>
                  </div>
                  <a
                    href={SHOP_INFO.callHref}
                    className="inline-flex items-center min-h-[32px] mt-1 text-[13px] font-semibold text-white tabular-nums hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F4EC] rounded-sm"
                  >
                    {SHOP_INFO.callNumber}
                  </a>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F7F4EC]/60">
                    <Mail className="w-3.5 h-3.5 text-[#E35D61] shrink-0" aria-hidden="true" />
                    <span>{t.footer.emailLabel}</span>
                  </div>
                  <a
                    href={`mailto:${SHOP_INFO.email}`}
                    className="inline-flex items-center min-h-[32px] mt-1 text-[13px] font-medium text-[#F7F4EC]/90 hover:text-white underline decoration-white/35 hover:decoration-white underline-offset-4 break-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F7F4EC] rounded-sm"
                  >
                    {SHOP_INFO.email}
                  </a>
                </div>
              </div>

              {/* Row 3: Shop Address (below Opening Hours & Phone/Email, directly above Map) */}
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F7F4EC]/60">
                  <MapPin className="w-3.5 h-3.5 text-[#E35D61] shrink-0" aria-hidden="true" />
                  <span>{t.footer.addressLabel}</span>
                </div>
                <p className="mt-1.5 text-[13px] sm:text-sm font-medium text-white leading-snug">
                  {fullAddress}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column (7 cols on desktop): Embedded Google Map pinned to Kabbokash Super Market */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex-1 min-h-[260px] sm:min-h-[300px] lg:min-h-[330px] rounded-xl overflow-hidden border border-white/15 bg-[#122D21]">
              <iframe
                title={t.footer.mapTitle}
                src={mapEmbedUrl}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                data-testid="visit-shop-map"
                className="w-full h-full min-h-[260px] sm:min-h-[300px] lg:min-h-[330px] border-0"
                allowFullScreen
              />
            </div>
          </div>
        </div>

        {/* Bottom Quiet Navigation & Copyright Strip */}
        <div className="mt-8 sm:mt-10 pt-5 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3 md:pr-36 text-xs text-[#F7F4EC]/68">
          <span>
            {shopName} · {t.footer.eyebrow}
          </span>

          <nav aria-label="Footer quick links" className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <a href="#catalog" className="py-1 hover:text-white hover:underline underline-offset-4 whitespace-nowrap">
              {t.footer.linkCatalog}
            </a>
            <a href="#clients" className="py-1 hover:text-white hover:underline underline-offset-4 whitespace-nowrap">
              {t.footer.linkClients}
            </a>
            <a href="#trade-enquiries" className="py-1 hover:text-white hover:underline underline-offset-4 whitespace-nowrap">
              {t.footer.linkTrade}
            </a>
            <a href="#visit" className="py-1 hover:text-white hover:underline underline-offset-4 whitespace-nowrap">
              {t.footer.linkVisit}
            </a>
          </nav>
        </div>
      </div>
    </footer>
  );
}
