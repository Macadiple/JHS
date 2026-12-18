import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_ITEMS, type CatalogItem } from '../data/catalog';
import {
  BUYER_DETAILS_STORAGE_KEY,
  adjustQuoteEntryQtyOrRemove,
  applyVariantToQuoteEntry,
  buildDuplicateVariantQuoteEntry,
  buildSendPhotoWhatsAppMessage,
  buildSendPhotoWhatsAppUrl,
  buildWhatsAppQuoteMessage,
  clearSavedBuyerDetails,
  filterCatalogItems,
  findMatchingQuoteEntryIndex,
  findMatchingVariantInGroup,
  formatQuoteRequestText,
  hasAnyBuyerDetails,
  hasQuoteEntryMultipleVariants,
  isValidPhoneInput,
  loadSavedBuyerDetails,
  parseSavedBuyerDetails,
  parseSavedQuoteEntries,
  resolveQuoteEntryThumbnailUrl,
  saveBuyerDetails,
  upsertQuoteEntry,
  type QuoteEntry,
} from './catalogLogic';
import {
  areAvailableSizesCoveredByVariants,
  doesCardRequireModalSelection,
  filterGroupedProducts,
  getRelatedGroupedProducts,
  getVariantDisplayDetail,
  groupCatalogProducts,
  hasRedundantColourMapping,
  selectVariantByMaterial,
} from './productGrouping';
import {
  MAX_SAVED_QUOTES,
  SAVED_QUOTES_SCHEMA_VERSION,
  addOrUpdateSavedQuote,
  buildSavedQuoteItems,
  mergeReconciledQuoteEntries,
  parseSavedQuotesStorage,
  reconcileSavedQuoteItems,
  type SavedQuote,
} from './savedQuotes';
import {
  getAllowedUnitsForProduct,
  mapSheetUnit,
  parseGoogleSheetCsv,
  parseRelatedRefs,
  parseSheetBadge,
  parseSheetNoteSpecs,
} from './sheetSync';

