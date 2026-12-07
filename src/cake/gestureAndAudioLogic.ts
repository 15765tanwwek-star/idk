export type HandGestureIntent = 'OPEN_PALM' | 'CLOSED_FIST' | 'PINCH' | 'POINT_FINGER' | 'NEUTRAL';

export interface LandmarkPoint {
  x: number;
  y: number;
  z?: number;
}

/**
 * Classifies MediaPipe 21-point hand landmarks into user intents:
 * - OPEN_PALM: 4+ fingers extended -> Expand cake (CHAOS)
 * - CLOSED_FIST: 0 fingers extended -> Merge cake (FORMED)
 * - PINCH: Thumb & index fingertips pinched together -> Zoom in on Polaroid image
 * - POINT_FINGER: Only index finger extended -> Zoom in on Polaroid image
 */
export function classifyHandGesture(landmarks: LandmarkPoint[]): {
  intent: HandGestureIntent;
  openness: number;
  pointerX: number;
  pointerY: number;
} {
  if (!landmarks || landmarks.length < 21) {
    return { intent: 'NEUTRAL', openness: 0.5, pointerX: 0.5, pointerY: 0.5 };
  }

  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const palmSize = Math.max(0.04, Math.hypot(middleMcp.x - wrist.x, middleMcp.y - wrist.y));

  // Finger tip vs PIP joint distances from wrist
  const fingerPairs: Array<[number, number]> = [
    [8, 6],   // Index
    [12, 10], // Middle
    [16, 14], // Ring
    [20, 18], // Pinky
  ];

  const extended = fingerPairs.map(([tipIdx, pipIdx]) => {
    const tipDist = Math.hypot(landmarks[tipIdx].x - wrist.x, landmarks[tipIdx].y - wrist.y);
    const pipDist = Math.hypot(landmarks[pipIdx].x - wrist.x, landmarks[pipIdx].y - wrist.y);
    return tipDist > pipDist + palmSize * 0.16;
  });

  // Thumb check: tip (4) away from pinky MCP (17)
  const thumbDist = Math.hypot(landmarks[4].x - landmarks[17].x, landmarks[4].y - landmarks[17].y);
  const thumbExtended = thumbDist > palmSize * 1.15;

  const extendedCount = extended.filter(Boolean).length + (thumbExtended ? 1 : 0);

  // Compute continuous openness 0..1
  const tips = [landmarks[4], landmarks[8], landmarks[12], landmarks[16], landmarks[20]];
  const avgTipDist =
    tips.reduce((acc, pt) => acc + Math.hypot(pt.x - wrist.x, pt.y - wrist.y), 0) / tips.length;
  const openness = Math.max(0, Math.min(1, (avgTipDist / palmSize - 0.95) / 1.05));

  // Pinch check: thumb tip (4) close to index tip (8), while index tip is raised away from wrist
  const pinchDist = Math.hypot(landmarks[4].x - landmarks[8].x, landmarks[4].y - landmarks[8].y);
  const indexFromWrist = Math.hypot(landmarks[8].x - wrist.x, landmarks[8].y - wrist.y);
  const isPinch =
    pinchDist < palmSize * 0.44 &&
    (indexFromWrist > palmSize * 1.15 || extended[1] || extended[2] || extended[3]);

  const indexOnly = extended[0] && !extended[1] && !extended[2] && !extended[3];

  let intent: HandGestureIntent = 'NEUTRAL';
  if (isPinch) {
    intent = 'PINCH';
  } else if (indexOnly) {
    intent = 'POINT_FINGER';
  } else if (extendedCount >= 4 || openness >= 0.64) {
    intent = 'OPEN_PALM';
  } else if (extendedCount === 0 || openness <= 0.34) {
    intent = 'CLOSED_FIST';
  }

  // Mirror X for natural selfie interaction
  const pointerX = 1 - landmarks[8].x;
  const pointerY = landmarks[8].y;

  return { intent, openness, pointerX, pointerY };
}

