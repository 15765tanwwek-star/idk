import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGiftCountdown,
  formatUnlockTargetLabel,
  getDec12MidnightDate,
  resolveGiftUnlockDate,
  resolveGiftUnlockSchedule,
} from './giftSchedule';

test('resolveGiftUnlockSchedule defaults to Dec 12 midnight and supports dec12, now, and ISO overrides', () => {
  const now = new Date(2026, 11, 4, 5, 52, 55, 0);

  // Default countdown locks to Dec 12 · 12:00 AM
  const defaultSched = resolveGiftUnlockSchedule(now);
  assert.equal(defaultSched.targetDate.getFullYear(), 2026);
  assert.equal(defaultSched.targetDate.getMonth(), 11);
  assert.equal(defaultSched.targetDate.getDate(), 12);
  assert.equal(defaultSched.targetDate.getHours(), 0);
  assert.equal(defaultSched.targetLabel, 'Dec 12 · 12:00 AM');

  // Dec 12 12:00 AM preset
  const dec12Sched = resolveGiftUnlockSchedule(now, 'dec12');
  assert.equal(dec12Sched.targetDate.getDate(), 12);
  assert.equal(dec12Sched.targetDate.getHours(), 0);
  assert.equal(dec12Sched.targetDate.getMinutes(), 0);

  // Immediate unlock
  const unlockedNow = resolveGiftUnlockDate(now, 'now');
  assert.ok(unlockedNow.getTime() < now.getTime());

  // Explicit custom timestamp
  const customIso = resolveGiftUnlockSchedule(now, '2026-12-25T00:00:00');
  assert.equal(customIso.targetDate.getMonth(), 11);
  assert.equal(customIso.targetDate.getDate(), 25);
  assert.equal(formatUnlockTargetLabel(getDec12MidnightDate(2026)), 'Dec 12 · 12:00 AM');
});

test('computeGiftCountdown ticks cleanly down to Dec 12 midnight unlock', () => {
  const dec12Target = getDec12MidnightDate(2026).getTime();
  const oneSecBefore = dec12Target - 1000;
  const justBefore = computeGiftCountdown(oneSecBefore, dec12Target);
  assert.equal(justBefore.locked, true);
  assert.equal(justBefore.seconds, 1);

  const atMidnight = computeGiftCountdown(dec12Target, dec12Target);
  assert.equal(atMidnight.locked, false);
  assert.equal(atMidnight.remainingMs, 0);
});
