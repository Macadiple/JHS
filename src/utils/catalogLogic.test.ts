import test from 'node:test';
import assert from 'node:assert/strict';
import { getWhatsAppContactInfo } from '../config/store';
import {
  CATALOG_ITEMS,
  FEATURED_BRANDS,
  PROJECT_BUNDLES,
  SAMPLE_BULK_LIST,
  STORE_INFO,
  getSizeSpecPresets,
} from '../data/catalog';
import {
  buildMailtoQuoteHref,
  buildWhatsAppQuoteMessage,
  buildWhatsAppUrl,
  displaySizeSpec,
  filterCatalogItems,
  formatQuoteRequestText,
  generateInquiryRef,
  getBrandCounts,
  getCategoryCounts,
  parseBulkMaterialList,
  upsertQuoteEntry,
} from './catalogLogic';

test('catalog contains exactly 93 items with clean alphanumeric item-01..item-93 IDs', () => {
  assert.equal(CATALOG_ITEMS.length, 93);
  CATALOG_ITEMS.forEach((item, index) => {
    const expectedId = `item-${String(index + 1).padStart(2, '0')}`;
    assert.equal(item.id, expectedId);
    assert.ok(item.name.trim().length > 0);
    assert.ok(item.defaultUnit.trim().length > 0);
    assert.equal(item.isOutOfStock, false);
  });
});

test('category counts are calculated dynamically and sum to 93 across the 6 exact categories', () => {
  const counts = getCategoryCounts(CATALOG_ITEMS);
  assert.equal(counts.length, 6);
  const total = counts.reduce((sum, cat) => sum + cat.count, 0);
  assert.equal(total, 93);
  assert.deepEqual(
    counts.map((c) => c.count),
    [23, 21, 18, 12, 6, 13],
  );
});

test('filtering handles inch/foot symbols and multi-word queries accurately', () => {
  const ssHinges = filterCatalogItems(CATALOG_ITEMS, {
    category: 'All',
    searchQuery: 'Hinges 4" Stainless Steel',
  });
  assert.equal(ssHinges.length, 2);
  assert.ok(ssHinges.some((i) => i.name === 'Hinges 4" Stainless Steel (3mm)'));

  const pianoHinge = filterCatalogItems(CATALOG_ITEMS, {
    category: 'Door, Window & Furniture Fittings',
    searchQuery: "6'-0\"",
  });
  assert.equal(pianoHinge.length, 1);
  assert.equal(pianoHinge[0].name, 'Hinges 6\'-0" Long (Piano Hinge)');
});

test('Bangla and Banglish search aliases match local hardware terms cleanly', () => {
  const tala = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'tala' });
  assert.ok(tala.length >= 20);
  assert.ok(tala.some((i) => i.name.includes('Padlock')));

  const banglaTala = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'তালা' });
  assert.equal(banglaTala.length, tala.length);

  const kobja = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'kobja' });
  assert.ok(kobja.some((i) => i.name === 'Concealed Hinges (Albion)'));
  assert.ok(kobja.some((i) => i.name === 'Hinges 4" Stainless Steel (3mm)'));

  const perek = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'পেরেক' });
  assert.ok(perek.some((i) => i.name === 'China Star Wire Nail'));

  const atha = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'atha' });
  assert.ok(atha.some((i) => i.name === 'Fevicol-SH Glue'));
  assert.ok(atha.some((i) => i.name === 'Araldite (Epoxy Adhesive)'));

  const moi = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'moi' });
  assert.equal(moi.length, 2);

  const pani = filterCatalogItems(CATALOG_ITEMS, { category: 'All', searchQuery: 'ওয়াটারপ্রুফ' });
  assert.ok(pani.some((i) => i.name === 'Dr. Fixit LW (Pidiproof LW+)'));
  assert.ok(pani.some((i) => i.name === 'Alkatra / M. Oil Rooftex'));
});

test('brand directory filtering supports multi-match rules and syncs with category/search', () => {
  const brandCounts = getBrandCounts(FEATURED_BRANDS, CATALOG_ITEMS);
  assert.equal(brandCounts['All Brands'], 93);
  assert.equal(brandCounts.Tata, 2);
  assert.equal(brandCounts.Albion, 4);
  assert.equal(brandCounts.Fevicol, 6);
  assert.equal(brandCounts['Dr. Fixit'], 2);
  assert.equal(brandCounts.Guli, 4);
  assert.equal(brandCounts['Tri-Circle'], 2);

  const tataDiscs = filterCatalogItems(CATALOG_ITEMS, {
    category: 'Cutting, Grinding & Abrasives',
    brand: 'Tata',
    searchQuery: '',
  });
  assert.equal(tataDiscs.length, 2);
  assert.ok(tataDiscs.some((i) => i.name === 'Cutting & Grinding Disc (Tata)'));
  assert.ok(tataDiscs.some((i) => i.name === 'Cutting & Grinding Disc (Golden Tata)'));
});

