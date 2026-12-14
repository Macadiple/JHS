import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { getWhatsAppContactInfo, SHOP_WHATSAPP_NUMBER, STORE_INFO } from '../config/store';
import type { Language, Translations } from '../data/translations';
import { JHLogo } from './JHLogo';

interface FooterProps {
  t: Translations;
  language: Language;
}

export function Footer({ t, language }: FooterProps) {
  const whatsAppContact = getWhatsAppContactInfo(SHOP_WHATSAPP_NUMBER);
  const openDaysText = language === 'bn' ? STORE_INFO.openDaysBn : STORE_INFO.openDaysEn;
  const hoursText = language === 'bn' ? STORE_INFO.hoursBn : STORE_INFO.hoursEn;
  const closedDayText = language === 'bn' ? STORE_INFO.closedDayBn : STORE_INFO.closedDayEn;
  const closedLabelText =
    language === 'bn' ? STORE_INFO.closedLabelBn : STORE_INFO.closedLabelEn;
  const addressText = language === 'bn' ? STORE_INFO.addressBn : STORE_INFO.address;

  return (
    <footer
      id="visit"
      className="no-print bg-[#1B4332] text-[#F7F4EC] border-t border-white/12"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand Summary */}
          <div className="md:col-span-4 space-y-4">
            <JHLogo size="md" />
            <p className="text-sm text-[#F7F4EC]/78 leading-relaxed">
              {t.footer.shopSummary}
            </p>
          </div>

          {/* Verified Shop Visit Details */}
          <div className="md:col-span-5 space-y-4">
            <h2 className="font-slab font-bold text-lg text-white">
              {t.footer.visitHeading}
            </h2>

            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="w-4 h-4 text-[#E35D61] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="font-medium text-white">{addressText}</div>
              </div>

              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#E35D61] shrink-0" aria-hidden="true" />
                <a
                  href={`mailto:${STORE_INFO.email}`}
                  className="font-medium text-[#F7F4EC] underline underline-offset-4 hover:text-white cursor-pointer break-all"
                >
                  {STORE_INFO.email}
                </a>
              </div>

              {/* Verified Phone / WhatsApp & Opening Hours */}
              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2.5">
                <div className="min-w-0 px-3.5 py-2.5 rounded-md bg-[#122D21] border border-white/15">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F7F4EC]/60">
                    <Phone className="w-3 h-3 text-[#E35D61] shrink-0" aria-hidden="true" />
                    <span>{t.footer.phoneLabel}</span>
                  </div>
                  {whatsAppContact.href ? (
                    <div className="mt-1.5 min-w-0">
                      <a
                        href={whatsAppContact.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block max-w-full text-sm font-semibold text-white tabular-nums hover:underline cursor-pointer truncate"
                      >
                        {whatsAppContact.display}
                      </a>
                    </div>
                  ) : (
                    <div className="mt-1.5 text-xs font-medium text-[#F7F4EC]/80">
                      {whatsAppContact.display}
                    </div>
                  )}
                </div>

                <div className="min-w-0 px-3.5 py-2.5 rounded-md bg-[#122D21] border border-white/15">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F7F4EC]/60">
                    <Clock className="w-3 h-3 text-[#E35D61] shrink-0" aria-hidden="true" />
                    <span>{t.footer.hoursLabel}</span>
                  </div>
                  <dl className="mt-1.5 space-y-1 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-[#F7F4EC]/75 font-medium shrink-0">{openDaysText}</dt>
                      <dd className="font-semibold text-white tabular-nums text-right">
                        {hoursText}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-[#F7F4EC]/60 shrink-0">{closedDayText}</dt>
                      <dd className="font-medium text-[#E35D61] text-right">
                        {closedLabelText}
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </div>

          {/* Section Links */}
          <div className="md:col-span-3 space-y-3">
            <h2 className="font-slab font-bold text-lg text-white">
              {t.footer.linksHeading}
            </h2>
            <ul className="space-y-2.5 text-sm text-[#F7F4EC]/80">
              <li>
                <a href="#catalog" className="hover:text-white hover:underline">
                  {t.footer.linkCatalog}
                </a>
              </li>
              <li>
                <a href="#categories" className="hover:text-white hover:underline">
                  {t.footer.linkCategories}
                </a>
              </li>
              <li>
                <a href="#trade" className="hover:text-white hover:underline">
                  {t.footer.linkTrade}
                </a>
              </li>
              <li>
                <a href="#clients" className="hover:text-white hover:underline">
                  {t.footer.linkClients}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/12 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F7F4EC]/60">
          <span>
            {language === 'bn' ? STORE_INFO.nameBn : STORE_INFO.name} · {addressText}
          </span>
        </div>
      </div>
    </footer>
  );
}
