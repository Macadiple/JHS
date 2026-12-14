import test from 'node:test';
import assert from 'node:assert/strict';
import { CATALOG_ITEMS } from './catalog';
import {
  PRODUCT_IMAGES_BY_SL,
  getBuiltInProductImage,
  getProductImageCandidates,
  normalizeImageUrl,
  normalizeSlKey,
} from './productImages';

test('normalizeImageUrl accepts valid http/https URLs and rejects invalid or blank values', () => {
  assert.equal(
    normalizeImageUrl('  https://example.com/photo.jpg?w=600  '),
    'https://example.com/photo.jpg?w=600',
  );
  assert.equal(normalizeImageUrl('http://cdn.example.org/lock.png'), 'http://cdn.example.org/lock.png');
  assert.equal(normalizeImageUrl(''), undefined);
  assert.equal(normalizeImageUrl('   '), undefined);
  assert.equal(normalizeImageUrl('not-a-url.jpg'), undefined);
  assert.equal(normalizeImageUrl('javascript:alert(1)'), undefined);
  assert.equal(normalizeImageUrl('https://example.com/has space.jpg'), undefined);
});

test('all 41 specified SL codes map to verified Wikimedia Commons URLs and support unpadded SL lookups', () => {
  const expectedMappedSls = [
    '01', '03', '04', '06',
    '10', '11', '12', '13', '14', '15', '16', '17',
    '22', '24', '28', '29', '30', '33',
    '44', '46', '49',
    '56', '57', '58',
    '59', '60', '61', '62', '63', '64', '65', '66', '67',
    '70', '71', '74', '76',
    '82', '83', '84', '85',
  ];

  assert.equal(Object.keys(PRODUCT_IMAGES_BY_SL).length, expectedMappedSls.length);
  for (const sl of expectedMappedSls) {
    const url = PRODUCT_IMAGES_BY_SL[sl];
    assert.ok(url && url.startsWith('https://commons.wikimedia.org/wiki/Special:FilePath/'), `Expected Wikimedia URL for SL ${sl}`);
  }

  // Unpadded SL ("1", "#3", "4") resolves cleanly to "01", "03", "04"
  assert.equal(normalizeSlKey('1'), '01');
  assert.equal(normalizeSlKey('#3'), '03');
  assert.equal(
    getBuiltInProductImage({ itemCode: '1', name: 'Albion Door Cylinder Lock' }),
    PRODUCT_IMAGES_BY_SL['01'],
  );

  // Product name fallback works even if SL code is unknown or shifted in the live sheet
  assert.equal(
    getBuiltInProductImage({ itemCode: '999', name: 'Araldite (Epoxy Adhesive)' }),
    PRODUCT_IMAGES_BY_SL['04'],
  );
  assert.equal(
    getBuiltInProductImage({ itemCode: '999', name: 'Ladder — Aluminium' }),
    PRODUCT_IMAGES_BY_SL['57'],
  );

  // Unmapped items return undefined so Tier 3 category SVG renders
  assert.equal(
    getBuiltInProductImage({ itemCode: '02', name: 'Albion Lever Set Lock' }),
    undefined,
  );

  // Bundled 93-item catalog resolves exactly 41 mapped items
  const mappedCount = CATALOG_ITEMS.filter((item) => Boolean(getBuiltInProductImage(item))).length;
  assert.equal(mappedCount, 41);
});

test('getProductImageCandidates enforces Tier 1 (Sheet URL) -> Tier 2 (Built-In) priority and deduplicates', () => {
  const customUrl = 'https://cdn.example.com/custom-albion.jpg';

  // Both Tier 1 and Tier 2 present -> Sheet URL first, built-in second
  assert.deepEqual(
    getProductImageCandidates({
      itemCode: '01',
      name: 'Albion Door Cylinder Lock',
      imageUrl: ` ${customUrl} `,
    }),
    [customUrl, PRODUCT_IMAGES_BY_SL['01']],
  );

  // Blank Sheet URL -> Tier 2 built-in photo only
  assert.deepEqual(
    getProductImageCandidates({
      itemCode: '01',
      name: 'Albion Door Cylinder Lock',
      imageUrl: '   ',
    }),
    [PRODUCT_IMAGES_BY_SL['01']],
  );

  // Identical Sheet URL and built-in URL -> deduplicated
  assert.deepEqual(
    getProductImageCandidates({
      itemCode: '01',
      name: 'Albion Door Cylinder Lock',
      imageUrl: PRODUCT_IMAGES_BY_SL['01'],
    }),
    [PRODUCT_IMAGES_BY_SL['01']],
  );

  // Unmapped item with Sheet URL -> Sheet URL only
  assert.deepEqual(
    getProductImageCandidates({
      itemCode: '02',
      name: 'Albion Lever Set Lock',
      imageUrl: customUrl,
    }),
    [customUrl],
  );

  // Unmapped item without valid Sheet URL -> empty (Tier 3 category SVG)
  assert.deepEqual(
    getProductImageCandidates({
      itemCode: '02',
      name: 'Albion Lever Set Lock',
      imageUrl: 'invalid-path',
    }),
    [],
  );
});
