import test from 'node:test';
import assert from 'node:assert/strict';
import { GOOGLE_SHEET_CSV_URL } from '../config/store';
import { CATALOG_ITEMS } from '../data/catalog';
import {
  SHEET_CACHE_TTL_MS,
  buildCacheBustedSheetUrl,
  cleanCustomerNote,
  clearLiveCatalogCache,
  fetchLiveCatalog,
  filterStorefrontItemsWithImages,
  inferBrandFromName,
  isValidProductImageUrl,
  mapSheetCategory,
  mapSheetStockStatus,
  mapSheetUnit,
  normalizeSheetBrand,
  parseCsvRows,
  parseGoogleSheetCsv,
} from './sheetSync';
import {
  buildWhatsAppQuoteMessage,
  filterCatalogItems,
  formatQuoteRequestText,
  upsertQuoteEntry,
} from './catalogLogic';

test('parseCsvRows properly parses quoted inch/foot marks, commas, and CRLF line endings', () => {
  const csv = [
    ',SL No,Category,Product Name (Cleaned),Unit,Status,Notes',
    ',51,"Door, Window & Furniture Fittings","Hinges 4"" Stainless Steel (3mm)",Pair,In Stock,',
    ',55,"Door, Window & Furniture Fittings","Hinges 6\'-0"" Long (Piano Hinge)",Piece,Low Stock,',
    ',44,"Cutting, Grinding & Abrasives","Flap Disc 4""",Piece,Out of Stock,"Metal finishing"',
  ].join('\r\n');

  const rows = parseCsvRows(csv);
  assert.equal(rows.length, 4);
  assert.equal(rows[1][2], 'Door, Window & Furniture Fittings');
  assert.equal(rows[1][3], 'Hinges 4" Stainless Steel (3mm)');
  assert.equal(rows[2][3], 'Hinges 6\'-0" Long (Piano Hinge)');
  assert.equal(rows[3][3], 'Flap Disc 4"');
  assert.equal(rows[3][6], 'Metal finishing');
});

test('category, unit, status, and customer note mappers normalize live Google Sheet values accurately', () => {
  assert.equal(mapSheetCategory('Locks, Latches & Security'), 'Locks, Latches & Security Hardware');
  assert.equal(
    mapSheetCategory('Adhesives, Sealants & Finishes'),
    'Adhesives, Sealants, Waterproofing & Finishes',
  );
  assert.equal(
    mapSheetCategory('Hand Tools, Welding & Ladders'),
    'Hand Tools, Welding, Ladders & Plumbing/Misc',
  );

  assert.equal(mapSheetUnit('pair'), 'Pair');
  assert.equal(mapSheetUnit('pcs'), 'Piece');
  assert.equal(mapSheetUnit(''), 'Piece');
  assert.equal(mapSheetUnit('UnknownUnit'), 'Piece');

  assert.equal(mapSheetStockStatus('In Stock'), 'In Stock');
  assert.equal(mapSheetStockStatus('Low Stock'), 'Low Stock');
  assert.equal(mapSheetStockStatus('Out of Stock'), 'Out of Stock');
  assert.equal(mapSheetStockStatus('out-of-stock'), 'Out of Stock');
  assert.equal(mapSheetStockStatus('OUT OF STOCK'), 'Out of Stock');
  assert.equal(mapSheetStockStatus('Call to Confirm'), 'Call to Confirm');
  assert.equal(mapSheetStockStatus('Pending Count'), 'Call to Confirm');
  assert.equal(mapSheetStockStatus('', '0', '5'), 'Out of Stock');
  assert.equal(mapSheetStockStatus('In Stock', ' 0 ', '5'), 'Out of Stock');
  assert.equal(mapSheetStockStatus('Pending Count', '0', '5'), 'Out of Stock');
  assert.equal(mapSheetStockStatus('', '3', '5'), 'Low Stock');
  assert.equal(mapSheetStockStatus('', '20', '5'), 'In Stock');

  assert.equal(cleanCustomerNote('Handwritten below SL 33'), undefined);
  assert.equal(cleanCustomerNote('Ledger Page 626'), undefined);
  assert.equal(cleanCustomerNote('Wood adhesive'), 'Wood adhesive');
});