/**
 * Pure acoustic blow detector over FFT frequency bins.
 * Blowing into a microphone creates either:
 * 1. Broadband low-mid breath turbulence across 80Hz - 1600Hz, or
 * 2. Strong low-frequency wind buffeting on the mic capsule (60Hz - 560Hz).
 * Narrow harmonic spikes from speaker music or speech fail the broadband spread gate.
 */
export const DEFAULT_BLOW_MIN_ENERGY = 58;

export interface MicrophoneBlowMetrics {
  avgBroad: number;
  broadbandRatio: number;
  broadActive: number;
  avgWind: number;
  windRatio: number;
  windActive: number;
  windCount: number;
  avgAir: number;
  airRatio: number;
  airActive: number;
  timeRms: number;
  timePeak: number;
}

export function computeMicrophoneBlowMetrics(
  frequencyBins: Uint8Array,
  sampleRate = 48000,
  minEnergy = DEFAULT_BLOW_MIN_ENERGY,
  timeDomainBins: Uint8Array | null = null
): MicrophoneBlowMetrics {
  if (!frequencyBins || frequencyBins.length === 0) {
    return {
      avgBroad: 0,
      broadbandRatio: 0,
      broadActive: 0,
      avgWind: 0,
      windRatio: 0,
      windActive: 0,
      windCount: 0,
      avgAir: 0,
      airRatio: 0,
      airActive: 0,
      timeRms: 0,
      timePeak: 0,
    };
  }
  const nyquist = sampleRate / 2;
  const binHz = nyquist / frequencyBins.length;

  const lowBin = Math.max(1, Math.floor(75 / binHz));
  const midHighBin = Math.min(frequencyBins.length - 1, Math.ceil(1800 / binHz));
  const windLowBin = Math.max(0, Math.floor(35 / binHz));
  const windHighBin = Math.min(midHighBin, Math.ceil(620 / binHz));
  const airLowBin = Math.min(frequencyBins.length - 1, Math.max(1, Math.floor(700 / binHz)));
  const airHighBin = Math.min(frequencyBins.length - 1, Math.ceil(3600 / binHz));

  let broadSum = 0;
  let broadCount = 0;
  let broadActive = 0;
  const broadBinThreshold = Math.max(22, minEnergy * 0.44);

  let windSum = 0;
  let windCount = 0;
  let windActive = 0;
  const windBinThreshold = Math.max(29, minEnergy * 0.62);

  let airSum = 0;
  let airCount = 0;
  let airActive = 0;
  const airBinThreshold = Math.max(20, minEnergy * 0.42);

  const scanMax = Math.max(midHighBin, airHighBin);
  for (let i = windLowBin; i <= scanMax; i++) {
    const val = frequencyBins[i];
    if (i >= lowBin && i <= midHighBin) {
      broadSum += val;
      broadCount++;
      if (val >= broadBinThreshold) {
        broadActive++;
      }
    }
    if (i <= windHighBin) {
      windSum += val;
      windCount++;
      if (val >= windBinThreshold) {
        windActive++;
      }
    }
    if (i >= airLowBin && i <= airHighBin) {
      airSum += val;
      airCount++;
      if (val >= airBinThreshold) {
        airActive++;
      }
    }
  }

  let timeRms = 0;
  let timePeak = 0;
  if (timeDomainBins && timeDomainBins.length > 0) {
    let sumSq = 0;
    for (let i = 0; i < timeDomainBins.length; i++) {
      const norm = (timeDomainBins[i] - 128) / 128;
      const abs = Math.abs(norm);
      if (abs > timePeak) timePeak = abs;
      sumSq += norm * norm;
    }
    timeRms = Math.sqrt(sumSq / timeDomainBins.length);
  }

  return {
    avgBroad: broadCount > 0 ? broadSum / broadCount : 0,
    broadbandRatio: broadCount > 0 ? broadActive / broadCount : 0,
    broadActive,
    avgWind: windCount > 0 ? windSum / windCount : 0,
    windRatio: windCount > 0 ? windActive / windCount : 0,
    windActive,
    windCount,
    avgAir: airCount > 0 ? airSum / airCount : 0,
    airRatio: airCount > 0 ? airActive / airCount : 0,
    airActive,
    timeRms,
    timePeak,
  };
}

