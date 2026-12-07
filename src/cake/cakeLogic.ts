export type CakeState = 'FORMED' | 'CHAOS';

export type OrnamentWeight = 'heavy' | 'light' | 'ultralight';

export const WEIGHT_LERP_SPEED: Record<OrnamentWeight, number> = {
  heavy: 2.8,      // Gift boxes: weighty, deliberate inertia
  light: 5.2,      // Macarons, pearls & celebration orbs: fluid morph
  ultralight: 8.8, // Fairy lights & sparkles: instant shimmer
};

export interface CakeTierSpec {
  id: string;
  radius: number;
  height: number;
  baseY: number;
  topY: number;
}

// 4-tier Grand Luxury Birthday Cake proportions (centered horizontally, sitting on pedestal top at y = -2.6)
export const CAKE_PEDESTAL_TOP_Y = -2.6;

export const CAKE_TIERS: CakeTierSpec[] = [
  { id: 'tier-1', radius: 4.1, height: 2.1, baseY: -2.6, topY: -0.5 },
  { id: 'tier-2', radius: 3.05, height: 1.85, baseY: -0.5, topY: 1.35 },
  { id: 'tier-3', radius: 2.1, height: 1.65, baseY: 1.35, topY: 3.0 },
  { id: 'tier-4', radius: 1.25, height: 1.35, baseY: 3.0, topY: 4.35 },
];

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface DualOrnamentData {
  chaosPos: Vec3Tuple;
  targetPos: Vec3Tuple;
  chaosRot: Vec3Tuple;
  targetRot: Vec3Tuple;
  scale: number;
  colorHex: string;
  weight: OrnamentWeight;
  phase: number;
}

export interface PolaroidMemorySpec {
  id: number;
  title: string;
  subtitle: string;
  dateLabel: string;
  theme: 'champagne' | 'candles' | 'fireworks' | 'gifts' | 'balloons' | 'cake';
  chaosPos: Vec3Tuple;
  targetPos: Vec3Tuple;
  chaosRot: Vec3Tuple;
  targetRot: Vec3Tuple;
}

export interface HandGestureMetrics {
  openness: number; // 0 (closed fist) to 1 (fully open palm)
  handX: number;    // normalized 0..1 (left to right in camera frame)
  handY: number;    // normalized 0..1 (top to bottom in camera frame)
}

export interface CameraOffsetAngles {
  azimuthOffset: number; // radians
  polarOffset: number;   // radians
}

/**
 * Deterministic PRNG (Mulberry32) so particle & ornament distributions are repeatable and testable.
 */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a random 3D coordinate inside a spherical shell for the CHAOS state.
 */
export function generateChaosSpherePosition(
  rng: () => number,
  minRadius = 6.5,
  maxRadius = 15.5,
  centerY = 1.2
): Vec3Tuple {
  const u = rng();
  const v = rng();
  const theta = u * 2.0 * Math.PI;
  const phi = Math.acos(2.0 * v - 1.0);
  const r = minRadius + Math.cbrt(rng()) * (maxRadius - minRadius);

  return {
    x: r * Math.sin(phi) * Math.cos(theta),
    y: centerY + r * Math.cos(phi) * 0.82,
    z: r * Math.sin(phi) * Math.sin(theta),
  };
}

/**
 * Generates a target coordinate on the multi-tier Birthday Cake surface (sides, top frosting rim, or scalloped piping).
 */