test('parseGoogleSheetCsv skips banner rows, assigns dynamic item-01.. IDs, and preserves inch/foot symbols', () => {
  const sheetCsv = [
    ',,,,,,,,,,,',
    ',Janata Hardware Store — Digital Stock Inventory,,,,,,,,',
    ',"Address: 3/D, Karwan Bazar, Shop # 71, KBBS Super Market, Dhaka",,,,,,,,',
    ',,,,,,,,,,',
    ',SL No,Warehouse Ledger Page,Category,Product Name (Cleaned),Stock Book Entry,Unit,Current Stock,Reorder Level,Status,Notes',
    ',01,5,"Locks, Latches & Security",Albion Door Cylinder Lock,ALBION DOOR CYLINDER LOCK,Piece,,,In Stock,',
    ',51,550,"Door, Window & Furniture Fittings","Hinges 4"" Stainless Steel (3mm)","HINGES 4"" STAINLESS STEEL-3MM",Pair,,,Low Stock,',
    ',55,610,"Door, Window & Furniture Fittings","Hinges 6\'-0"" Long (Piano Hinge)","HINGES 6\'-0"" LONG",Piece,,,Out of Stock,Handwritten below SL 54',
    ',34,360,"Adhesives, Sealants & Finishes",Fevicol-SH Glue,FEVICOL-SH GLUE,Tin,,,Pending Count,Wood adhesive',
  ].join('\r\n');

  const items = parseGoogleSheetCsv(sheetCsv, CATALOG_ITEMS);
  assert.equal(items.length, 4);

  assert.equal(items[0].id, 'item-01');
  assert.equal(items[0].itemCode, '01');
  assert.equal(items[0].name, 'Albion Door Cylinder Lock');
  assert.equal(items[0].brand, 'Albion');
  assert.equal(items[0].category, 'Locks, Latches & Security Hardware');
  assert.equal(items[0].defaultUnit, 'Piece');
  assert.equal(items[0].stockStatus, 'In Stock');
  assert.equal(items[0].isOutOfStock, false);

  assert.equal(items[1].id, 'item-02');
  assert.equal(items[1].name, 'Hinges 4" Stainless Steel (3mm)');
  assert.equal(items[1].defaultUnit, 'Pair');
  assert.equal(items[1].stockStatus, 'Low Stock');
  assert.equal(items[1].isOutOfStock, false);

  assert.equal(items[2].id, 'item-03');
  assert.equal(items[2].name, 'Hinges 6\'-0" Long (Piano Hinge)');
  assert.equal(items[2].stockStatus, 'Out of Stock');
  assert.equal(items[2].isOutOfStock, true);
  assert.equal(items[2].note, undefined); // internal handwritten note stripped

  assert.equal(items[3].id, 'item-04');
  assert.equal(items[3].brand, 'Fevicol');
  assert.equal(items[3].stockStatus, 'Call to Confirm');
  assert.equal(items[3].isOutOfStock, false);
  assert.equal(items[3].note, 'Wood adhesive');
});

test('fetchLiveCatalog appends cache-busting query param and falls back silently to bundled 93 items on error', async () => {
  clearLiveCatalogCache();
  const busted = buildCacheBustedSheetUrl(GOOGLE_SHEET_CSV_URL, 1700000000000);
  assert.ok(busted.includes('&t=1700000000000'));

  let requestedUrl = '';
  const liveResult = await fetchLiveCatalog({
    useCache: false,
    fetchImpl: (async (input: RequestInfo | URL) => {
      requestedUrl = String(input);
      return new Response(
        'SL No,Category,Product Name,Unit,Status\n01,"Locks, Latches & Security",Albion Door Cylinder Lock,Piece,In Stock\n',
        { status: 200 },
      );
    }) as typeof fetch,
  });

  assert.equal(liveResult.source, 'live');
  assert.equal(liveResult.items.length, 1);
  assert.match(requestedUrl, /&t=\d+$/);

  clearLiveCatalogCache();
  const failedResult = await fetchLiveCatalog({
    useCache: false,
    fetchImpl: (async () => {
      throw new Error('Network unreachable');
    }) as typeof fetch,
  });

  assert.equal(failedResult.source, 'offline');
  assert.equal(failedResult.items.length, 93);
});