export function detectMicrophoneBlow(
  frequencyBins: Uint8Array,
  sampleRate = 48000,
  minEnergy = DEFAULT_BLOW_MIN_ENERGY
): boolean {
  if (!frequencyBins || frequencyBins.length === 0) return false;
  const metrics = computeMicrophoneBlowMetrics(frequencyBins, sampleRate, minEnergy, null);
  const isBroadbandBlow =
    metrics.avgBroad >= minEnergy && metrics.broadbandRatio >= 0.38 && metrics.broadActive >= 4;
  const isWindBuffet =
    metrics.avgWind >= minEnergy * 1.12 && metrics.windRatio >= 0.5 && metrics.windActive >= 3;

  return isBroadbandBlow || isWindBuffet;
}

/**
 * Adaptive blow detector used during live mic monitoring: catches iPhone bottom speaker/mic
 * low-band wind buffeting and 700-3600Hz rushing breath hiss while rejecting quiet room hum and tonal notes.
 */
export function detectAdaptiveMicrophoneBlow(
  frequencyBins: Uint8Array,
  timeDomainBins: Uint8Array | null,
  sampleRate = 48000,
  ambientBroadBaseline = 16,
  ambientWindBaseline = 20,
  ambientTimeRms = 0.006,
  ambientAirBaseline = 14
): { isBlow: boolean; avgBroad: number; avgWind: number; avgAir: number; timeRms: number; isStrong: boolean } {
  if (!frequencyBins || frequencyBins.length === 0) {
    return { isBlow: false, avgBroad: 0, avgWind: 0, avgAir: 0, timeRms: 0, isStrong: false };
  }

  const staticMetrics = computeMicrophoneBlowMetrics(
    frequencyBins,
    sampleRate,
    DEFAULT_BLOW_MIN_ENERGY,
    timeDomainBins
  );

  const metrics = computeMicrophoneBlowMetrics(
    frequencyBins,
    sampleRate,
    44,
    timeDomainBins
  );

  const staticDetected =
    (staticMetrics.avgBroad >= DEFAULT_BLOW_MIN_ENERGY &&
      staticMetrics.broadbandRatio >= 0.38 &&
      staticMetrics.broadActive >= 4) ||
    (staticMetrics.avgWind >= DEFAULT_BLOW_MIN_ENERGY * 1.12 &&
      staticMetrics.windRatio >= 0.5 &&
      staticMetrics.windActive >= 3);

  const adaptiveFloor = Math.max(25, ambientBroadBaseline + 11);
  const isAdaptiveAirflow =
    metrics.avgBroad >= adaptiveFloor && metrics.broadbandRatio >= 0.25 && metrics.broadActive >= 4;

  const windFloor = Math.max(23, ambientWindBaseline + 9);
  const isAdaptiveWind =
    metrics.avgWind >= windFloor &&
    metrics.windRatio >= 0.28 &&
    metrics.windActive >= 3;

  const airHissFloor = Math.max(21, ambientAirBaseline + 9);
  const isAirHissBlow =
    metrics.avgAir >= airHissFloor &&
    metrics.airRatio >= 0.24 &&
    metrics.airActive >= 5;

  const hasWindOrBroadSpread =
    (metrics.windActive >= 3 && metrics.windRatio >= 0.28) ||
    (metrics.airActive >= 5 && metrics.airRatio >= 0.22) ||
    (metrics.broadActive >= 4 && metrics.broadbandRatio >= 0.24);

  const isTurbulentWaveform =
    metrics.timeRms >= Math.max(0.02, ambientTimeRms * 2.1) &&
    hasWindOrBroadSpread &&
    (metrics.avgWind >= ambientWindBaseline + 7 ||
      metrics.avgAir >= ambientAirBaseline + 7 ||
      metrics.broadbandRatio >= 0.24);

  const isDirectPhoneMicPuff =
    metrics.timePeak >= 0.13 &&
    hasWindOrBroadSpread &&
    (metrics.avgWind >= Math.max(20, ambientWindBaseline + 7) ||
      metrics.avgAir >= Math.max(19, ambientAirBaseline + 7));

  const isBlow =
    staticDetected ||
    isAdaptiveAirflow ||
    isAdaptiveWind ||
    isAirHissBlow ||
    isTurbulentWaveform ||
    isDirectPhoneMicPuff;

  const isStrong =
    (metrics.avgBroad >= Math.max(66, ambientBroadBaseline + 28) &&
      metrics.broadbandRatio >= 0.32) ||
    (metrics.avgWind >= Math.max(62, ambientWindBaseline + 28) && metrics.windRatio >= 0.36) ||
    (metrics.avgAir >= Math.max(58, ambientAirBaseline + 26) && metrics.airRatio >= 0.34) ||
    (metrics.timeRms >= 0.09 && hasWindOrBroadSpread && metrics.avgWind >= ambientWindBaseline + 14);

  return {
    isBlow,
    avgBroad: metrics.avgBroad,
    avgWind: metrics.avgWind,
    avgAir: metrics.avgAir,
    timeRms: metrics.timeRms,
    isStrong,
  };
}

