import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyHandGesture,
  COUNTDOWN_AUDIO_CUES,
  detectAdaptiveMicrophoneBlow,
  detectMicrophoneBlow,
  getHappyBirthdayBeatArrangement,
  HAPPY_BIRTHDAY_BEAT_MS,
  HAPPY_BIRTHDAY_MELODY,
  LandmarkPoint,
  midiToFrequency,
} from './gestureAndAudioLogic';

function makeBaseLandmarks(): LandmarkPoint[] {
  // 21 landmarks centered around wrist at (0.5, 0.8)
  const pts: LandmarkPoint[] = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.6 }));
  pts[0] = { x: 0.5, y: 0.82 };  // Wrist
  pts[9] = { x: 0.5, y: 0.62 };  // Middle MCP (palmSize = 0.20)
  pts[17] = { x: 0.6, y: 0.65 }; // Pinky MCP
  // PIP joints
  pts[6] = { x: 0.44, y: 0.52 };
  pts[10] = { x: 0.5, y: 0.52 };
  pts[14] = { x: 0.56, y: 0.52 };
  pts[18] = { x: 0.62, y: 0.54 };
  return pts;
}

test('classifyHandGesture detects OPEN_PALM, CLOSED_FIST, PINCH, and POINT_FINGER', () => {
  // 1. Open palm: all fingers + thumb extended far above PIPs
  const open = makeBaseLandmarks();
  open[4] = { x: 0.25, y: 0.6 };
  open[8] = { x: 0.42, y: 0.25 };
  open[12] = { x: 0.5, y: 0.22 };
  open[16] = { x: 0.58, y: 0.25 };
  open[20] = { x: 0.66, y: 0.30 };
  assert.equal(classifyHandGesture(open).intent, 'OPEN_PALM');

  // 2. Closed fist: all fingertips curled near wrist
  const fist = makeBaseLandmarks();
  fist[4] = { x: 0.54, y: 0.68 };
  fist[8] = { x: 0.45, y: 0.68 };
  fist[12] = { x: 0.50, y: 0.68 };
  fist[16] = { x: 0.55, y: 0.68 };
  fist[20] = { x: 0.60, y: 0.68 };
  assert.equal(classifyHandGesture(fist).intent, 'CLOSED_FIST');

  // 3. Pinch: thumb & index tips pinched together above palm
  const pinch = makeBaseLandmarks();
  pinch[4] = { x: 0.45, y: 0.36 };
  pinch[8] = { x: 0.46, y: 0.35 };
  pinch[12] = { x: 0.50, y: 0.24 };
  pinch[16] = { x: 0.58, y: 0.26 };
  pinch[20] = { x: 0.64, y: 0.32 };
  assert.equal(classifyHandGesture(pinch).intent, 'PINCH');

  // 4. Point finger: only index finger extended
  const point = makeBaseLandmarks();
  point[4] = { x: 0.54, y: 0.66 };
  point[8] = { x: 0.44, y: 0.22 }; // Index extended!
  point[12] = { x: 0.50, y: 0.66 };
  point[16] = { x: 0.56, y: 0.66 };
  point[20] = { x: 0.62, y: 0.66 };
  assert.equal(classifyHandGesture(point).intent, 'POINT_FINGER');
});

test('detectMicrophoneBlow triggers on airflow while rejecting quiet room hum and tonal notes', () => {
  const quiet = new Uint8Array(256).fill(12);
  assert.equal(detectMicrophoneBlow(quiet, 48000), false);

  // Light room hum or soft noise (~48 avg) should NOT extinguish the candles
  const roomHum = new Uint8Array(256).fill(34);
  for (let i = 1; i <= 10; i++) roomHum[i] = 60;
  assert.equal(detectMicrophoneBlow(roomHum, 48000), false);

  // Narrow-band musical peak or 3-note chord should not trigger a blow
  const tonal = new Uint8Array(256).fill(15);
  tonal[3] = 250;
  tonal[4] = 250;
  assert.equal(detectMicrophoneBlow(tonal, 48000), false);

  const chord = new Uint8Array(256).fill(15);
  chord[3] = 220;
  chord[6] = 220;
  chord[10] = 220;
  assert.equal(detectMicrophoneBlow(chord, 48000), false);

  // Breath blow crossing threshold (~68 avg) -> extinguishes!
  const breathBlow = new Uint8Array(256).fill(40);
  for (let i = 1; i <= 14; i++) {
    breathBlow[i] = 78;
  }
  assert.equal(detectMicrophoneBlow(breathBlow, 48000), true);

  // Low-frequency wind puff against microphone capsule -> extinguishes!
  const windBuffet = new Uint8Array(256).fill(32);
  for (let i = 1; i <= 6; i++) windBuffet[i] = 76;
  assert.equal(detectMicrophoneBlow(windBuffet, 48000), true);
});

