import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLocalProductImage,
  normalizeLocalProductImage,
  normalizeProductNameKey,
  normalizeSlKey,
} from './productImages';

test('normalizeLocalProductImage accepts only local /products/ paths and rejects external URLs or traversal', () => {
  assert.equal(normalizeLocalProductImage('/products/albion-lock.jpg'), '/products/albion-lock.jpg');
  assert.equal(normalizeLocalProductImage('  /products/hinges-ss.png  '), '/products/hinges-ss.png');
  assert.equal(normalizeLocalProductImage('https://commons.wikimedia.org/wiki/Special:FilePath/Test.jpg'), undefined);
  assert.equal(normalizeLocalProductImage('http://example.com/photo.png'), undefined);
  assert.equal(normalizeLocalProductImage('data:image/png;base64,abc'), undefined);
  assert.equal(normalizeLocalProductImage('/products/../logos/urban.png'), undefined);
  assert.equal(normalizeLocalProductImage('products/no-leading-slash.jpg'), undefined);
  assert.equal(normalizeLocalProductImage(''), undefined);
  assert.equal(normalizeLocalProductImage('   '), undefined);
});

test('getLocalProductImage prefers item.image, falls back to local imageUrl, and returns undefined when none configured', () => {
  assert.equal(
    getLocalProductImage({ image: '/products/lock-01.webp', imageUrl: '/products/old.jpg' }),
    '/products/lock-01.webp',
  );
  assert.equal(
    getLocalProductImage({ imageUrl: '/products/fevicol.jpg' }),
    '/products/fevicol.jpg',
  );
  assert.equal(
    getLocalProductImage({ imageUrl: 'https://external.example.com/hotlink.jpg' }),
    undefined,
  );
  assert.equal(getLocalProductImage({}), undefined);
});

test('SL key and product name normalizers format identifiers cleanly', () => {
  assert.equal(normalizeSlKey('1'), '01');
  assert.equal(normalizeSlKey('#3'), '03');
  assert.equal(normalizeSlKey('56a'), '56A');
  assert.equal(normalizeProductNameKey('  Ladder — Aluminium  '), 'ladder - aluminium');
});