test('size/spec presets cover key hardware categories', () => {
  const padlock = CATALOG_ITEMS.find((i) => i.name === 'Padlock - Tri-Circle (Original)')!;
  assert.deepEqual(getSizeSpecPresets(padlock), ['32mm', '50mm', '63mm']);

  const fevicol = CATALOG_ITEMS.find((i) => i.name === 'Fevicol-SH Glue')!;
  assert.deepEqual(getSizeSpecPresets(fevicol), ['500g', '1kg', '5kg']);

  const giWire = CATALOG_ITEMS.find((i) => i.name === 'GI Wire (16 & 14 Gauge)')!;
  assert.deepEqual(getSizeSpecPresets(giWire), ['14G', '16G']);

  const tataDisc = CATALOG_ITEMS.find((i) => i.name === 'Cutting & Grinding Disc (Tata)')!;
  assert.deepEqual(getSizeSpecPresets(tataDisc), ['4"', '7"', '14"']);
});

test('bulk material list parser extracts quantities and fuzzy-matches English and Banglish items', () => {
  const rows = parseBulkMaterialList(`${SAMPLE_BULK_LIST}\nhaturi x3\nUnicorn Flux Capacitor x2`);
  assert.equal(rows.length, 7);

  assert.equal(rows[0].qty, 10);
  assert.equal(rows[0].matchedItem?.name, 'Albion Door Cylinder Lock');
  assert.equal(rows[3].matchedItem?.name, 'Cutting & Grinding Disc (Tata)');
  assert.equal(rows[5].qty, 3);
  assert.equal(rows[5].matchedItem?.name, 'Hammer (Ball Pein & Claw)');
  assert.equal(rows[6].matchedItem, null);
  assert.equal(rows[6].selected, false);
});

test('project bundles reference valid catalog items only', () => {
  assert.equal(PROJECT_BUNDLES.length, 3);
  const validIds = new Set(CATALOG_ITEMS.map((item) => item.id));
  for (const bundle of PROJECT_BUNDLES) {
    assert.ok(bundle.itemIds.length >= 4);
    for (const id of bundle.itemIds) {
      assert.ok(validIds.has(id), `Invalid item id ${id} in ${bundle.id}`);
    }
  }
});

test('quote upsert separates distinct sizeSpec variants and defaults blank specs to Standard / Any', () => {
  let quote = upsertQuoteEntry([], 'item-01', 2, 'Piece', '60mm Backset');
  quote = upsertQuoteEntry(quote, 'item-01', 3, 'Piece', '60mm Backset');
  quote = upsertQuoteEntry(quote, 'item-01', 1, 'Piece', '70mm Backset');
  quote = upsertQuoteEntry(quote, 'item-01', 4, 'Piece');

  assert.equal(quote.length, 3);
  assert.deepEqual(quote[0], { itemId: 'item-01', qty: 5, unit: 'Piece', sizeSpec: '60mm Backset' });
  assert.deepEqual(quote[1], { itemId: 'item-01', qty: 1, unit: 'Piece', sizeSpec: '70mm Backset' });
  assert.deepEqual(quote[2], { itemId: 'item-01', qty: 4, unit: 'Piece', sizeSpec: undefined });
  assert.equal(displaySizeSpec(quote[2].sizeSpec), 'Standard / Any');
});

test('WhatsApp message, wa.me URL, Inquiry Ref, and mailto link format accurately', () => {
  const ref = generateInquiryRef(new Date('2026-12-14T00:00:00Z'));
  assert.match(ref, /^JHS-2026-\d{4}$/);

  const quote = upsertQuoteEntry([], 'item-01', 4, 'Piece', '60mm Backset');
  const waMsg = buildWhatsAppQuoteMessage({
    entries: quote,
    referenceNumber: ref,
    dateLabel: '14 Dec 2026',
    customerMode: 'trade',
    customerName: 'Concord Site 4',
  });
  assert.ok(waMsg.includes('*Janata Hardware Store — Quote Request*'));
  assert.ok(waMsg.includes(ref));
  assert.ok(
    waMsg.includes(
      '1. Albion Door Cylinder Lock (SL 01) | Spec: 60mm Backset | Qty: 4 Piece | Rate on Quote',
    ),
  );
  assert.ok(waMsg.includes('Shop # 71, KBBS Super Market, 3/D Karwan Bazar, Dhaka'));

  const waUrl = buildWhatsAppUrl(waMsg, '8801990414627');
  assert.ok(waUrl?.startsWith('https://wa.me/8801990414627?text='));
  assert.equal(buildWhatsAppUrl(waMsg, ''), null);

  const text = formatQuoteRequestText({
    entries: quote,
    customerMode: 'trade',
    referenceNumber: ref,
    customerName: 'Concord Site 4',
  });
  assert.ok(text.includes(STORE_INFO.address));
  assert.ok(text.includes('Spec: 60mm Backset'));

  const mailto = buildMailtoQuoteHref({ entries: quote, customerMode: 'retail', referenceNumber: ref });
  assert.ok(mailto.startsWith(`mailto:${STORE_INFO.email}?subject=`));

  const activeContact = getWhatsAppContactInfo('8801990414627', '+8801990414627');
  assert.equal(activeContact.href, 'https://wa.me/8801990414627');
  assert.equal(activeContact.display, '+8801990414627');

  const emptyContact = getWhatsAppContactInfo('', '+8801990414627');
  assert.equal(emptyContact.href, null);
  assert.equal(emptyContact.display, '[Add Phone / WhatsApp]');
});