test('Send a photo WhatsApp helper builds bilingual messages with optional search term', () => {
  const enBase = buildSendPhotoWhatsAppMessage('en');
  assert.match(enBase, /Hello Janata Hardware, I need help identifying a part\./);
  assert.match(enBase, /I'm sending a photo now/);

  const enWithSearch = buildSendPhotoWhatsAppMessage('en', '  brass  bolt  ');
  assert.match(enWithSearch, /brass bolt/);

  const bnBase = buildSendPhotoWhatsAppMessage('bn');
  assert.match(bnBase, /জনতা হার্ডওয়্যার/);
  assert.match(bnBase, /ছবি পাঠাচ্ছি/);

  const bnWithSearch = buildSendPhotoWhatsAppMessage('bn', 'তালা');
  assert.match(bnWithSearch, /তালা/);

  const url = buildSendPhotoWhatsAppUrl('en', 'hinge');
  assert.match(url, /^https:\/\/wa\.me\/8801611522674\?text=/);
  assert.match(decodeURIComponent(url), /hinge/);
});

test('Sheet parser reads optional related and badge columns cleanly', () => {
  assert.equal(parseSheetBadge(' New '), 'new');
  assert.equal(parseSheetBadge('POPULAR'), 'popular');
  assert.equal(parseSheetBadge('Sale'), undefined);
  assert.equal(parseSheetBadge(''), undefined);

  assert.deepEqual(parseRelatedRefs(' 01, item-02 , , 01 , Albion Door Cylinder Lock '), [
    '01',
    'item-02',
    'Albion Door Cylinder Lock',
  ]);

  const csv = [
    'SL No,Product Name,Category,Brand,Unit,Status,related,badge',
    '01,Albion Door Cylinder Lock,Locks,Albion,Piece,In Stock,"item-02, 03, BAD-ID, 01",Popular',
    '02,Door Closer,Door Fittings,Standard,Piece,Out of Stock,,new',
    '03,Tower Bolt (Brass),Door Fittings,Brass,Piece,In Stock,,invalid-badge',
    '04,Fevicol-SH Glue,Adhesives,Fevicol,Tin,In Stock,Albion Door Cylinder Lock,popular',
  ].join('\n');

  const items = parseGoogleSheetCsv(csv, CATALOG_ITEMS);
  assert.equal(items.length, 4);
  assert.equal(items[0].badge, 'popular');
  assert.deepEqual(items[0].related, ['item-02', '03', 'BAD-ID', '01']);
  assert.equal(items[1].badge, 'new');
  assert.equal(items[2].badge, undefined);
  assert.equal(items[3].badge, 'popular');

  const groups = groupCatalogProducts(items);
  const popularFiltered = filterGroupedProducts(groups, {
    category: 'All',
    searchQuery: '',
    popularOnly: true,
  });
  assert.equal(popularFiltered.length, 2);

  // Related products: ignores BAD-ID and self (01), puts in-stock (03) before out-of-stock (02)
  const relForLock = getRelatedGroupedProducts(groups[0], groups, groups[0].variants[0], 3);
  assert.equal(relForLock.length, 2);
  assert.equal(relForLock[0].variant.slNo, '03');
  assert.equal(relForLock[1].variant.slNo, '02');

  // Related by exact product name works too
  const relForGlue = getRelatedGroupedProducts(groups[3], groups, groups[3].variants[0], 3);
  assert.equal(relForGlue.length, 1);
  assert.equal(relForGlue[0].group.name, 'Albion Door Cylinder Lock');
});

test('Often bought with falls back to PROJECT_BUNDLES when related column is empty', () => {
  const groups = groupCatalogProducts(CATALOG_ITEMS);
  // SL 01 (Albion Door Cylinder Lock) is in Bundle 01 (Door Installation Kit)
  const lockGroup = groups.find((g) => g.variants.some((v) => v.slNo === '01'));
  assert.ok(lockGroup);
  const related = getRelatedGroupedProducts(lockGroup, groups, lockGroup.variants[0], 3);
  assert.equal(related.length, 3);
  assert.ok(related.every((r) => r.group.groupId !== lockGroup.groupId));
});

test('Saved quotes enforce versioned schema, duplicate check, 10-item eviction (oldest unsent first), and reconciliation', () => {
  // Corrupted or wrong schema version is rejected cleanly
  assert.equal(parseSavedQuotesStorage('{bad json').corrupted, true);
  assert.equal(parseSavedQuotesStorage(JSON.stringify({ version: 99, quotes: [] })).corrupted, true);

  const validRaw = JSON.stringify({
    version: SAVED_QUOTES_SCHEMA_VERSION,
    quotes: [
      {
        id: 'sq-1',
        label: 'Site A',
        savedAt: '2026-12-10T05:00:00.000Z',
        sent: false,
        items: [{ itemId: 'item-01', name: 'Albion Door Cylinder Lock', brand: 'Albion', qty: 5, unit: 'Piece' }],
      },
    ],
  });
  const parsed = parseSavedQuotesStorage(validRaw);
  assert.equal(parsed.corrupted, false);
  assert.equal(parsed.quotes.length, 1);

  // Duplicate prevention
  const dupRes = addOrUpdateSavedQuote(parsed.quotes, {
    label: 'Duplicate label',
    sent: false,
    items: [{ itemId: 'item-01', name: 'Albion Door Cylinder Lock', brand: 'Albion', qty: 5, unit: 'Piece' }],
  });
  assert.equal(dupRes.status, 'duplicate');
  assert.equal(dupRes.quotes.length, 1);

  // 10-quote limit evicts oldest UNSENT first, even if an older SENT quote exists
  let list: SavedQuote[] = [
    {
      id: 'oldest-sent',
      label: 'Oldest Sent',
      savedAt: '2026-01-01T00:00:00.000Z',
      sent: true,
      items: [{ itemId: 'item-01', name: 'Item 0', brand: 'Albion', qty: 1, unit: 'Piece' }],
    },
    {
      id: 'oldest-unsent',
      label: 'Oldest Unsent',
      savedAt: '2026-02-01T00:00:00.000Z',
      sent: false,
      items: [{ itemId: 'item-02', name: 'Item 1', brand: 'Albion', qty: 2, unit: 'Piece' }],
    },
  ];
  for (let i = 2; i < MAX_SAVED_QUOTES; i += 1) {
    list.push({
      id: `q-${i}`,
      label: `Quote ${i}`,
      savedAt: `2026-03-${String(i).padStart(2, '0')}T00:00:00.000Z`,
      sent: true,
      items: [{ itemId: 'item-03', name: `Item ${i}`, brand: 'Albion', qty: i, unit: 'Piece' }],
    });
  }
  assert.equal(list.length, 10);

  const after11th = addOrUpdateSavedQuote(list, {
    label: 'Quote 11',
    sent: false,
    items: [{ itemId: 'item-04', name: 'Item 11', brand: 'Albion', qty: 11, unit: 'Piece' }],
    now: new Date('2026-04-01T00:00:00.000Z'),
  });
  assert.equal(after11th.status, 'saved');
  assert.equal(after11th.quotes.length, 10);
  assert.equal(after11th.evicted?.id, 'oldest-unsent');
  assert.ok(after11th.quotes.some((q) => q.id === 'oldest-sent'));

  // Reconcile against live catalogue: existing item updates stock status, deleted/renamed item marked unlisted
  const liveCatalog: CatalogItem[] = [
    {
      ...CATALOG_ITEMS[0],
      id: 'item-01',
      name: 'Albion Door Cylinder Lock',
      stockStatus: 'Out of Stock',
      isOutOfStock: true,
    },
  ];
  const reconciled = reconcileSavedQuoteItems(
    [
      {
        itemId: 'item-01',
        name: 'Albion Door Cylinder Lock',
        brand: 'Albion',
        qty: 8,
        unit: 'Piece',
        colour: 'Polished Brass',
      },
      {
        itemId: 'item-99',
        name: 'Deleted Special Latch',
        brand: 'Guli',
        qty: 3,
        unit: 'Box',
      },
    ],
    liveCatalog,
  );

  assert.equal(reconciled.length, 2);
  assert.equal(reconciled[0].unlisted, undefined);
  assert.equal(reconciled[0].restockInquiry, true);
  assert.equal(reconciled[0].qty, 8);
  assert.equal(reconciled[0].colour, 'Polished Brass');

  assert.equal(reconciled[1].unlisted, true);
  assert.equal(reconciled[1].savedName, 'Deleted Special Latch');
  assert.equal(reconciled[1].qty, 3);

  // Merging duplicates increases quantity
  const merged = mergeReconciledQuoteEntries(
    [
      {
        itemId: 'item-01',
        qty: 2,
        unit: 'Piece',
        colour: 'Polished Brass',
        savedName: 'Albion Door Cylinder Lock',
      },
    ],
    [reconciled[0]],
  );
  assert.equal(merged.length, 1);
  assert.equal(merged[0].qty, 10);

  // WhatsApp export includes unlisted item clearly
  const liveMap = Object.fromEntries(liveCatalog.map((i) => [i.id, i]));
  const waMsg = buildWhatsAppQuoteMessage({
    entries: reconciled,
    referenceNumber: 'JHS-2026-1234',
    catalogById: liveMap,
  });
  assert.match(waMsg, /Deleted Special Latch, 3 boxes \[No longer listed, we'll confirm on WhatsApp\]/);
});

test('Buyer details persistence safely parses, saves, loads, and clears jhs_buyer_details', () => {
  assert.deepEqual(parseSavedBuyerDetails(null), {
    customerName: '',
    customerPhone: '',
    projectRef: '',
    notes: '',
  });
  assert.deepEqual(parseSavedBuyerDetails('{broken-json'), {
    customerName: '',
    customerPhone: '',
    projectRef: '',
    notes: '',
  });

  const sample = {
    customerName: 'Rahim Builders',
    customerPhone: '+8801711000000',
    projectRef: 'Gulshan Tower Site',
    notes: 'Afternoon pickup',
  };
  assert.equal(hasAnyBuyerDetails(sample), true);
  assert.equal(
    hasAnyBuyerDetails({ customerName: '  ', customerPhone: '', projectRef: '', notes: '' }),
    false,
  );

  // Mock localStorage in Node test environment
  const backing = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => backing.get(k) ?? null,
    setItem: (k: string, v: string) => {
      backing.set(k, v);
    },
    removeItem: (k: string) => {
      backing.delete(k);
    },
  };
  const originalLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });

  try {
    saveBuyerDetails(sample);
    assert.ok(backing.has(BUYER_DETAILS_STORAGE_KEY));
    assert.deepEqual(loadSavedBuyerDetails(), sample);

    clearSavedBuyerDetails();
    assert.equal(backing.has(BUYER_DETAILS_STORAGE_KEY), false);
    assert.deepEqual(loadSavedBuyerDetails(), {
      customerName: '',
      customerPhone: '',
      projectRef: '',
      notes: '',
    });

    // Blocked storage never throws
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: () => {
          throw new Error('Blocked');
        },
        setItem: () => {
          throw new Error('Blocked');
        },
        removeItem: () => {
          throw new Error('Blocked');
        },
      },
      configurable: true,
      writable: true,
    });
    assert.doesNotThrow(() => saveBuyerDetails(sample));
    assert.doesNotThrow(() => clearSavedBuyerDetails());
    assert.equal(loadSavedBuyerDetails().customerName, '');
  } finally {
    if (originalLocalStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      Object.defineProperty(globalThis, 'localStorage', {
        value: originalLocalStorage,
        configurable: true,
        writable: true,
      });
    }
  }
});

