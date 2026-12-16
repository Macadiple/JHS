import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_ITEMS } from '../data/catalog';
import {
  extractSheetColours,
  parseBdtPrice,
  parseGoogleSheetCsv,
} from './sheetSync';
import {
  filterGroupedProducts,
  getGroupColourOptions,
  getGroupMaterialOptions,
  getPreferredVariant,
  groupCatalogProducts,
  selectVariantByColour,
  selectVariantByMaterial,
} from './productGrouping';
import {
  buildWhatsAppQuoteMessage,
  formatQuoteRequestText,
  upsertQuoteEntry,
} from './catalogLogic';

test('parseBdtPrice parses internal BDT rates cleanly and returns null when blank', () => {
  assert.equal(parseBdtPrice('৳ 4,500'), 4500);
  assert.equal(parseBdtPrice('4500'), 4500);
  assert.equal(parseBdtPrice('BDT 1,250.50'), 1250.5);
  assert.equal(parseBdtPrice(''), null);
  assert.equal(parseBdtPrice('Call'), null);
  assert.equal(parseBdtPrice('0'), null);
});

test('extractSheetColours parses explicit sheet colours and never invents colours when blank', () => {
  assert.deepEqual(extractSheetColours('Red, Black / White', '', false), {
    colourOptions: ['Red', 'Black', 'White'],
  });
  assert.deepEqual(extractSheetColours('Clear', '', false), { colour: 'Clear' });
  assert.deepEqual(
    extractSheetColours('', 'Available colours: Clear, White, Black', true),
    { colourOptions: ['Clear', 'White', 'Black'] },
  );
  assert.deepEqual(extractSheetColours('', 'General purpose sealant', true), {});
  assert.deepEqual(extractSheetColours('', 'Red / Black', false), {});
});

test('groupCatalogProducts auto-groups Ladder, Tower Bolt, and Door & Window Hinges while keeping Piano Hinge separate', () => {
  const groups = groupCatalogProducts(CATALOG_ITEMS);
  assert.equal(groups.length, 87);

  const ladder = groups.find((g) => g.name === 'Ladder');
  assert.ok(ladder);
  assert.equal(ladder.hasMultipleMaterials, true);
  assert.deepEqual(getGroupMaterialOptions(ladder), ['Aluminium', 'Stainless Steel']);
  assert.deepEqual(ladder.variants.map((v) => v.slNo), ['57', '58']);

  const towerBolt = groups.find((g) => g.name === 'Tower Bolt');
  assert.ok(towerBolt);
  assert.deepEqual(getGroupMaterialOptions(towerBolt), ['Stainless Steel', 'Brass', 'Salam']);

  const hinges = groups.find((g) => g.name === 'Door & Window Hinges');
  assert.ok(hinges);
  assert.equal(hinges.variants.length, 4);

  const pianoHinge = groups.find((g) => g.name === 'Hinges 6\'-0" Long (Piano Hinge)');
  assert.ok(pianoHinge);
  assert.equal(pianoHinge.variants.length, 1);
});

