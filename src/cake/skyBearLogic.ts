export const SKY_BEAR_PALETTE = {
  stickerBorder: '#ffffff',
  outline: '#421c0b',
  furMain: '#bd7143',
  furInnerEar: '#8c4a26',
  muzzle: '#e7b483',
  blush: '#f68978',
  pawPad: '#6b3318',
  honeyPot: '#d17d31',
  honeyGold: '#f6b032',
  honeyDarkInside: '#4a220d',
  eyeHighlight: '#ffffff',
  roseCrimson: '#df3656',
  roseBlush: '#f46b88',
  rosePetalHighlight: '#ffb0c2',
  roseLeaf: '#4c9c56',
} as const;

export const SKY_BEAR_ANCHOR = {
  x: 6.8,
  y: 6.3,
  z: -6.2,
} as const;

export const SKY_BEAR_SCALE = 5.4;

export interface SkyBearAnimationState {
  entranceScale: number;
  bobY: number;
  bodyTiltRad: number;
  waveAngleRad: number;
  isBlinking: boolean;
}

export interface SkyBearFramePlacement {
  scale: number;
  offsetX: number;
  offsetY: number;
  halfWidth: number;
  halfHeight: number;
}

/**
 * Computes camera-relative upper-right sky placement and scale so the waving bear
 * (including its extended waving arm) always stays cleanly inside the visible frame
 * across desktop, tablet, and narrow portrait viewports.
 */
export function computeSkyBearFramePlacement(
  fovDeg: number,
  aspect: number,
  distanceFromCamera: number
): SkyBearFramePlacement {
  const safeAspect = Math.max(0.35, aspect);
  const safeDist = Math.max(8, distanceFromCamera);
  const halfHeight = Math.tan((fovDeg * Math.PI) / 360) * safeDist;
  const halfWidth = halfHeight * safeAspect;

  // Size both sky bears conservatively so they frame the cake cleanly and never clip on narrow viewports
  const scale = Math.max(
    1.35,
    Math.min(3.55, halfWidth * 0.36, halfHeight * 0.34)
  );

  // Extended waving paw reaches ~0.62*scale right; ears reach ~0.46*scale top -> add extra breathing room
  const marginRight = scale * 0.72;
  const marginTop = scale * 0.60;
  const maxOffsetX = Math.max(0, halfWidth - marginRight);
  const maxOffsetY = Math.max(0, halfHeight - marginTop);
  const minCenterSeparationX = scale * 0.66;

  const preferredX =
    safeAspect >= 1.1
      ? Math.max(scale * 1.18, halfWidth * 0.50)
      : halfWidth * 0.56;
  const preferredY =
    safeAspect >= 1.1 ? halfHeight * 0.42 : halfHeight * 0.56;

  return {
    scale,
    offsetX: Math.min(maxOffsetX, Math.max(minCenterSeparationX, preferredX)),
    offsetY: Math.min(maxOffsetY, preferredY),
    halfWidth,
    halfHeight,
  };
}

/**
 * Pure animation math for the cute kawaii sky bear waving at the end of the birthday cake.
 */
export function computeSkyBearAnimation(
  elapsedSinceVisibleSec: number,
  visible: boolean
): SkyBearAnimationState {
  if (!visible || elapsedSinceVisibleSec < 0) {
    return {
      entranceScale: 0,
      bobY: 0,
      bodyTiltRad: 0,
      waveAngleRad: 0,
      isBlinking: false,
    };
  }

  // Smooth elastic pop-in over the first 0.85s after candles are blown out
  const popT = Math.min(1, elapsedSinceVisibleSec / 0.85);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const entranceScale =
    popT >= 1 ? 1 : 1 + c3 * Math.pow(popT - 1, 3) + c1 * Math.pow(popT - 1, 2);

  // Gentle floating bob + cheerful tilt + smooth outward paw wave
  const bobY = Math.sin(elapsedSinceVisibleSec * 1.65) * 0.22;
  const bodyTiltRad = Math.sin(elapsedSinceVisibleSec * 1.25) * 0.045;
  const waveAngleRad = Math.sin(elapsedSinceVisibleSec * 4.8) * 0.28 - 0.10;

  // Periodic quick kawaii blink (~140ms every 3.8s)
  const blinkCycle = elapsedSinceVisibleSec % 3.8;
  const isBlinking = blinkCycle > 3.55 && blinkCycle < 3.70;

  return {
    entranceScale: Math.max(0, entranceScale),
    bobY,
    bodyTiltRad,
    waveAngleRad,
    isBlinking,
  };
}

