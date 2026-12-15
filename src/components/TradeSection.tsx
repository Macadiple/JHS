import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Mail,
  MessageCircle,
  PackagePlus,
  Phone,
  Send,
} from 'lucide-react';
import {
  CATALOG_ITEMS,
  PROJECT_BUNDLES,
  type CatalogItem,
  type UnitOption,
} from '../data/catalog';
import { SHOP_INFO, buildShopWhatsAppUrl } from '../data/shopInfo';
import type { Language, Translations } from '../data/translations';
import {
  buildTradeEnquiryMailtoHref,
  buildTradeEnquiryWhatsAppUrl,
  type TradeEnquiryPayload,
} from '../utils/catalogLogic';

interface TradeSectionProps {
  t: Translations;
  language: Language;
  catalogItems: CatalogItem[];
  onAddMultipleToQuote: (
    items: Array<{ item: CatalogItem; qty: number; unit: UnitOption }>,
    label: string,
  ) => void;
  onNotify: (message: string) => void;
}

interface TradeFormErrors {
  name?: string;
  phone?: string;
  itemsAndQuantities?: string;
}

export function TradeSection({
  t,
  language,
  catalogItems,
  onAddMultipleToQuote,
  onNotify,
}: TradeSectionProps) {
  const catalogByCode = useMemo(() => {
    const map = new Map<string, CatalogItem>();
    for (const item of CATALOG_ITEMS) {
      map.set(item.itemCode.trim().toUpperCase(), item);
    }
    for (const item of catalogItems) {
      map.set(item.itemCode.trim().toUpperCase(), item);
    }
    return map;
  }, [catalogItems]);

  // Track selected item codes per bundle (all checked by default)
  const [bundleSelections, setBundleSelections] = useState<Record<string, Record<string, boolean>>>(
    () => {
      const initial: Record<string, Record<string, boolean>> = {};
      for (const bundle of PROJECT_BUNDLES) {
        initial[bundle.id] = Object.fromEntries(bundle.itemCodes.map((code) => [code, true]));
      }
      return initial;
    },
  );

  // Trade Enquiries form state
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [projectLocation, setProjectLocation] = useState('');
  const [itemsAndQuantities, setItemsAndQuantities] = useState('');
  const [errors, setErrors] = useState<TradeFormErrors>({});
  const [preparedLinks, setPreparedLinks] = useState<{
    whatsappUrl: string;
    mailtoHref: string;
  } | null>(null);

  const toggleBundleItem = (bundleId: string, itemCode: string) => {
    setBundleSelections((prev) => ({
      ...prev,
      [bundleId]: {
        ...prev[bundleId],
        [itemCode]: !prev[bundleId]?.[itemCode],
      },
    }));
  };

  const handleAddBundle = (bundleId: string, bundleTitle: string, itemCodes: string[]) => {
    const selected = itemCodes
      .filter((code) => bundleSelections[bundleId]?.[code])
      .map((code) => catalogByCode.get(code.toUpperCase()))
      .filter((item): item is CatalogItem => Boolean(item));

    if (selected.length === 0) {
      onNotify(
        language === 'bn'
          ? 'প্রথমে এই বান্ডেল থেকে কমপক্ষে একটি পণ্য নির্বাচন করুন।'
          : 'Select at least one item in this bundle first.',
      );
      return;
    }

    onAddMultipleToQuote(
      selected.map((item) => ({ item, qty: 1, unit: item.defaultUnit })),
      `${bundleTitle} (${selected.length} ${selected.length === 1 ? 'item' : 'items'})`,
    );
  };

  const validateEnquiry = (): TradeEnquiryPayload | null => {
    const nextErrors: TradeFormErrors = {};
    if (!name.trim()) {
      nextErrors.name = t.trade.errNameRequired;
    }
    const phoneDigits = phone.replace(/[^\d+]/g, '');
    if (phoneDigits.length < 7) {
      nextErrors.phone = t.trade.errPhoneRequired;
    }
    if (!itemsAndQuantities.trim()) {
      nextErrors.itemsAndQuantities = t.trade.errItemsRequired;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setPreparedLinks(null);
      return null;
    }

    return {
      name: name.trim(),
      company: company.trim() || undefined,
      phone: phone.trim(),
      projectLocation: projectLocation.trim() || undefined,
      itemsAndQuantities: itemsAndQuantities.trim(),
    };
  };

  const triggerExternalLink = (href: string, openInNewTab: boolean) => {
    const anchor = document.createElement('a');
    anchor.href = href;
    if (openInNewTab) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleWhatsAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = validateEnquiry();
    if (!payload) return;

    const whatsappUrl = buildTradeEnquiryWhatsAppUrl(payload);
    const mailtoHref = buildTradeEnquiryMailtoHref(payload);
    setPreparedLinks({ whatsappUrl, mailtoHref });
    onNotify(t.trade.enquirySentToast);
    triggerExternalLink(whatsappUrl, true);
  };

  const handleEmailSubmit = () => {
    const payload = validateEnquiry();
    if (!payload) return;

    const whatsappUrl = buildTradeEnquiryWhatsAppUrl(payload);
    const mailtoHref = buildTradeEnquiryMailtoHref(payload);
    setPreparedLinks({ whatsappUrl, mailtoHref });
    onNotify(
      language === 'bn'
        ? `${SHOP_INFO.email} এ ইমেইল খসড়া খোলা হচ্ছে...`
        : `Opening email draft to ${SHOP_INFO.email}...`,
    );
    triggerExternalLink(mailtoHref, false);
  };

  const boqWhatsAppHref = buildShopWhatsAppUrl(
    language === 'bn'
      ? 'আসসালামু আলাইকুম, জনতা হার্ডওয়্যার স্টোর। আমি আমার প্রজেক্টের BOQ / পণ্যের তালিকার ছবি পাঠাতে চাই।'
      : 'Assalamu Alaikum, Janata Hardware Store. I have a BOQ / item list photo to share for a project quote.',
  );

  return (
    <section
      id="trade"
      data-testid="trade-section"
      className="bg-[#161917] text-[#F7F4EC] py-16 sm:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Part 1: Common Project Bundles */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-9">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E35D61]">
                {t.trade.kitsEyebrow}
              </p>
              <h2 className="font-slab font-bold text-2xl sm:text-3xl text-white mt-1.5 tracking-tight">
                {t.trade.kitsHeading}
              </h2>
            </div>
            <p className="text-sm text-[#F7F4EC]/75 max-w-xl leading-relaxed">
              {t.trade.kitsSubtext}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PROJECT_BUNDLES.map((bundle) => {
              const items = bundle.itemCodes
                .map((code) => catalogByCode.get(code.toUpperCase()))
                .filter((item): item is CatalogItem => Boolean(item));
              const checkedCount = items.filter(
                (item) => bundleSelections[bundle.id]?.[item.itemCode],
              ).length;

              return (
                <article
                  key={bundle.id}
                  className="cursor-hammer bg-[#1F2421] border border-white/12 hover:border-white/25 rounded-xl p-6 flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.14em]">
                      <span className="text-[#E35D61]">{bundle.code}</span>
                      <span className="text-[#F7F4EC]/55 tabular-nums">
                        {checkedCount} / {items.length} {t.trade.selectedSuffix}
                      </span>
                    </div>

                    <h3 className="font-slab font-bold text-xl text-white mt-2">
                      {bundle.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#F7F4EC]/70 mt-2 leading-relaxed">
                      {bundle.summary}
                    </p>

                    <div className="mt-5 pt-4 border-t border-white/10 space-y-2.5">
                      {items.map((item) => {
                        const checked = Boolean(bundleSelections[bundle.id]?.[item.itemCode]);
                        return (
                          <label
                            key={item.itemCode}
                            className="flex items-start gap-2.5 cursor-pointer text-xs sm:text-[13px] text-[#F7F4EC]/90 hover:text-white"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleBundleItem(bundle.id, item.itemCode)}
                              className="mt-0.5 w-4 h-4 rounded border-white/30 accent-[#C1292E] shrink-0"
                            />
                            <span className="flex-1 leading-snug">
                              <span className="font-medium block">{item.name}</span>
                              <span className="text-[11px] text-[#F7F4EC]/55">
                                #{item.itemCode} · {item.defaultUnit}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddBundle(bundle.id, bundle.title, bundle.itemCodes)}
                    className="cursor-hammer mt-6 w-full min-h-[44px] h-11 bg-[#C1292E] hover:bg-[#9E1E22] text-white font-semibold text-xs sm:text-sm px-4 rounded-md transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <PackagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.trade.addBundleCta}</span>
                  </button>
                </article>
              );
            })}
          </div>
        </div>

        {/* Part 2: Dedicated Trade Enquiries Section (2-Column Desktop / Stacked Mobile) */}
        <div
          id="trade-enquiries"
          data-testid="trade-enquiries-section"
          className="border-t border-white/12 pt-14 scroll-mt-20"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Guidance Column */}
            <div className="lg:col-span-5 space-y-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E35D61]">
                  {t.trade.enquiryEyebrow}
                </p>
                <h2 className="font-slab font-bold text-2xl sm:text-3xl text-white mt-1.5 tracking-tight">
                  {t.trade.enquiryHeading}
                </h2>
                <p className="text-sm text-[#F7F4EC]/78 mt-3 leading-relaxed">
                  {t.trade.enquirySubtext}
                </p>
              </div>

              <ul className="space-y-2.5 text-xs sm:text-sm text-[#F7F4EC]/85">
                {t.trade.enquiryHighlights.map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 text-[#7AD0A6] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="bg-[#1F2421] border border-white/12 rounded-xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center gap-2 text-[#F7F4EC]/90 font-semibold">
                  <Phone className="w-4 h-4 text-[#E35D61] shrink-0" aria-hidden="true" />
                  <a href={SHOP_INFO.callHref} className="hover:underline tabular-nums">
                    {SHOP_INFO.callNumber}
                  </a>
                </div>
                <div className="flex items-center gap-2 text-[#F7F4EC]/80">
                  <Mail className="w-4 h-4 text-[#E35D61] shrink-0" aria-hidden="true" />
                  <a
                    href={`mailto:${SHOP_INFO.email}`}
                    className="hover:underline break-all"
                  >
                    {SHOP_INFO.email}
                  </a>
                </div>
              </div>
            </div>

            {/* Right Interactive Trade Enquiry Form */}
            <div className="lg:col-span-7 bg-[#1F2421] border border-white/12 rounded-xl p-5 sm:p-6 lg:p-7">
              <form onSubmit={handleWhatsAppSubmit} noValidate className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Name * */}
                  <div>
                    <label
                      htmlFor="trade-enquiry-name"
                      className="flex items-center justify-between text-xs font-semibold text-[#F7F4EC]/90 mb-1.5"
                    >
                      <span>
                        {t.trade.nameLabel} <span className="text-[#E35D61]">*</span>
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.1em] text-[#F7F4EC]/45">
                        {t.trade.requiredTag}
                      </span>
                    </label>
                    <input
                      id="trade-enquiry-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                      }}
                      placeholder={t.trade.namePlaceholder}
                      aria-invalid={Boolean(errors.name)}
                      className={`w-full min-h-[44px] h-11 bg-[#161917] border rounded-md px-3.5 text-sm text-white placeholder:text-[#F7F4EC]/35 focus:outline-none transition-colors ${
                        errors.name
                          ? 'border-[#E35D61]'
                          : 'border-white/18 focus:border-[#F7F4EC]/75'
                      }`}
                    />
                    {errors.name && (
                      <p
                        role="alert"
                        data-testid="trade-err-name"
                        className="mt-1 text-xs text-[#F28B8E]"
                      >
                        {errors.name}
                      </p>
                    )}
                  </div>

                  {/* Company (optional) */}
                  <div>
                    <label
                      htmlFor="trade-enquiry-company"
                      className="flex items-center justify-between text-xs font-semibold text-[#F7F4EC]/90 mb-1.5"
                    >
                      <span>{t.trade.companyLabel}</span>
                      <span className="text-[10px] uppercase tracking-[0.1em] text-[#F7F4EC]/45">
                        {t.trade.optionalTag}
                      </span>
                    </label>
                    <input
                      id="trade-enquiry-company"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={t.trade.companyPlaceholder}
                      className="w-full min-h-[44px] h-11 bg-[#161917] border border-white/18 rounded-md px-3.5 text-sm text-white placeholder:text-[#F7F4EC]/35 focus:outline-none focus:border-[#F7F4EC]/75 transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Phone * */}
                  <div>
                    <label
                      htmlFor="trade-enquiry-phone"
                      className="flex items-center justify-between text-xs font-semibold text-[#F7F4EC]/90 mb-1.5"
                    >
                      <span>
                        {t.trade.phoneLabel} <span className="text-[#E35D61]">*</span>
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.1em] text-[#F7F4EC]/45">
                        {t.trade.requiredTag}
                      </span>
                    </label>
                    <input
                      id="trade-enquiry-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      placeholder={t.trade.phonePlaceholder}
                      aria-invalid={Boolean(errors.phone)}
                      className={`w-full min-h-[44px] h-11 bg-[#161917] border rounded-md px-3.5 text-sm text-white placeholder:text-[#F7F4EC]/35 focus:outline-none transition-colors ${
                        errors.phone
                          ? 'border-[#E35D61]'
                          : 'border-white/18 focus:border-[#F7F4EC]/75'
                      }`}
                    />
                    {errors.phone && (
                      <p
                        role="alert"
                        data-testid="trade-err-phone"
                        className="mt-1 text-xs text-[#F28B8E]"
                      >
                        {errors.phone}
                      </p>
                    )}
                  </div>

                  {/* Project or Site Location (optional) */}
                  <div>
                    <label
                      htmlFor="trade-enquiry-location"
                      className="flex items-center justify-between text-xs font-semibold text-[#F7F4EC]/90 mb-1.5"
                    >
                      <span>{t.trade.locationLabel}</span>
                      <span className="text-[10px] uppercase tracking-[0.1em] text-[#F7F4EC]/45">
                        {t.trade.optionalTag}
                      </span>
                    </label>
                    <input
                      id="trade-enquiry-location"
                      type="text"
                      value={projectLocation}
                      onChange={(e) => setProjectLocation(e.target.value)}
                      placeholder={t.trade.locationPlaceholder}
                      className="w-full min-h-[44px] h-11 bg-[#161917] border border-white/18 rounded-md px-3.5 text-sm text-white placeholder:text-[#F7F4EC]/35 focus:outline-none focus:border-[#F7F4EC]/75 transition-colors"
                    />
                  </div>
                </div>

                {/* Items & Quantities * */}
                <div>
                  <label
                    htmlFor="trade-enquiry-items"
                    className="flex items-center justify-between text-xs font-semibold text-[#F7F4EC]/90 mb-1.5"
                  >
                    <span>
                      {t.trade.itemsLabel} <span className="text-[#E35D61]">*</span>
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.1em] text-[#F7F4EC]/45">
                      {t.trade.requiredTag}
                    </span>
                  </label>
                  <textarea
                    id="trade-enquiry-items"
                    rows={5}
                    required
                    value={itemsAndQuantities}
                    onChange={(e) => {
                      setItemsAndQuantities(e.target.value);
                      if (errors.itemsAndQuantities) {
                        setErrors((prev) => ({ ...prev, itemsAndQuantities: undefined }));
                      }
                    }}
                    placeholder={t.trade.itemsPlaceholder}
                    aria-invalid={Boolean(errors.itemsAndQuantities)}
                    className={`w-full bg-[#161917] border rounded-lg p-3.5 text-sm text-white placeholder:text-[#F7F4EC]/35 focus:outline-none transition-colors ${
                      errors.itemsAndQuantities
                        ? 'border-[#E35D61]'
                        : 'border-white/18 focus:border-[#F7F4EC]/75'
                    }`}
                  />
                  {errors.itemsAndQuantities && (
                    <p
                      role="alert"
                      data-testid="trade-err-items"
                      className="mt-1 text-xs text-[#F28B8E]"
                    >
                      {errors.itemsAndQuantities}
                    </p>
                  )}
                </div>

                {/* Submit Actions: WhatsApp + Email */}
                <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    type="submit"
                    data-testid="trade-submit-whatsapp"
                    className="flex-1 min-h-[46px] bg-[#1B4332] hover:bg-[#245741] text-white font-semibold text-sm px-5 py-2.5 rounded-md border border-white/15 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.trade.sendWhatsAppBtn}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="trade-submit-email"
                    onClick={handleEmailSubmit}
                    className="min-h-[46px] bg-[#C1292E] hover:bg-[#9E1E22] text-white font-semibold text-sm px-5 py-2.5 rounded-md transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.trade.sendEmailBtn}</span>
                  </button>
                </div>

                {/* Direct Ready Links if user wants to reopen */}
                {preparedLinks && (
                  <div
                    data-testid="trade-prepared-links"
                    className="bg-[#161917] border border-[#7AD0A6]/35 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <span className="text-[#7AD0A6] font-medium">
                      {language === 'bn'
                        ? 'আপনার এনকোয়ারি প্রস্তুত হয়েছে:'
                        : 'Your enquiry message is ready:'}
                    </span>
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={preparedLinks.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-white underline underline-offset-4 hover:text-[#7AD0A6]"
                      >
                        WhatsApp
                      </a>
                      <a
                        href={preparedLinks.mailtoHref}
                        className="font-semibold text-white underline underline-offset-4 hover:text-[#E35D61]"
                      >
                        Email ({SHOP_INFO.email})
                      </a>
                    </div>
                  </div>
                )}
              </form>

              {/* BOQ / Item List Photo Note (No File Upload) */}
              <div
                data-testid="trade-boq-note"
                className="mt-5 pt-5 border-t border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <p className="text-xs sm:text-sm text-[#F7F4EC]/78 leading-relaxed">
                  {t.trade.boqNote}
                </p>
                <a
                  href={boqWhatsAppHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 min-h-[42px] inline-flex items-center justify-center gap-2 bg-white/10 hover:bg-white/18 text-[#F7F4EC] border border-white/20 text-xs font-semibold px-4 py-2 rounded-md transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#7AD0A6] shrink-0" aria-hidden="true" />
                  <span>{t.trade.boqWhatsAppBtn}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
