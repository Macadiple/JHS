import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDhakaDate, formatSyncTimestamp, getDhakaShopStatus } from './dhakaHours';

test('getDhakaShopStatus accurately computes open/closed status in Asia/Dhaka (UTC+6)', () => {
  // Tuesday 12:30 PM Dhaka = Tuesday 06:30 UTC (2026-12-15 is a Tuesday)
  const tuesdayMidday = new Date('2026-12-15T06:30:00Z');
  const tueStatus = getDhakaShopStatus(tuesdayMidday);
  assert.equal(tueStatus.isTuesday, true);
  assert.equal(tueStatus.isOpen, false);
  assert.equal(tueStatus.todayRow, 'closed');

  // Wednesday 10:00 AM Dhaka = Wednesday 04:00 UTC (2026-12-16 is a Wednesday)
  const wedOpening = new Date('2026-12-16T04:00:00Z');
  const wedOpenStatus = getDhakaShopStatus(wedOpening);
  assert.equal(wedOpenStatus.isTuesday, false);
  assert.equal(wedOpenStatus.isOpen, true);
  assert.equal(wedOpenStatus.todayRow, 'open');

  // Wednesday 7:59 PM Dhaka = Wednesday 13:59 UTC
  const wedBeforeClose = new Date('2026-12-16T13:59:00Z');
  assert.equal(getDhakaShopStatus(wedBeforeClose).isOpen, true);

  // Wednesday 8:00 PM Dhaka = Wednesday 14:00 UTC -> Closed
  const wedAtClose = new Date('2026-12-16T14:00:00Z');
  const wedClosedStatus = getDhakaShopStatus(wedAtClose);
  assert.equal(wedClosedStatus.isOpen, false);
  assert.equal(wedClosedStatus.todayRow, 'open');

  // Monday 9:59 AM Dhaka = Monday 03:59 UTC (2026-12-14 is a Monday) -> Closed before opening
  const monBeforeOpen = new Date('2026-12-14T03:59:00Z');
  assert.equal(getDhakaShopStatus(monBeforeOpen).isOpen, false);
  assert.equal(getDhakaShopStatus(monBeforeOpen).todayRow, 'open');
});

test('formatSyncTimestamp and formatDhakaDate return Dhaka-local strings for EN and BN', () => {
  const sample = new Date('2026-12-16T07:45:00Z'); // 1:45 PM Dhaka
  const en = formatSyncTimestamp(sample, 'en');
  const bn = formatSyncTimestamp(sample, 'bn');
  assert.ok(en.includes('1:45'));
  assert.ok(bn.trim().length > 0);

  // 2026-12-15 20:00 UTC is already 2026-12-16 02:00 in Asia/Dhaka
  const lateUtc = new Date('2026-12-15T20:00:00Z');
  const dhakaDateEn = formatDhakaDate(lateUtc, 'en');
  const dhakaDateBn = formatDhakaDate(lateUtc, 'bn');
  assert.ok(dhakaDateEn.includes('16'), `Expected Dhaka date to show 16, got ${dhakaDateEn}`);
  assert.ok(dhakaDateBn.trim().length > 0);
});
