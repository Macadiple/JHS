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
  normalizeSearchQuery,
  parseBulkMaterialList,
  parseSavedQuoteEntries,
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
      { name: 'ESAB', filterKey: 'ESAB', logo: '/brands/esab.png' },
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

  // Word-boundary brand matching: "ESAB" must NEVER match substring occurrences inside another word
  const withSubstringOnly = [
    ...CATALOG_ITEMS,
    {
      ...CATALOG_ITEMS[0],
      id: 'item-97',
      itemCode: '97',
      name: 'Reusable Heavy Duty Padlock',
      brand: 'Standard',
    },
  ];
  const esabFiltered = filterCatalogItems(withSubstringOnly, {
    category: 'All',
    searchQuery: '',
    brand: 'ESAB',
  });
  assert.equal(esabFiltered.length, 0);

  // Genuine ESAB items still match accurately
  const withEsab = [
    ...CATALOG_ITEMS,
    {
      ...CATALOG_ITEMS[0],
      id: 'item-98',
      itemCode: '98',
      name: 'ESAB Welding Electrode 3.2mm',
      brand: 'ESAB',
    },
  ];
  const matchedEsab = filterCatalogItems(withEsab, {
    category: 'All',
    searchQuery: '',
    brand: 'ESAB',
  });
  assert.deepEqual(
    matchedEsab.map((item) => item.name),
    ['ESAB Welding Electrode 3.2mm'],
  );
});

test('size/spec presets, bulk parser, project bundles, and Bengali digit formatter work accurately', () => {
  const bucket = CATALOG_ITEMS.find((i) => i.name === 'Bucket')!;
  const padlock = CATALOG_ITEMS.find((i) => i.name === 'Padlock - Tri-Circle (Original)')!;
  const albionLock = CATALOG_ITEMS.find((i) => i.name === 'Albion Door Cylinder Lock')!;
  assert.deepEqual(getSizeSpecPresets(bucket), []);
  assert.deepEqual(getSizeSpecPresets(padlock), []);
  assert.deepEqual(getSizeSpecPresets(albionLock), []);
  assert.deepEqual(
    getSizeSpecPresets({ ...padlock, materialOptions: ['32mm', '50mm', '63mm'] }),
    ['32mm', '50mm', '63mm'],
  );

  const rows = parseBulkMaterialList(`${SAMPLE_BULK_LIST}\nhaturi x3\nUnicorn Flux Capacitor x2`);
  assert.equal(rows.length, 7);
  assert.equal(rows[0].matchedItem?.name, 'Albion Door Cylinder Lock');
  assert.equal(rows[6].matchedItem, null);

  assert.equal(PROJECT_BUNDLES.length, 3);
  assert.equal(toBengaliDigits(87), '৮৭');
});

test('quote exports, optional phone, and saved localStorage parser work accurately without BDT prices or per-item manual notes', () => {
  const ref = generateInquiryRef(new Date('2026-12-14T00:00:00Z'));
  assert.match(ref, /^JHS-2026-\d{4}$/);

  // Adding the same product twice increments qty instead of duplicating
  let quote = upsertQuoteEntry([], 'item-01', 15, 'Piece', undefined, false, {
    unitPrice: 1250,
    colour: 'Polished Brass',
    imageUrl: '/products/albion-lock-brass.jpg',
  });
  quote = upsertQuoteEntry(quote, 'item-01', 5, 'Piece', undefined, false, {
    colour: 'Polished Brass',
  });
  assert.equal(quote.length, 1);
  assert.equal(quote[0].qty, 20);
  assert.equal(quote[0].colour, 'Polished Brass');
  assert.equal(quote[0].imageUrl, '/products/albion-lock-brass.jpg');
  assert.equal(displaySizeSpec(undefined), 'Standard / Any');

  const waMsg = buildWhatsAppQuoteMessage({
    entries: quote,
    referenceNumber: ref,
    dateLabel: '14 Dec 2026',
    customerName: 'Concord Site 4',
    customerPhone: '+8801711223344',
    notes: 'Deliver before 5 PM',
  });
  assert.ok(waMsg.includes('*Janata Hardware Store — Quote Request*'));
  assert.ok(waMsg.includes('Phone: +8801711223344'));
  assert.ok(waMsg.includes('Notes: Deliver before 5 PM'));
  assert.ok(waMsg.includes('1. Albion Door Cylinder Lock — Polished Brass, 20 pcs'));
  assert.ok(!waMsg.includes('(note:'), 'WhatsApp quote must not print per-item manual note');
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
    customerPhone: '+8801711223344',
    notes: 'Deliver before 5 PM',
  });
  assert.ok(emailText.includes('Phone: +8801711223344'));
  assert.ok(emailText.includes('Notes: Deliver before 5 PM'));
  assert.ok(emailText.includes('1. Albion Door Cylinder Lock — Polished Brass, 20 pcs'));
  assert.ok(!emailText.includes('(note:'));
  assert.ok(!emailText.includes('৳'));
  assert.ok(emailText.includes(SHOP_INFO.fullAddress));

  const mailto = buildMailtoQuoteHref({
    entries: quote,
    referenceNumber: ref,
    customerPhone: '+8801711223344',
  });
  assert.ok(mailto.startsWith(`mailto:${SHOP_INFO.email}?subject=`));
  assert.ok(mailto.includes(encodeURIComponent('Phone: +8801711223344')));

  // Broken or malformed localStorage data falls back cleanly to []; legacy itemNote is safely ignored while imageUrl is preserved
  assert.deepEqual(parseSavedQuoteEntries(null), []);
  assert.deepEqual(parseSavedQuoteEntries('{broken json'), []);
  assert.deepEqual(parseSavedQuoteEntries('{"not":"an array"}'), []);
  const restored = parseSavedQuoteEntries(
    JSON.stringify([
      {
        itemId: 'item-01',
        qty: 3,
        unit: 'Piece',
        itemNote: 'legacy note ignored',
        imageUrl: '/products/albion-cylindrical-lock.jpg',
      },
      { itemId: 'item-02', qty: 0, unit: 'Piece' },
      { itemId: 'bad-id', qty: 2, unit: 'Piece' },
      { itemId: 'item-03', qty: 2, unit: 'InvalidUnit' },
    ]),
  );
  assert.deepEqual(restored, [
    {
      itemId: 'item-01',
      qty: 3,
      unit: 'Piece',
      imageUrl: '/products/albion-cylindrical-lock.jpg',
    },
  ]);

  // Extra spaces & mixed case normalized in search
  assert.equal(normalizeSearchQuery('   ALBION    Door   Lock  '), 'ALBION Door Lock');
  const spacedSearch = filterCatalogItems(CATALOG_ITEMS, {
    category: 'All',
    searchQuery: '   ALBION    Door   Lock  ',
  });
  assert.ok(spacedSearch.some((i) => i.name === 'Albion Door Cylinder Lock'));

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
