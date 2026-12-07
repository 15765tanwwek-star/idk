import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANDLE_PARTICLE_COUNT,
  createCandleWishParticles,
  createMeteorShowerDataset,
  FIRE_BALL_LIFETIME_SEC,
  METEOR_COUNT,
  METEOR_TOTAL_VERTS,
  updateCandleWishParticleBuffers,
  updateMeteorShowerQuadBuffers,
} from './candleWishEffects';

test('createCandleWishParticles turns candle fire into small glowing balls that rise and disappear', () => {
  const ds = createCandleWishParticles([
    { pos: { x: 0, y: 4.4, z: 0 }, height: 1.3, phase: 0 },
    { pos: { x: 1.2, y: 3.0, z: 0.4 }, height: 1.0, phase: 1.1 },
  ]);

  assert.equal(ds.basePos.length, CANDLE_PARTICLE_COUNT * 3);
  assert.equal(ds.colors.length, CANDLE_PARTICLE_COUNT * 3);
  assert.ok(ds.basePos[1] >= 4.4 + 1.3, 'Fire balls originate at candle flame height');

  const posEarly = new Float32Array(CANDLE_PARTICLE_COUNT * 3);
  const alphaEarly = new Float32Array(CANDLE_PARTICLE_COUNT);
  const posMid = new Float32Array(CANDLE_PARTICLE_COUNT * 3);
  const alphaMid = new Float32Array(CANDLE_PARTICLE_COUNT);
  const posGone = new Float32Array(CANDLE_PARTICLE_COUNT * 3);
  const alphaGone = new Float32Array(CANDLE_PARTICLE_COUNT);

  updateCandleWishParticleBuffers(ds, 0.25, posEarly, alphaEarly);
  updateCandleWishParticleBuffers(ds, 1.0, posMid, alphaMid);
  updateCandleWishParticleBuffers(ds, FIRE_BALL_LIFETIME_SEC + 0.3, posGone, alphaGone);

  assert.ok(alphaEarly[0] > 0.3, 'Fire balls glow brightly right after blow-out');
  assert.ok(posMid[1] > posEarly[1], 'Fire balls float upward before fading');
  assert.equal(alphaGone[0], 0, 'Fire balls disappear completely afterwards');
});

test('createMeteorShowerDataset falls slowly in strictly ONE unified diagonal direction', () => {
  const ds = createMeteorShowerDataset(42);
  assert.equal(ds.specs.length, METEOR_COUNT);
  assert.equal(ds.indices.length, METEOR_COUNT * 6);

  for (const spec of ds.specs) {
    assert.ok(spec.delaySec >= 0.5, 'Meteorites wait until candle fire turns to small balls');
    assert.ok(spec.vel.x < 0, 'Every meteorite falls leftwards (one unified direction)');
    assert.ok(spec.vel.y < 0, 'Every meteorite falls downwards (one unified direction)');
    assert.ok(Math.hypot(spec.vel.x, spec.vel.y) < 10, 'Meteorites fall slowly and gracefully');
  }

  const posA = new Float32Array(METEOR_TOTAL_VERTS * 3);
  const uvA = new Float32Array(METEOR_TOTAL_VERTS * 2);
  const colA = new Float32Array(METEOR_TOTAL_VERTS * 3);
  const alphaA = new Float32Array(METEOR_TOTAL_VERTS);

  const posB = new Float32Array(METEOR_TOTAL_VERTS * 3);
  const uvB = new Float32Array(METEOR_TOTAL_VERTS * 2);
  const colB = new Float32Array(METEOR_TOTAL_VERTS * 3);
  const alphaB = new Float32Array(METEOR_TOTAL_VERTS);

  const m0 = ds.specs[0];
  const cam = { x: 0, y: 4.15, z: 19.6 };
  updateMeteorShowerQuadBuffers(ds, m0.delaySec + 0.6, cam, posA, uvA, colA, alphaA);
  updateMeteorShowerQuadBuffers(ds, m0.delaySec + 1.6, cam, posB, uvB, colB, alphaB);

  const headVert = 2;
  assert.ok(alphaA[headVert] > 0.2, 'Active slow falling meteor streak should glow visibly');
  assert.ok(posB[headVert * 3 + 1] < posA[headVert * 3 + 1], 'Meteor glides downward over time');
  assert.ok(posB[headVert * 3] < posA[headVert * 3], 'Meteor glides leftward over time');
});