function drawRoundedBearHeadPath(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(512, 160);
  ctx.bezierCurveTo(680, 160, 766, 250, 768, 362);
  ctx.bezierCurveTo(770, 472, 690, 542, 512, 542);
  ctx.bezierCurveTo(334, 542, 254, 472, 256, 362);
  ctx.bezierCurveTo(258, 250, 344, 160, 512, 160);
  ctx.closePath();
}

function drawKawaiiRoseLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  isSticker: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.52, -len * 0.42, len, 0);
  ctx.quadraticCurveTo(len * 0.52, len * 0.42, 0, 0);
  ctx.closePath();
  ctx.fillStyle = isSticker ? SKY_BEAR_PALETTE.stickerBorder : SKY_BEAR_PALETTE.roseLeaf;
  ctx.fill();
  ctx.lineWidth = isSticker ? 58 : 16;
  ctx.strokeStyle = isSticker ? SKY_BEAR_PALETTE.stickerBorder : SKY_BEAR_PALETTE.outline;
  ctx.stroke();
  if (!isSticker) {
    ctx.beginPath();
    ctx.moveTo(len * 0.18, 0);
    ctx.lineTo(len * 0.72, 0);
    ctx.lineWidth = 7;
    ctx.strokeStyle = SKY_BEAR_PALETTE.outline;
    ctx.stroke();
  }
  ctx.restore();
}

