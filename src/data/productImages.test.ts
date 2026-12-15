import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getProductImageUrl,
  normalizeLocalProductImage,
  normalizeProductImageUrl,
  normalizeProductNameKey,
  normalizeSlKey,
} from './productImages';

test('normalizeLocalProductImage accepts safe root-relative / paths and rejects traversal or protocol-relative URLs', () => {
  assert.equal(normalizeLocalProductImage('/products/albion-lock.jpg'), '/products/albion-lock.jpg');
  assert.equal(normalizeLocalProductImage('  /products/araldite.webp  '), '/products/araldite.webp');
  assert.equal(normalizeLocalProductImage('/images/fevicol.png'), '/images/fevicol.png');
  assert.equal(normalizeLocalProductImage('/products/../logos/urban.png'), undefined);
  assert.equal(normalizeLocalProductImage('//evil.example.com/photo.jpg'), undefined);
  assert.equal(normalizeLocalProductImage('/'), undefined);
  assert.equal(normalizeLocalProductImage('products/no-leading-slash.jpg'), undefined);
});

test('normalizeProductImageUrl accepts root-relative / paths, http(s) URLs, and Google Drive share links while rejecting unsafe schemes', () => {
  assert.equal(normalizeProductImageUrl('/products/araldite.webp'), '/products/araldite.webp');
  assert.equal(normalizeProductImageUrl('/assets/hardware/lock.png'), '/assets/hardware/lock.png');
  assert.equal(normalizeProductImageUrl('http://cdn.example.com/item.jpg'), 'http://cdn.example.com/item.jpg');
  assert.equal(
    normalizeProductImageUrl(
      '  https://instamart-media-assets.swiggy.com/swiggy/image/upload/fevibond.png  ',
    ),
    'https://instamart-media-assets.swiggy.com/swiggy/image/upload/fevibond.png',
  );
  assert.equal(
    normalizeProductImageUrl('https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQr/view?usp=sharing'),
    'https://drive.google.com/thumbnail?id=1AbCdEfGhIjKlMnOpQr&sz=w800',
  );
  assert.equal(
    normalizeProductImageUrl('https://drive.google.com/open?id=9ZyXwVuTsRqPoNmLk'),
    'https://drive.google.com/thumbnail?id=9ZyXwVuTsRqPoNmLk&sz=w800',
  );
  assert.equal(normalizeProductImageUrl('//evil.example.com/photo.jpg'), undefined);
  assert.equal(normalizeProductImageUrl('javascript:alert(1)'), undefined);
  assert.equal(normalizeProductImageUrl('data:image/png;base64,abc'), undefined);
  assert.equal(normalizeProductImageUrl('ftp://invalid.example.com/photo.jpg'), undefined);
  assert.equal(normalizeProductImageUrl('/products/../logos/urban.png'), undefined);
  assert.equal(normalizeProductImageUrl(''), undefined);
  assert.equal(normalizeProductImageUrl('   '), undefined);
});

test('getProductImageUrl prefers item.image, falls back to imageUrl, and returns undefined when none configured', () => {
  assert.equal(
    getProductImageUrl({ image: '/products/lock-01.webp', imageUrl: 'https://example.com/old.jpg' }),
    '/products/lock-01.webp',
  );
  assert.equal(
    getProductImageUrl({ imageUrl: 'https://example.com/fevibond.png' }),
    'https://example.com/fevibond.png',
  );
  assert.equal(getProductImageUrl({ imageUrl: 'javascript:void(0)' }), undefined);
  assert.equal(getProductImageUrl({}), undefined);
});

test('SL key and product name normalizers format identifiers cleanly', () => {
  assert.equal(normalizeSlKey('1'), '01');
  assert.equal(normalizeSlKey('#3'), '03');
  assert.equal(normalizeSlKey('56a'), '56A');
  assert.equal(normalizeProductNameKey('  Ladder — Aluminium  '), 'ladder - aluminium');
});
