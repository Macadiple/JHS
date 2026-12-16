import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { CATALOG_ITEMS, getSizeSpecPresets } from '../data/catalog';
import {
  VARIANT_IMAGE_MAP,
  extractSheetColours,
  extractSheetMaterialSpecs,
  parseBdtPrice,
  parseGoogleSheetCsv,
} from './sheetSync';
import {
  filterGroupedProducts,
  filterVisibleCatalogGroups,
  getGroupColourOptions,
  getGroupMaterialOptions,
  getGroupOverviewStockStatus,
  getGroupedCategoryCounts,
  getPreferredVariant,
  groupCatalogProducts,
  selectVariantByColour,
  selectVariantByMaterial,
} from './productGrouping';
import {
  buildWhatsAppQuoteMessage,
  formatQuoteRequestText,
  getOrderedBrands,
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
  assert.ok(wa.includes('1. Ladder — Aluminium, 2 pcs'));
  assert.ok(
    wa.includes('2. Ladder — Stainless Steel, 1 pc [STOCK REQUEST - CURRENTLY OUT OF STOCK]'),
  );
  assert.ok(wa.includes('3. Spray Paint Colour — Red, 3 cans'));
  assert.ok(wa.includes('4. Spray Paint Colour — Black, 2 cans'));
  assert.ok(!wa.includes('৳'));
  assert.ok(!wa.includes('Estimated Subtotal'));

  const email = formatQuoteRequestText({
    entries: quote,
    referenceNumber: 'JHS-2026-4455',
    catalogById: byId,
  });
  assert.ok(email.includes('1. Ladder — Aluminium, 2 pcs'));
  assert.ok(email.includes('3. Spray Paint Colour — Red, 3 cans'));
  assert.ok(!email.includes('৳'));
});

test('data-driven Parent Product grouping swaps per-row images, stock status, overview image, and hides empty Material / Spec pickers', () => {
  assert.deepEqual(extractSheetMaterialSpecs(''), {});
  assert.deepEqual(extractSheetMaterialSpecs('-'), {});
  assert.deepEqual(extractSheetMaterialSpecs('N/A'), {});
  assert.deepEqual(extractSheetMaterialSpecs('Stainless Steel 4" (3mm)'), {
    material: 'Stainless Steel 4" (3mm)',
  });
  assert.deepEqual(extractSheetMaterialSpecs('32mm, 50mm, 63mm'), {
    materialOptions: ['32mm', '50mm', '63mm'],
  });

  const csv = [
    'SL No,Category,Product Name,Unit,Current Stock,Status,Parent Product,Material / Spec,Colour,Image URL',
    '01,"Locks, Latches & Security Hardware",Albion Door Cylinder Lock,Piece,12,In Stock,Albion Door Cylinder Lock,,,/products/albion-cylindrical-lock.jpg',
    '01A,"Locks, Latches & Security Hardware",Albion Door Cylinder Lock,Piece,10,In Stock,Albion Door Cylinder Lock,,Polished Chrome,/products/albion-lock-chrome.jpg',
    '01B,"Locks, Latches & Security Hardware",Albion Door Cylinder Lock,Piece,3,Low Stock,Albion Door Cylinder Lock,,Polished Brass,/products/albion-lock-brass.jpg',
    '01C,"Locks, Latches & Security Hardware",Albion Door Cylinder Lock,Piece,0,Out of Stock,Albion Door Cylinder Lock,,Antique Copper,/products/albion-lock-copper.jpg',
    '08,"Hand Tools, Welding, Ladders & Plumbing/Misc",Bucket,Piece,15,In Stock,,,,',
    '47A,"Locks, Latches & Security Hardware",Guli Dead Bolt Lock,Piece,8,In Stock,Guli Dead Bolt Lock,,Brass,/products/guli-deadbolt-lock-brass.webp',
    '47B,"Locks, Latches & Security Hardware",Guli Dead Bolt Lock,Piece,0,Out of Stock,Guli Dead Bolt Lock,,Stainless Steel,/products/guli-deadbolt-lock-ss.webp',
    '51,"Door, Window & Furniture Fittings",Hinges 4" Stainless Steel (3mm),Pair,20,In Stock,Door & Window Hinges,"Stainless Steel 4"" (3mm)",,/products/hinges-ss.jpg',
    '54,"Door, Window & Furniture Fittings",Hinges (Brass),Pair,10,In Stock,Door & Window Hinges,Brass,,/products/hinges-brass.jpg',
  ].join('\n');

  const items = parseGoogleSheetCsv(csv, CATALOG_ITEMS);
  const groups = groupCatalogProducts(items);
  assert.equal(groups.length, 4);

  // 1. Multi-row Albion with overview row: extracts overviewImage, no bogus blank variant, no Material / Spec
  const albion = groups[0];
  assert.equal(albion.name, 'Albion Door Cylinder Lock');
  assert.equal(albion.overviewImage, '/products/albion-cylindrical-lock.jpg');
  assert.equal(albion.variants.length, 3);
  assert.equal(albion.hasMultipleColours, true);
  assert.equal(albion.hasMultipleMaterials, false);
  assert.deepEqual(getGroupColourOptions(albion), [
    'Polished Chrome',
    'Polished Brass',
    'Antique Copper',
  ]);
  assert.equal(getGroupOverviewStockStatus(albion), 'In Stock');
  assert.equal(selectVariantByColour(albion, 'Polished Brass').image, '/products/albion-lock-brass.jpg');
  assert.equal(selectVariantByColour(albion, 'Antique Copper').isOutOfStock, true);
  assert.deepEqual(getSizeSpecPresets(items[1], albion), []);

  // 2. Bucket with blank Material / Spec: zero fallback presets (no Standard / Medium / Heavy Duty)
  const bucketGroup = groups[1];
  assert.equal(bucketGroup.name, 'Bucket');
  assert.equal(bucketGroup.variants.length, 1);
  assert.equal(bucketGroup.hasMultipleMaterials, false);
  assert.deepEqual(getGroupMaterialOptions(bucketGroup), []);
  assert.deepEqual(getSizeSpecPresets(items[4], bucketGroup), []);

  // 3. Multi-row Guli resolves overviewImage from VARIANT_IMAGE_MAP, swaps image & stock, zero Material / Spec fallbacks
  const guli = groups[2];
  assert.equal(guli.name, 'Guli Dead Bolt Lock');
  assert.equal(guli.overviewImage, '/products/guli-deadbolt-lock-default.jpg');
  assert.equal(guli.variants.length, 2);
  assert.equal(guli.hasMultipleMaterials, false);
  assert.equal(selectVariantByColour(guli, 'Stainless Steel').image, '/products/guli-deadbolt-lock-ss.webp');
  assert.equal(selectVariantByColour(guli, 'Stainless Steel').isOutOfStock, true);
  assert.deepEqual(getSizeSpecPresets(items[5], guli), []);

  // 4. Multi-row Hinges with populated Material / Spec: preserves exact sheet Material / Spec values
  const hinges = groups[3];
  assert.equal(hinges.name, 'Door & Window Hinges');
  assert.equal(hinges.hasMultipleMaterials, true);
  assert.deepEqual(getGroupMaterialOptions(hinges), ['Stainless Steel 4" (3mm)', 'Brass']);
  assert.deepEqual(getSizeSpecPresets(items[7], hinges), ['Stainless Steel 4" (3mm)', 'Brass']);
});

