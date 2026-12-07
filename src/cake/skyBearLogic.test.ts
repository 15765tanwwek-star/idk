import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSkyBearAnimation,
  computeSkyBearFramePlacement,
  SKY_BEAR_ANCHOR,
  SKY_BEAR_PALETTE,
} from './skyBearLogic';

test('computeSkyBearAnimation remains hidden when not visible and pops in smoothly when active', () => {
  const hidden = computeSkyBearAnimation(2.0, false);
  assert.equal(hidden.entranceScale, 0);
  assert.equal(hidden.waveAngleRad, 0);

  const popHalf = computeSkyBearAnimation(0.45, true);
  assert.ok(popHalf.entranceScale > 0.3 && popHalf.entranceScale <= 1.25);

  const settled = computeSkyBearAnimation(2.0, true);
  assert.equal(settled.entranceScale, 1);
  assert.ok(SKY_BEAR_ANCHOR.y > 4.5, 'Bear floats high in the sky above the cake');
  assert.equal(SKY_BEAR_PALETTE.furMain, '#bd7143');
  assert.equal(SKY_BEAR_PALETTE.roseCrimson, '#df3656');
});

test('computeSkyBearAnimation waves the arm back and forth smoothly over time', () => {
  const angles: number[] = [];
  for (let i = 0; i < 20; i++) {
    angles.push(computeSkyBearAnimation(1.0 + i * 0.12, true).waveAngleRad);
  }
  const minA = Math.min(...angles);
  const maxA = Math.max(...angles);
  assert.ok(minA < -0.25, `Expected negative outward wave swing, got ${minA}`);
  assert.ok(maxA > 0.15, `Expected positive upward wave swing, got ${maxA}`);
  assert.ok(maxA - minA > 0.45, `Expected full wave amplitude > 0.45 rad, got ${maxA - minA}`);
});

test('computeSkyBearFramePlacement keeps both waving bears strictly inside desktop, square, and mobile viewports without overlapping', () => {
  const cases = [
    { name: 'desktop 1440x900', aspect: 1440 / 900 },
    { name: 'laptop 1280x720', aspect: 1280 / 720 },
    { name: 'square 800x800', aspect: 1.0 },
    { name: 'mobile 390x844', aspect: 390 / 844 },
  ];

  for (const c of cases) {
    const p = computeSkyBearFramePlacement(44, c.aspect, 24.5);
    assert.ok(
      p.offsetX + p.scale * 0.62 < p.halfWidth,
      `${c.name}: right waving paw must fit inside halfWidth (${p.offsetX + p.scale * 0.62} < ${p.halfWidth})`
    );
    assert.ok(
      p.offsetX >= p.scale * 0.64,
      `${c.name}: left & right bears stay separated in center (${p.offsetX} >= ${p.scale * 0.64})`
    );
    assert.ok(
      p.offsetY + p.scale * 0.48 < p.halfHeight,
      `${c.name}: bear ears must fit inside halfHeight (${p.offsetY + p.scale * 0.48} < ${p.halfHeight})`
    );
    assert.ok(p.scale >= 1.35 && p.scale <= 3.55);
  }
});
