import { COUNTDOWN_AUDIO_CUES } from './gestureAndAudioLogic';

export const WAV_SAMPLE_RATE = 24000;

/**
 * Encodes floating-point mono PCM samples (-1..1) into a standard 16-bit PCM RIFF/WAVE Uint8Array,
 * normalizing peak amplitude to `targetPeak` so every cue and firework is crisp, loud, and clip-free.
 */
export function encodeMonoPcm16Wav(
  samples: Float32Array,
  sampleRate = WAV_SAMPLE_RATE,
  targetPeak = 0.92
): Uint8Array {
  let maxAbs = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > maxAbs) maxAbs = a;
  }
  const scale = maxAbs > 1e-6 ? targetPeak / maxAbs : 0;

  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i] * scale));
    view.setInt16(offset, Math.round(clamped * 32767), true);
    offset += 2;
  }

  return new Uint8Array(buffer);
}

function addBellTone(
  out: Float32Array,
  startSec: number,
  freqHz: number,
  durationSec: number,
  amplitude: number,
  sampleRate = WAV_SAMPLE_RATE
): void {
  const startIdx = Math.max(0, Math.floor(startSec * sampleRate));
  const len = Math.floor(durationSec * sampleRate);
  const attackSamples = Math.max(1, Math.floor(0.012 * sampleRate));

  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx >= out.length) break;
    const t = i / sampleRate;
    const attack = i < attackSamples ? i / attackSamples : 1;
    const decay = Math.exp((-4.2 * t) / Math.max(0.08, durationSec));
    const tailFade = i > len - 180 ? (len - i) / 180 : 1;
    const env = attack * decay * tailFade;

    const w1 = Math.sin(2 * Math.PI * freqHz * t);
    const w2 = Math.sin(2 * Math.PI * freqHz * 2 * t) * 0.42;
    const w3 = Math.sin(2 * Math.PI * freqHz * 3 * t) * 0.14;
    out[idx] += (w1 + w2 + w3) * amplitude * env;
  }
}

