import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getWhatsAppContactInfo } from '../config/store';
import { FEATURED_BRAND_LOGOS } from '../data/brandLogos';
import {
  CATALOG_ITEMS,
  FEATURED_BRANDS,
  PROJECT_BUNDLES,
  SAMPLE_BULK_LIST,
  getSizeSpecPresets,
} from '../data/catalog';
import {
  SHOP_INFO,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsEmbedUrl,
  getGoogleMapsSearchUrl,
} from '../data/shopInfo';
import {
  buildMailtoQuoteHref,
  buildTradeEnquiryMailtoHref,
  buildTradeEnquiryMessage,
  buildTradeEnquiryWhatsAppUrl,
  buildWhatsAppQuoteMessage,
  buildWhatsAppUrl,
  displaySizeSpec,
  filterCatalogItems,
  formatQuoteRequestText,
  generateInquiryRef,
  getBrandCounts,
  getCategoryCounts,
  getOrderedBrands,
  parseBulkMaterialList,
  toBengaliDigits,
  upsertQuoteEntry,
} from './catalogLogic';

test('centralised shopInfo contains verified Karwan Bazar details and Google Maps URL helpers', () => {
  assert.equal(SHOP_INFO.shopName, 'Janata Hardware Store');
  assert.equal(SHOP_INFO.callNumber, '+8801611522674');
  assert.equal(SHOP_INFO.whatsappNumber, '8801611522674');
  assert.equal(SHOP_INFO.email, 'janatahardware786@gmail.com');
  assert.ok(getGoogleMapsSearchUrl().includes('https://www.google.com/maps/search/?api=1&query='));
  assert.ok(getGoogleMapsEmbedUrl().includes('https://www.google.com/maps/embed?pb='));
  assert.ok(getGoogleMapsEmbedUrl().includes('0x3755b9bc68aac0c5'));
  assert.ok(getGoogleMapsEmbedUrl('Karwan Bazar').endsWith('&output=embed'));
  assert.equal(SHOP_INFO.mapShareUrl, 'https://maps.app.goo.gl/vU2YZ1uMTneiJ7xy9');
  assert.ok(getGoogleMapsDirectionsUrl().includes('https://www.google.com/maps/dir/?api=1&destination='));
});

