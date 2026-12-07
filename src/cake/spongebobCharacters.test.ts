import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCharacterFrameMotion,
  computeCharacterFrameMotion,
  computeSpongeBobGroupFit,
  sampleSpongeBobCharacterParticles,
  SPONGEBOB_CHARACTERS,
} from './spongebobCharacters';
import { GROUP_FINALE_START_SEC } from './introSequence';

test('SPONGEBOB_CHARACTERS defines all 22 lineup characters ordered for solo then group finale', () => {
  assert.equal(SPONGEBOB_CHARACTERS.length, 22);
  const ids = new Set(SPONGEBOB_CHARACTERS.map((c) => c.id));
  for (const expectedId of [
    'nemo',
    'dory',
    'clawhauser',
    'judy_hopps',
    'minion',
    'pooh',
    'snow_white',
    'elsa',
    'donald',
    'minnie',
    'nick_wilde',
    'hoppers',
    'mickey',
  ] as const) {
    assert.ok(ids.has(expectedId), `Includes character ${expectedId}`);
  }
  for (let i = 1; i < SPONGEBOB_CHARACTERS.length; i++) {
    assert.ok(
      SPONGEBOB_CHARACTERS[i].soloLaunchSec > SPONGEBOB_CHARACTERS[i - 1].soloLaunchSec,
      'Solo launches should be strictly staggered'
    );
  }
  const lastLaunch = SPONGEBOB_CHARACTERS[SPONGEBOB_CHARACTERS.length - 1].soloLaunchSec;
  assert.ok(
    lastLaunch < GROUP_FINALE_START_SEC - 1.5,
    'All solo character fireworks complete before the group finale'
  );
});

test('computeSpongeBobGroupFit scales and centers all 22 characters to fit inside narrow and wide viewports', () => {
  const desktop = computeSpongeBobGroupFit(26, 16);
  assert.equal(desktop.fitScale, 1);

  const mobile = computeSpongeBobGroupFit(7.8, 16);
  assert.ok(mobile.fitScale < 0.6 && mobile.fitScale > 0.25);

  for (const spec of SPONGEBOB_CHARACTERS) {
    const half = spec.groupScale * 0.5 * mobile.fitScale;
    const x = (spec.groupCenter.x + mobile.xShift) * mobile.fitScale;
    assert.ok(x - half >= -7.8 * 0.45 && x + half <= 7.8 * 0.45, `${spec.id} fits mobile width`);
  }
});

test('sampleSpongeBobCharacterParticles produces expected typed buffer lengths and limb tags', () => {
  const sample = sampleSpongeBobCharacterParticles(SPONGEBOB_CHARACTERS[0], 300, 42);
  assert.equal(sample.positions.length, 900);
  assert.equal(sample.colors.length, 900);
  assert.equal(sample.limbSides.length, 300);
});

test('computeCharacterFrameMotion and applyCharacterFrameMotion animate body bounce and arm waving', () => {
  const mA = computeCharacterFrameMotion('spongebob', 0, 0.2);
  const mB = computeCharacterFrameMotion('spongebob', 0, 0.45);

  // Body bounces & sways between timestamps
  assert.notEqual(mA.hopY, mB.hopY);
  assert.notEqual(mA.swayX, mB.swayX);

  // Left and right waving arms swing distinctly relative to the torso over time
  const leftA = applyCharacterFrameMotion(-0.36, 0.14, -1, mA);
  const leftB = applyCharacterFrameMotion(-0.36, 0.14, -1, mB);
  const rightA = applyCharacterFrameMotion(0.36, 0.14, 1, mA);
  const rightB = applyCharacterFrameMotion(0.36, 0.14, 1, mB);

  const leftDelta = Math.hypot(leftB.x - leftA.x, leftB.y - leftA.y);
  const rightDelta = Math.hypot(rightB.x - rightA.x, rightB.y - rightA.y);
  assert.ok(leftDelta > 0.04, `Left arm should wave visibly, got delta=${leftDelta}`);
  assert.ok(rightDelta > 0.04, `Right arm should wave visibly, got delta=${rightDelta}`);
});

test('New characters (nemo..mickey) support waving kinematics and particle sampling', () => {
  for (const id of [
    'nemo',
    'dory',
    'clawhauser',
    'judy_hopps',
    'minion',
    'pooh',
    'snow_white',
    'elsa',
    'donald',
    'minnie',
    'nick_wilde',
    'hoppers',
    'mickey',
  ] as const) {
    const idx = SPONGEBOB_CHARACTERS.findIndex((c) => c.id === id);
    assert.ok(idx >= 9, `${id} exists in SPONGEBOB_CHARACTERS`);
    const spec = SPONGEBOB_CHARACTERS[idx];
    const sample = sampleSpongeBobCharacterParticles(spec, 300, 99);
    assert.equal(sample.positions.length, 900);
    assert.equal(sample.limbSides.length, 300);

    const m0 = computeCharacterFrameMotion(id, idx, 0.1);
    const m1 = computeCharacterFrameMotion(id, idx, 0.32);
    const m2 = computeCharacterFrameMotion(id, idx, 0.54);
    assert.ok(m0.leftPivotX < 0 && m0.rightPivotX > 0, `${id} limb pivots sit on left/right sides`);
    const handX = m0.leftPivotX - 0.16;
    const handY = m0.leftPivotY + 0.06;
    const p0 = applyCharacterFrameMotion(handX, handY, -1, m0);
    const p1 = applyCharacterFrameMotion(handX, handY, -1, m1);
    const p2 = applyCharacterFrameMotion(handX, handY, -1, m2);
    const armDelta = Math.max(
      Math.hypot(p1.x - p0.x, p1.y - p0.y),
      Math.hypot(p2.x - p0.x, p2.y - p0.y)
    );
    assert.ok(armDelta > 0.05, `${id} waving hand/fin should animate cleanly, got delta=${armDelta}`);
  }
});

test('sampleSpongeBobCharacterParticles avoids pitch-black dots across all 22 characters', () => {
  for (const spec of SPONGEBOB_CHARACTERS) {
    const buf = sampleSpongeBobCharacterParticles(spec, 600, 123);
    for (let i = 0; i < 600; i++) {
      const r = buf.colors[i * 3];
      const g = buf.colors[i * 3 + 1];
      const b = buf.colors[i * 3 + 2];
      assert.ok(
        Math.max(r, g, b) >= 0.14,
        `${spec.id} particle ${i} should not have pitch-black dropout rgb=(${r},${g},${b})`
      );
    }
  }
});
