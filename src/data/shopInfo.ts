// Central shop configuration for Janata Hardware Store.
// Edit any contact, address, or opening-hours detail here to update the entire site.

export const SHOP_INFO = {
  shopName: 'Janata Hardware Store',
  shopNameBn: 'জনতা হার্ডওয়্যার স্টোর',
  shortAddress: 'Shop # 71, KBBS Super Market, Karwan Bazar, Dhaka',
  shortAddressBn: 'দোকান নং ৭১, কেবিবিএস সুপার মার্কেট, কারওয়ান বাজার, ঢাকা',
  fullAddress: '3/D, Karwan Bazar, Shop # 71, KBBS Super Market, Dhaka',
  fullAddressBn: '৩/ডি, কারওয়ান বাজার, দোকান নং ৭১, কেবিবিএস সুপার মার্কেট, ঢাকা',
  email: 'janatahardware786@gmail.com',
  callNumber: '+8801611522674',
  callHref: 'tel:+8801611522674',
  whatsappNumber: '8801611522674',
  whatsappBaseUrl: 'https://wa.me/8801611522674',
  openingHoursEn: 'Wed – Mon: 10:00 AM – 8:00 PM | Tuesday: Closed',
  openingHoursBn: 'বুধ – সোম: সকাল ১০:০০টা – রাত ৮:০০টা | মঙ্গলবার: বন্ধ',
  openDaysEn: 'Wed – Mon',
  openDaysBn: 'বুধ – সোম',
  hoursEn: '10:00 AM – 8:00 PM',
  hoursBn: 'সকাল ১০:০০টা – রাত ৮:০০টা',
  closedDayEn: 'Tuesday',
  closedDayBn: 'মঙ্গলবার',
  closedLabelEn: 'Closed',
  closedLabelBn: 'বন্ধ',
  mapShareUrl: 'https://maps.app.goo.gl/vU2YZ1uMTneiJ7xy9',
  mapPlaceName: 'Kabbokash Super Market',
  mapLat: 23.7515732,
  mapLng: 90.3947407,
  mapQuery: 'Kabbokash Super Market, Karwan Bazar, Dhaka',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d912.95!2d90.3947407!3d23.7515732!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3755b9bc68aac0c5%3A0x43ac6cfbace206a0!2sKabbokash%20Super%20Market!5e0!3m2!1sen!2sbd!4v1700000000000!5m2!1sen!2sbd',
} as const;

export function getGoogleMapsSearchUrl(address: string = SHOP_INFO.fullAddress): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export function getGoogleMapsEmbedUrl(address?: string): string {
  if (!address) {
    return SHOP_INFO.mapEmbedUrl;
  }
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&z=18&output=embed`;
}

export function getGoogleMapsDirectionsUrl(address: string = SHOP_INFO.fullAddress): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;
}

export function buildShopWhatsAppUrl(
  message?: string,
  whatsappNumber: string = SHOP_INFO.whatsappNumber,
): string {
  const digits = whatsappNumber.replace(/[^\d]/g, '');
  if (!digits) return SHOP_INFO.whatsappBaseUrl;
  if (!message?.trim()) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(message.trim())}`;
}