test('detectAdaptiveMicrophoneBlow catches moderate iPhone speaker blows while rejecting quiet noise and tonal notes', () => {
  // Very faint ambient fluctuation (~24 avg) stays below trigger floor
  const quietAmbient = new Uint8Array(256).fill(14);
  for (let i = 1; i <= 18; i++) quietAmbient[i] = 25;
  assert.equal(detectAdaptiveMicrophoneBlow(quietAmbient, null, 48000, 14).isBlow, false);

  // Moderate broadband blow (~40 avg against 14 baseline) -> extinguishes!
  const moderateBroadBlow = new Uint8Array(256).fill(24);
  for (let i = 1; i <= 18; i++) moderateBroadBlow[i] = 44;
  assert.equal(detectAdaptiveMicrophoneBlow(moderateBroadBlow, null, 48000, 14).isBlow, true);

  // iPhone bottom speaker/mic low-band wind blow (<500Hz energy) -> extinguishes!
  const iphoneSpeakerWind = new Uint8Array(512).fill(14);
  for (let i = 0; i <= 5; i++) iphoneSpeakerWind[i] = 48;
  assert.equal(detectAdaptiveMicrophoneBlow(iphoneSpeakerWind, null, 48000, 14, 16).isBlow, true);

  // iPhone rushing air hiss across 700-3600Hz (when hardware high-pass attenuates <200Hz) -> extinguishes!
  const iphoneAirHiss = new Uint8Array(512).fill(12);
  for (let i = 18; i <= 52; i++) iphoneAirHiss[i] = 34;
  assert.equal(detectAdaptiveMicrophoneBlow(iphoneAirHiss, null, 48000, 14, 16).isBlow, true);

  // Tonal whistle/singing still rejected even with waveform amplitude
  const tonalWave = new Uint8Array(512).fill(180);
  const tonalBins = new Uint8Array(256).fill(12);
  tonalBins[4] = 240;
  tonalBins[5] = 220;
  assert.equal(detectAdaptiveMicrophoneBlow(tonalBins, tonalWave, 48000, 14).isBlow, false);
});

test('HAPPY_BIRTHDAY_MELODY has all 25 notes plus rest and converts A4 to 440Hz', () => {
  assert.equal(HAPPY_BIRTHDAY_MELODY.length, 26);
  assert.ok(Math.abs(midiToFrequency(69) - 440) < 0.001);
});

test('COUNTDOWN_AUDIO_CUES defines rising audio chimes and spoken text for 3, 2, 1, and HAPPY_BIRTHDAY', () => {
  assert.equal(COUNTDOWN_AUDIO_CUES[3].spokenText, 'Three');
  assert.equal(COUNTDOWN_AUDIO_CUES[2].spokenText, 'Two');
  assert.equal(COUNTDOWN_AUDIO_CUES[1].spokenText, 'One');
  assert.equal(COUNTDOWN_AUDIO_CUES.HAPPY_BIRTHDAY.spokenText, 'Happy Birthday!');
  assert.ok(COUNTDOWN_AUDIO_CUES[2].chimeFreqsHz[0] > COUNTDOWN_AUDIO_CUES[3].chimeFreqsHz[0]);
  assert.ok(COUNTDOWN_AUDIO_CUES[1].chimeFreqsHz[0] > COUNTDOWN_AUDIO_CUES[2].chimeFreqsHz[0]);
  assert.equal(COUNTDOWN_AUDIO_CUES.HAPPY_BIRTHDAY.chimeFreqsHz.length, 4);
});

test('getHappyBirthdayBeatArrangement provides upbeat octave-sparkled melody and rich major chord harmony', () => {
  assert.ok(HAPPY_BIRTHDAY_BEAT_MS <= 400, 'Celebratory tempo should feel lively and joyful');
  const beatOne = getHappyBirthdayBeatArrangement(2); // "birthday" -> F major chord
  assert.ok(beatOne.leadFreqHz > midiToFrequency(62));
  assert.ok(Math.abs(beatOne.octaveFreqHz - beatOne.leadFreqHz * 2) < 0.01);
  assert.ok(beatOne.chordFreqsHz.length >= 4);
  assert.ok(beatOne.bassFreqHz !== null && beatOne.bassFreqHz < 120);

  const finale = getHappyBirthdayBeatArrangement(24); // Grand ending F major chord
  assert.equal(finale.isPhrasePeak, true);
  assert.ok(finale.chordFreqsHz.length >= 6);

  const restBeat = getHappyBirthdayBeatArrangement(25);
  assert.equal(restBeat.leadFreqHz, 0);
  assert.equal(restBeat.chordFreqsHz.length, 0);
});