test('+ Another finish / size duplicates multi-colour variants and non-variant items as separate quote lines', () => {
  const sheetCsv = [
    'SL No,Product Name,Category,Brand,Unit,Status,Material / Spec,Colour,Image URL',
    '01,Albion Door Cylinder Lock,Locks,Albion,Piece,In Stock,,"Polished Chrome, Polished Brass, Satin Stainless Steel, Antique Copper",/products/albion-cylindrical-lock.jpg',
    '47,Guli Dead Bolt Lock,Locks,Guli,Piece,In Stock,,"Brass, Stainless Steel",/products/guli-deadbolt-lock-brass.webp',
    '05,Door Closer,Door Fittings,Standard,Piece,In Stock,,,/products/door-closer.jpg',
  ].join('\n');
  const parsedItems = parseGoogleSheetCsv(sheetCsv, CATALOG_ITEMS);
  const groups = groupCatalogProducts(parsedItems);
  const albionGroup = groups.find((g) => g.variants.some((v) => v.slNo === '01'));
  const guliGroup = groups.find((g) => g.variants.some((v) => v.slNo === '47'));
  assert.ok(albionGroup && albionGroup.variants.length === 4);
  assert.ok(guliGroup && guliGroup.variants.length === 2);

  // Multi-quantity add via upsertQuoteEntry (inline card stepper qty = 3, then +2 same variant = 5)
  let entries: QuoteEntry[] = upsertQuoteEntry([], 'item-01', 3, 'Piece', undefined, false, {
    colour: 'Polished Chrome',
    slNo: '01',
    savedName: 'Albion Door Cylinder Lock',
    savedBrand: 'Albion',
  });
  entries = upsertQuoteEntry(entries, 'item-01', 2, 'Piece', undefined, false, {
    colour: 'Polished Chrome',
    slNo: '01',
    savedName: 'Albion Door Cylinder Lock',
    savedBrand: 'Albion',
  });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].qty, 5);

  // Duplicate Albion -> inserts next unselected colour (Polished Brass) immediately below with qty 1
  const dupAlbion = buildDuplicateVariantQuoteEntry(entries, 0, groups);
  assert.equal(dupAlbion.insertedIndex, 1);
  assert.equal(dupAlbion.hasVariantSelect, true);
  assert.equal(dupAlbion.entries.length, 2);
  assert.equal(dupAlbion.entries[0].colour, 'Polished Chrome');
  assert.equal(dupAlbion.entries[0].qty, 5);
  assert.equal(dupAlbion.entries[1].colour, 'Polished Brass');
  assert.equal(dupAlbion.entries[1].qty, 1);
  assert.equal(dupAlbion.entries[1].imageUrl, '/products/albion-lock-brass.jpg');

  // Switching duplicated variant inline to Antique Copper updates both colour and thumbnail imageUrl
  const copperVariant = albionGroup.variants.find((v) => v.colour === 'Antique Copper');
  assert.ok(copperVariant);
  const switched = applyVariantToQuoteEntry(dupAlbion.entries, 1, albionGroup, copperVariant);
  assert.equal(switched[1].colour, 'Antique Copper');
  assert.equal(switched[1].imageUrl, '/products/albion-lock-copper.jpg');

  // Both separate line items appear in WhatsApp & Email outputs
  const waText = buildWhatsAppQuoteMessage({
    entries: switched,
    referenceNumber: 'JHS-2026-5678',
  });
  assert.match(waText, /1\. Albion Door Cylinder Lock — Polished Chrome, 5 pcs/);
  assert.match(waText, /2\. Albion Door Cylinder Lock — Antique Copper, 1 pc/);

  const emailText = formatQuoteRequestText({
    entries: switched,
    referenceNumber: 'JHS-2026-5678',
  });
  assert.match(emailText, /1\. Albion Door Cylinder Lock — Polished Chrome, 5 pcs/);
  assert.match(emailText, /2\. Albion Door Cylinder Lock — Antique Copper, 1 pc/);

  // Guli Dead Bolt Lock (SL 47): Brass -> duplicates as Stainless Steel
  const guliEntries: QuoteEntry[] = [
    {
      itemId: 'item-47',
      qty: 2,
      unit: 'Piece',
      colour: 'Brass',
      slNo: '47',
      savedName: 'Guli Dead Bolt Lock',
      savedBrand: 'Guli',
    },
  ];
  const dupGuli = buildDuplicateVariantQuoteEntry(guliEntries, 0, groups);
  assert.equal(dupGuli.entries.length, 2);
  assert.equal(dupGuli.entries[1].colour, 'Stainless Steel');
  assert.equal(dupGuli.entries[1].imageUrl, '/products/guli-deadbolt-lock-ss.webp');
  assert.equal(dupGuli.hasVariantSelect, true);

  // Non-variant product duplicates with qty 1 and hasVariantSelect: false
  const singleEntry: QuoteEntry[] = [
    {
      itemId: 'item-05',
      qty: 4,
      unit: 'Piece',
      imageUrl: '/products/door-closer.jpg',
    },
  ];
  const dupSingle = buildDuplicateVariantQuoteEntry(singleEntry, 0, groups);
  assert.equal(dupSingle.entries.length, 2);
  assert.equal(dupSingle.insertedIndex, 1);
  assert.equal(dupSingle.hasVariantSelect, false);
  assert.equal(dupSingle.entries[1].qty, 1);
  assert.equal(dupSingle.entries[1].imageUrl, '/products/door-closer.jpg');
});