test('FEATURED_BRAND_LOGOS uses local /brands/ paths, valid brand filter keys, and valid optical scale values', () => {
  assert.deepEqual(
    FEATURED_BRAND_LOGOS.map((b) => ({ name: b.name, filterKey: b.filterKey, logo: b.logo })),
    [
      { name: 'Fevicol', filterKey: 'Fevicol', logo: '/brands/fevicol.jpg' },
      { name: 'Dr. Fixit', filterKey: 'Dr. Fixit', logo: '/brands/dr-fixit.jpg' },
      { name: 'Guli', filterKey: 'Guli', logo: '/brands/guli.png' },
      { name: 'Albion', filterKey: 'Albion', logo: '/brands/albion.jpg' },
      { name: 'Linde', filterKey: 'Linde', logo: '/brands/linde.png' },
      { name: 'Sprayway', filterKey: 'Sprayway', logo: '/brands/sprayway.png' },
      { name: 'Araldite', filterKey: 'Araldite', logo: '/brands/araldite.png' },
      { name: 'Tri-Circle', filterKey: 'Tri-Circle', logo: '/brands/tri-circle.jpg' },
      { name: 'WD-40', filterKey: 'WD-40', logo: '/brands/WD-40.jpeg' },
      { name: 'Yale', filterKey: 'Yale', logo: '/brands/yale.png' },
    ],
  );
  for (const entry of FEATURED_BRAND_LOGOS) {
    assert.ok(entry.logo.startsWith('/brands/'), `Expected ${entry.logo} to start with /brands/`);
    const diskPath = path.join(process.cwd(), 'public', entry.logo.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Expected brand logo file to exist on disk: ${diskPath}`);
    assert.ok(entry.filterKey.trim().length > 0);
    if (entry.scale !== undefined) {
      assert.equal(typeof entry.scale, 'number');
      assert.ok(entry.scale > 0 && entry.scale <= 3, `Expected reasonable scale for ${entry.name}, got ${entry.scale}`);
    }
  }
});

test('catalog contains 93 items with clean alphanumeric item-01..item-93 IDs and 6 category counts', () => {
  assert.equal(CATALOG_ITEMS.length, 93);
  CATALOG_ITEMS.forEach((item, index) => {
    const expectedId = `item-${String(index + 1).padStart(2, '0')}`;
    assert.equal(item.id, expectedId);
    assert.ok(item.name.trim().length > 0);
  });

  const counts = getCategoryCounts(CATALOG_ITEMS);
  assert.equal(counts.length, 6);
  assert.deepEqual(
    counts.map((c) => c.count),
    [23, 21, 18, 12, 6, 13],
  );
});

test('forgiving search ignores punctuation/spaces, handles 1-2 char typos, and matches Bangla/Banglish synonyms', () => {
  // Punctuation / space variations: "ss hinge", "SS-Hinges", "sshinges"
  const q1 = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'ss hinge' });
  const q2 = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'SS-Hinges' });
  const q3 = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'sshinges' });
  assert.ok(q1.some((i) => i.name === 'Hinges 4" Stainless Steel (3mm)'));
  assert.ok(q2.some((i) => i.name === 'Hinges 4" Stainless Steel (3mm)'));
  assert.ok(q3.some((i) => i.name === 'Hinges 4" Stainless Steel (3mm)'));

  // 1-2 character typo tolerance
  const fevcol = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'fevcol' });
  assert.ok(fevcol.some((i) => i.name === 'Fevicol-SH Glue'));

  const alboin = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'alboin' });
  assert.ok(alboin.some((i) => i.name === 'Albion Door Cylinder Lock'));

  // Bangla & Banglish synonyms
  const tala = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'তালা' });
  assert.ok(tala.some((i) => i.name.includes('Padlock')));

  const taala = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'taala' });
  assert.ok(taala.some((i) => i.name.includes('Padlock')));

  const kobja = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'কব্জা' });
  assert.ok(kobja.some((i) => i.name === 'Concealed Hinges (Albion)'));

  const hatol = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'হাতল' });
  assert.ok(hatol.some((i) => i.name.includes('Handle')));

  const dorja = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'দরজা' });
  assert.ok(dorja.some((i) => i.name.includes('Door')));

  const atha = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'আঠা' });
  assert.ok(atha.some((i) => i.name === 'Fevicol-SH Glue'));

  const screw = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'স্ক্রু' });
  assert.ok(screw.some((i) => i.name === 'Wood Screw'));

  const boltu = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'বল্টু' });
  assert.ok(boltu.some((i) => i.name.includes('Bolt')));

  const perek = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'পেরেক' });
  assert.ok(perek.some((i) => i.name === 'China Star Wire Nail'));

  const cuttingDisc = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'কাটিং ডিস্ক' });
  assert.ok(cuttingDisc.some((i) => i.name === 'Cutting & Grinding Disc (Tata)'));
});

test('getOrderedBrands dynamically orders All Brands, Guli, Yale, Albion first followed by remaining stocked brands', () => {
  const defaultBrands = getOrderedBrands(CATALOG_ITEMS);
  assert.equal(defaultBrands[0], 'All Brands');
  assert.equal(defaultBrands[1], 'Guli');
  assert.equal(defaultBrands[2], 'Albion');
  assert.ok(!defaultBrands.includes('Standard'));
  assert.ok(!defaultBrands.includes('Assorted'));

  // When Yale exists in live catalogue data, order is strictly All Brands -> Guli -> Yale -> Albion
  const withYale = [
    ...CATALOG_ITEMS,
    {
      ...CATALOG_ITEMS[0],
      id: 'item-99',
      itemCode: '99',
      name: 'Yale Digital Mortise Lock',
      brand: 'Yale',
    },
  ];
  const dynamicBrands = getOrderedBrands(withYale);
  assert.deepEqual(dynamicBrands.slice(0, 4), ['All Brands', 'Guli', 'Yale', 'Albion']);

  const brandCounts = getBrandCounts(FEATURED_BRANDS, CATALOG_ITEMS);
  assert.equal(brandCounts['All Brands'], 93);
  assert.equal(brandCounts.Tata, 2);
  assert.equal(brandCounts.Fevicol, 6);

  // Word-boundary brand matching: "Linde" must NEVER match "Albion Door Cylinder Lock" ("cy-linde-r")
  const lindeFiltered = filterCatalogItems(CATALOG_ITEMS, {
    category: 'All',
    searchQuery: '',
    brand: 'Linde',
  });
  assert.equal(
    lindeFiltered.some((item) => item.name === 'Albion Door Cylinder Lock'),
    false,
  );
  assert.equal(lindeFiltered.length, 0);

  // Genuine Linde items still match accurately
  const withLinde = [
    ...CATALOG_ITEMS,
    {
      ...CATALOG_ITEMS[0],
      id: 'item-98',
      itemCode: '98',
      name: 'Linde Welding Electrode 3.2mm',
      brand: 'Linde',
    },
  ];
  const matchedLinde = filterCatalogItems(withLinde, {
    category: 'All',
    searchQuery: '',
    brand: 'Linde',
  });
  assert.deepEqual(
    matchedLinde.map((item) => item.name),
    ['Linde Welding Electrode 3.2mm'],
  );
});

test('size/spec presets, bulk parser, project bundles, and Bengali digit formatter work accurately', () => {
  const padlock = CATALOG_ITEMS.find((i) => i.name === 'Padlock - Tri-Circle (Original)')!;
  assert.deepEqual(getSizeSpecPresets(padlock), ['32mm', '50mm', '63mm']);

  const rows = parseBulkMaterialList(`${SAMPLE_BULK_LIST}\nhaturi x3\nUnicorn Flux Capacitor x2`);
  assert.equal(rows.length, 7);
  assert.equal(rows[0].matchedItem?.name, 'Albion Door Cylinder Lock');
  assert.equal(rows[6].matchedItem, null);

  assert.equal(PROJECT_BUNDLES.length, 3);
  assert.equal(toBengaliDigits(87), '৮৭');
});

test('quote exports and Trade Enquiry builders never output fixed BDT prices and use verified shop phone', () => {
  const ref = generateInquiryRef(new Date('2026-12-14T00:00:00Z'));
  assert.match(ref, /^JHS-2026-\d{4}$/);

  let quote = upsertQuoteEntry([], 'item-01', 4, 'Piece', '60mm Backset', false, {
    unitPrice: 1250,
  });
  quote = upsertQuoteEntry(quote, 'item-01', 2, 'Piece', '60mm Backset');
  assert.equal(quote.length, 1);
  assert.equal(quote[0].qty, 6);
  assert.equal(displaySizeSpec(undefined), 'Standard / Any');

  const waMsg = buildWhatsAppQuoteMessage({
    entries: quote,
    referenceNumber: ref,
    dateLabel: '14 Dec 2026',
    customerName: 'Concord Site 4',
  });
  assert.ok(waMsg.includes('*Janata Hardware Store — Quote Request*'));
  assert.ok(waMsg.includes('1. Albion Door Cylinder Lock (SL 01) | Spec: 60mm Backset | Qty: 6 Piece'));
  assert.ok(!waMsg.includes('৳'), 'WhatsApp quote must not contain fixed BDT prices');
  assert.ok(!waMsg.includes('Estimated Subtotal'), 'WhatsApp quote must not contain price subtotals');
  assert.ok(waMsg.includes(SHOP_INFO.fullAddress));

  const waUrl = buildWhatsAppUrl(waMsg);
  assert.ok(waUrl?.startsWith('https://wa.me/8801611522674?text='));
  assert.equal(buildWhatsAppUrl(waMsg, ''), null);

  const emailText = formatQuoteRequestText({
    entries: quote,
    referenceNumber: ref,
    customerName: 'Concord Site 4',
  });
  assert.ok(!emailText.includes('৳'));
  assert.ok(emailText.includes(SHOP_INFO.fullAddress));

  const mailto = buildMailtoQuoteHref({ entries: quote, referenceNumber: ref });
  assert.ok(mailto.startsWith(`mailto:${SHOP_INFO.email}?subject=`));

  const activeContact = getWhatsAppContactInfo();
  assert.equal(activeContact.href, 'https://wa.me/8801611522674');
  assert.equal(activeContact.display, '+8801611522674');

  // Trade Enquiry message & URLs
  const tradeMsg = buildTradeEnquiryMessage({
    name: 'Engr. Hasan',
    company: 'Concord Group',
    phone: '+8801711000000',
    projectLocation: 'Gulshan 2',
    itemsAndQuantities: 'Albion Cylinder Lock x 25\n4" SS Hinges x 50 pairs',
  });
  assert.ok(tradeMsg.includes('Name: Engr. Hasan'));
  assert.ok(tradeMsg.includes('Company / Organisation: Concord Group'));
  assert.ok(tradeMsg.includes('Project / Site Location: Gulshan 2'));
  assert.ok(buildTradeEnquiryWhatsAppUrl({
    name: 'Engr. Hasan',
    phone: '+8801711000000',
    itemsAndQuantities: 'Albion Lock x 10',
  }).startsWith('https://wa.me/8801611522674?text='));
  assert.ok(buildTradeEnquiryMailtoHref({
    name: 'Engr. Hasan',
    phone: '+8801711000000',
    itemsAndQuantities: 'Albion Lock x 10',
  }).startsWith(`mailto:${SHOP_INFO.email}?subject=`));
});