export function generateCakeSurfacePosition(rng: () => number): {
  pos: Vec3Tuple;
  tierIndex: number;
  isFrostingRim: boolean;
} {
  // Weight particle allocation by tier circumference * height so density looks uniform
  const tierWeights = [0.42, 0.28, 0.19, 0.11];
  const pick = rng();
  let tierIndex = 0;
  let accum = 0;
  for (let i = 0; i < tierWeights.length; i++) {
    accum += tierWeights[i];
    if (pick <= accum) {
      tierIndex = i;
      break;
    }
  }

  const tier = CAKE_TIERS[tierIndex];
  const angle = rng() * Math.PI * 2;
  const surfaceRoll = rng();

  if (surfaceRoll < 0.64) {
    // Cylindrical side wall with slight organic velvet frosting thickness
    const radialJitter = tier.radius + (rng() - 0.5) * 0.18;
    const y = tier.baseY + rng() * tier.height;
    return {
      pos: {
        x: Math.cos(angle) * radialJitter,
        y,
        z: Math.sin(angle) * radialJitter,
      },
      tierIndex,
      isFrostingRim: false,
    };
  } else if (surfaceRoll < 0.88) {
    // Top flat deck of the tier (emerald sponge & gold sugar glaze)
    const innerMin = tierIndex < CAKE_TIERS.length - 1 ? CAKE_TIERS[tierIndex + 1].radius * 0.92 : 0;
    const r = Math.sqrt(innerMin * innerMin + rng() * (tier.radius * tier.radius - innerMin * innerMin));
    return {
      pos: {
        x: Math.cos(angle) * r,
        y: tier.topY + (rng() - 0.5) * 0.08,
        z: Math.sin(angle) * r,
      },
      tierIndex,
      isFrostingRim: false,
    };
  } else {
    // Scalloped golden buttercream piping along bottom & top rims
    const isTop = rng() > 0.45;
    const scallopWave = Math.sin(angle * 16) * 0.09;
    const rimRadius = tier.radius + 0.06 + (rng() - 0.5) * 0.12;
    const rimY = (isTop ? tier.topY : tier.baseY + 0.06) + scallopWave;
    return {
      pos: {
        x: Math.cos(angle) * rimRadius,
        y: rimY,
        z: Math.sin(angle) * rimRadius,
      },
      tierIndex,
      isFrostingRim: true,
    };
  }
}

const LUXURY_GIFT_PALETTE = [
  '#064e3b', // Deep Emerald
  '#0b6b4e', // Imperial Jade
  '#d4af37', // Champagne Gold
  '#8b1e24', // Royal Velvet Crimson
  '#f2e8cf', // Ivory Pearl
];

const LUXURY_ORB_PALETTE = [
  '#f7e28b', // High-gloss Gold
  '#d4af37', // Sovereign Gold
  '#065f46', // Emerald Enamel
  '#fdf6e3', // Sugar Pearl
  '#c98a6b', // Rose Champagne
  '#9f1239', // Ruby Glaze
];

const FAIRY_LIGHT_PALETTE = [
  '#ffe58f', // Warm Champagne
  '#ffd166', // Candle Gold
  '#fff4cc', // Starlight Ivory
  '#f5b700', // Amber Glow
];

/**
 * Generates instanced ornament dual-position datasets with physics weights:
 * - Heavy: Gift boxes around the pedestal dais & lower ledge
 * - Light: Glossy macarons, pearls & celebration orbs along tier rims
 * - Ultralight: Emissive fairy lights spiraling up the cake
 */