export interface MelodyNote {
  midi: number; // 0 = rest
  beats: number;
}

export const HAPPY_BIRTHDAY_BEAT_MS = 390;

// Traditional "Happy Birthday to You" in bright F major (played with joyful octave-doubled chimes & chords)
export const HAPPY_BIRTHDAY_MELODY: MelodyNote[] = [
  // "Happy birthday to you"
  { midi: 60, beats: 0.75 }, // 0: C4
  { midi: 60, beats: 0.25 }, // 1: C4
  { midi: 62, beats: 1.0 },  // 2: D4 (F chord)
  { midi: 60, beats: 1.0 },  // 3: C4
  { midi: 65, beats: 1.0 },  // 4: F4
  { midi: 64, beats: 2.0 },  // 5: E4 (C7 chord)
  // "Happy birthday to you"
  { midi: 60, beats: 0.75 }, // 6: C4
  { midi: 60, beats: 0.25 }, // 7: C4
  { midi: 62, beats: 1.0 },  // 8: D4 (C7 chord)
  { midi: 60, beats: 1.0 },  // 9: C4
  { midi: 67, beats: 1.0 },  // 10: G4
  { midi: 65, beats: 2.0 },  // 11: F4 (F chord)
  // "Happy birthday dear friend..."
  { midi: 60, beats: 0.75 }, // 12: C4
  { midi: 60, beats: 0.25 }, // 13: C4
  { midi: 72, beats: 1.0 },  // 14: C5 (F major lift!)
  { midi: 69, beats: 1.0 },  // 15: A4
  { midi: 65, beats: 1.0 },  // 16: F4
  { midi: 64, beats: 1.0 },  // 17: E4
  { midi: 62, beats: 1.5 },  // 18: D4 (Bb chord)
  // "Happy birthday to you"
  { midi: 70, beats: 0.75 }, // 19: Bb4
  { midi: 70, beats: 0.25 }, // 20: Bb4
  { midi: 69, beats: 1.0 },  // 21: A4 (F chord)
  { midi: 65, beats: 1.0 },  // 22: F4
  { midi: 67, beats: 1.0 },  // 23: G4 (C7 chord)
  { midi: 65, beats: 2.5 },  // 24: F4 (Grand F major finale!)
  { midi: 0, beats: 0.85 },  // 25: short breath before loop
];

export interface HappyBirthdayArrangement {
  leadFreqHz: number;
  octaveFreqHz: number;
  bassFreqHz: number | null;
  chordFreqsHz: number[];
  hasPercussionAccent: boolean;
  isPhrasePeak: boolean;
}

