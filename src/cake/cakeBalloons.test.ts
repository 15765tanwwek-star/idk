import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBalloonFrameTransform, generateCakeBalloons } from './cakeBalloons';
import { CAKE_PEDESTAL_TOP_Y } from './cakeLogic';

test('generateCakeBalloons places 16 celebratory balloons with grounded tethers', () => {
  const balloons = generateCakeBalloons(20261212);
  assert.equal(balloons.length, 16);

  let leftCount = 0;
  let rightCount = 0;
  for (const b of balloons) {
    assert.ok(b.targetPos.y > 1.0, 'Balloon floats cleanly above the pedestal base');
    assert.ok(b.anchorPos.y >= CAKE_PEDESTAL_TOP_Y, 'Anchor attaches cleanly to pedestal or cake tier');
    assert.ok(b.scale >= 0.45 && b.scale <= 0.7, 'Balloon scale fits harmoniously around the cake');
    if (b.targetPos.x < 0) leftCount++;
    else rightCount++;
  }
  assert.equal(leftCount, 8);
  assert.equal(rightCount, 8);
});

test('computeBalloonFrameTransform animates helium bobbing and FORMED -> CHAOS morphing', () => {
  const balloons = generateCakeBalloons(20261212);
  const sample = balloons[0];

  const t0 = computeBalloonFrameTransform(sample, 0, 0.2);
  const t1 = computeBalloonFrameTransform(sample, 0, 1.4);
  assert.notEqual(t0.y, t1.y, 'Balloon bobs gently over time');
  assert.ok(t0.stringLen > 1.5, 'Tether string connects knot to anchor point');

  const chaos = computeBalloonFrameTransform(sample, 1, 0.2);
  const distToChaos = Math.hypot(
    chaos.x - sample.chaosPos.x,
    chaos.y - sample.chaosPos.y,
    chaos.z - sample.chaosPos.z
  );
  assert.ok(distToChaos < 0.001, 'Balloon reaches chaosPos smoothly when expanded');
});
