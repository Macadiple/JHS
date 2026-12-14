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
  formatBdtPrice,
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

test('parseBdtPrice and formatBdtPrice parse formatted BDT rates cleanly and never invent prices', () => {
  assert.equal(parseBdtPrice('৳ 4,500'), 4500);
  assert.equal(parseBdtPrice('4500'), 4500);
  assert.equal(parseBdtPrice('BDT 1,250.50'), 1250.5);
  assert.equal(parseBdtPrice('Tk 320'), 320);
  assert.equal(parseBdtPrice(''), null);
  assert.equal(parseBdtPrice('Call'), null);
  assert.equal(parseBdtPrice('0'), null);

  assert.equal(formatBdtPrice(4500), '৳ 4,500');
  assert.equal(formatBdtPrice(1250.5), '৳ 1,250.50');
  assert.equal(formatBdtPrice(null), null);
  assert.equal(formatBdtPrice(0), null);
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
  assert.deepEqual(extractSheetColours('', 'Silver / Gold', true), {
    colourOptions: ['Silver', 'Gold'],
  });
  assert.deepEqual(extractSheetColours('', 'General purpose sealant', true), {});
  assert.deepEqual(extractSheetColours('', 'Red / Black', false), {});
});

test('groupCatalogProducts auto-groups Ladder, Tower Bolt, and Door & Window Hinges while keeping Piano Hinge separate', () => {
  const groups = groupCatalogProducts(CATALOG_ITEMS);
  // 93 atomic rows -> Ladder (-1), Tower Bolt (-2), Door & Window Hinges (-3) = 87 groups
  assert.equal(groups.length, 87);

  const ladder = groups.find((g) => g.name === 'Ladder');
  assert.ok(ladder);
  assert.equal(ladder.hasMultipleMaterials, true);
  assert.equal(ladder.hasMultipleColours, false);
  assert.deepEqual(getGroupMaterialOptions(ladder), ['Aluminium', 'Stainless Steel']);
  assert.deepEqual(
    ladder.variants.map((v) => v.slNo),
    ['57', '58'],
  );

  const towerBolt = groups.find((g) => g.name === 'Tower Bolt');
  assert.ok(towerBolt);
  assert.deepEqual(getGroupMaterialOptions(towerBolt), ['Stainless Steel', 'Brass', 'Salam']);
  assert.deepEqual(
    towerBolt.variants.map((v) => v.slNo),
    ['78', '80', '79'],
  );

  const hinges = groups.find((g) => g.name === 'Door & Window Hinges');
  assert.ok(hinges);
  assert.deepEqual(getGroupMaterialOptions(hinges), [
    'Stainless Steel 4" (3mm)',
    'Stainless Steel 4" (4mm)',
    'Stainless Steel 5"',
    'Brass',
  ]);
  assert.deepEqual(
    hinges.variants.map((v) => v.slNo),
    ['51', '52', '53', '54'],
  );

  const pianoHinge = groups.find((g) => g.name === 'Hinges 6\'-0" Long (Piano Hinge)');
  assert.ok(pianoHinge);
  assert.equal(pianoHinge.variants.length, 1);
  assert.equal(pianoHinge.variants[0].slNo, '55');
});