test('filterVisibleCatalogGroups hides missing/broken-image cards and keeps category counts and brand pills synced', () => {
  const csv = [
    'SL No,Category,Product Name,Unit,Current Stock,Status,Parent Product,Material / Spec,Colour,Image URL',
    '01A,"Locks, Latches & Security Hardware",Albion Door Cylinder Lock,Piece,10,In Stock,Albion Door Cylinder Lock,,Polished Chrome,/products/albion-lock-chrome.jpg',
    '01B,"Locks, Latches & Security Hardware",Albion Door Cylinder Lock,Piece,5,In Stock,Albion Door Cylinder Lock,,Polished Brass,/products/broken-brass.jpg',
    '34,"Adhesives, Sealants, Waterproofing & Finishes",Fevicol-SH Glue,Tin,15,In Stock,,,,/products/broken-fevicol.jpg',
    '08,"Hand Tools, Welding, Ladders & Plumbing/Misc",Bucket,Piece,10,In Stock,,,,',
  ].join('\n');

  const items = parseGoogleSheetCsv(csv, CATALOG_ITEMS);
  const allGroups = groupCatalogProducts(items);
  assert.equal(allGroups.length, 3);

  // Before any runtime image errors, Bucket (blank Image URL) is hidden, Albion & Fevicol are visible
  const initialVisible = filterVisibleCatalogGroups(allGroups);
  assert.equal(initialVisible.length, 2);
  const initialCats = getGroupedCategoryCounts(initialVisible).filter((c) => c.count > 0);
  assert.deepEqual(
    initialCats.map((c) => ({ name: c.name, count: c.count })),
    [
      { name: 'Locks, Latches & Security Hardware', count: 1 },
      { name: 'Adhesives, Sealants, Waterproofing & Finishes', count: 1 },
    ],
  );

  // After 404 errors on broken-brass.jpg and broken-fevicol.jpg:
  // - Fevicol card disappears completely (and its category count drops to 0 / hidden)
  // - Albion stays visible and Polished Brass falls back to the working Albion overview image
  const broken = new Set(['/products/broken-brass.jpg', '/products/broken-fevicol.jpg']);
  const afterErrors = filterVisibleCatalogGroups(allGroups, broken);
  assert.equal(afterErrors.length, 1);
  assert.equal(afterErrors[0].name, 'Albion Door Cylinder Lock');
  assert.equal(afterErrors[0].variants[1].image, '/products/albion-cylindrical-lock.jpg');

  const updatedCats = getGroupedCategoryCounts(afterErrors).filter((c) => c.count > 0);
  assert.deepEqual(
    updatedCats.map((c) => ({ name: c.name, count: c.count })),
    [{ name: 'Locks, Latches & Security Hardware', count: 1 }],
  );

  const visibleIds = new Set(afterErrors.flatMap((g) => g.variants.map((v) => v.itemId)));
  const visibleBrands = getOrderedBrands(items.filter((i) => visibleIds.has(i.id)));
  assert.deepEqual(visibleBrands, ['All Brands', 'Albion']);
});

