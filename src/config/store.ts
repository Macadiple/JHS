// Central verified store configuration for Janata Hardware Store.
// Format for WhatsApp direct-send links: country code + digits without '+' or spaces (e.g. "8801990414627").
// If left empty (""), the Quote Drawer automatically falls back to clipboard copy with a helpful prompt.
export const SHOP_WHATSAPP_NUMBER = '8801990414627';
export const SHOP_PHONE_DISPLAY = '+8801990414627';
export const SHOP_OPEN_DAYS_EN = 'Wed – Mon';
export const SHOP_OPEN_DAYS_BN = 'বুধ – সোম';
export const SHOP_CLOSED_DAY_EN = 'Tuesday';
export const SHOP_CLOSED_DAY_BN = 'মঙ্গলবার';
export const SHOP_CLOSED_LABEL_EN = 'Closed';
export const SHOP_CLOSED_LABEL_BN = 'বন্ধ';
export const SHOP_HOURS_EN = '10:00 AM – 8:00 PM';
export const SHOP_HOURS_BN = 'সকাল ১০:০০টা – রাত ৮:০০টা';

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
  name: 'Janata Hardware Store',
  nameBn: 'জনতা হার্ডওয়্যার স্টোর',
  address: '3/D, Karwan Bazar, Shop # 71, KBBS Super Market, Dhaka',
  addressBn: '৩/ডি, কারওয়ান বাজার, দোকান নং ৭১, কেবিবিএস সুপার মার্কেট, ঢাকা',
  email: 'janatahardware786@gmail.com',
  whatsappNumber: SHOP_WHATSAPP_NUMBER,
  whatsAppDirectUrl: CONTACT_WHATSAPP.href,
  phoneDisplay: CONTACT_WHATSAPP.display,
  openDaysEn: SHOP_OPEN_DAYS_EN,
  openDaysBn: SHOP_OPEN_DAYS_BN,
  closedDayEn: SHOP_CLOSED_DAY_EN,
  closedDayBn: SHOP_CLOSED_DAY_BN,
  closedLabelEn: SHOP_CLOSED_LABEL_EN,
  closedLabelBn: SHOP_CLOSED_LABEL_BN,
  hoursEn: SHOP_HOURS_EN || '[Add Shop Hours]',
  hoursBn: SHOP_HOURS_BN || '[দোকানের সময় যোগ করুন]',
  hoursLetterheadEn: `${SHOP_OPEN_DAYS_EN}, ${SHOP_HOURS_EN} (${SHOP_CLOSED_DAY_EN}: ${SHOP_CLOSED_LABEL_EN})`,
} as const;