test('fetchLiveCatalog uses 5-minute TTL cache and triggers stale-while-revalidate when expired', async () => {
  clearLiveCatalogCache();
  let fetchCalls = 0;
  let now = 1_700_000_000_000;

  const makeFetch = (productName: string): typeof fetch =>
    (async () => {
      fetchCalls += 1;
      return new Response(
        `SL No,Category,Product Name,Unit,Status\n01,"Locks, Latches & Security",${productName},Piece,In Stock\n`,
        { status: 200 },
      );
    }) as typeof fetch;

  // 1. Cold fetch populates cache
  const first = await fetchLiveCatalog({
    useCache: true,
    fetchImpl: makeFetch('Albion Lock v1'),
    nowFn: () => now,
  });
  assert.equal(first.source, 'live');
  assert.equal(first.items[0].name, 'Albion Lock v1');
  assert.equal(first.syncedAt?.getTime(), now);
  assert.equal(fetchCalls, 1);

  // 2. Within 5-minute TTL -> served immediately from cache without network call
  now += SHEET_CACHE_TTL_MS - 1_000;
  const cached = await fetchLiveCatalog({
    useCache: true,
    fetchImpl: makeFetch('Albion Lock v2'),
    nowFn: () => now,
  });
  assert.equal(cached.items[0].name, 'Albion Lock v1');
  assert.equal(fetchCalls, 1);

  // 3. Past 5-minute TTL -> returns stale immediately & revalidates in background
  now += 2_000;
  let backgroundUpdatedName = '';
  const stale = await fetchLiveCatalog({
    useCache: true,
    fetchImpl: makeFetch('Albion Lock v2'),
    nowFn: () => now,
    onBackgroundUpdate: (fresh) => {
      backgroundUpdatedName = fresh.items[0]?.name ?? '';
    },
  });
  assert.equal(stale.items[0].name, 'Albion Lock v1');
  await new Promise((resolve) => setTimeout(resolve, 15));
  assert.equal(backgroundUpdatedName, 'Albion Lock v2');
  assert.equal(fetchCalls, 2);

  // 4. forceRefresh bypasses cache
  const forced = await fetchLiveCatalog({
    useCache: true,
    forceRefresh: true,
    fetchImpl: makeFetch('Albion Lock v3'),
    nowFn: () => now,
  });
  assert.equal(forced.items[0].name, 'Albion Lock v3');
  assert.equal(fetchCalls, 3);
  clearLiveCatalogCache();
});

