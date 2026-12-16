import { useEffect, useRef, useState } from 'react';
import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { SHOP_INFO, getGoogleMapsEmbedUrl } from '../data/shopInfo';
import type { Language, Translations } from '../data/translations';
import { getDhakaShopStatus } from '../utils/dhakaHours';
import { JHLogo } from './JHLogo';

interface FooterProps {
  t: Translations;
  language: Language;
}

export function Footer({ t, language }: FooterProps) {
  const [dhakaStatus, setDhakaStatus] = useState(() => getDhakaShopStatus());
  const [mapLoaded, setMapLoaded] = useState(false);
  const [iframeReady, setIframeReady] = useState(false);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  // Refresh live Asia/Dhaka open/closed status every minute
  useEffect(() => {
    const interval = window.setInterval(() => {
      setDhakaStatus(getDhakaShopStatus());
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  // Lazy-mount Google Map iframe once scrolled into view (or earlier via Load Map button)
  useEffect(() => {
    if (mapLoaded || typeof IntersectionObserver === 'undefined') return;
    const node = mapContainerRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMapLoaded(true);
          observer.disconnect();
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [mapLoaded]);

  const shopName = language === 'bn' ? SHOP_INFO.shopNameBn : SHOP_INFO.shopName;
  const fullAddress = language === 'bn' ? SHOP_INFO.fullAddressBn : SHOP_INFO.fullAddress;
  const openDaysText = language === 'bn' ? SHOP_INFO.openDaysBn : SHOP_INFO.openDaysEn;
  const hoursText = language === 'bn' ? SHOP_INFO.hoursBn : SHOP_INFO.hoursEn;
  const closedDayText = language === 'bn' ? SHOP_INFO.closedDayBn : SHOP_INFO.closedDayEn;
  const closedLabelText = language === 'bn' ? SHOP_INFO.closedLabelBn : SHOP_INFO.closedLabelEn;
  const mapEmbedUrl = getGoogleMapsEmbedUrl();

  const isTuesdayToday = dhakaStatus.isTuesday;

  return (
    <footer
      id="visit"
      data-testid="visit-shop-footer"
      className="no-print cv-auto bg-[#1B4332] text-[#F7F4EC] border-t border-white/12 scroll-mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:pt-12 sm:pb-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          {/* Left Column (5 cols on desktop): Brand + Unified Contact Panel */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <JHLogo size="sm" />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#F7F4EC]/75">
                  {t.footer.eyebrow}
                </p>
                <h2 className="font-slab font-bold text-[28px] sm:text-[34px] text-white mt-0.5 tracking-tight leading-tight">
                  {t.footer.heading}
                </h2>
              </div>
            </div>

            {/* Unified Contact Panel: Opening Hours -> Phone & Email -> Shop Address */}
            <div className="bg-[#122D21]/90 border border-white/12 rounded-xl divide-y divide-white/10 text-sm">
              {/* Row 1: Opening Hours with Live Asia/Dhaka Badge & Today Highlight */}
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F7F4EC]/70">
                    <Clock className="w-3.5 h-3.5 text-[#F7F4EC]/75 shrink-0" aria-hidden="true" />
                    <span>{t.footer.hoursLabel}</span>
                  </div>

                  <span
                    data-testid="live-shop-status-badge"
                    data-shop-open={dhakaStatus.isOpen ? 'true' : 'false'}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      dhakaStatus.isOpen
                        ? 'bg-[#2D6A4F]/55 text-[#D8F3DC] border-[#7AD0A6]/35'
                        : 'bg-white/10 text-[#F7F4EC]/85 border-white/20'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        dhakaStatus.isOpen ? 'bg-[#7AD0A6]' : 'bg-[#F7F4EC]/65'
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {dhakaStatus.isOpen ? t.footer.openNowBadge : t.footer.closedNowBadge}
                    </span>
                  </span>
                </div>

                <dl className="mt-2.5 space-y-1.5 text-[13px]">
                  <div
                    data-testid="schedule-row-open"
                    data-today={!isTuesdayToday ? 'true' : 'false'}
                    className={`flex items-center justify-between gap-3 rounded-md px-2.5 py-1.5 ${
                      !isTuesdayToday
                        ? 'bg-white/10 border border-white/15'
                        : 'px-0.5'
                    }`}
                  >
                    <dt className="flex items-center gap-2 text-[#F7F4EC]/90 shrink-0">
                      <span>{openDaysText}</span>
                      {!isTuesdayToday && (
                        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#D8F3DC] bg-[#1B4332] px-1.5 py-0.5 rounded">
                          {t.footer.todayLabel}
                        </span>
                      )}
                    </dt>
                    <dd className="font-semibold text-white tabular-nums text-right">
                      {hoursText}
                    </dd>
                  </div>

                  <div
                    data-testid="schedule-row-closed"
                    data-today={isTuesdayToday ? 'true' : 'false'}
                    className={`flex items-center justify-between gap-3 rounded-md px-2.5 py-1.5 ${
                      isTuesdayToday
                        ? 'bg-white/10 border border-white/15'
                        : 'px-0.5'
                    }`}
                  >
                    <dt className="flex items-center gap-2 text-[#F7F4EC]/75 shrink-0">
                      <span>{closedDayText}</span>
                      {isTuesdayToday && (
                        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#F7F4EC] bg-[#1B4332] px-1.5 py-0.5 rounded">
                          {t.footer.todayLabel}
                        </span>
                      )}
                    </dt>
                    {/* Sole Crimson Red (#C1292E) accent in Visit Shop & Footer */}
                    <dd className="text-right">
                      <span className="inline-block bg-[#C1292E] text-white font-semibold text-xs px-2 py-0.5 rounded">
                        {closedLabelText}
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Row 2: Phone & Email */}
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F7F4EC]/70">
                    <Phone className="w-3.5 h-3.5 text-[#F7F4EC]/75 shrink-0" aria-hidden="true" />
                    <span>{t.footer.phoneLabel}</span>
                  </div>
                  <a
                    href={SHOP_INFO.callHref}
                    className="inline-flex items-center min-h-[32px] mt-1 text-[13px] font-semibold text-white tabular-nums hover:underline underline-offset-4 rounded-sm"
                  >
                    {SHOP_INFO.callNumber}
                  </a>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F7F4EC]/70">
                    <Mail className="w-3.5 h-3.5 text-[#F7F4EC]/75 shrink-0" aria-hidden="true" />
                    <span>{t.footer.emailLabel}</span>
                  </div>
                  <a
                    href={`mailto:${SHOP_INFO.email}`}
                    className="inline-flex items-center min-h-[32px] mt-1 text-[13px] font-medium text-[#F7F4EC]/90 hover:text-white underline decoration-white/35 hover:decoration-white underline-offset-4 break-all rounded-sm"
                  >
                    {SHOP_INFO.email}
                  </a>
                </div>
              </div>

              {/* Row 3: Shop Address */}
              <div className="p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#F7F4EC]/70">
                  <MapPin className="w-3.5 h-3.5 text-[#F7F4EC]/75 shrink-0" aria-hidden="true" />
                  <span>{t.footer.addressLabel}</span>
                </div>
                <p className="mt-1.5 text-[13px] sm:text-sm font-medium text-white leading-snug">
                  {fullAddress}
                </p>
              </div>
            </div>
          </div>

          {/* Right Column (7 cols on desktop): Lazy-Loaded Google Map Placeholder -> Interactive Map */}
          <div className="lg:col-span-7 flex flex-col">
            <div
              ref={mapContainerRef}
              data-testid="visit-shop-map-container"
              className="relative flex-1 min-h-[260px] sm:min-h-[300px] lg:min-h-[330px] rounded-xl overflow-hidden border border-white/15 bg-[#122D21] flex flex-col"
            >
              {/* Static Placeholder Card (remains visible until lazy iframe finishes loading) */}
              <div
                data-testid="visit-shop-map-placeholder"
                className={`flex-1 flex flex-col items-center justify-center text-center p-6 sm:p-8 hero-drafting-grid transition-opacity duration-300 ${
                  iframeReady ? 'opacity-0 pointer-events-none' : 'opacity-100'
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-[#1B4332] border border-white/20 flex items-center justify-center text-[#F7F4EC] mb-4">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-slab font-bold text-lg text-white">{shopName}</h3>
                <p className="mt-1.5 text-xs sm:text-sm text-[#F7F4EC]/80 max-w-md leading-relaxed">
                  {fullAddress}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    data-testid="load-map-btn"
                    onClick={() => setMapLoaded(true)}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 bg-[#F7F4EC] hover:bg-white text-[#161917] font-semibold text-xs sm:text-sm px-5 py-2 rounded-md transition-colors cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.footer.loadMapCta}</span>
                  </button>
                  <a
                    href={SHOP_INFO.mapShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 bg-[#1B4332] hover:bg-[#245741] text-[#F7F4EC] border border-white/20 font-medium text-xs sm:text-sm px-4 py-2 rounded-md transition-colors"
                  >
                    <span>{t.footer.openInMapsCta}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {mapLoaded && (
                <iframe
                  title={t.footer.mapTitle}
                  src={mapEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  data-testid="visit-shop-map"
                  onLoad={() => setIframeReady(true)}
                  className={`absolute inset-0 w-full h-full border-0 transition-opacity duration-300 ${
                    iframeReady ? 'opacity-100' : 'opacity-0'
                  }`}
                  allowFullScreen
                />
              )}
            </div>
          </div>
        </div>

        {/* Single-Line Footer: Shop Name, Address, Copyright (No repeated nav links) */}
        <div
          data-testid="footer-bottom-line"
          className="mt-8 pt-5 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#F7F4EC]/72 md:pr-32"
        >
          <p>
            <span className="font-semibold text-[#F7F4EC]">{shopName}</span>
            <span className="mx-2 text-white/35" aria-hidden="true">
              ·
            </span>
            <span>{fullAddress}</span>
          </p>
          <p className="text-[#F7F4EC]/65 shrink-0">{t.footer.copyrightText}</p>
        </div>
      </div>
    </footer>
  );
}
