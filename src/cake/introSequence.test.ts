import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALINA_FIREWORK_LAUNCH_SEC,
  computeRotatingBirthdayWordState,
  generateFireworkRockets,
  generateSpongeBobShowRockets,
  GIFT_OPEN_TRANSITION_MS,
  GROUP_FINALE_START_SEC,
  isCakeRevealed,
  PHASE_DURATIONS_MS,
  resolveIntroPhaseAtElapsed,
  sampleDiscreteTextParticles,
  sampleTextToParticlePositions,
  TOTAL_INTRO_SEQUENCE_MS,
} from './introSequence';

test('resolveIntroPhaseAtElapsed follows Gift -> 3 -> 2 -> 1 -> Happy Birthday -> 46.2s Slow Fireworks -> Cake', () => {
  const c3 = PHASE_DURATIONS_MS.COUNTDOWN_3;
  const c2 = c3 + PHASE_DURATIONS_MS.COUNTDOWN_2;
  const c1 = c2 + PHASE_DURATIONS_MS.COUNTDOWN_1;
  const fwStart = c1 + PHASE_DURATIONS_MS.HAPPY_BIRTHDAY;
  assert.equal(resolveIntroPhaseAtElapsed(-1), 'GIFT');
  assert.equal(resolveIntroPhaseAtElapsed(0), 'COUNTDOWN_3');
  assert.equal(resolveIntroPhaseAtElapsed(c3 - 1), 'COUNTDOWN_3');
  assert.equal(resolveIntroPhaseAtElapsed(c3), 'COUNTDOWN_2');
  assert.equal(resolveIntroPhaseAtElapsed(c2), 'COUNTDOWN_1');
  assert.equal(resolveIntroPhaseAtElapsed(c1), 'HAPPY_BIRTHDAY');
  assert.equal(resolveIntroPhaseAtElapsed(fwStart), 'FIREWORKS');
  assert.equal(resolveIntroPhaseAtElapsed(TOTAL_INTRO_SEQUENCE_MS - 1), 'FIREWORKS');
  assert.equal(resolveIntroPhaseAtElapsed(TOTAL_INTRO_SEQUENCE_MS), 'CAKE');
  assert.equal(PHASE_DURATIONS_MS.FIREWORKS, 46200);
});

test('isCakeRevealed is strictly false until CAKE phase', () => {
  assert.equal(isCakeRevealed('GIFT'), false);
  assert.equal(isCakeRevealed('COUNTDOWN_3'), false);
  assert.equal(isCakeRevealed('COUNTDOWN_2'), false);
  assert.equal(isCakeRevealed('COUNTDOWN_1'), false);
  assert.equal(isCakeRevealed('HAPPY_BIRTHDAY'), false);
  assert.equal(isCakeRevealed('FIREWORKS'), false);
  assert.equal(isCakeRevealed('CAKE'), true);
});

test('generateFireworkRockets and generateSpongeBobShowRockets spawn bottom-to-top rockets', () => {
  const rockets = generateFireworkRockets(48, 2026);
  assert.equal(rockets.length, 48);
  for (const r of rockets) {
    assert.ok(r.startPos.y < -5, 'Rocket should launch from bottom');
    assert.ok(r.apexPos.y > 1.3, 'Rocket should shoot upward toward top');
    assert.ok(r.launchTimeSec >= 0 && r.launchTimeSec <= 8.0);
  }

  const sbRockets = generateSpongeBobShowRockets();
  assert.equal(sbRockets.length, 45);
  assert.ok(sbRockets[0].launchTimeSec < 1);
  assert.ok(sbRockets[21].launchTimeSec < GROUP_FINALE_START_SEC);
  assert.ok(sbRockets[43].launchTimeSec >= GROUP_FINALE_START_SEC);
  assert.equal(sbRockets[44].launchTimeSec, ALINA_FIREWORK_LAUNCH_SEC);
  assert.ok(sbRockets[44].apexPos.y > 5, 'Final Alina firework shoots high above gathered characters');

  assert.ok(GIFT_OPEN_TRANSITION_MS >= 1200, 'Gift opening smoothly delays transition into countdown');
  for (let i = 0; i < 22; i++) {
    assert.equal(sbRockets[i].soundMode, 'single', `Solo character ${i} uses a single firework sound only`);
  }
  for (let i = 22; i < sbRockets.length; i++) {
    assert.equal(sbRockets[i].soundMode, 'launch-and-burst');
  }
});

test('sampleTextToParticlePositions fills typed array of expected length', () => {
  const pts = sampleTextToParticlePositions(
    [{ text: '1', font: 'bold 260px sans-serif', yOffsetPx: 0 }],
    500
  );
  assert.equal(pts.length, 1500);
});

test('sampleDiscreteTextParticles returns matching positions and active masks', () => {
  const res = sampleDiscreteTextParticles(
    [{ text: '3', font: 'bold 260px sans-serif', yOffsetPx: 0 }],
    400
  );
  assert.equal(res.positions.length, 1200);
  assert.equal(res.active.length, 400);
});

test('computeRotatingBirthdayWordState completes continuous 360-degree 3D rotation around cake', () => {
  const s0 = computeRotatingBirthdayWordState(0, 0.25);
  const sQuarter = computeRotatingBirthdayWordState(1.0, 0.25);
  const sHalf = computeRotatingBirthdayWordState(2.0, 0.25);
  const sFull = computeRotatingBirthdayWordState(4.0, 0.25);

  assert.equal(s0.rotationY, 0);
  assert.ok(Math.abs(sQuarter.rotationY - Math.PI / 2) < 1e-6);
  assert.ok(Math.abs(sHalf.rotationY - Math.PI) < 1e-6);
  assert.ok(sFull.rotationY < 1e-6 || Math.abs(sFull.rotationY - Math.PI * 2) < 1e-6);
});