test('single-row SL 01 Albion and SL 47 Guli swap solo colour photos via VARIANT_IMAGE_MAP and all 8 assets exist on disk', () => {
  // Verify all 8 Albion & Guli image assets exist in public/products/
  const requiredAssets = [
    '/products/albion-cylindrical-lock.jpg',
    '/products/albion-lock-chrome.jpg',
    '/products/albion-lock-brass.jpg',
    '/products/albion-lock-stainless.jpg',
    '/products/albion-lock-copper.jpg',
    '/products/guli-deadbolt-lock-default.jpg',
    '/products/guli-deadbolt-lock-brass.webp',
    '/products/guli-deadbolt-lock-ss.webp',
  ];
  for (const assetPath of requiredAssets) {
    const diskPath = path.join(process.cwd(), 'public', assetPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Expected product image on disk: ${diskPath}`);
  }
  assert.ok(VARIANT_IMAGE_MAP['albion door cylinder lock']);
  assert.ok(VARIANT_IMAGE_MAP['guli dead bolt lock']);

  // Simulate exact live Google Sheet single-row format for SL 01 and SL 47 + a custom multi-row product
  const csv = [
    'SL No,Category,Product Name,Unit,Current Stock,Status,Parent Product,Material / Spec,Colour,Image URL',
    '01,"Locks, Latches & Security Hardware",Albion Door Cylinder Lock,Piece,12,In Stock,Albion Door Cylinder Lock,,"Polished Chrome, Polished Brass, Satin Stainless Steel, Antique Copper",/products/albion-cylindrical-lock.jpg',
    '47,"Locks, Latches & Security Hardware",Guli Dead Bolt Lock,Piece,8,In Stock,Guli Dead Bolt Lock,,"Brass, Stainless Steel",/products/guli-deadbolt-lock-brass.webp',
    '99A,"Locks, Latches & Security Hardware",Yale Smart Handle,Piece,5,In Stock,Yale Smart Handle,,Matte Black,https://cdn.example.com/yale-black.webp',
    '99B,"Locks, Latches & Security Hardware",Yale Smart Handle,Piece,4,In Stock,Yale Smart Handle,,Satin Gold,https://cdn.example.com/yale-gold.webp',
  ].join('\n');

  const items = parseGoogleSheetCsv(csv, CATALOG_ITEMS);
  const groups = filterVisibleCatalogGroups(groupCatalogProducts(items));
  assert.equal(groups.length, 3);

  // Albion SL 01: overviewImage defaults to group photo; each of the 4 colours resolves to its solo image
  const albion = groups[0];
  assert.equal(albion.name, 'Albion Door Cylinder Lock');
  assert.equal(albion.overviewImage, '/products/albion-cylindrical-lock.jpg');
  assert.equal(albion.variants.length, 4);
  assert.equal(
    selectVariantByColour(albion, 'Polished Chrome').image,
    '/products/albion-lock-chrome.jpg',
  );
  assert.equal(
    selectVariantByColour(albion, 'Polished Brass').image,
    '/products/albion-lock-brass.jpg',
  );
  assert.equal(
    selectVariantByColour(albion, 'Satin Stainless Steel').image,
    '/products/albion-lock-stainless.jpg',
  );
  assert.equal(
    selectVariantByColour(albion, 'Antique Copper').image,
    '/products/albion-lock-copper.jpg',
  );

  // Guli SL 47: overviewImage defaults to side-by-side photo; Brass & Stainless Steel resolve to solo photos
  const guli = groups[1];
  assert.equal(guli.name, 'Guli Dead Bolt Lock');
  assert.equal(guli.overviewImage, '/products/guli-deadbolt-lock-default.jpg');
  assert.equal(guli.variants[0].colour, 'Brass');
  assert.equal(
    selectVariantByColour(guli, 'Brass').image,
    '/products/guli-deadbolt-lock-brass.webp',
  );
  assert.equal(
    selectVariantByColour(guli, 'Stainless Steel').image,
    '/products/guli-deadbolt-lock-ss.webp',
  );

  // Future multi-row Parent Product in Google Sheet swaps per-row Image URLs automatically
  const yale = groups[2];
  assert.equal(yale.name, 'Yale Smart Handle');
  assert.equal(
    selectVariantByColour(yale, 'Matte Black').image,
    'https://cdn.example.com/yale-black.webp',
  );
  assert.equal(
    selectVariantByColour(yale, 'Satin Gold').image,
    'https://cdn.example.com/yale-gold.webp',
  );
});