test('Stock Qty = 0 triggers Out of Stock and availability filter + WhatsApp/Email exports include [STOCK REQUEST - CURRENTLY OUT OF STOCK]', () => {
  const liveCatalog = parseGoogleSheetCsv(
    [
      'SL No,Category,Product Name,Unit,Stock Qty,Status',
      '01,"Locks, Latches & Security",Albion Door Cylinder Lock,Piece,12,In Stock',
      '51,"Door, Window & Furniture Fittings","Hinges 4"" Stainless Steel (3mm)",Pair,0,In Stock',
      '55,"Door, Window & Furniture Fittings","Hinges 6\'-0"" Long (Piano Hinge)",Piece,,out-of-stock',
    ].join('\n'),
    CATALOG_ITEMS,
  );

  assert.equal(liveCatalog.length, 3);
  assert.equal(liveCatalog[0].isOutOfStock, false);
  assert.equal(liveCatalog[1].stockStatus, 'Out of Stock');
  assert.equal(liveCatalog[1].isOutOfStock, true);
  assert.equal(liveCatalog[2].stockStatus, 'Out of Stock');
  assert.equal(liveCatalog[2].isOutOfStock, true);

  assert.equal(
    filterCatalogItems(liveCatalog, { category: 'All', searchQuery: '', availability: 'all' })
      .length,
    3,
  );
  assert.equal(
    filterCatalogItems(liveCatalog, { category: 'All', searchQuery: '', availability: 'in-stock' })
      .length,
    1,
  );
  assert.equal(
    filterCatalogItems(liveCatalog, {
      category: 'All',
      searchQuery: '',
      availability: 'out-of-stock',
    }).length,
    2,
  );

  const byId = Object.fromEntries(liveCatalog.map((item) => [item.id, item]));
  const quote = upsertQuoteEntry([], liveCatalog[1].id, 6, 'Pair', '4" (3mm)', true);

  const waMessage = buildWhatsAppQuoteMessage({
    entries: quote,
    referenceNumber: 'JHS-2026-9999',
    dateLabel: '14 Dec 2026',
    customerMode: 'trade',
    catalogById: byId,
  });

  assert.ok(
    waMessage.includes(
      '1. Hinges 4" Stainless Steel (3mm), 6 pairs (note: 4" (3mm)) [STOCK REQUEST - CURRENTLY OUT OF STOCK]',
    ),
  );
  assert.ok(!waMessage.includes('৳'));

  const emailText = formatQuoteRequestText({
    entries: quote,
    referenceNumber: 'JHS-2026-9999',
    catalogById: byId,
  });
  assert.ok(emailText.includes('[STOCK REQUEST - CURRENTLY OUT OF STOCK]'));
  assert.ok(!emailText.includes('৳'));
});

test('parseGoogleSheetCsv preserves valid root-relative / paths and http(s):// image URLs and ignores unsafe schemes or blanks', () => {
  const csv = [
    'SL No,Category,Product Name,Unit,Status,Image URL',
    '01,"Locks, Latches & Security",Albion Door Cylinder Lock,Piece,In Stock,"  /products/araldite.webp  "',
    '02,"Locks, Latches & Security",Albion Lever Set Lock,Piece,In Stock,"https://example.com/lever.png"',
    '03,"Locks, Latches & Security",Albion Handle Lock,Piece,In Stock,   ',
    '04,"Adhesives, Sealants & Finishes",Araldite (Epoxy Adhesive),Pack,In Stock,ftp://invalid.example.com/araldite.jpg',
    '05,"Adhesives, Sealants & Finishes",Fevi Bond,Tin,In Stock,https://drive.google.com/file/d/abc123XYZ/view',
    '06,"Adhesives, Sealants & Finishes",Fevicol-SH Glue,Tin,In Stock,/images/fevicol-sh.webp',
    '07,"Adhesives, Sealants & Finishes",Dr. Fixit,Tin,In Stock,http://cdn.example.com/dr-fixit.jpg',
    '08,"Locks, Latches & Security",Glass Lock,Piece,In Stock,//evil.example.com/lock.jpg',
  ].join('\n');

  const items = parseGoogleSheetCsv(csv, CATALOG_ITEMS);
  assert.equal(items.length, 8);
  assert.equal(items[0].image, '/products/araldite.webp');
  assert.equal(items[1].image, 'https://example.com/lever.png');
  assert.equal(items[2].image, undefined);
  assert.equal(items[3].image, undefined);
  assert.equal(items[4].image, 'https://drive.google.com/thumbnail?id=abc123XYZ&sz=w800');
  assert.equal(items[5].image, '/images/fevicol-sh.webp');
  assert.equal(items[6].image, 'http://cdn.example.com/dr-fixit.jpg');
  assert.equal(items[7].image, undefined);
});

test('parseGoogleSheetCsv parses optional comma-separated aliases column and includes them in search', () => {
  const csv = [
    'SL No,Category,Product Name,Unit,Status,Aliases',
    '01,"Locks, Latches & Security",Custom Rim Deadbolt,Piece,In Stock,"tala, তালা,   chabi lock  "',
  ].join('\n');

  const items = parseGoogleSheetCsv(csv, []);
  assert.equal(items.length, 1);
  assert.deepEqual(items[0].keywords, ['tala', 'তালা', 'chabi lock']);

  const byBanglaAlias = filterCatalogItems(items, { category: 'All', searchQuery: 'তালা' });
  const bySpacedAlias = filterCatalogItems(items, { category: 'All', searchQuery: '  CHABI   LOCK ' });
  assert.equal(byBanglaAlias.length, 1);
  assert.equal(bySpacedAlias.length, 1);
});