function drawKawaiiRoseBloom(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rot: number,
  petalColor: string,
  isSticker: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Five-lobed kawaii rose silhouette
  ctx.beginPath();
  const lobes = 5;
  for (let i = 0; i < lobes; i++) {
    const a0 = (i / lobes) * Math.PI * 2;
    const aMid = ((i + 0.5) / lobes) * Math.PI * 2;
    const a1 = ((i + 1) / lobes) * Math.PI * 2;
    const sx = Math.cos(a0) * radius * 0.88;
    const sy = Math.sin(a0) * radius * 0.88;
    const cx = Math.cos(aMid) * radius * 1.18;
    const cy = Math.sin(aMid) * radius * 1.18;
    const ex = Math.cos(a1) * radius * 0.88;
    const ey = Math.sin(a1) * radius * 0.88;
    if (i === 0) ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(cx, cy, ex, ey);
  }
  ctx.closePath();
  ctx.fillStyle = isSticker ? SKY_BEAR_PALETTE.stickerBorder : petalColor;
  ctx.fill();
  ctx.lineWidth = isSticker ? 58 : 16;
  ctx.strokeStyle = isSticker ? SKY_BEAR_PALETTE.stickerBorder : SKY_BEAR_PALETTE.outline;
  ctx.stroke();

  if (!isSticker) {
    // Soft highlight crescent on upper petals
    ctx.beginPath();
    ctx.arc(-radius * 0.16, -radius * 0.18, radius * 0.54, Math.PI * 1.05, Math.PI * 1.78);
    ctx.lineWidth = Math.max(5, radius * 0.16);
    ctx.strokeStyle = SKY_BEAR_PALETTE.rosePetalHighlight;
    ctx.stroke();

    // Inner spiral rose swirl
    ctx.beginPath();
    for (let t = 0; t <= 18; t++) {
      const th = (t / 18) * Math.PI * 2.85;
      const r = (t / 18) * radius * 0.58;
      const px = Math.cos(th) * r;
      const py = Math.sin(th) * r;
      if (t === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineWidth = Math.max(6, radius * 0.16);
    ctx.strokeStyle = SKY_BEAR_PALETTE.outline;
    ctx.stroke();
  }

  ctx.restore();
}

function drawKawaiiRoseBouquet(ctx: CanvasRenderingContext2D, isSticker: boolean) {
  // Fresh green leaves fanning behind the 3 roses
  drawKawaiiRoseLeaf(ctx, 272, 578, 86, -2.55, isSticker);
  drawKawaiiRoseLeaf(ctx, 286, 542, 82, -1.85, isSticker);
  drawKawaiiRoseLeaf(ctx, 314, 548, 78, -1.05, isSticker);

  // Cluster of 3 crimson & blush-pink roses held gently beside the honey pot
  drawKawaiiRoseBloom(ctx, 240, 582, 42, -0.35, SKY_BEAR_PALETTE.roseCrimson, isSticker);
  drawKawaiiRoseBloom(ctx, 290, 534, 44, 0.25, SKY_BEAR_PALETTE.roseBlush, isSticker);
  drawKawaiiRoseBloom(ctx, 312, 594, 40, -0.15, SKY_BEAR_PALETTE.roseCrimson, isSticker);
}

function drawBearBodySilhouetteGeometry(
  ctx: CanvasRenderingContext2D,
  mode: 'sticker' | 'art'
) {
  const isSticker = mode === 'sticker';
  const strokeCol = isSticker ? SKY_BEAR_PALETTE.stickerBorder : SKY_BEAR_PALETTE.outline;
  const lineW = isSticker ? 64 : 22;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 1. Ears (behind head)
  const ears: Array<[number, number]> = [
    [314, 214],
    [710, 214],
  ];
  for (const [ex, ey] of ears) {
    ctx.beginPath();
    ctx.arc(ex, ey, 84, 0, Math.PI * 2);
    ctx.fillStyle = isSticker ? SKY_BEAR_PALETTE.stickerBorder : SKY_BEAR_PALETTE.furMain;
    ctx.fill();
    ctx.lineWidth = lineW;
    ctx.strokeStyle = strokeCol;
    ctx.stroke();

    if (!isSticker) {
      ctx.beginPath();
      ctx.arc(ex, ey + 4, 46, 0, Math.PI * 2);
      ctx.fillStyle = SKY_BEAR_PALETTE.furInnerEar;
      ctx.fill();
    }
  }

  // 2. Chubby Sitting Torso
  ctx.beginPath();
  ctx.ellipse(512, 678, 178, 168, 0, 0, Math.PI * 2);
  ctx.fillStyle = isSticker ? SKY_BEAR_PALETTE.stickerBorder : SKY_BEAR_PALETTE.furMain;
  ctx.fill();
  ctx.lineWidth = lineW;
  ctx.strokeStyle = strokeCol;
  ctx.stroke();

  // 3. Sitting Feet with Cute Paw Pads
  const feet: Array<{ x: number; y: number; rot: number }> = [
    { x: 318, y: 774, rot: -0.34 },
    { x: 706, y: 774, rot: 0.34 },
  ];
  for (const foot of feet) {
    ctx.save();
    ctx.translate(foot.x, foot.y);
    ctx.rotate(foot.rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 82, 102, 0, 0, Math.PI * 2);
    ctx.fillStyle = isSticker ? SKY_BEAR_PALETTE.stickerBorder : SKY_BEAR_PALETTE.furMain;
    ctx.fill();
    ctx.lineWidth = lineW;
    ctx.strokeStyle = strokeCol;
    ctx.stroke();

    if (!isSticker) {
      ctx.fillStyle = SKY_BEAR_PALETTE.pawPad;
      // Main center paw pad
      ctx.beginPath();
      ctx.ellipse(0, 22, 34, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      // 3 tiny toe beans
      const toes: Array<[number, number, number]> = [
        [-32, -32, -0.24],
        [0, -44, 0],
        [32, -32, 0.24],
      ];
      for (const [tx, ty, trot] of toes) {
        ctx.beginPath();
        ctx.ellipse(tx, ty, 12, 16, trot, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // 4. Honey Pot held in front of belly
  ctx.beginPath();
  ctx.moveTo(392, 578);
  ctx.bezierCurveTo(352, 660, 358, 845, 512, 848);
  ctx.bezierCurveTo(666, 845, 672, 660, 632, 578);
  ctx.closePath();
  ctx.fillStyle = isSticker ? SKY_BEAR_PALETTE.stickerBorder : SKY_BEAR_PALETTE.honeyPot;
  ctx.fill();
  ctx.lineWidth = lineW;
  ctx.strokeStyle = strokeCol;
  ctx.stroke();

  if (!isSticker) {
    // Dark honey interior + thick golden dripping rim
    ctx.beginPath();
    ctx.ellipse(512, 578, 122, 30, 0, 0, Math.PI * 2);
    ctx.fillStyle = SKY_BEAR_PALETTE.honeyDarkInside;
    ctx.fill();
    ctx.lineWidth = 18;
    ctx.strokeStyle = SKY_BEAR_PALETTE.outline;
    ctx.stroke();

    // Thick golden honey glaze + drips hanging down front of pot
    ctx.beginPath();
    ctx.ellipse(512, 576, 134, 34, 0, 0, Math.PI * 2);
    ctx.lineWidth = 18;
    ctx.strokeStyle = SKY_BEAR_PALETTE.outline;
    ctx.stroke();
    ctx.lineWidth = 16;
    ctx.strokeStyle = SKY_BEAR_PALETTE.honeyGold;
    ctx.stroke();

    // Re-draw inner dark opening cleanly inside the golden lip
    ctx.beginPath();
    ctx.ellipse(512, 574, 108, 19, 0, 0, Math.PI * 2);
    ctx.fillStyle = SKY_BEAR_PALETTE.honeyDarkInside;
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = SKY_BEAR_PALETTE.outline;
    ctx.stroke();

    // Honey drips along front rim
    ctx.beginPath();
    ctx.moveTo(386, 584);
    ctx.bezierCurveTo(395, 624, 422, 628, 428, 668);
    ctx.bezierCurveTo(432, 692, 460, 692, 462, 664);
    ctx.bezierCurveTo(464, 635, 478, 632, 484, 656);
    ctx.bezierCurveTo(489, 678, 514, 678, 518, 652);
    ctx.bezierCurveTo(522, 625, 578, 616, 636, 588);
    ctx.bezierCurveTo(585, 608, 445, 610, 386, 584);
    ctx.closePath();
    ctx.fillStyle = SKY_BEAR_PALETTE.honeyGold;
    ctx.fill();
    ctx.lineWidth = 14;
    ctx.strokeStyle = SKY_BEAR_PALETTE.outline;
    ctx.stroke();

    // Crisp "HONEY" lettering
    ctx.font = '800 62px "Fredoka", "Plus Jakarta Sans", "Arial Rounded MT Bold", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = SKY_BEAR_PALETTE.outline;
    ctx.fillText('HONEY', 512, 744);
  }

  // 4b. Romantic Bouquet of Roses nestled into the bear's left arm beside the honey pot
  drawKawaiiRoseBouquet(ctx, isSticker);

  // 5. Left Arm/Paw cradling the rose bouquet & honey pot
  ctx.save();
  ctx.translate(358, 656);
  ctx.rotate(0.28);
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 46, 0, 0, Math.PI * 2);
  ctx.fillStyle = isSticker ? SKY_BEAR_PALETTE.stickerBorder : SKY_BEAR_PALETTE.furMain;
  ctx.fill();
  ctx.lineWidth = lineW;
  ctx.strokeStyle = strokeCol;
  ctx.stroke();
  ctx.restore();

  // 6. Chubby Round Kawaii Head
  drawRoundedBearHeadPath(ctx);
  ctx.fillStyle = isSticker ? SKY_BEAR_PALETTE.stickerBorder : SKY_BEAR_PALETTE.furMain;
  ctx.fill();
  ctx.lineWidth = lineW;
  ctx.strokeStyle = strokeCol;
  ctx.stroke();

  if (!isSticker) {
    // Rosy pink blush cheeks
    ctx.fillStyle = SKY_BEAR_PALETTE.blush;
    ctx.beginPath();
    ctx.ellipse(336, 444, 38, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(688, 444, 38, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm cream-tan muzzle oval
    ctx.beginPath();
    ctx.ellipse(512, 448, 82, 60, 0, 0, Math.PI * 2);
    ctx.fillStyle = SKY_BEAR_PALETTE.muzzle;
    ctx.fill();

    // Cute dark chocolate oval nose
    ctx.beginPath();
    ctx.ellipse(512, 424, 26, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = SKY_BEAR_PALETTE.outline;
    ctx.fill();

    // Cute :3 cat/bear smile
    ctx.strokeStyle = SKY_BEAR_PALETTE.outline;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(512, 439);
    ctx.lineTo(512, 462);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(470, 460);
    ctx.quadraticCurveTo(491, 488, 512, 462);
    ctx.quadraticCurveTo(533, 488, 554, 460);
    ctx.stroke();
  }

  // 6b. Cute blooming rose with tiny leaves tucked behind the bear's left ear
  drawKawaiiRoseLeaf(ctx, 260, 266, 54, -2.65, isSticker);
  drawKawaiiRoseLeaf(ctx, 266, 258, 50, -1.75, isSticker);
  drawKawaiiRoseBloom(ctx, 256, 268, 34, -0.3, SKY_BEAR_PALETTE.roseCrimson, isSticker);

  ctx.restore();
}

/**
 * Draws the white sticker backing layer for the sitting kawaii bear.
 */
export function drawSkyBearStickerBackingCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / 1024, canvas.height / 1024);
  drawBearBodySilhouetteGeometry(ctx, 'sticker');
  ctx.restore();
}

/**
 * Draws the main sitting honey-bear artwork (without the animated waving arm).
 */
export function drawSkyBearMainCanvas(
  canvas: HTMLCanvasElement,
  isBlinking = false
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / 1024, canvas.height / 1024);

  drawBearBodySilhouetteGeometry(ctx, 'art');

  // Draw eyes (either glossy wide-open kawaii eyes or happy closed blink arcs)
  const eyeXs = [402, 622];
  for (const ex of eyeXs) {
    if (isBlinking) {
      ctx.beginPath();
      ctx.arc(ex, 392, 26, Math.PI * 1.12, Math.PI * 1.88, false);
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.strokeStyle = SKY_BEAR_PALETTE.outline;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(ex, 386, 30, 0, Math.PI * 2);
      ctx.fillStyle = SKY_BEAR_PALETTE.outline;
      ctx.fill();

      // Glossy specular eye sparkle
      ctx.beginPath();
      ctx.arc(ex - 9, 376, 10, 0, Math.PI * 2);
      ctx.fillStyle = SKY_BEAR_PALETTE.eyeHighlight;
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draws the separate articulated waving right arm/paw on a 512x512 canvas.
 * The shoulder pivot sits at normalized UV (0.24, 0.72) -> pixel (123, 369)
 * so rotating around the shoulder waves the raised paw cheerfully.
 */
export function drawSkyBearWavingArmCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / 512, canvas.height / 512);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Arm curve from shoulder (130, 326) extending cleanly outward-upward to waving paw (362, 196)
  const drawArmPath = () => {
    ctx.beginPath();
    ctx.ellipse(248, 258, 146, 54, -0.50, 0, Math.PI * 2);
  };

  // White sticker border around waving arm
  drawArmPath();
  ctx.fillStyle = SKY_BEAR_PALETTE.stickerBorder;
  ctx.fill();
  ctx.lineWidth = 54;
  ctx.strokeStyle = SKY_BEAR_PALETTE.stickerBorder;
  ctx.stroke();

  // Dark chocolate outline
  drawArmPath();
  ctx.fillStyle = SKY_BEAR_PALETTE.furMain;
  ctx.fill();
  ctx.lineWidth = 22;
  ctx.strokeStyle = SKY_BEAR_PALETTE.outline;
  ctx.stroke();

  // Cute round paw pad on the raised waving palm!
  ctx.save();
  ctx.translate(362, 196);
  ctx.rotate(-0.22);
  ctx.fillStyle = SKY_BEAR_PALETTE.pawPad;
  ctx.beginPath();
  ctx.ellipse(0, 10, 24, 21, 0, 0, Math.PI * 2);
  ctx.fill();

  const toes: Array<[number, number]> = [
    [-20, -20],
    [0, -27],
    [20, -20],
  ];
  for (const [tx, ty] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx, ty, 8.5, 10.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}

const PLUSH_BEAR_PALETTE = {
  furLight: '#f0dec6',
  furMid: '#dfc29e',
  furShadow: '#c39e74',
  furEdge: '#9e7750',
  muzzle: '#f6ecdf',
  muzzleShade: '#e5d1ba',
  footPad: '#efe2d1',
  footPadShade: '#d4bea3',
  nose: '#68361c',
  eye: '#261209',
  roseDark: '#870817',
  roseMid: '#c61228',
  roseBright: '#e8344b',
  roseHighlight: '#ff7a8d',
  leafDark: '#23592a',
  leafMid: '#377d3f',
} as const;

function drawFuzzyEllipsePath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  tuftCount: number,
  tuftDepth: number
) {
  ctx.beginPath();
  for (let i = 0; i <= tuftCount; i++) {
    const a = (i / tuftCount) * Math.PI * 2;
    const wave = i % 2 === 0 ? 1 : 1 + tuftDepth;
    const x = cx + Math.cos(a) * rx * wave;
    const y = cy + Math.sin(a) * ry * wave;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawPlushVelvetRose(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);

  // Outer velvet rose base
  const g = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
  g.addColorStop(0, PLUSH_BEAR_PALETTE.roseBright);
  g.addColorStop(0.55, PLUSH_BEAR_PALETTE.roseMid);
  g.addColorStop(1, PLUSH_BEAR_PALETTE.roseDark);

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.strokeStyle = '#60030e';
  ctx.stroke();

  // Concentric sculpted rose petal rings
  ctx.lineCap = 'round';
  for (let ring = 0; ring < 3; ring++) {
    const rr = r * (0.76 - ring * 0.23);
    const petals = 4 - ring;
    for (let p = 0; p < petals; p++) {
      const a0 = (p / petals) * Math.PI * 2 + ring * 0.7;
      ctx.beginPath();
      ctx.arc(0, 0, rr, a0, a0 + (Math.PI * 1.35) / Math.max(1, petals * 0.6));
      ctx.strokeStyle = ring === 0 ? PLUSH_BEAR_PALETTE.roseDark : PLUSH_BEAR_PALETTE.roseHighlight;
      ctx.lineWidth = Math.max(2.2, r * 0.09);
      ctx.stroke();
    }
  }

  // Deep center bud
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = PLUSH_BEAR_PALETTE.roseDark;
  ctx.fill();

  ctx.restore();
}

function drawPlushBearBodyGeometry(
  ctx: CanvasRenderingContext2D,
  mode: 'sticker' | 'art'
) {
  const isSticker = mode === 'sticker';
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const fillOrSticker = (gradOrColor: string | CanvasGradient, stickerStrokeWidth = 52) => {
    if (isSticker) {
      ctx.fillStyle = SKY_BEAR_PALETTE.stickerBorder;
      ctx.fill();
      ctx.lineWidth = stickerStrokeWidth;
      ctx.strokeStyle = SKY_BEAR_PALETTE.stickerBorder;
      ctx.stroke();
    } else {
      ctx.fillStyle = gradOrColor;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = PLUSH_BEAR_PALETTE.furEdge;
      ctx.stroke();
    }
  };

  // 1. Fluffy Round Ears
  const ears: Array<[number, number]> = [
    [328, 212],
    [696, 212],
  ];
  for (const [ex, ey] of ears) {
    drawFuzzyEllipsePath(ctx, ex, ey, 84, 82, 34, 0.055);
    const eGrad = ctx.createRadialGradient(ex - 15, ey - 18, 12, ex, ey, 88);
    eGrad.addColorStop(0, PLUSH_BEAR_PALETTE.furLight);
    eGrad.addColorStop(0.65, PLUSH_BEAR_PALETTE.furMid);
    eGrad.addColorStop(1, PLUSH_BEAR_PALETTE.furShadow);
    fillOrSticker(eGrad);

    if (!isSticker) {
      ctx.beginPath();
      ctx.arc(ex, ey + 6, 44, 0, Math.PI * 2);
      ctx.fillStyle = PLUSH_BEAR_PALETTE.furShadow;
      ctx.fill();
    }
  }

  // 2. Plump Plush Torso
  drawFuzzyEllipsePath(ctx, 512, 636, 178, 168, 44, 0.045);
  const torsoGrad = ctx.createRadialGradient(512, 580, 25, 512, 645, 200);
  torsoGrad.addColorStop(0, PLUSH_BEAR_PALETTE.furLight);
  torsoGrad.addColorStop(0.6, PLUSH_BEAR_PALETTE.furMid);
  torsoGrad.addColorStop(1, PLUSH_BEAR_PALETTE.furShadow);
  fillOrSticker(torsoGrad);

  // 3. Sitting Plush Legs with Large Soft Cream Oval Pads
  const legs: Array<{ x: number; y: number; rot: number }> = [
    { x: 304, y: 742, rot: -0.26 },
    { x: 720, y: 742, rot: 0.26 },
  ];
  for (const leg of legs) {
    ctx.save();
    ctx.translate(leg.x, leg.y);
    ctx.rotate(leg.rot);
    drawFuzzyEllipsePath(ctx, 0, 0, 96, 114, 34, 0.05);
    const lGrad = ctx.createRadialGradient(-10, -20, 14, 0, 0, 120);
    lGrad.addColorStop(0, PLUSH_BEAR_PALETTE.furLight);
    lGrad.addColorStop(0.65, PLUSH_BEAR_PALETTE.furMid);
    lGrad.addColorStop(1, PLUSH_BEAR_PALETTE.furShadow);
    fillOrSticker(lGrad);

    if (!isSticker) {
      ctx.beginPath();
      ctx.ellipse(0, 6, 62, 78, 0, 0, Math.PI * 2);
      const padGrad = ctx.createRadialGradient(-8, -12, 8, 0, 6, 80);
      padGrad.addColorStop(0, PLUSH_BEAR_PALETTE.footPad);
      padGrad.addColorStop(1, PLUSH_BEAR_PALETTE.footPadShade);
      ctx.fillStyle = padGrad;
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = PLUSH_BEAR_PALETTE.furShadow;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 4. Scattered Crimson Rose Petals underneath the sitting paws
  const petals: Array<[number, number, number, number]> = [
    [192, 868, 28, -0.35],
    [260, 902, 26, 0.28],
    [408, 898, 27, -0.15],
    [522, 912, 29, 0.12],
    [638, 896, 26, 0.42],
    [784, 894, 28, -0.25],
    [846, 862, 25, 0.3],
  ];
  for (const [px, py, pr, prot] of petals) {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(prot);
    ctx.beginPath();
    ctx.moveTo(-pr, 4);
    ctx.quadraticCurveTo(0, -pr * 0.95, pr, 2);
    ctx.quadraticCurveTo(0, pr * 0.55, -pr, 4);
    ctx.closePath();
    if (isSticker) {
      ctx.fillStyle = SKY_BEAR_PALETTE.stickerBorder;
      ctx.fill();
      ctx.lineWidth = 28;
      ctx.strokeStyle = SKY_BEAR_PALETTE.stickerBorder;
      ctx.stroke();
    } else {
      ctx.fillStyle = PLUSH_BEAR_PALETTE.roseMid;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = PLUSH_BEAR_PALETTE.roseDark;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Plush Left Arm hugging the red rose bouquet
  ctx.save();
  ctx.translate(336, 588);
  ctx.rotate(0.45);
  drawFuzzyEllipsePath(ctx, 0, 0, 56, 88, 26, 0.055);
  const aGrad = ctx.createRadialGradient(0, -16, 10, 0, 0, 90);
  aGrad.addColorStop(0, PLUSH_BEAR_PALETTE.furLight);
  aGrad.addColorStop(0.7, PLUSH_BEAR_PALETTE.furMid);
  aGrad.addColorStop(1, PLUSH_BEAR_PALETTE.furShadow);
  fillOrSticker(aGrad);
  ctx.restore();

  // 6. Big Lush Round Bouquet of Deep Red Roses held in front of tummy
  if (!isSticker) {
    // Dark green leaves peeking out around bouquet edge
    for (let l = 0; l < 12; l++) {
      const a = (l / 12) * Math.PI * 2;
      const lx = 512 + Math.cos(a) * 140;
      const ly = 668 + Math.sin(a) * 140;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.quadraticCurveTo(18, -22, 46, 0);
      ctx.quadraticCurveTo(18, 22, -12, 0);
      ctx.closePath();
      ctx.fillStyle = l % 2 === 0 ? PLUSH_BEAR_PALETTE.leafDark : PLUSH_BEAR_PALETTE.leafMid;
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.beginPath();
  ctx.arc(512, 668, 142, 0, Math.PI * 2);
  fillOrSticker(PLUSH_BEAR_PALETTE.roseDark, 48);

  if (!isSticker) {
    const bouquetRoses: Array<[number, number, number, number]> = [
      // Outer ring of 8 roses
      [512, 566, 44, 0.2],
      [594, 594, 42, 1.1],
      [616, 672, 43, 2.0],
      [576, 748, 42, 0.6],
      [498, 766, 43, 1.5],
      [426, 738, 42, 2.4],
      [406, 658, 44, 0.9],
      [436, 588, 42, 1.8],
      // Inner cluster of 5 roses
      [512, 666, 48, 0.4],
      [464, 636, 42, 1.3],
      [558, 636, 42, 2.2],
      [472, 704, 41, 0.8],
      [554, 704, 41, 1.9],
    ];
    for (const [rx, ry, rr, rrot] of bouquetRoses) {
      drawPlushVelvetRose(ctx, rx, ry, rr, rrot);
    }
  }

  // 7. Fluffy Plush Head
  drawFuzzyEllipsePath(ctx, 512, 344, 212, 188, 56, 0.048);
  const headGrad = ctx.createRadialGradient(512, 300, 30, 512, 355, 225);
  headGrad.addColorStop(0, PLUSH_BEAR_PALETTE.furLight);
  headGrad.addColorStop(0.62, PLUSH_BEAR_PALETTE.furMid);
  headGrad.addColorStop(1, PLUSH_BEAR_PALETTE.furShadow);
  fillOrSticker(headGrad);

  if (!isSticker) {
    // Plump soft cream oval muzzle
    ctx.beginPath();
    ctx.ellipse(512, 404, 86, 64, 0, 0, Math.PI * 2);
    const mGrad = ctx.createRadialGradient(512, 392, 10, 512, 406, 90);
    mGrad.addColorStop(0, PLUSH_BEAR_PALETTE.muzzle);
    mGrad.addColorStop(1, PLUSH_BEAR_PALETTE.muzzleShade);
    ctx.fillStyle = mGrad;
    ctx.fill();

    // Rich brown rounded plush teddy nose
    ctx.beginPath();
    ctx.moveTo(512, 395);
    ctx.bezierCurveTo(484, 384, 480, 360, 512, 360);
    ctx.bezierCurveTo(544, 360, 540, 384, 512, 395);
    ctx.closePath();
    ctx.fillStyle = PLUSH_BEAR_PALETTE.nose;
    ctx.fill();

    // Sweet stitched teddy smile
    ctx.strokeStyle = PLUSH_BEAR_PALETTE.nose;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(512, 394);
    ctx.lineTo(512, 424);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(512, 398, 46, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Draws the subtle white sticker contour behind the fluffy red-rose plush teddy bear.
 */
export function drawPlushRoseBearStickerBackingCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / 1024, canvas.height / 1024);
  drawPlushBearBodyGeometry(ctx, 'sticker');
  ctx.restore();
}

/**
 * Draws the fluffy oatmeal-cream plush teddy bear holding a big bouquet of red roses
 * with scattered rose petals underneath (modeled on the attached plush bear image).
 */
export function drawPlushRoseBearMainCanvas(
  canvas: HTMLCanvasElement,
  isBlinking = false
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / 1024, canvas.height / 1024);

  drawPlushBearBodyGeometry(ctx, 'art');

  const eyeXs = [434, 590];
  for (const ex of eyeXs) {
    if (isBlinking) {
      ctx.beginPath();
      ctx.arc(ex, 344, 20, Math.PI * 1.12, Math.PI * 1.88, false);
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.strokeStyle = PLUSH_BEAR_PALETTE.eye;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(ex, 338, 22, 0, Math.PI * 2);
      ctx.fillStyle = PLUSH_BEAR_PALETTE.eye;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex - 6, 330, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  }

  ctx.restore();
}

/**
 * Draws the articulated fluffy waving right arm for the plush red-rose teddy bear.
 */
export function drawPlushRoseBearWavingArmCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.scale(canvas.width / 512, canvas.height / 512);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawArm = () => {
    ctx.save();
    ctx.translate(248, 258);
    ctx.rotate(-0.50);
    drawFuzzyEllipsePath(ctx, 0, 0, 144, 56, 34, 0.06);
    ctx.restore();
  };

  // White soft sticker rim
  drawArm();
  ctx.fillStyle = SKY_BEAR_PALETTE.stickerBorder;
  ctx.fill();
  ctx.lineWidth = 44;
  ctx.strokeStyle = SKY_BEAR_PALETTE.stickerBorder;
  ctx.stroke();

  // Fluffy shaded plush arm fill
  drawArm();
  const grad = ctx.createRadialGradient(270, 240, 20, 248, 258, 160);
  grad.addColorStop(0, PLUSH_BEAR_PALETTE.furLight);
  grad.addColorStop(0.68, PLUSH_BEAR_PALETTE.furMid);
  grad.addColorStop(1, PLUSH_BEAR_PALETTE.furShadow);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = PLUSH_BEAR_PALETTE.furEdge;
  ctx.stroke();

  // Soft cream paw pad on the raised waving palm
  ctx.save();
  ctx.translate(358, 198);
  ctx.rotate(-0.22);
  ctx.beginPath();
  ctx.ellipse(0, 0, 32, 28, 0, 0, Math.PI * 2);
  ctx.fillStyle = PLUSH_BEAR_PALETTE.footPad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = PLUSH_BEAR_PALETTE.furShadow;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}
