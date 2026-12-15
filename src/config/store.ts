// Store configuration derived from the single source of truth in src/data/shopInfo.ts.
import { SHOP_INFO } from '../data/shopInfo';

export const SHOP_WHATSAPP_NUMBER = SHOP_INFO.whatsappNumber;
export const SHOP_PHONE_DISPLAY = SHOP_INFO.callNumber;
export const SHOP_OPEN_DAYS_EN = SHOP_INFO.openDaysEn;
export const SHOP_OPEN_DAYS_BN = SHOP_INFO.openDaysBn;
export const SHOP_CLOSED_DAY_EN = SHOP_INFO.closedDayEn;
export const SHOP_CLOSED_DAY_BN = SHOP_INFO.closedDayBn;
export const SHOP_CLOSED_LABEL_EN = SHOP_INFO.closedLabelEn;
export const SHOP_CLOSED_LABEL_BN = SHOP_INFO.closedLabelBn;
export const SHOP_HOURS_EN = SHOP_INFO.hoursEn;
export const SHOP_HOURS_BN = SHOP_INFO.hoursBn;

export const GOOGLE_SHEET_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTwIO0ATXGmH75xkH9XHliqFjGf7amajFg5ZVEK0oOpLe_FyOqcDsm-MxP3LtaGMljG2-lSWG3Mkows/pub?gid=0&single=true&output=csv';

export function getWhatsAppContactInfo(
  whatsappNumber: string = SHOP_WHATSAPP_NUMBER,
  displayOverride: string = SHOP_PHONE_DISPLAY,
): {
  digits: string;
  href: string | null;
  display: string;
} {
  const digits = whatsappNumber.replace(/[^\d]/g, '');
  if (!digits) {
    return {
      digits: '',
      href: null,
      display: '[Add Phone / WhatsApp]',
    };
  }
  const formattedOverride = displayOverride.trim();
  return {
    digits,
    href: `https://wa.me/${digits}`,
    display: formattedOverride || `+${digits}`,
  };
}

const CONTACT_WHATSAPP = getWhatsAppContactInfo(SHOP_WHATSAPP_NUMBER, SHOP_PHONE_DISPLAY);

export const STORE_INFO = {
  name: SHOP_INFO.shopName,
  nameBn: SHOP_INFO.shopNameBn,
  shortAddress: SHOP_INFO.shortAddress,
  shortAddressBn: SHOP_INFO.shortAddressBn,
  address: SHOP_INFO.fullAddress,
  addressBn: SHOP_INFO.fullAddressBn,
  email: SHOP_INFO.email,
  callNumber: SHOP_INFO.callNumber,
  callHref: SHOP_INFO.callHref,
  whatsappNumber: SHOP_INFO.whatsappNumber,
  whatsAppDirectUrl: CONTACT_WHATSAPP.href,
  phoneDisplay: CONTACT_WHATSAPP.display,
  openingHoursEn: SHOP_INFO.openingHoursEn,
  openingHoursBn: SHOP_INFO.openingHoursBn,
  openDaysEn: SHOP_INFO.openDaysEn,
  openDaysBn: SHOP_INFO.openDaysBn,
  closedDayEn: SHOP_INFO.closedDayEn,
  closedDayBn: SHOP_INFO.closedDayBn,
  closedLabelEn: SHOP_INFO.closedLabelEn,
  closedLabelBn: SHOP_INFO.closedLabelBn,
  hoursEn: SHOP_INFO.hoursEn,
  hoursBn: SHOP_INFO.hoursBn,
  hoursLetterheadEn: SHOP_INFO.openingHoursEn,
} as const;