test('explicit Parent Product, Material, Colour, Price, and Stock Qty=0 from Google Sheets update variants dynamically', () => {
  const csv = [
    'SL No,Category,Parent Product,Product Name,Material,Colour,Unit,Current Stock,Status,Price,Image URL',
    '57,"Hand Tools, Welding & Ladders",Ladder,Ladder — Aluminium,Aluminium,,Piece,10,In Stock,"৳ 3,200",https://example.com/ladder-alum.jpg',
    '58,"Hand Tools, Welding & Ladders",Ladder,Ladder — Stainless Steel,Stainless Steel,,Piece,0,In Stock,4800,',
    '71,"Adhesives, Sealants & Finishes",,Spray Paint Colour,,"Red, Black, Silver",Can,15,In Stock,350,https://example.com/spray.jpg',
  ].join('\n');

  const items = parseGoogleSheetCsv(csv, CATALOG_ITEMS);
  assert.equal(items.length, 3);
  assert.equal(items[0].price, 3200);
  assert.equal(items[1].price, 4800);
  assert.equal(items[1].isOutOfStock, true);
  assert.equal(items[1].stockStatus, 'Out of Stock');
  assert.deepEqual(items[2].colourOptions, ['Red', 'Black', 'Silver']);

  const groups = groupCatalogProducts(items);
  assert.equal(groups.length, 2);

  const ladder = groups[0];
  assert.equal(ladder.name, 'Ladder');
  assert.equal(ladder.variants.length, 2);
  assert.equal(ladder.variants[0].price, 3200);
  assert.equal(ladder.variants[0].isOutOfStock, false);
  assert.equal(ladder.variants[1].price, 4800);
  assert.equal(ladder.variants[1].isOutOfStock, true);
  // Variant 2 has blank Image URL so it inherits parent's sheet Image URL
  assert.equal(ladder.variants[1].imageUrl, 'https://example.com/ladder-alum.jpg');

  const selectedSS = selectVariantByMaterial(ladder, 'Stainless Steel');
  assert.equal(selectedSS.slNo, '58');
  assert.equal(selectedSS.price, 4800);

  // Under out-of-stock filter, Ladder stays visible and prefers the out-of-stock SS variant
  const oosFiltered = filterGroupedProducts(groups, {
    category: 'All',
    searchQuery: '',
    availability: 'out-of-stock',
  });
  assert.equal(oosFiltered.length, 1);
  assert.equal(
    getPreferredVariant(oosFiltered[0], { availability: 'out-of-stock' }).slNo,
    '58',
  );

  // Searching "Stainless" pre-selects Stainless Steel variant
  assert.equal(getPreferredVariant(ladder, { searchQuery: 'Stainless' }).slNo, '58');

  const spray = groups[1];
  assert.equal(spray.hasMultipleColours, true);
  assert.deepEqual(getGroupColourOptions(spray), ['Red', 'Black', 'Silver']);
  assert.equal(selectVariantByColour(spray, 'Silver').colour, 'Silver');
  assert.equal(selectVariantByColour(spray, 'Silver').price, 350);
});

test('quote entries keep different variants separate and include Material, Colour, SL No, and BDT subtotals in exports', () => {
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
    unitPrice: 3200,
  });
  quote = upsertQuoteEntry(quote, items[1].id, 1, 'Piece', undefined, true, {
    material: 'Stainless Steel',
    slNo: '58',
    unitPrice: 4800,
  });
  quote = upsertQuoteEntry(quote, items[2].id, 3, 'Can', undefined, false, {
    colour: 'Red',
    slNo: '71',
    unitPrice: null,
  });
  quote = upsertQuoteEntry(quote, items[2].id, 2, 'Can', undefined, false, {
    colour: 'Black',
    slNo: '71',
    unitPrice: null,
  });

  assert.equal(quote.length, 4);

  const wa = buildWhatsAppQuoteMessage({
    entries: quote,
    referenceNumber: 'JHS-2026-4455',
    dateLabel: '14 Dec 2026',
    customerMode: 'trade',
    catalogById: byId,
  });
  assert.ok(wa.includes('[Aluminium] (SL 57)'));
  assert.ok(wa.includes('Rate: ৳ 3,200/Piece (Est. ৳ 6,400)'));
  assert.ok(wa.includes('[Stainless Steel] (SL 58)'));
  assert.ok(wa.includes('[STOCK REQUEST - CURRENTLY OUT OF STOCK]'));
  assert.ok(wa.includes('[Red] (SL 71)'));
  assert.ok(wa.includes('[Black] (SL 71)'));
  assert.ok(wa.includes('| Rate on Quote'));
  assert.ok(wa.includes('Estimated Subtotal (priced items): ৳ 11,200'));

  const email = formatQuoteRequestText({
    entries: quote,
    referenceNumber: 'JHS-2026-4455',
    customerMode: 'trade',
    catalogById: byId,
  });
  assert.ok(email.includes('[Aluminium] (SL #57)'));
  assert.ok(email.includes('Estimated Subtotal (priced items): ৳ 11,200'));
});