const CHORD_F_MAJOR = [53, 57, 60, 65];
const CHORD_C7 = [48, 55, 60, 64, 67];
const CHORD_BB_MAJOR = [46, 53, 58, 62];
const CHORD_GRAND_FINALE = [41, 53, 57, 60, 65, 69];

export function getHappyBirthdayBeatArrangement(noteIndex: number): HappyBirthdayArrangement {
  const idx = ((noteIndex % HAPPY_BIRTHDAY_MELODY.length) + HAPPY_BIRTHDAY_MELODY.length) % HAPPY_BIRTHDAY_MELODY.length;
  const note = HAPPY_BIRTHDAY_MELODY[idx];
  if (note.midi <= 0) {
    return {
      leadFreqHz: 0,
      octaveFreqHz: 0,
      bassFreqHz: null,
      chordFreqsHz: [],
      hasPercussionAccent: false,
      isPhrasePeak: false,
    };
  }

  // Lift melody into bright joyful register (C5..C6 octave sparkle + warm C4/F4 body)
  const leadFreqHz = midiToFrequency(note.midi + 12);
  const octaveFreqHz = midiToFrequency(note.midi + 24);

  let chordMidis: number[] = [];
  let bassMidi: number | null = null;
  let isPhrasePeak = false;

  if (idx === 2 || idx === 11 || idx === 21) {
    chordMidis = CHORD_F_MAJOR;
    bassMidi = 41; // F2
  } else if (idx === 5 || idx === 8 || idx === 23) {
    chordMidis = CHORD_C7;
    bassMidi = 36; // C2
  } else if (idx === 14) {
    chordMidis = CHORD_F_MAJOR;
    bassMidi = 41; // F2
    isPhrasePeak = true;
  } else if (idx === 18) {
    chordMidis = CHORD_BB_MAJOR;
    bassMidi = 46; // Bb2
  } else if (idx === 24) {
    chordMidis = CHORD_GRAND_FINALE;
    bassMidi = 41; // F2
    isPhrasePeak = true;
  } else if (idx === 4 || idx === 10 || idx === 16 || idx === 22) {
    // Upbeat joyful chord vamp on secondary beats
    chordMidis = idx === 10 ? CHORD_C7 : CHORD_F_MAJOR;
    bassMidi = idx === 10 ? 48 : 53;
  }

  return {
    leadFreqHz,
    octaveFreqHz,
    bassFreqHz: bassMidi !== null ? midiToFrequency(bassMidi) : null,
    chordFreqsHz: chordMidis.map(midiToFrequency),
    hasPercussionAccent: chordMidis.length > 0 || note.beats >= 1.0,
    isPhrasePeak,
  };
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export type CountdownCueKey = 3 | 2 | 1 | 'HAPPY_BIRTHDAY';

export interface CountdownAudioCueSpec {
  spokenText: string;
  chimeFreqsHz: number[];
  pulseFreqHz: number;
  speechPitch: number;
  speechRate: number;
}

export const COUNTDOWN_AUDIO_CUES: Record<CountdownCueKey, CountdownAudioCueSpec> = {
  3: {
    spokenText: 'Three',
    chimeFreqsHz: [523.25, 783.99], // C5 + G5 sparkle
    pulseFreqHz: 110,
    speechPitch: 1.04,
    speechRate: 1.05,
  },
  2: {
    spokenText: 'Two',
    chimeFreqsHz: [587.33, 880.0], // D5 + A5 sparkle
    pulseFreqHz: 123.47,
    speechPitch: 1.08,
    speechRate: 1.05,
  },
  1: {
    spokenText: 'One',
    chimeFreqsHz: [659.25, 987.77], // E5 + B5 sparkle
    pulseFreqHz: 138.59,
    speechPitch: 1.14,
    speechRate: 1.05,
  },
  HAPPY_BIRTHDAY: {
    spokenText: 'Happy Birthday!',
    chimeFreqsHz: [523.25, 659.25, 783.99, 1046.5], // C5 major celebratory arpeggio
    pulseFreqHz: 130.81,
    speechPitch: 1.12,
    speechRate: 0.96,
  },
};