test('getAllowedUnitsForProduct restricts units per product/category and supports Set, Jar, and Carton', () => {
  assert.equal(mapSheetUnit('Set'), 'Set');
  assert.equal(mapSheetUnit('Jar'), 'Jar');
  assert.equal(mapSheetUnit('Carton'), 'Carton');
  assert.equal(mapSheetUnit('ctn'), 'Carton');

  // Locks: only Piece, except Set locks which also allow Set
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Albion Door Cylinder Lock',
      category: 'Locks, Latches & Security Hardware',
      defaultUnit: 'Piece',
    }),
    ['Piece'],
  );
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Guli Dead Bolt Lock',
      category: 'Locks, Latches & Security Hardware',
      defaultUnit: 'Piece',
    }),
    ['Piece'],
  );
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Albion Lever Set Lock',
      category: 'Locks, Latches & Security Hardware',
      defaultUnit: 'Piece',
    }),
    ['Piece', 'Set'],
  );

  // Door, Window & Furniture Fittings: only sheet unit
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: '4" SS Hinges',
      category: 'Door, Window & Furniture Fittings',
      defaultUnit: 'Pair',
    }),
    ['Pair'],
  );
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Tower Bolt (Brass)',
      category: 'Door, Window & Furniture Fittings',
      defaultUnit: 'Piece',
    }),
    ['Piece'],
  );

  // Cutting, Grinding & Abrasives: sheet unit, plus Box for discs
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Cutting Disc 4"',
      category: 'Cutting, Grinding & Abrasives',
      defaultUnit: 'Piece',
    }),
    ['Piece', 'Box'],
  );
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Waterproof Sandpaper',
      category: 'Cutting, Grinding & Abrasives',
      defaultUnit: 'Sheet',
    }),
    ['Sheet'],
  );

  // Nails, Screws & Wire: Kg/Piece for nails & wire, Box/Piece for screws
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Wire Nails (2" / 3")',
      category: 'Nails, Screws & Wire',
      defaultUnit: 'Kg',
    }),
    ['Kg', 'Piece'],
  );
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Wood Screws',
      category: 'Nails, Screws & Wire',
      defaultUnit: 'Box',
    }),
    ['Box', 'Piece'],
  );

  // Adhesives, Sealants & Finishes: sheet unit + optional Box/Carton
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Fevicol-SH Glue',
      category: 'Adhesives, Sealants, Waterproofing & Finishes',
      defaultUnit: 'Jar',
    }),
    ['Jar', 'Box', 'Carton'],
  );
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Silicone Sealant',
      category: 'Adhesives, Sealants, Waterproofing & Finishes',
      defaultUnit: 'Tube',
    }),
    ['Tube', 'Box', 'Carton'],
  );

  // Hand Tools, Welding & Ladders: ONLY Piece
  assert.deepEqual(
    getAllowedUnitsForProduct({
      name: 'Ladder - Aluminium',
      category: 'Hand Tools, Welding, Ladders & Plumbing/Misc',
      defaultUnit: 'Piece',
    }),
    ['Piece'],
  );
});

test('Brand searches remain precise, overview-mode variant lookup stays unselected, saved quote units clamp, and phone validation rejects punctuation-only strings', () => {
  // Brand search precision: Fevicol & Dr. Fixit must not pull unrelated adhesives
  const fevicolResults = filterCatalogItems(CATALOG_ITEMS, {
    category: 'All',
    searchQuery: 'Fevicol',
  });
  assert.ok(fevicolResults.length >= 5);
  assert.ok(
    fevicolResults.every((i) => /fevicol|fevi bond/i.test(`${i.name} ${i.brand}`)),
    'Fevicol search should only match Fevicol / Fevi Bond items',
  );

  const drFixitResults = filterCatalogItems(CATALOG_ITEMS, {
    category: 'All',
    searchQuery: 'Dr. Fixit',
  });
  assert.ok(drFixitResults.length >= 2);
  assert.ok(
    drFixitResults.every((i) => /dr\.?\s*fixit/i.test(`${i.name} ${i.brand}`)),
    'Dr. Fixit search should only match Dr. Fixit items',
  );

  // "Tata" must never fuzzy-match the 4-letter Banglish alias "tala" (locks)
  const tataResults = filterCatalogItems(CATALOG_ITEMS, {
    category: 'All',
    searchQuery: 'Tata',
  });
  assert.ok(tataResults.length > 0);
  assert.ok(
    tataResults.every((i) => !/lock|padlock/i.test(i.name)),
    'Tata search must not return padlocks/locks',
  );

  // Overview-mode multi-colour entry returns undefined from findMatchingVariantInGroup
  const sheetCsv = [
    'SL No,Product Name,Category,Brand,Unit,Status,Material / Spec,Colour,Image URL',
    '01,Albion Door Cylinder Lock,Locks,Albion,Piece,In Stock,,"Polished Chrome, Polished Brass, Satin Stainless Steel, Antique Copper",/products/albion-cylindrical-lock.jpg',
  ].join('\n');
  const groups = groupCatalogProducts(parseGoogleSheetCsv(sheetCsv, CATALOG_ITEMS));
  const albionGroup = groups[0];
  assert.equal(
    findMatchingVariantInGroup({ itemId: 'item-01', qty: 1, unit: 'Piece' }, albionGroup),
    undefined,
  );
  assert.equal(
    findMatchingVariantInGroup(
      { itemId: 'item-01', qty: 1, unit: 'Piece', colour: 'Polished Brass' },
      albionGroup,
    )?.colour,
    'Polished Brass',
  );

  // Saved quote reconciliation clamps invalid units (e.g. Kg on a door lock -> Piece)
  const reconciled = reconcileSavedQuoteItems(
    [
      {
        itemId: 'item-01',
        name: 'Albion Door Cylinder Lock',
        brand: 'Albion',
        qty: 2,
        unit: 'Kg',
      },
    ],
    CATALOG_ITEMS,
  );
  assert.equal(reconciled[0].unit, 'Piece');

  // Phone validation rejects non-digit strings and accepts English & Bengali numerals
  assert.equal(isValidPhoneInput('+++++++'), false);
  assert.equal(isValidPhoneInput('12345'), false);
  assert.equal(isValidPhoneInput('+8801611522674'), true);
  assert.equal(isValidPhoneInput('০১৭১১-১২৩৪৫৬'), true);
});