test('reorganized Master Stock Inventory columns B-P map Material / Spec, Colour, Unit Price (BDT), Notes, Image URL, and 2-digit SL padding accurately', () => {
  const reorganizedCsv = [
    ',SL No,Warehouse Ledger Page,Category,Product Name (Cleaned),Stock Book Entry,Unit,Current Stock,Reorder Level,Status,Parent Product,Material / Spec,Colour,Unit Price (BDT),Notes,Image URL',
    ',1,5,"Locks, Latches & Security",Albion Door Cylinder Lock,ALBION,Piece,12,5,In Stock,Albion Door Cylinder Lock,,,"৳ 1,250",Standard door cylinder,https://example.com/sl01.jpg',
    ',51,550,"Door, Window & Furniture Fittings","Hinges 4"" Stainless Steel (3mm)",HINGES,Pair,20,5,In Stock,Door & Window Hinges,"Stainless Steel 4"" (3mm)",,৳ 450,,',
    ',54,600,"Door, Window & Furniture Fittings",Hinges (Brass),HINGES BRASS,Pair,0,5,In Stock,Door & Window Hinges,Brass,,৳ 620,,',
    ',70,-,"Adhesives, Sealants & Finishes",Silicone Sealant (Clear),SILICONE,Tube,15,5,In Stock,Silicone Sealant,,Clear,BDT 280,Waterproof glass & bathroom sealant,https://example.com/silicone-clear.jpg',
    ',70B,-,"Adhesives, Sealants & Finishes",Silicone Sealant (Black),SILICONE,Tube,0,5,Out of Stock,Silicone Sealant,,Black,BDT 310,,https://example.com/silicone-black.jpg',
  ].join('\n');

  const items = parseGoogleSheetCsv(reorganizedCsv, CATALOG_ITEMS);
  assert.equal(items.length, 5);

  // Two-digit SL padding preserved ("1" -> "01") and internal ledgerPage kept separate
  assert.equal(items[0].itemCode, '01');
  assert.equal(items[0].ledgerPage, '5');
  assert.equal(items[0].reorderLevel, 5);
  assert.equal(items[0].price, 1250);
  assert.equal(items[0].defaultUnit, 'Piece');

  // Material / Spec mapped accurately
  assert.equal(items[1].parentProduct, 'Door & Window Hinges');
  assert.equal(items[1].material, 'Stainless Steel 4" (3mm)');
  assert.equal(items[1].price, 450);
  assert.equal(items[2].material, 'Brass');
  assert.equal(items[2].isOutOfStock, true);
  assert.equal(items[2].stockStatus, 'Out of Stock');
  assert.equal(items[2].price, 620);

  const groups = groupCatalogProducts(items);
  assert.equal(groups.length, 3);

  const hingesGroup = groups.find((g) => g.name === 'Door & Window Hinges');
  assert.ok(hingesGroup);
  assert.equal(hingesGroup.hasMultipleMaterials, true);
  assert.deepEqual(getGroupMaterialOptions(hingesGroup), ['Stainless Steel 4" (3mm)', 'Brass']);
  assert.equal(selectVariantByMaterial(hingesGroup, 'Brass').price, 620);
  assert.equal(selectVariantByMaterial(hingesGroup, 'Brass').isOutOfStock, true);

  // Multiple rows sharing Parent Product with different Colour values switch price, stock, SL No, and image
  const siliconeGroup = groups.find((g) => g.name === 'Silicone Sealant');
  assert.ok(siliconeGroup);
  assert.equal(siliconeGroup.hasMultipleColours, true);
  assert.equal(siliconeGroup.hasMultipleMaterials, false);
  assert.deepEqual(getGroupColourOptions(siliconeGroup), ['Clear', 'Black']);
  const blackSilicone = selectVariantByColour(siliconeGroup, 'Black');
  assert.equal(blackSilicone.slNo, '70B');
  assert.equal(blackSilicone.price, 310);
  assert.equal(blackSilicone.isOutOfStock, true);
  assert.equal(blackSilicone.imageUrl, 'https://example.com/silicone-black.jpg');
});