export function generateOrnamentDatasets(seed = 20261115): {
  gifts: DualOrnamentData[];
  orbs: DualOrnamentData[];
  lights: DualOrnamentData[];
} {
  const rng = createSeededRng(seed);

  // 1. Heavy Gift Boxes (96 instances)
  const gifts: DualOrnamentData[] = [];
  const giftCount = 96;
  for (let i = 0; i < giftCount; i++) {
    const ring = i < 64 ? 0 : 1;
    const angle = (i / (ring === 0 ? 64 : 32)) * Math.PI * 2 + (rng() - 0.5) * 0.18;
    const baseRadius = ring === 0 ? 4.85 + rng() * 1.45 : 3.35 + rng() * 0.45;
    const scale = ring === 0 ? 0.44 + rng() * 0.34 : 0.28 + rng() * 0.16;
    const targetY = ring === 0 ? CAKE_PEDESTAL_TOP_Y - 0.35 + scale * 0.5 : CAKE_TIERS[0].topY + scale * 0.48;

    gifts.push({
      chaosPos: generateChaosSpherePosition(rng, 7.5, 16.0, 1.0),
      targetPos: {
        x: Math.cos(angle) * baseRadius,
        y: targetY,
        z: Math.sin(angle) * baseRadius,
      },
      chaosRot: {
        x: rng() * Math.PI * 2,
        y: rng() * Math.PI * 2,
        z: rng() * Math.PI * 2,
      },
      targetRot: {
        x: 0,
        y: angle + (rng() - 0.5) * 0.6,
        z: 0,
      },
      scale,
      colorHex: LUXURY_GIFT_PALETTE[i % LUXURY_GIFT_PALETTE.length],
      weight: 'heavy',
      phase: rng() * Math.PI * 2,
    });
  }

  // 2. Light Macarons, Pearls & Glossy Celebration Orbs (380 instances)
  const orbs: DualOrnamentData[] = [];
  const orbCount = 380;
  for (let i = 0; i < orbCount; i++) {
    const tierIndex = i % CAKE_TIERS.length;
    const tier = CAKE_TIERS[tierIndex];
    const isRimGarland = i % 3 !== 0;
    let targetPos: Vec3Tuple;

    if (isRimGarland) {
      // Neatly piped pearl & macaron bead ring around each tier's base/top edge
      const angle = (i / orbCount) * Math.PI * 2 * 6 + rng() * 0.12;
      const onTopEdge = i % 2 === 0;
      const r = tier.radius + 0.14;
      const swagDip = onTopEdge ? -Math.abs(Math.sin(angle * 6)) * 0.18 : 0;
      targetPos = {
        x: Math.cos(angle) * r,
        y: (onTopEdge ? tier.topY - 0.08 : tier.baseY + 0.14) + swagDip,
        z: Math.sin(angle) * r,
      };
    } else {
      // Spiral celebration orbs hovering close to cake walls
      const t = i / orbCount;
      const angle = t * Math.PI * 10;
      const y = CAKE_PEDESTAL_TOP_Y + 0.3 + t * 6.8;
      // Match approximate cake radius at height y
      const matchingTier =
        CAKE_TIERS.find((tr) => y >= tr.baseY && y <= tr.topY) ?? CAKE_TIERS[CAKE_TIERS.length - 1];
      const r = matchingTier.radius + 0.25 + rng() * 0.22;
      targetPos = {
        x: Math.cos(angle) * r,
        y,
        z: Math.sin(angle) * r,
      };
    }

    orbs.push({
      chaosPos: generateChaosSpherePosition(rng, 6.0, 15.0, 1.4),
      targetPos,
      chaosRot: { x: rng() * Math.PI, y: rng() * Math.PI, z: 0 },
      targetRot: { x: 0, y: 0, z: 0 },
      scale: 0.11 + rng() * 0.11,
      colorHex: LUXURY_ORB_PALETTE[i % LUXURY_ORB_PALETTE.length],
      weight: 'light',
      phase: rng() * Math.PI * 2,
    });
  }

  // 3. Ultra-Light Fairy Lights & Sugar Sparks (340 instances)
  const lights: DualOrnamentData[] = [];
  const lightCount = 340;
  for (let i = 0; i < lightCount; i++) {
    const t = i / lightCount;
    const spiralAngle = t * Math.PI * 18 + (rng() - 0.5) * 0.35;
    const y = CAKE_PEDESTAL_TOP_Y + 0.15 + t * 7.25;
    const matchingTier =
      CAKE_TIERS.find((tr) => y >= tr.baseY && y <= tr.topY) ?? CAKE_TIERS[CAKE_TIERS.length - 1];
    const r = matchingTier.radius + 0.32 + (rng() - 0.5) * 0.28;

    lights.push({
      chaosPos: generateChaosSpherePosition(rng, 5.5, 16.5, 1.6),
      targetPos: {
        x: Math.cos(spiralAngle) * r,
        y,
        z: Math.sin(spiralAngle) * r,
      },
      chaosRot: { x: 0, y: 0, z: 0 },
      targetRot: { x: 0, y: 0, z: 0 },
      scale: 0.055 + rng() * 0.055,
      colorHex: FAIRY_LIGHT_PALETTE[i % FAIRY_LIGHT_PALETTE.length],
      weight: 'ultralight',
      phase: rng() * Math.PI * 2,
    });
  }

  return { gifts, orbs, lights };
}