test('Card inline stepper matches by product/slNo + variant + unit and decrements 1 -> 0 by removing entry', () => {
  // 1. Add Albion Door Cylinder Lock (Polished Chrome) with qty 1
  let entries: QuoteEntry[] = upsertQuoteEntry([], 'item-01', 1, 'Piece', undefined, false, {
    colour: 'Polished Chrome',
    slNo: '01',
    savedName: 'Albion Door Cylinder Lock',
    savedBrand: 'Albion',
  });

  // Matches Polished Chrome (case-insensitive) via itemId or slNo
  const chromeIdx = findMatchingQuoteEntryIndex(entries, {
    itemId: 'item-01',
    slNo: '01',
    colour: 'polished chrome',
    unit: 'Piece',
  });
  assert.equal(chromeIdx, 0);

  // Switching card colour pill to Antique Copper returns -1 (shows + Request Price)
  assert.equal(
    findMatchingQuoteEntryIndex(entries, {
      itemId: 'item-01',
      slNo: '01',
      colour: 'Antique Copper',
      unit: 'Piece',
    }),
    -1,
  );

  // Different unit returns -1
  assert.equal(
    findMatchingQuoteEntryIndex(entries, {
      itemId: 'item-01',
      slNo: '01',
      colour: 'Polished Chrome',
      unit: 'Box',
    }),
    -1,
  );

  // Increment via inline stepper (+1 -> qty 2, +1 -> qty 3)
  entries = adjustQuoteEntryQtyOrRemove(entries, chromeIdx, 1);
  entries = adjustQuoteEntryQtyOrRemove(entries, chromeIdx, 1);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].qty, 3);

  // Add second variant (Antique Copper) as separate line item
  entries = upsertQuoteEntry(entries, 'item-01-copper', 1, 'Piece', undefined, false, {
    colour: 'Antique Copper',
    slNo: '01',
    savedName: 'Albion Door Cylinder Lock',
    savedBrand: 'Albion',
  });
  assert.equal(entries.length, 2);

  const copperIdx = findMatchingQuoteEntryIndex(entries, {
    itemId: 'item-01-copper',
    slNo: '01',
    colour: 'Antique Copper',
    unit: 'Piece',
  });
  assert.equal(copperIdx, 1);

  // Decrement Antique Copper from 1 -> 0 removes it cleanly while leaving Polished Chrome untouched
  entries = adjustQuoteEntryQtyOrRemove(entries, copperIdx, -1);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].colour, 'Polished Chrome');
  assert.equal(entries[0].qty, 3);
  assert.equal(
    findMatchingQuoteEntryIndex(entries, {
      itemId: 'item-01-copper',
      slNo: '01',
      colour: 'Antique Copper',
      unit: 'Piece',
    }),
    -1,
  );

  // WhatsApp & Email exports accurately reflect the synced quantity
  const waMsg = buildWhatsAppQuoteMessage({
    entries,
    referenceNumber: 'JHS-2026-9001',
  });
  assert.match(waMsg, /Albion Door Cylinder Lock — Polished Chrome, 3 pcs/);
  assert.doesNotMatch(waMsg, /Antique Copper/);
});

test('resolveQuoteEntryThumbnailUrl resolves variant solo photos, overview photos, and live catalogue fallbacks', () => {
  const sheetCsv = [
    'SL No,Product Name,Category,Brand,Unit,Status,Material / Spec,Colour,Image URL',
    '01,Albion Door Cylinder Lock,Locks,Albion,Piece,In Stock,,"Polished Chrome, Polished Brass, Satin Stainless Steel, Antique Copper",/products/albion-cylindrical-lock.jpg',
    '47,Guli Dead Bolt Lock,Locks,Guli,Piece,In Stock,,"Brass, Stainless Steel",/products/guli-deadbolt-lock-default.jpg',
    '05,Door Closer,Door Fittings,Standard,Piece,In Stock,,,/products/door-closer.jpg',
  ].join('\n');
  const parsedItems = parseGoogleSheetCsv(sheetCsv, CATALOG_ITEMS);
  const groups = groupCatalogProducts(parsedItems);
  const albionGroup = groups.find((g) => g.variants.some((v) => v.slNo === '01'))!;
  const guliGroup = groups.find((g) => g.variants.some((v) => v.slNo === '47'))!;
  const doorCloserItem = parsedItems.find((i) => i.itemCode === '05')!;

  // 1. Exact colour variant resolves to dedicated solo finish photo
  const brassVariant = albionGroup.variants.find((v) => v.colour === 'Polished Brass');
  assert.equal(
    resolveQuoteEntryThumbnailUrl(
      { itemId: 'item-01', qty: 1, unit: 'Piece', colour: 'Polished Brass', slNo: '01' },
      { group: albionGroup, matchedVariant: brassVariant },
    ),
    '/products/albion-lock-brass.jpg',
  );

  // 2. Overview mode (no colour selected) resolves to group overview photo
  assert.equal(
    resolveQuoteEntryThumbnailUrl(
      { itemId: 'item-47', qty: 1, unit: 'Piece', slNo: '47' },
      { group: guliGroup },
    ),
    '/products/guli-deadbolt-lock-default.jpg',
  );

  // 3. Colour specified even without matchedVariant resolves via VARIANT_IMAGE_MAP
  assert.equal(
    resolveQuoteEntryThumbnailUrl(
      { itemId: 'item-47', qty: 2, unit: 'Piece', colour: 'Stainless Steel', slNo: '47' },
      { group: guliGroup },
    ),
    '/products/guli-deadbolt-lock-ss.webp',
  );

  // 4. Legacy localStorage entry without imageUrl falls back to live catalogue item image
  assert.equal(
    resolveQuoteEntryThumbnailUrl(
      { itemId: doorCloserItem.id, qty: 1, unit: 'Piece' },
      { catalogItem: doorCloserItem },
    ),
    '/products/door-closer.jpg',
  );

  // 5. Unlisted entry with no image returns undefined (triggers clean Package fallback icon in UI)
  assert.equal(
    resolveQuoteEntryThumbnailUrl({
      itemId: 'item-999',
      qty: 1,
      unit: 'Piece',
      savedName: 'Custom Unlisted Item',
      unlisted: true,
    }),
    undefined,
  );
});

test('hasQuoteEntryMultipleVariants returns false for standalone single-variant products and true for multi-variant products', () => {
  const sheetCsv = [
    'SL No,Product Name,Category,Brand,Unit,Status,Parent Product,Material / Spec,Colour,Image URL',
    '01,Albion Door Cylinder Lock,Locks,Albion,Piece,In Stock,,,"Polished Chrome, Polished Brass, Satin Stainless Steel, Antique Copper",/products/albion-cylindrical-lock.jpg',
    '10,Araldite (Epoxy Adhesive),Adhesives,Araldite,Pack,In Stock,,,,/products/araldite.webp',
    '57,Ladder - Aluminium,Hand Tools,Standard,Piece,In Stock,Ladder,Aluminium,,/products/ladder-aluminium.jpg',
    '58,Ladder - Stainless Steel,Hand Tools,Standard,Piece,In Stock,Ladder,Stainless Steel,,/products/ladder-ss.jpg',
    '90,Custom Screw Pack,Nails,Standard,Box,In Stock,,"1 inch, 2 inch",,/products/screws.jpg',
  ].join('\n');
  const parsedItems = parseGoogleSheetCsv(sheetCsv, CATALOG_ITEMS);
  const groups = groupCatalogProducts(parsedItems);

  const albionGroup = groups.find((g) => g.variants.some((v) => v.slNo === '01'))!;
  const aralditeItem = parsedItems.find((i) => i.itemCode === '10')!;
  const aralditeGroup = groups.find((g) => g.variants.some((v) => v.slNo === '10'))!;
  const ladderGroup = groups.find((g) => g.name === 'Ladder')!;
  const screwGroup = groups.find((g) => g.variants.some((v) => v.slNo === '90'))!;

  // Multi-colour product -> true
  assert.equal(hasQuoteEntryMultipleVariants({ group: albionGroup }), true);
  // Multi-row Parent Product group (Ladder) -> true
  assert.equal(hasQuoteEntryMultipleVariants({ group: ladderGroup }), true);
  // Multi-material/spec product -> true
  assert.equal(hasQuoteEntryMultipleVariants({ group: screwGroup }), true);
  // Size presets with >1 options -> true
  assert.equal(
    hasQuoteEntryMultipleVariants({ catalogItem: aralditeItem, sizePresets: ['Small', 'Large'] }),
    true,
  );

  // Standalone single-variant product (Araldite) -> false
  assert.equal(
    hasQuoteEntryMultipleVariants({
      group: aralditeGroup,
      catalogItem: aralditeItem,
      sizePresets: [],
    }),
    false,
  );
  // Single size preset -> false
  assert.equal(
    hasQuoteEntryMultipleVariants({
      group: aralditeGroup,
      catalogItem: aralditeItem,
      sizePresets: ['Standard'],
    }),
    false,
  );
  // Missing metadata or unlisted -> false
  assert.equal(hasQuoteEntryMultipleVariants({}), false);
  assert.equal(hasQuoteEntryMultipleVariants({ isUnlisted: true, group: albionGroup }), false);
});