test('filterStorefrontItemsWithImages hides blank/placeholder images while preserving Parent Product groups with at least one valid image', () => {
  assert.equal(isValidProductImageUrl(''), false);
  assert.equal(isValidProductImageUrl('   '), false);
  assert.equal(isValidProductImageUrl(null), false);
  assert.equal(isValidProductImageUrl(undefined), false);
  assert.equal(isValidProductImageUrl('N/A'), false);
  assert.equal(isValidProductImageUrl('none'), false);
  assert.equal(isValidProductImageUrl('-'), false);
  assert.equal(isValidProductImageUrl('/products/albion-cylindrical-lock.jpg'), true);
  assert.equal(isValidProductImageUrl('https://cdn.example.com/item.webp'), true);
  assert.equal(isValidProductImageUrl('http://cdn.example.com/item.jpg'), true);

  const csv = [
    'SL No,Category,Product Name,Unit,Current Stock,Status,Parent Product,Material / Spec,Colour,Image URL',
    '01,"Locks, Latches & Security Hardware",Albion Door Cylinder Lock,Piece,10,In Stock,Albion Door Cylinder Lock,,Polished Chrome,/products/albion-lock-chrome.jpg',
    '01B,"Locks, Latches & Security Hardware",Albion Door Cylinder Lock,Piece,5,In Stock,Albion Door Cylinder Lock,,Polished Brass,',
    '08,"Hand Tools, Welding, Ladders & Plumbing/Misc",Bucket,Piece,12,In Stock,,,,N/A',
    '09,"Nails, Screws & Wire",China Star Wire Nail,Kg,20,In Stock,,,,none',
    '10,"Cutting, Grinding & Abrasives",Cutting & Grinding Disc (Tata),Piece,30,In Stock,,,,-',
    '51,"Door, Window & Furniture Fittings",Hinges 4" Stainless Steel (3mm),Pair,15,In Stock,Door & Window Hinges,"Stainless Steel 4"" (3mm)",,',
    '54,"Door, Window & Furniture Fittings",Hinges (Brass),Pair,10,In Stock,Door & Window Hinges,Brass,,',
    '78,"Door, Window & Furniture Fittings",Tower Bolt (Stainless Steel),Piece,15,In Stock,Tower Bolt,Stainless Steel,,',
    '80,"Door, Window & Furniture Fittings",Tower Bolt (Brass),Piece,10,In Stock,Tower Bolt,Brass,,',
    '34,"Adhesives, Sealants, Waterproofing & Finishes",Fevicol-SH Glue,Tin,15,In Stock,,,,https://cdn.example.com/fevicol-sh.webp',
  ].join('\n');

  const parsed = parseGoogleSheetCsv(csv, CATALOG_ITEMS);
  assert.equal(parsed.length, 10);

  const visible = filterStorefrontItemsWithImages(parsed);
  // Only Albion (2 rows sharing 1 valid image) + Fevicol-SH Glue (1 row) remain visible.
  assert.equal(visible.length, 3);
  assert.deepEqual(
    visible.map((i) => i.itemCode),
    ['01', '01B', '34'],
  );
  // Sibling variant inherits the valid group fallback image
  assert.equal(visible[1].image, '/products/albion-lock-chrome.jpg');
});

