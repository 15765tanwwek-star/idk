import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encodeMonoPcm16Wav,
  generateCountdownWav,
  generateFireworkExplosionWav,
  generateFireworkLaunchWav,
  generateGiftSparkleWav,
  generateHappyBirthdayFanfareWav,
  WAV_SAMPLE_RATE,
} from './wavSynth';

function readWavStats(wav: Uint8Array): {
  riff: string;
  wave: string;
  sampleRate: number;
  bitsPerSample: number;
  sampleCount: number;
  peakAbs: number;
  rms: number;
} {
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  const riff = String.fromCharCode(wav[0], wav[1], wav[2], wav[3]);
  const wave = String.fromCharCode(wav[8], wav[9], wav[10], wav[11]);
  const sampleRate = view.getUint32(24, true);
  const bitsPerSample = view.getUint16(34, true);
  const dataBytes = view.getUint32(40, true);
  const sampleCount = dataBytes / 2;

  let peakAbs = 0;
  let sumSq = 0;
  for (let i = 0; i < sampleCount; i++) {
    const s = view.getInt16(44 + i * 2, true) / 32768;
    const abs = Math.abs(s);
    if (abs > peakAbs) peakAbs = abs;
    sumSq += s * s;
  }
  const rms = Math.sqrt(sumSq / Math.max(1, sampleCount));

  return { riff, wave, sampleRate, bitsPerSample, sampleCount, peakAbs, rms };
}

test('encodeMonoPcm16Wav writes valid RIFF/WAVE header and peak-normalizes samples', () => {
  const raw = new Float32Array([0, 0.25, -0.5, 0.125]);
  const wav = encodeMonoPcm16Wav(raw, WAV_SAMPLE_RATE, 0.9);
  const stats = readWavStats(wav);

  assert.equal(stats.riff, 'RIFF');
  assert.equal(stats.wave, 'WAVE');
  assert.equal(stats.sampleRate, WAV_SAMPLE_RATE);
  assert.equal(stats.bitsPerSample, 16);
  assert.equal(stats.sampleCount, 4);
  assert.ok(stats.peakAbs > 0.88 && stats.peakAbs <= 0.91);
});

test('Countdown, Gift Sparkle, Happy Birthday fanfare, and Firework WAVs produce loud valid PCM audio', () => {
  const clips: Array<{ name: string; wav: Uint8Array; minDurationSec: number }> = [
    { name: 'giftSparkle', wav: generateGiftSparkleWav(), minDurationSec: 0.7 },
    { name: 'countdown3', wav: generateCountdownWav(3), minDurationSec: 0.8 },
    { name: 'countdown2', wav: generateCountdownWav(2), minDurationSec: 0.8 },
    { name: 'countdown1', wav: generateCountdownWav(1), minDurationSec: 0.8 },
    { name: 'happyBirthdayFanfare', wav: generateHappyBirthdayFanfareWav(), minDurationSec: 2.8 },
    { name: 'fireworkLaunch0', wav: generateFireworkLaunchWav(0), minDurationSec: 0.75 },
    { name: 'fireworkLaunch1', wav: generateFireworkLaunchWav(1), minDurationSec: 0.75 },
    { name: 'fireworkExplosion0', wav: generateFireworkExplosionWav(0), minDurationSec: 1.0 },
    { name: 'fireworkExplosion1', wav: generateFireworkExplosionWav(1), minDurationSec: 1.0 },
  ];

  for (const clip of clips) {
    const stats = readWavStats(clip.wav);
    const durationSec = stats.sampleCount / stats.sampleRate;
    assert.equal(stats.riff, 'RIFF', `${clip.name} RIFF`);
    assert.equal(stats.wave, 'WAVE', `${clip.name} WAVE`);
    assert.ok(durationSec >= clip.minDurationSec, `${clip.name} duration ${durationSec}s`);
    assert.ok(stats.peakAbs >= 0.82, `${clip.name} peak ${stats.peakAbs} should be loud`);
    assert.ok(stats.rms >= 0.05, `${clip.name} RMS ${stats.rms} should have strong audible body`);
  }
});