test('explicit Parent Product, Material, Colour, image URL inheritance, and Stock Qty=0 work dynamically', () => {
  const csv = [
    'SL No,Category,Parent Product,Product Name,Material,Colour,Unit,Current Stock,Status,Price,Image URL',
    '57,"Hand Tools, Welding & Ladders",Ladder,Ladder — Aluminium,Aluminium,,Piece,10,In Stock,"৳ 3,200",/products/ladder-alum.jpg',
    '58,"Hand Tools, Welding & Ladders",Ladder,Ladder — Stainless Steel,Stainless Steel,,Piece,0,In Stock,4800,',
    '71,"Adhesives, Sealants & Finishes",,Spray Paint Colour,,"Red, Black, Silver",Can,15,In Stock,350,https://cdn.example.com/spray-paint.jpg',
  ].join('\n');

  const items = parseGoogleSheetCsv(csv, CATALOG_ITEMS);
  assert.equal(items.length, 3);
  assert.equal(items[0].image, '/products/ladder-alum.jpg');
  assert.equal(items[1].isOutOfStock, true);
  assert.equal(items[2].image, 'https://cdn.example.com/spray-paint.jpg');
  assert.deepEqual(items[2].colourOptions, ['Red', 'Black', 'Silver']);

  const groups = groupCatalogProducts(items);
  assert.equal(groups.length, 2);

  const ladder = groups[0];
  assert.equal(ladder.variants.length, 2);
  // Variant 2 inherits parent's image
  assert.equal(ladder.variants[1].image, '/products/ladder-alum.jpg');
  assert.equal(selectVariantByMaterial(ladder, 'Stainless Steel').slNo, '58');

  const oosFiltered = filterGroupedProducts(groups, {
    category: 'All',
    searchQuery: '',
    availability: 'out-of-stock',
  });
  assert.equal(oosFiltered.length, 1);
  assert.equal(getPreferredVariant(oosFiltered[0], { availability: 'out-of-stock' }).slNo, '58');

  // Forgiving search works on grouped products too (e.g., typo "lader")
  const fuzzyLadder = filterGroupedProducts(groups, {
    category: 'All',
    searchQuery: 'lader',
  });
  assert.equal(fuzzyLadder.length, 1);
  assert.equal(fuzzyLadder[0].name, 'Ladder');

  const spray = groups[1];
  assert.equal(spray.image, 'https://cdn.example.com/spray-paint.jpg');
  assert.deepEqual(getGroupColourOptions(spray), ['Red', 'Black', 'Silver']);
  assert.equal(selectVariantByColour(spray, 'Silver').colour, 'Silver');
});

test('quote entries keep different variants separate and include Material, Colour, SL No without fixed prices in exports', () => {
  const csv = [
    'SL No,Category,Parent Product,Product Name,Material,Colour,Unit,Current Stock,Status,Price',
    '57,"Hand Tools, Welding & Ladders",Ladder,Ladder — Aluminium,Aluminium,,Piece,10,In Stock,3200',
    '58,"Hand Tools, Welding & Ladders",Ladder,Ladder — Stainless Steel,Stainless Steel,,Piece,0,Out of Stock,4800',
    '71,"Adhesives, Sealants & Finishes",,Spray Paint Colour,,"Red, Black",Can,15,In Stock,',
  ].join('\n');

  const items = parseGoogleSheetCsv(csv, CATALOG_ITEMS);
  const byId = Object.fromEntries(items.map((item) => [item.id, item]));

  let quote = upsertQuoteEntry([], items[0].id, 2, 'Piece', undefined, false, {
    material: 'Aluminium',
    slNo: '57',
  });
  quote = upsertQuoteEntry(quote, items[1].id, 1, 'Piece', undefined, true, {
    material: 'Stainless Steel',
    slNo: '58',
  });
  quote = upsertQuoteEntry(quote, items[2].id, 3, 'Can', undefined, false, {
    colour: 'Red',
    slNo: '71',
  });
  quote = upsertQuoteEntry(quote, items[2].id, 2, 'Can', undefined, false, {
    colour: 'Black',
    slNo: '71',
  });

  assert.equal(quote.length, 4);

  const wa = buildWhatsAppQuoteMessage({
    entries: quote,
    referenceNumber: 'JHS-2026-4455',
    dateLabel: '14 Dec 2026',
    catalogById: byId,
  });
  assert.ok(wa.includes('1. Ladder — Aluminium, 2 pcs (note: Aluminium)'));
  assert.ok(
    wa.includes('2. Ladder — Stainless Steel, 1 pc (note: Stainless Steel) [STOCK REQUEST - CURRENTLY OUT OF STOCK]'),
  );
  assert.ok(wa.includes('3. Spray Paint Colour, 3 cans (note: Red)'));
  assert.ok(wa.includes('4. Spray Paint Colour, 2 cans (note: Black)'));
  assert.ok(!wa.includes('৳'));
  assert.ok(!wa.includes('Estimated Subtotal'));

  const email = formatQuoteRequestText({
    entries: quote,
    referenceNumber: 'JHS-2026-4455',
    catalogById: byId,
  });
  assert.ok(email.includes('1. Ladder — Aluminium, 2 pcs (note: Aluminium)'));
  assert.ok(!email.includes('৳'));
});