test('parseGoogleSheetCsv keeps blank/placeholder brands empty and never bleeds fallback brands like Salam across SL numbers', () => {
  assert.equal(normalizeSheetBrand(''), '');
  assert.equal(normalizeSheetBrand('   '), '');
  assert.equal(normalizeSheetBrand('—'), '');
  assert.equal(normalizeSheetBrand('-'), '');
  assert.equal(normalizeSheetBrand('N/A'), '');
  assert.equal(normalizeSheetBrand(null), '');
  assert.equal(normalizeSheetBrand(undefined), '');
  assert.equal(normalizeSheetBrand('Tiger'), 'Tiger');

  assert.equal(inferBrandFromName('Pipe Wrench'), '');
  assert.equal(inferBrandFromName('Door Hinges (Black)'), '');
  assert.equal(inferBrandFromName('Albion Door Cylinder Lock'), 'Albion');
  assert.equal(inferBrandFromName('Tiger Saw Blade'), 'Tiger');
  assert.equal(inferBrandFromName('Zebra Brush'), 'Zebra');

  // 1. Live sheet without a Brand column (SL 79/80 Pipe Wrench must NEVER inherit SL 79 Salam / SL 80 Brass!)
  const noBrandColCsv = [
    'SL No,Category,Product Name,Unit,Status,Parent Product,Material / Spec,Colour,Image URL',
    '79,"Hand Tools, Welding & Ladders",Pipe Wrench,Piece,Pending Count,Pipe Wrench,10",Red,/products/pipe-wrench-10.jpg',
    '80,"Hand Tools, Welding & Ladders",Pipe Wrench,Piece,Pending Count,Pipe Wrench,14",Yellow,/products/pipe-wrench-14.jpg',
    '35,"Door, Window & Furniture Fittings",Door Hinges (Black),Piece,Pending Count,Door Hinges,,Black,/products/door-hinges-matte-black.jpg',
    '02,"Locks, Latches & Security",Albion Door Cylinder Lock,Piece,In Stock,Albion Door Cylinder Lock,,,/products/albion-cylindrical-lock.jpg',
    '42,"Adhesives, Sealants & Finishes",Dr. Fixit LW (Pidiproof LW+),Tin,In Stock,Dr. Fixit LW (Pidiproof LW+),,,/products/dr.fixit-lw.webp',
    '55,"Adhesives, Sealants & Finishes",Fevicol-SH Glue,Jar,In Stock,Fevicol-SH Glue,,,/products/fevicol-sh.webp',
    '63,"Locks, Latches & Security",Guli Dead Bolt Lock,Piece,In Stock,Guli Dead Bolt Lock,,,/products/guli-deadbolt-lock-default.jpg',
  ].join('\n');

  const noBrandItems = parseGoogleSheetCsv(noBrandColCsv, CATALOG_ITEMS);
  assert.equal(noBrandItems[0].brand, ''); // SL 79 Pipe Wrench -> empty, NOT Salam
  assert.equal(noBrandItems[1].brand, ''); // SL 80 Pipe Wrench -> empty, NOT Brass
  assert.equal(noBrandItems[2].brand, ''); // SL 35 Door Hinges -> empty, NOT Fevicol
  assert.equal(noBrandItems[3].brand, 'Albion');
  assert.equal(noBrandItems[4].brand, 'Dr. Fixit');
  assert.equal(noBrandItems[5].brand, 'Fevicol');
  assert.equal(noBrandItems[6].brand, 'Guli');

  // 2. Sheet with an explicit Brand column: blank / "—" cells stay empty, real brands render cleanly
  const withBrandColCsv = [
    'SL No,Category,Product Name,Brand,Unit,Status',
    '79,"Hand Tools, Welding & Ladders",Pipe Wrench,,Piece,In Stock',
    '80,"Hand Tools, Welding & Ladders",Pipe Wrench 14",—,Piece,In Stock',
    '81,"Hand Tools, Welding & Ladders",Tiger Blade,Tiger,Piece,In Stock',
    '82,"Hand Tools, Welding & Ladders",Zebra Brush,Zebra,Piece,In Stock',
  ].join('\n');

  const brandItems = parseGoogleSheetCsv(withBrandColCsv, CATALOG_ITEMS);
  assert.equal(brandItems[0].brand, '');
  assert.equal(brandItems[1].brand, '');
  assert.equal(brandItems[2].brand, 'Tiger');
  assert.equal(brandItems[3].brand, 'Zebra');
});


