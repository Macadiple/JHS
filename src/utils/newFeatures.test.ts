import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_ITEMS, type CatalogItem } from '../data/catalog';
import {
  buildSendPhotoWhatsAppMessage,
  buildSendPhotoWhatsAppUrl,
  buildWhatsAppQuoteMessage,
} from './catalogLogic';
import {
  filterGroupedProducts,
  getRelatedGroupedProducts,
  groupCatalogProducts,
} from './productGrouping';
import {
  MAX_SAVED_QUOTES,
  SAVED_QUOTES_SCHEMA_VERSION,
  addOrUpdateSavedQuote,
  mergeReconciledQuoteEntries,
  parseSavedQuotesStorage,
  reconcileSavedQuoteItems,
  type SavedQuote,
} from './savedQuotes';
import { parseGoogleSheetCsv, parseRelatedRefs, parseSheetBadge } from './sheetSync';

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
        itemNote: 'brass finish',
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
  assert.equal(reconciled[0].itemNote, 'brass finish');

  assert.equal(reconciled[1].unlisted, true);
  assert.equal(reconciled[1].savedName, 'Deleted Special Latch');
  assert.equal(reconciled[1].qty, 3);

  // Merging duplicates increases quantity
  const merged = mergeReconciledQuoteEntries(
    [{ itemId: 'item-01', qty: 2, unit: 'Piece', savedName: 'Albion Door Cylinder Lock' }],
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