const POLAROID_COUNT = 8;

const UNIFIED_POLAROID_STORY = {
  title: 'Happy Birthday',
  subtitle: 'Make a wish',
  dateLabel: '',
  theme: 'cake' as PolaroidMemorySpec['theme'],
};

/**
 * Generates dual-position coordinates for 8 Polaroid cards orbiting the cake in a golden helix,
 * all printing the exact same birthday celebration image.
 */
export function generatePolaroidMemories(seed = 987654): PolaroidMemorySpec[] {
  const rng = createSeededRng(seed);
  return Array.from({ length: POLAROID_COUNT }, (_, i) => {
    const t = i / POLAROID_COUNT;
    const angle = t * Math.PI * 3.4 + 0.45;
    const y = -1.15 + t * 5.05;
    const matchingTier =
      CAKE_TIERS.find((tr) => y >= tr.baseY && y <= tr.topY) ?? CAKE_TIERS[CAKE_TIERS.length - 1];
    const orbitRadius = matchingTier.radius + 1.15;

    const targetPos: Vec3Tuple = {
      x: Math.cos(angle) * orbitRadius,
      y,
      z: Math.sin(angle) * orbitRadius,
    };

    // Face outward radially from the cake center with a slight jaunty tilt
    const outwardYaw = Math.atan2(targetPos.x, targetPos.z);
    const tiltZ = (i % 2 === 0 ? 1 : -1) * (0.05 + rng() * 0.06);

    return {
      id: i,
      title: UNIFIED_POLAROID_STORY.title,
      subtitle: UNIFIED_POLAROID_STORY.subtitle,
      dateLabel: UNIFIED_POLAROID_STORY.dateLabel,
      theme: UNIFIED_POLAROID_STORY.theme,
      chaosPos: generateChaosSpherePosition(rng, 7.0, 14.5, 1.5),
      targetPos,
      chaosRot: {
        x: (rng() - 0.5) * 0.8,
        y: rng() * Math.PI * 2,
        z: (rng() - 0.5) * 0.8,
      },
      targetRot: {
        x: -0.06,
        y: outwardYaw,
        z: tiltZ,
      },
    };
  });
}

/**
 * Hysteresis state machine for webcam hand gesture control:
 * - Open hand (openness >= 0.62) unleashes CHAOS
 * - Closed hand (openness <= 0.36) forms back into the Birthday Cake (FORMED)
 */
export function evaluateHandGestureState(openness: number, currentState: CakeState): CakeState {
  if (openness >= 0.62) {
    return 'CHAOS';
  }
  if (openness <= 0.36) {
    return 'FORMED';
  }
  return currentState;
}

/**
 * Maps normalized webcam hand center coordinates (0..1) into smooth camera orbit offsets.
 * Camera starts at [0, 4, 20]; moving the hand horizontally pans azimuth up to +/- 1.15 rad,
 * and vertically tilts polar offset up to +/- 0.48 rad.
 */
export function mapHandToCameraOffsets(handX: number, handY: number): CameraOffsetAngles {
  const clampedX = Math.max(0, Math.min(1, handX));
  const clampedY = Math.max(0, Math.min(1, handY));

  // Mirror X so moving hand right rotates view smoothly right
  const normX = (0.5 - clampedX) * 2; // -1 to 1
  const normY = (clampedY - 0.5) * 2; // -1 to 1

  return {
    azimuthOffset: normX * 1.15,
    polarOffset: normY * 0.45,
  };
}

/**
 * Frame-rate independent exponential damping step for weighted dual-position interpolation.
 */
export function stepWeightedProgress(
  current: number,
  target: number,
  weight: OrnamentWeight,
  deltaSeconds: number
): number {
  const clampedDt = Math.min(Math.max(deltaSeconds, 0), 0.1);
  const lambda = WEIGHT_LERP_SPEED[weight];
  const alpha = 1 - Math.exp(-lambda * clampedDt);
  return current + (target - current) * alpha;
}