function addWarmBassPulse(
  out: Float32Array,
  startSec: number,
  startFreqHz: number,
  durationSec: number,
  amplitude: number,
  sampleRate = WAV_SAMPLE_RATE
): void {
  const startIdx = Math.max(0, Math.floor(startSec * sampleRate));
  const len = Math.floor(durationSec * sampleRate);
  const attackSamples = Math.max(1, Math.floor(0.015 * sampleRate));

  let phase = 0;
  const endFreqHz = Math.max(68, startFreqHz * 0.62);
  for (let i = 0; i < len; i++) {
    const idx = startIdx + i;
    if (idx >= out.length) break;
    const frac = i / Math.max(1, len);
    const freq = startFreqHz * Math.pow(endFreqHz / startFreqHz, Math.min(1, frac * 1.15));
    phase += (2 * Math.PI * freq) / sampleRate;

    const attack = i < attackSamples ? i / attackSamples : 1;
    const decay = Math.exp((-3.8 * i) / Math.max(1, len));
    const harmonic = Math.sin(phase) + Math.sin(phase * 2) * 0.25;
    out[idx] += harmonic * amplitude * attack * decay;
  }
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export function generateGiftSparkleWav(): Uint8Array {
  const dur = 0.78;
  const out = new Float32Array(Math.floor(WAV_SAMPLE_RATE * dur));
  addWarmBassPulse(out, 0, 261.63, 0.34, 0.48);
  addBellTone(out, 0, 523.25, 0.52, 0.5);
  addBellTone(out, 0.055, 783.99, 0.56, 0.62);
  addBellTone(out, 0.11, 1046.5, 0.62, 0.55);
  return encodeMonoPcm16Wav(out, WAV_SAMPLE_RATE, 0.88);
}

export function generateCountdownWav(count: 3 | 2 | 1): Uint8Array {
  const cue = COUNTDOWN_AUDIO_CUES[count];
  const dur = 1.25;
  const out = new Float32Array(Math.floor(WAV_SAMPLE_RATE * dur));

  // Gentle soft cushion low-octave pulse + warm celesta bloom
  addWarmBassPulse(out, 0.02, cue.pulseFreqHz * 2, 0.62, 0.28);

  cue.chimeFreqsHz.forEach((freq, idx) => {
    const startSec = idx * 0.11;
    const startIdx = Math.max(0, Math.floor(startSec * WAV_SAMPLE_RATE));
    const noteDur = 1.02 - idx * 0.08;
    const len = Math.floor(noteDur * WAV_SAMPLE_RATE);
    const softAttackSamples = Math.max(1, Math.floor(0.048 * WAV_SAMPLE_RATE));
    const amp = idx === 0 ? 0.56 : 0.46;

    for (let i = 0; i < len; i++) {
      const targetIdx = startIdx + i;
      if (targetIdx >= out.length) break;
      const t = i / WAV_SAMPLE_RATE;
      const attack = i < softAttackSamples ? Math.sin((i / softAttackSamples) * (Math.PI / 2)) : 1;
      const decay = Math.exp((-2.9 * t) / Math.max(0.15, noteDur));
      const tailFade = i > len - 320 ? (len - i) / 320 : 1;
      const env = attack * decay * tailFade;
      const tone =
        Math.sin(2 * Math.PI * freq * t) +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.22;
      out[targetIdx] += tone * amp * env;
    }
  });

  return encodeMonoPcm16Wav(out, WAV_SAMPLE_RATE, 0.85);
}

export function generateHappyBirthdayFanfareWav(): Uint8Array {
  const dur = 2.95;
  const out = new Float32Array(Math.floor(WAV_SAMPLE_RATE * dur));

  // Celebratory opening "Happy Birthday to You!" in C/F major bright bells + warm chords
  const notes: Array<{ t: number; freq: number; dur: number; amp: number; bass?: number }> = [
    { t: 0.0, freq: 523.25, dur: 0.38, amp: 0.68, bass: 261.63 },  // C5 ("Hap-")
    { t: 0.24, freq: 523.25, dur: 0.26, amp: 0.64 },                // C5 ("-py")
    { t: 0.44, freq: 587.33, dur: 0.48, amp: 0.76, bass: 293.66 }, // D5 ("Birth-")
    { t: 0.84, freq: 523.25, dur: 0.48, amp: 0.76 },                // C5 ("-day")
    { t: 1.24, freq: 698.46, dur: 0.54, amp: 0.82, bass: 349.23 }, // F5 ("to")
    { t: 1.68, freq: 659.25, dur: 1.18, amp: 0.86, bass: 329.63 }, // E5 ("You!")
    { t: 1.68, freq: 1046.5, dur: 1.15, amp: 0.46 },                // C6 sparkle
    { t: 1.73, freq: 783.99, dur: 1.10, amp: 0.42 },                // G5 harmony
    { t: 1.78, freq: 1318.5, dur: 0.98, amp: 0.28 },                // E6 shimmer
  ];

  for (const note of notes) {
    if (note.bass) {
      addWarmBassPulse(out, note.t, note.bass, 0.44, 0.44);
    }
    addBellTone(out, note.t, note.freq, note.dur, note.amp);
  }

  return encodeMonoPcm16Wav(out, WAV_SAMPLE_RATE, 0.94);
}

export function generateFireworkLaunchWav(variant = 0): Uint8Array {
  // Realistic 0.90s aerial shell shoot-up: crisp mortar thump + rising warm black-powder propellant rush (NO shrill xiuu/shuuu whistle)
  const dur = 0.9;
  const out = new Float32Array(Math.floor(WAV_SAMPLE_RATE * dur));
  const rng = makeRng(7103 + variant * 137);

  let tubePhase = 0;
  let lpY1 = 0;
  let lpY2 = 0;
  let bpPrevIn = 0;
  let hpState = 0;

  for (let i = 0; i < out.length; i++) {
    const t = i / WAV_SAMPLE_RATE;
    const frac = i / out.length;

    // 1. Crisp mortar tube launch "thump/pop" at liftoff (0..110ms)
    const tubeFreq = (190 + variant * 18) * Math.exp(-15 * t) + 48;
    tubePhase += (2 * Math.PI * tubeFreq) / WAV_SAMPLE_RATE;
    const tubeEnv = Math.exp(-16 * t) * Math.min(1, i / 12);
    const tubeThump = (Math.sin(tubePhase) + Math.sin(tubePhase * 2) * 0.28) * 0.95 * tubeEnv;

    // 2. Warm ascending propellant column rush + fine ember grit (280Hz..700Hz bandpass, zero high whistle)
    const white = rng() * 2 - 1;
    const lpCutoffHz = 420 + 260 * Math.sin(Math.min(1, frac * 1.15) * Math.PI * 0.5);
    const lpCoeff = Math.min(0.45, (2 * Math.PI * lpCutoffHz) / WAV_SAMPLE_RATE);
    lpY1 += lpCoeff * (white - lpY1);
    lpY2 += lpCoeff * (lpY1 - lpY2);

    // Gentle high-pass around ~140Hz on the air rush so it sounds crisp rather than muddy
    const hpCoeff = 0.965;
    hpState = hpCoeff * (hpState + lpY2 - bpPrevIn);
    bpPrevIn = lpY2;

    // Subtle spark grit matching the rising dotted firework trail
    const sparkSnap = rng() > 0.985 ? (rng() * 2 - 1) * 0.45 : 0;

    // Envelope swells warmly up the trajectory and tapers smoothly right before the 0.98s burst
    const riseIn = Math.min(1, t / 0.06);
    const trajectoryBody = 0.55 + 0.45 * Math.sin(Math.min(1, frac / 0.84) * Math.PI * 0.65);
    const endTaper = frac > 0.84 ? Math.max(0, 1 - (frac - 0.84) / 0.16) : 1;
    const rushEnv = riseIn * trajectoryBody * endTaper;

    out[i] = tubeThump + (hpState * 1.35 + sparkSnap) * rushEnv;
  }

  return encodeMonoPcm16Wav(out, WAV_SAMPLE_RATE, 0.92);
}

export function generateFireworkExplosionWav(variant = 0): Uint8Array {
  // Sharp concussive "PAP!" sky burst + chesty thump + crackling chrysanthemum cascade
  const dur = 1.85;
  const out = new Float32Array(Math.floor(WAV_SAMPLE_RATE * dur));
  const dry = new Float32Array(Math.floor(WAV_SAMPLE_RATE * dur));
  const rng = makeRng(9301 + variant * 179);

  const papStartHz = 360 + variant * 35;
  const papEndHz = 54;
  let papPhase = 0;
  let boomPhase = 0;
  let lpNoise = 0;
  let crackHpPrev = 0;

  // 48 crisp secondary "pap-pap-crackle" pops after initial burst
  const pops: Array<{ idx: number; len: number; amp: number; papFreq: number }> = [];
  for (let p = 0; p < 48; p++) {
    const spread = Math.pow(rng(), 1.25);
    const popSec = 0.09 + spread * 1.45;
    pops.push({
      idx: Math.floor(popSec * WAV_SAMPLE_RATE),
      len: Math.floor((0.014 + rng() * 0.036) * WAV_SAMPLE_RATE),
      amp: (0.28 + rng() * 0.56) * (1 - spread * 0.42),
      papFreq: 750 + rng() * 2400,
    });
  }

  for (let i = 0; i < dry.length; i++) {
    const t = i / WAV_SAMPLE_RATE;
    const frac = i / dry.length;

    // 1. Snappy acoustic "PAP!" transient (0..42ms: punchy mid snap + crisp bright shock slap)
    const papFrac = Math.min(1, t / 0.042);
    const papFreq = papStartHz * Math.pow(papEndHz / papStartHz, Math.pow(papFrac, 0.52));
    papPhase += (2 * Math.PI * papFreq) / WAV_SAMPLE_RATE;
    const papBodyEnv = t < 0.065 ? Math.exp(-52 * t) * Math.min(1, i / 8) : 0;
    const white = rng() * 2 - 1;
    const sharpHigh = white - crackHpPrev * 0.72;
    crackHpPrev = white;
    const papSnapEnv = t < 0.038 ? Math.exp(-95 * t) * Math.min(1, i / 6) : 0;
    const papTransient = Math.tanh((Math.sin(papPhase) * 1.35 * papBodyEnv + sharpHigh * 1.4 * papSnapEnv) * 1.6);

    // 2. Tight aerial shell shock boom (not muddy, clean punchy chest decay)
    const boomFreq = (145 + variant * 18) * Math.exp(-6.5 * t) + 34;
    boomPhase += (2 * Math.PI * boomFreq) / WAV_SAMPLE_RATE;
    const boomEnv = t < 0.52 ? Math.exp(-5.4 * t) * Math.min(1, i / 28) : 0;
    const boom = (Math.sin(boomPhase) + 0.35 * Math.sin(boomPhase * 2)) * 0.62 * boomEnv;

    // 3. Expanding air-blast roar + sparkle rush
    const cutoff = 0.88 * Math.pow(0.11, frac);
    lpNoise = lpNoise * (1 - cutoff) + white * cutoff;
    const roarEnv = Math.pow(1 - frac, 1.5) * Math.min(1, i / 24);

    dry[i] = papTransient * 1.05 + boom + lpNoise * 0.64 * roarEnv;
  }

  // Layer crisp secondary crackling "pap" pops
  for (const pop of pops) {
    for (let j = 0; j < pop.len; j++) {
      const idx = pop.idx + j;
      if (idx >= dry.length) break;
      const tPop = j / WAV_SAMPLE_RATE;
      const env = Math.exp((-8.5 * j) / Math.max(1, pop.len));
      const snap = (rng() * 2 - 1) * 0.72 + Math.sin(2 * Math.PI * pop.papFreq * tPop) * 0.32;
      dry[idx] += snap * pop.amp * env;
    }
  }

  // Night-sky open-air slapback reflections
  const taps: Array<{ delaySec: number; gain: number }> = [
    { delaySec: 0, gain: 1.0 },
    { delaySec: 0.075, gain: 0.32 },
    { delaySec: 0.165, gain: 0.18 },
    { delaySec: 0.28, gain: 0.11 },
  ];
  for (const tap of taps) {
    const offset = Math.floor(tap.delaySec * WAV_SAMPLE_RATE);
    for (let i = offset; i < out.length; i++) {
      out[i] += dry[i - offset] * tap.gain;
    }
  }

  return encodeMonoPcm16Wav(out, WAV_SAMPLE_RATE, 0.96);
}