test('Door Hinges sheet Notes parse availableSizes, availableThicknesses, and overviewImage cleanly without Material/Spec clutter', () => {
  const parsed = parseSheetNoteSpecs(
    'Sizes: 3", 4", 5", 6", 8" | Thickness: 3mm, 4mm, 5mm | Group photo: /products/door-hinges-all.jpg',
  );
  assert.deepEqual(parsed.availableSizes, ['3"', '4"', '5"', '6"', '8"']);
  assert.deepEqual(parsed.availableThicknesses, ['3mm', '4mm', '5mm']);
  assert.equal(parsed.groupOverviewImage, '/products/door-hinges-all.jpg');
  assert.equal(parsed.cleanedNote, undefined);

  const sheetCsv = [
    'SL No,Product Name,Category,Brand,Unit,Status,Parent Product,Material / Spec,Colour,Notes,Image URL',
    '63,Door Hinges — Brass,Door Fittings,Assorted,Pair,In Stock,Door Hinges,,Brass,"Sizes: 3"", 4"", 5"", 6"", 8"" | Thickness: 3mm, 4mm, 5mm | Group photo: /products/door-hinges-all.jpg",/products/door-hinges-satin-brass.jpg',
    '64,Door Hinges — Stainless Steel,Door Fittings,Assorted,Pair,In Stock,Door Hinges,,Stainless Steel,"Sizes: 3"", 4"", 5"", 6"", 8"" | Thickness: 3mm, 4mm, 5mm | Group photo: /products/door-hinges-all.jpg",/products/door-hinges-stainless-steel.jpg',
    '65,Door Hinges — Black,Door Fittings,Assorted,Pair,In Stock,Door Hinges,,Black,"Sizes: 3"", 4"", 5"", 6"", 8"" | Thickness: 3mm, 4mm, 5mm | Group photo: /products/door-hinges-all.jpg",/products/door-hinges-matte-black.jpg',
    '66,Door Hinges — Copper,Door Fittings,Assorted,Pair,In Stock,Door Hinges,,Copper,"Sizes: 3"", 4"", 5"", 6"", 8"" | Thickness: 3mm, 4mm, 5mm | Group photo: /products/door-hinges-all.jpg",/products/door-hinges-antique-copper.jpg',
    '67,Door Hinges — Antique Brass,Door Fittings,Assorted,Pair,In Stock,Door Hinges,,Antique Brass,"Sizes: 3"", 4"", 5"", 6"", 8"" | Thickness: 3mm, 4mm, 5mm | Group photo: /products/door-hinges-all.jpg",/products/door-hinges-satin-brass.jpg',
    '10,Araldite (Epoxy Adhesive),Adhesives,Araldite,Pack,In Stock,,,,Two-part epoxy adhesive,/products/araldite.webp',
    '99,Cabinet Hinge,Door Fittings,Assorted,Pair,In Stock,,"Sizes: 2"", 3"" | Thickness: 2mm",Black,,/products/hinge.jpg',
  ].join('\n');

  const items = parseGoogleSheetCsv(sheetCsv, CATALOG_ITEMS);
  const groups = groupCatalogProducts(items);
  const hingesGroup = groups.find((g) => g.name === 'Door Hinges')!;
  const aralditeGroup = groups.find((g) => g.name === 'Araldite (Epoxy Adhesive)')!;
  const cabinetHingeItem = items.find((i) => i.itemCode === '99')!;

  // Door Hinges group has clean Colour variants only, zero Material / Spec clutter, and structured Size/Thickness
  assert.equal(hingesGroup.hasMultipleColours, true);
  assert.equal(hingesGroup.hasMultipleMaterials, false);
  assert.equal(hingesGroup.variants.length, 5);
  assert.deepEqual(
    hingesGroup.variants.map((v) => v.colour),
    ['Brass', 'Stainless Steel', 'Black', 'Copper', 'Antique Brass'],
  );
  assert.deepEqual(hingesGroup.availableSizes, ['3"', '4"', '5"', '6"', '8"']);
  assert.deepEqual(hingesGroup.availableThicknesses, ['3mm', '4mm', '5mm']);
  assert.equal(hingesGroup.overviewImage, '/products/door-hinges-all.jpg');
  assert.equal(hingesGroup.note, undefined);

  // Defensive stripping if Sizes/Thickness ever appear in Material / Spec column
  assert.equal(cabinetHingeItem.material, undefined);
  assert.equal(cabinetHingeItem.materialOptions, undefined);
  assert.deepEqual(cabinetHingeItem.availableSizes, ['2"', '3"']);
  assert.deepEqual(cabinetHingeItem.availableThicknesses, ['2mm']);

  // Products without Sizes / Thickness in the sheet never get invented defaults
  assert.equal(aralditeGroup.availableSizes, undefined);
  assert.equal(aralditeGroup.availableThicknesses, undefined);
  assert.equal(aralditeGroup.note, 'Two-part epoxy adhesive');

  // Quote List upsert distinguishes (Colour, Size, Thickness) combinations and merges identical ones
  let entries: QuoteEntry[] = upsertQuoteEntry([], 'item-01', 10, 'Pair', undefined, false, {
    colour: 'Brass',
    selectedSize: '4"',
    selectedThickness: '3mm',
    slNo: '63',
    savedName: 'Door Hinges',
    savedBrand: 'Assorted',
  });
  entries = upsertQuoteEntry(entries, 'item-01', 5, 'Pair', undefined, false, {
    colour: 'Brass',
    selectedSize: '4"',
    selectedThickness: '3mm',
    slNo: '63',
    savedName: 'Door Hinges',
    savedBrand: 'Assorted',
  });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].qty, 15);

  entries = upsertQuoteEntry(entries, 'item-01', 8, 'Pair', undefined, false, {
    colour: 'Brass',
    selectedSize: '6"',
    selectedThickness: '4mm',
    slNo: '63',
    savedName: 'Door Hinges',
    savedBrand: 'Assorted',
  });
  assert.equal(entries.length, 2);

  // WhatsApp & Email quote exports include Colour, Size, and Thickness cleanly with zero BDT prices
  const catalogById = Object.fromEntries(items.map((item) => [item.id, item]));
  const waMessage = buildWhatsAppQuoteMessage({
    entries,
    referenceNumber: 'JHS-2026-4411',
    catalogById,
  });
  assert.match(waMessage, /1\. Door Hinges — Brass \(Size: 4", Thickness: 3mm\), 15 pairs/);
  assert.match(waMessage, /2\. Door Hinges — Brass \(Size: 6", Thickness: 4mm\), 8 pairs/);
  assert.doesNotMatch(waMessage, /৳|BDT/i);

  const emailText = formatQuoteRequestText({
    entries,
    referenceNumber: 'JHS-2026-4411',
    catalogById,
  });
  assert.match(emailText, /Door Hinges — Brass \(Size: 4", Thickness: 3mm\), 15 pairs/);
  assert.match(emailText, /Door Hinges — Brass \(Size: 6", Thickness: 4mm\), 8 pairs/);

  // localStorage & Saved Quotes preserve selectedSize and selectedThickness round-trip
  const restored = parseSavedQuoteEntries(JSON.stringify(entries));
  assert.equal(restored.length, 2);
  assert.equal(restored[0].selectedSize, '4"');
  assert.equal(restored[0].selectedThickness, '3mm');
  assert.equal(restored[1].selectedSize, '6"');
  assert.equal(restored[1].selectedThickness, '4mm');

  const savedItems = buildSavedQuoteItems(entries, catalogById);
  assert.equal(savedItems[0].selectedSize, '4"');
  assert.equal(savedItems[0].selectedThickness, '3mm');
});

test('hasRedundantColours hides redundant COLOUR chips for 1-to-1 size-to-colour products while preserving multi-colour products and quote exports', () => {
  const sheetCsv = [
    'SL No,Product Name,Category,Brand,Unit,Status,Parent Product,Material / Spec,Colour,Image URL',
    '91,Pipe Wrench 10",Hand Tools,Standard,Piece,In Stock,Pipe Wrench,10",Red,/products/pipe-wrench-10-red.jpg',
    '92,Pipe Wrench 14",Hand Tools,Standard,Piece,In Stock,Pipe Wrench,14",Yellow,/products/pipe-wrench-14-yellow.jpg',
    '93,Door Hinges — Brass,Door Fittings,Assorted,Pair,In Stock,Door Hinges,,Brass,/products/door-hinges-satin-brass.jpg',
    '94,Door Hinges — Black,Door Fittings,Assorted,Pair,In Stock,Door Hinges,,Black,/products/door-hinges-matte-black.jpg',
    '95,Multi-Finish Handle 10" Red,Door Fittings,Assorted,Piece,In Stock,Multi-Finish Handle,10",Red,/products/handle-10-red.jpg',
    '96,Multi-Finish Handle 10" Blue,Door Fittings,Assorted,Piece,In Stock,Multi-Finish Handle,10",Blue,/products/handle-10-blue.jpg',
    '97,Multi-Finish Handle 14" Yellow,Door Fittings,Assorted,Piece,In Stock,Multi-Finish Handle,14",Yellow,/products/handle-14-yellow.jpg',
    '98,Partial Tool 10",Hand Tools,Standard,Piece,In Stock,Partial Tool,10",Red,/products/tool-10.jpg',
    '99,Partial Tool 14",Hand Tools,Standard,Piece,In Stock,Partial Tool,14",Yellow,/products/tool-14.jpg',
    '100,Partial Tool Standard,Hand Tools,Standard,Piece,In Stock,Partial Tool,,Green,/products/tool-green.jpg',
  ].join('\n');

  const items = parseGoogleSheetCsv(sheetCsv, CATALOG_ITEMS);
  const groups = groupCatalogProducts(items);

  const pipeWrench = groups.find((g) => g.name === 'Pipe Wrench')!;
  const doorHinges = groups.find((g) => g.name === 'Door Hinges')!;
  const multiFinish = groups.find((g) => g.name === 'Multi-Finish Handle')!;
  const partialTool = groups.find((g) => g.name === 'Partial Tool')!;

  // 1. Pipe Wrench: 10" = Red, 14" = Yellow -> 1-to-1 redundant colours
  assert.equal(pipeWrench.hasMultipleMaterials, true);
  assert.equal(pipeWrench.hasMultipleColours, true);
  assert.equal(pipeWrench.hasRedundantColours, true);
  assert.equal(hasRedundantColourMapping(pipeWrench.variants), true);

  // Switching size pills switches variant, colour, and photo cleanly
  const variant10 = selectVariantByMaterial(pipeWrench, '10"');
  assert.equal(variant10.material, '10"');
  assert.equal(variant10.colour, 'Red');
  assert.equal(variant10.image, '/products/pipe-wrench-10-red.jpg');

  const variant14 = selectVariantByMaterial(pipeWrench, '14"', variant10.colour);
  assert.equal(variant14.material, '14"');
  assert.equal(variant14.colour, 'Yellow');
  assert.equal(variant14.image, '/products/pipe-wrench-14-yellow.jpg');

  // Card / modal title omits redundant colour, while Quote List dropdown keeps full detail
  assert.equal(getVariantDisplayDetail(pipeWrench, variant10), '10"');
  assert.equal(getVariantDisplayDetail(pipeWrench, variant14), '14"');
  assert.equal(
    getVariantDisplayDetail(pipeWrench, variant10, { includeRedundantColour: true }),
    '10" / Red',
  );
  assert.equal(
    getVariantDisplayDetail(pipeWrench, variant14, { includeRedundantColour: true }),
    '14" / Yellow',
  );

  // Quote List entry & exports retain underlying colour cleanly
  const entries = upsertQuoteEntry([], variant10.itemId, 2, 'Piece', undefined, false, {
    material: variant10.material,
    colour: variant10.colour,
    slNo: variant10.slNo,
    savedName: 'Pipe Wrench',
    savedBrand: variant10.brand,
  });
  assert.equal(entries[0].material, '10"');
  assert.equal(entries[0].colour, 'Red');

  const catalogById = Object.fromEntries(items.map((item) => [item.id, item]));
  const waMessage = buildWhatsAppQuoteMessage({
    entries,
    referenceNumber: 'JHS-2026-5501',
    catalogById,
  });
  assert.match(waMessage, /10" \/ Red/);

  const emailText = formatQuoteRequestText({
    entries,
    referenceNumber: 'JHS-2026-5501',
    catalogById,
  });
  assert.match(emailText, /10" \/ Red/);

  // 2. Door Hinges (blank Material / Spec, multiple Colours) -> NOT redundant
  assert.equal(doorHinges.hasMultipleColours, true);
  assert.equal(doorHinges.hasRedundantColours, false);
  assert.equal(getVariantDisplayDetail(doorHinges, doorHinges.variants[0]), 'Brass');

  // 3. Multi-Finish Handle (10" has Red + Blue) -> NOT redundant
  assert.equal(multiFinish.hasMultipleMaterials, true);
  assert.equal(multiFinish.hasMultipleColours, true);
  assert.equal(multiFinish.hasRedundantColours, false);
  assert.equal(getVariantDisplayDetail(multiFinish, multiFinish.variants[0]), '10" / Red');

  // 4. Group with an unlabelled coloured row (blank material) -> NOT redundant
  assert.equal(partialTool.hasRedundantColours, false);
});

test('doesCardRequireModalSelection allows direct add when card selections are complete and opens modal only when required options are unselected', () => {
  const sheetCsv = [
    'SL No,Product Name,Category,Brand,Unit,Status,Parent Product,Material / Spec,Colour,Notes,Image URL',
    '79,Pipe Wrench,Hand Tools,Standard,Piece,In Stock,Pipe Wrench,10",Red,"Sizes: 10"", 14"" | Forged steel | Group photo: /products/pipe-wrench-all.jpg",/products/pipe-wrench-10.jpg',
    '80,Pipe Wrench,Hand Tools,Standard,Piece,In Stock,Pipe Wrench,14",Yellow,"Sizes: 10"", 14"" | Forged steel | Group photo: /products/pipe-wrench-all.jpg",/products/pipe-wrench-14.jpg',
    '35,Door Hinges (Black),Door Fittings,Assorted,Piece,In Stock,Door Hinges,,Black,"Sizes: 3"", 4"", 5"", 6"", 8"" | Thickness: 3mm, 4mm, 5mm | Group photo: /products/door-hinges-all.jpg",/products/door-hinges-matte-black.jpg',
    '36,Door Hinges (Brass),Door Fittings,Assorted,Piece,In Stock,Door Hinges,,Brass,"Sizes: 3"", 4"", 5"", 6"", 8"" | Thickness: 3mm, 4mm, 5mm | Group photo: /products/door-hinges-all.jpg",/products/door-hinges-satin-brass.jpg',
    '01,Albion Door Cylinder Lock,Locks,Albion,Piece,In Stock,,,"Polished Chrome, Polished Brass",,/products/albion-cylindrical-lock.jpg',
    '57,Ladder - Aluminium,Hand Tools,Standard,Piece,In Stock,Ladder,Aluminium,,,/products/ladder-aluminium.jpg',
    '58,Ladder - Stainless Steel,Hand Tools,Standard,Piece,In Stock,Ladder,Stainless Steel,,,/products/ladder-ss.jpg',
    '10,Araldite (Epoxy Adhesive),Adhesives,Araldite,Pack,In Stock,,,,,/products/araldite.webp',
  ].join('\n');

  const items = parseGoogleSheetCsv(sheetCsv, CATALOG_ITEMS);
  const groups = groupCatalogProducts(items);

  const pipeWrench = groups.find((g) => g.name === 'Pipe Wrench')!;
  const doorHinges = groups.find((g) => g.name === 'Door Hinges')!;
  const albion = groups.find((g) => g.variants.some((v) => v.slNo === '01'))!;
  const ladder = groups.find((g) => g.name === 'Ladder')!;
  const araldite = groups.find((g) => g.name === 'Araldite (Epoxy Adhesive)')!;

  // 1. Pipe Wrench: Sizes: 10", 14" are fully covered by the 10" / 14" variant pills
  assert.equal(areAvailableSizesCoveredByVariants(pipeWrench, pipeWrench.availableSizes), true);
  // Default "All 2" unselected overview state -> opens ProductModal
  assert.equal(
    doesCardRequireModalSelection({
      group: pipeWrench,
      activeVariant: pipeWrench.variants[0],
      isOverviewMode: true,
    }),
    true,
  );
  // 10" or 14" selected on card -> direct add (NO modal!)
  assert.equal(
    doesCardRequireModalSelection({
      group: pipeWrench,
      activeVariant: selectVariantByMaterial(pipeWrench, '10"'),
      isOverviewMode: false,
    }),
    false,
  );
  assert.equal(
    doesCardRequireModalSelection({
      group: pipeWrench,
      activeVariant: selectVariantByMaterial(pipeWrench, '14"'),
      isOverviewMode: false,
    }),
    false,
  );

  // 2. Door Hinges: Size (3"-8") & Thickness (3mm-5mm) are NOT on card face -> opens modal even after colour selected
  assert.equal(areAvailableSizesCoveredByVariants(doorHinges, doorHinges.availableSizes), false);
  assert.equal(
    doesCardRequireModalSelection({
      group: doorHinges,
      activeVariant: doorHinges.variants[0],
      isOverviewMode: true,
    }),
    true,
  );
  assert.equal(
    doesCardRequireModalSelection({
      group: doorHinges,
      activeVariant: doorHinges.variants[1],
      isOverviewMode: false,
    }),
    true,
  );

  // 3. Albion Lock: Overview mode -> opens modal; once a finish is picked on card -> direct add
  assert.equal(
    doesCardRequireModalSelection({
      group: albion,
      activeVariant: albion.variants[0],
      isOverviewMode: true,
    }),
    true,
  );
  assert.equal(
    doesCardRequireModalSelection({
      group: albion,
      activeVariant: albion.variants[1],
      isOverviewMode: false,
    }),
    false,
  );

  // 4. Ladder (first material active, no overview) & standalone Araldite -> direct add
  assert.equal(
    doesCardRequireModalSelection({
      group: ladder,
      activeVariant: ladder.variants[0],
      isOverviewMode: false,
    }),
    false,
  );
  assert.equal(
    doesCardRequireModalSelection({
      group: araldite,
      activeVariant: araldite.variants[0],
      isOverviewMode: false,
    }),
    false,
  );
});






