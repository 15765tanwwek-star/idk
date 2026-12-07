import * as THREE from 'three';
import { PolaroidMemorySpec } from './cakeLogic';

export type PolaroidHatType = 'none' | 'birthday' | 'chef' | 'bakery' | 'engineer';

export interface PolaroidImageCropInset {
  top: number;
  sides: number;
  bottom: number;
}

/**
 * Generates an intricate procedural Polaroid artwork canvas texture with cream paper grain,
 * gold foil accents, celebratory birthday illustrations, and serif handwritten captions.
 */
export function createPolaroidTexture(
  spec: PolaroidMemorySpec,
  maxAnisotropy = 4,
  customImage?: HTMLImageElement | null,
  cropInset?: PolaroidImageCropInset,
  hatType: PolaroidHatType = 'none'
): { texture: THREE.CanvasTexture; dataUrl: string } {
  const width = 512;
  const height = 620;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Warm archival cream Polaroid cardstock background
  const paperGrad = ctx.createLinearGradient(0, 0, width, height);
  paperGrad.addColorStop(0, '#fcf8ee');
  paperGrad.addColorStop(1, '#efe4cc');
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle gilt hairline inner bevel around card
  ctx.strokeStyle = 'rgba(184, 134, 11, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, width - 16, height - 16);

  // Photo window bounds
  const px = 34;
  const py = 36;
  const pw = width - 68;
  const ph = 430;

  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();

  if (customImage) {
    // Seamless white studio backdrop so extra top headroom for hats matches naturally
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px, py, pw, ph);

    const insetSides = cropInset?.sides ?? 0;
    const insetTop = cropInset?.top ?? 0;
    const insetBottom = cropInset?.bottom ?? 0;
    const usableX = customImage.width * insetSides;
    const usableY = customImage.height * insetTop;
    const usableW = Math.max(1, customImage.width * (1 - insetSides * 2));
    const usableH = Math.max(1, customImage.height * (1 - insetTop - insetBottom));

    const hasHat = hatType !== 'none';
    const topRoomPx = hasHat ? ph * 0.135 : 0;

    // Cover crop biased slightly upward; when adding a hat, preserve full width and shift down
    // over white headroom so the entire hat sits inside the Polaroid without touching bangs/face.
    const imgAspect = usableW / usableH;
    const boxAspect = pw / ph;
    let sx = usableX;
    let sy = usableY;
    let sw = usableW;
    let sh = usableH;
    if (imgAspect > boxAspect) {
      sw = usableH * boxAspect;
      sx = usableX + (usableW - sw) / 2;
    } else {
      sh = usableW / boxAspect;
      sy = usableY + Math.max(0, (usableH - sh) * 0.22);
    }

    if (hasHat) {
      const drawW = pw;
      const drawH = pw / imgAspect;
      ctx.drawImage(
        customImage,
        usableX,
        usableY,
        usableW,
        usableH,
        px,
        py + topRoomPx,
        drawW,
        drawH
      );
      drawPolaroidHatOverlay(ctx, hatType, px + pw * 0.495, py + topRoomPx + drawH * 0.152, pw);
    } else {
      ctx.drawImage(customImage, sx, sy, sw, sh, px, py, pw, ph);
    }
  } else {
    drawThemeArtwork(ctx, spec, px, py, pw, ph);
  }

  // Subtle warm film vignette inside photo window (lighter on real portrait so white backdrop stays bright)
  const vignette = ctx.createRadialGradient(
    px + pw * 0.5,
    py + ph * 0.48,
    pw * 0.28,
    px + pw * 0.5,
    py + ph * 0.5,
    pw * 0.8
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, customImage ? 'rgba(20, 18, 14, 0.20)' : 'rgba(2, 18, 13, 0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();

  // Photo window recessed border
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, ph);

  // Handwritten editorial caption area
  ctx.fillStyle = '#142921';
  ctx.font = 'italic 600 34px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(spec.title, px + 4, py + ph + 56);

  if (spec.subtitle) {
    ctx.fillStyle = '#5c4d2d';
    ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(spec.subtitle, px + 4, py + ph + 90);
  }

  if (spec.dateLabel) {
    ctx.fillStyle = '#9c7822';
    ctx.font = '600 18px "Cinzel", Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(spec.dateLabel, px + pw - 4, py + ph + 56);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAnisotropy, 8);
  texture.needsUpdate = true;

  return { texture, dataUrl: canvas.toDataURL('image/jpeg', 0.9) };
}

function drawPolaroidHatOverlay(
  ctx: CanvasRenderingContext2D,
  hatType: PolaroidHatType,
  cx: number,
  crownY: number,
  photoW: number
) {
  if (hatType === 'none') return;

  ctx.save();
  const s = (photoW / 444) * 0.94;
  ctx.translate(cx, crownY);
  ctx.scale(s, s);

  // Subtle soft contact shadow along upper hair directly beneath hat rim
  const contactShadow = ctx.createRadialGradient(0, 8, 14, 0, 12, 98);
  contactShadow.addColorStop(0, 'rgba(18, 14, 12, 0.34)');
  contactShadow.addColorStop(0.6, 'rgba(18, 14, 12, 0.14)');
  contactShadow.addColorStop(1, 'rgba(18, 14, 12, 0)');
  ctx.fillStyle = contactShadow;
  ctx.beginPath();
  ctx.ellipse(0, 10, 94, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  if (hatType === 'chef') {
    // Crisp pleated white Chef Toque wrapping snugly around head crown
    const puffCircles: Array<[number, number, number]> = [
      [-48, -50, 30],
      [48, -50, 30],
      [-24, -62, 33],
      [24, -62, 33],
      [0, -68, 35],
    ];
    for (const [px, py, r] of puffCircles) {
      const puffGrad = ctx.createRadialGradient(px - r * 0.25, py - r * 0.28, 4, px, py, r);
      puffGrad.addColorStop(0, '#ffffff');
      puffGrad.addColorStop(0.72, '#f5f6f8');
      puffGrad.addColorStop(1, '#dde2ea');
      ctx.fillStyle = puffGrad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
    ctx.lineWidth = 1.6;
    for (const [px, py, r] of puffCircles) {
      ctx.beginPath();
      ctx.arc(px, py, r, Math.PI * 0.95, Math.PI * 2.05);
      ctx.stroke();
    }

    // Tapered cylindrical pleated body
    const bodyGrad = ctx.createLinearGradient(-76, 0, 76, 0);
    bodyGrad.addColorStop(0, '#dce2eb');
    bodyGrad.addColorStop(0.25, '#ffffff');
    bodyGrad.addColorStop(0.72, '#f8fafc');
    bodyGrad.addColorStop(1, '#cfd7e3');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-76, 8);
    ctx.quadraticCurveTo(-80, -26, -84, -46);
    ctx.quadraticCurveTo(0, -36, 84, -46);
    ctx.quadraticCurveTo(80, -26, 76, 8);
    ctx.quadraticCurveTo(0, -2, -76, 8);
    ctx.closePath();
    ctx.fill();

    // Subtle vertical cloth pleats
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.lineWidth = 1.8;
    for (const offset of [-48, -24, 0, 24, 48]) {
      ctx.beginPath();
      ctx.moveTo(offset * 0.94, 2);
      ctx.quadraticCurveTo(offset * 1.02, -20, offset * 1.08, -42);
      ctx.stroke();
    }

    // Curved headband cuff hugging the rounded crown
    const bandGrad = ctx.createLinearGradient(-78, 0, 78, 0);
    bandGrad.addColorStop(0, '#d6dde8');
    bandGrad.addColorStop(0.35, '#ffffff');
    bandGrad.addColorStop(0.8, '#f1f5f9');
    bandGrad.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = bandGrad;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-79, -12);
    ctx.quadraticCurveTo(0, -22, 79, -12);
    ctx.lineTo(77, 10);
    ctx.quadraticCurveTo(0, 0, -77, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hatType === 'bakery') {
    // Cozy warm cream-oatmeal French Pastry Baker Beret wrapping around crown
    ctx.save();
    ctx.rotate(-0.06);

    const beretGrad = ctx.createRadialGradient(-18, -38, 8, 0, -24, 96);
    beretGrad.addColorStop(0, '#fff7e8');
    beretGrad.addColorStop(0.58, '#f0dec0');
    beretGrad.addColorStop(1, '#c8aa80');
    ctx.fillStyle = beretGrad;
    ctx.strokeStyle = '#9a7b52';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-82, 4);
    ctx.bezierCurveTo(-110, -34, -70, -72, 0, -70);
    ctx.bezierCurveTo(74, -72, 108, -32, 80, 4);
    ctx.quadraticCurveTo(0, -8, -82, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(138, 102, 58, 0.32)';
    ctx.lineWidth = 1.7;
    for (const curveX of [-38, 0, 38]) {
      ctx.beginPath();
      ctx.moveTo(0, -70);
      ctx.quadraticCurveTo(curveX * 1.15, -38, curveX * 1.4, -2);
      ctx.stroke();
    }

    ctx.fillStyle = '#8b6840';
    ctx.beginPath();
    ctx.roundRect(-4, -78, 8, 10, 3);
    ctx.fill();

    // Rich cocoa bakery ribbon band curving naturally over head
    const ribGrad = ctx.createLinearGradient(-82, 0, 82, 0);
    ribGrad.addColorStop(0, '#5c3a21');
    ribGrad.addColorStop(0.38, '#8a5a36');
    ribGrad.addColorStop(0.75, '#734828');
    ribGrad.addColorStop(1, '#4a2e18');
    ctx.fillStyle = ribGrad;
    ctx.beginPath();
    ctx.moveTo(-82, -8);
    ctx.quadraticCurveTo(0, -18, 82, -8);
    ctx.lineTo(80, 12);
    ctx.quadraticCurveTo(0, 2, -80, 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#f6cf73';
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(44, -4, 11, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  } else if (hatType === 'engineer') {
    // Classic bright golden-yellow Engineer Safety Hard Hat hugging head
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.ellipse(0, 8, 90, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    const domeGrad = ctx.createRadialGradient(-22, -44, 8, 0, -20, 90);
    domeGrad.addColorStop(0, '#fef08a');
    domeGrad.addColorStop(0.35, '#facc15');
    domeGrad.addColorStop(0.78, '#eab308');
    domeGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = domeGrad;
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-84, 6);
    ctx.bezierCurveTo(-84, -52, -46, -78, 0, -78);
    ctx.bezierCurveTo(46, -78, 84, -52, 84, 6);
    ctx.quadraticCurveTo(0, -6, -84, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const ridgeGrad = ctx.createLinearGradient(-12, -80, 12, -4);
    ridgeGrad.addColorStop(0, '#fef9c3');
    ridgeGrad.addColorStop(0.5, '#fde047');
    ridgeGrad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = ridgeGrad;
    ctx.strokeStyle = 'rgba(161, 98, 7, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-10, -77);
    ctx.quadraticCurveTo(0, -83, 10, -77);
    ctx.lineTo(14, -6);
    ctx.quadraticCurveTo(0, -10, -14, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-14, -32, 40, Math.PI * 1.15, Math.PI * 1.48);
    ctx.stroke();

    const brimGrad = ctx.createLinearGradient(0, -8, 0, 16);
    brimGrad.addColorStop(0, '#fde047');
    brimGrad.addColorStop(0.65, '#eab308');
    brimGrad.addColorStop(1, '#a16207');
    ctx.fillStyle = brimGrad;
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-88, 2);
    ctx.quadraticCurveTo(0, -10, 88, 2);
    ctx.quadraticCurveTo(96, 12, 82, 16);
    ctx.quadraticCurveTo(0, 6, -82, 16);
    ctx.quadraticCurveTo(-96, 12, -88, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hatType === 'birthday') {
    // Festive celebratory Birthday Party Cone Hat with diagonal ribbons, pom-pom & ruffled base trim
    ctx.save();
    ctx.rotate(-0.04);

    // Cone body clipped cleanly so diagonal celebratory stripes stay crisp inside cone
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-60, 4);
    ctx.lineTo(0, -72);
    ctx.lineTo(60, 4);
    ctx.quadraticCurveTo(0, -7, -60, 4);
    ctx.closePath();

    const coneGrad = ctx.createLinearGradient(-58, 0, 58, 0);
    coneGrad.addColorStop(0, '#c026d3');
    coneGrad.addColorStop(0.35, '#f472b6');
    coneGrad.addColorStop(0.75, '#ec4899');
    coneGrad.addColorStop(1, '#9d174d');
    ctx.fillStyle = coneGrad;
    ctx.fill();

    ctx.clip();
    // Diagonal shimmering champagne-gold & sky-mint ribbon stripes
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 10;
    for (let offset = -90; offset <= 90; offset += 34) {
      ctx.beginPath();
      ctx.moveTo(offset - 30, 14);
      ctx.lineTo(offset + 35, -80);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 3;
    for (let offset = -73; offset <= 90; offset += 34) {
      ctx.beginPath();
      ctx.moveTo(offset - 30, 14);
      ctx.lineTo(offset + 35, -80);
      ctx.stroke();
    }
    ctx.restore();

    // Crisp gold cone outline
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-60, 4);
    ctx.lineTo(0, -72);
    ctx.lineTo(60, 4);
    ctx.quadraticCurveTo(0, -7, -60, 4);
    ctx.closePath();
    ctx.stroke();

    // Soft ruffled champagne-gold pom-pom trim hugging the curved base
    const trimBeads = [-56, -42, -28, -14, 0, 14, 28, 42, 56];
    for (const bx of trimBeads) {
      const curveY = 3 - Math.cos((bx / 60) * (Math.PI * 0.42)) * 4;
      const beadGrad = ctx.createRadialGradient(bx - 2, curveY - 2, 1, bx, curveY, 9);
      beadGrad.addColorStop(0, '#fffbeb');
      beadGrad.addColorStop(0.65, '#fde047');
      beadGrad.addColorStop(1, '#ca8a04');
      ctx.fillStyle = beadGrad;
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(bx, curveY, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Fluffy golden-ivory top pom-pom puff
    const pomGrad = ctx.createRadialGradient(-4, -77, 2, 0, -73, 14);
    pomGrad.addColorStop(0, '#ffffff');
    pomGrad.addColorStop(0.55, '#fef08a');
    pomGrad.addColorStop(1, '#eab308');
    ctx.fillStyle = pomGrad;
    ctx.strokeStyle = '#a16207';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, -73, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  ctx.restore();
}

function drawThemeArtwork(
  ctx: CanvasRenderingContext2D,
  spec: PolaroidMemorySpec,
  x: number,
  y: number,
  w: number,
  h: number
) {
  // Rich deep emerald salon backdrop
  const bg = ctx.createLinearGradient(x, y, x + w, y + h);
  bg.addColorStop(0, '#04291f');
  bg.addColorStop(0.55, '#073c2d');
  bg.addColorStop(1, '#021711');
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);

  // Soft golden ambient halo
  const halo = ctx.createRadialGradient(x + w * 0.5, y + h * 0.45, 10, x + w * 0.5, y + h * 0.45, w * 0.65);
  halo.addColorStop(0, 'rgba(247, 226, 139, 0.34)');
  halo.addColorStop(0.55, 'rgba(212, 175, 55, 0.10)');
  halo.addColorStop(1, 'rgba(2, 18, 13, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, w, h);

  const cx = x + w * 0.5;
  const cy = y + h * 0.52;

  // Deterministic sparkle dust (identical across every Polaroid card)
  for (let i = 0; i < 36; i++) {
    const sx = x + ((Math.sin(i * 17.3 + 3.1) * 0.5 + 0.5) * 0.9 + 0.05) * w;
    const sy = y + ((Math.cos(i * 11.7 + 5.7) * 0.5 + 0.5) * 0.85 + 0.05) * h;
    const r = i % 3 === 0 ? 3.2 : 1.7;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(255, 245, 200, 0.85)' : 'rgba(212, 175, 55, 0.65)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  if (spec.theme === 'champagne') {
    // Two crossed crystal champagne coupes with rising golden bubbles
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.translate(cx + dir * 48, cy + 25);
      ctx.rotate(dir * 0.22);
      ctx.strokeStyle = '#f7e28b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-45, -75);
      ctx.quadraticCurveTo(0, -10, 45, -75);
      ctx.closePath();
      ctx.fillStyle = 'rgba(247, 226, 139, 0.28)';
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, -35);
      ctx.lineTo(0, 68);
      ctx.moveTo(-28, 68);
      ctx.lineTo(28, 68);
      ctx.stroke();
      ctx.restore();
    }
  } else if (spec.theme === 'candles') {
    // Three fluted golden birthday candles with glowing teardrop flames
    [-82, 0, 82].forEach((offsetX, idx) => {
      const candleTop = cy - (idx === 1 ? 65 : 42);
      const grad = ctx.createLinearGradient(cx + offsetX - 14, 0, cx + offsetX + 14, 0);
      grad.addColorStop(0, '#9c7822');
      grad.addColorStop(0.45, '#fff0b3');
      grad.addColorStop(1, '#b8860b');
      ctx.fillStyle = grad;
      ctx.fillRect(cx + offsetX - 13, candleTop, 26, 155 - (idx === 1 ? 0 : 23));

      // Flame glow
      const flameGlow = ctx.createRadialGradient(
        cx + offsetX,
        candleTop - 24,
        2,
        cx + offsetX,
        candleTop - 24,
        46
      );
      flameGlow.addColorStop(0, 'rgba(255, 250, 210, 0.95)');
      flameGlow.addColorStop(0.4, 'rgba(255, 195, 70, 0.45)');
      flameGlow.addColorStop(1, 'rgba(255, 160, 0, 0)');
      ctx.fillStyle = flameGlow;
      ctx.beginPath();
      ctx.arc(cx + offsetX, candleTop - 24, 46, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff5cc';
      ctx.beginPath();
      ctx.ellipse(cx + offsetX, candleTop - 22, 9, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (spec.theme === 'fireworks') {
    // Golden chrysanthemum firework burst over emerald terrace
    for (let ray = 0; ray < 24; ray++) {
      const a = (ray / 24) * Math.PI * 2;
      const len = ray % 2 === 0 ? 140 : 95;
      const g = ctx.createLinearGradient(cx, cy - 20, cx + Math.cos(a) * len, cy - 20 + Math.sin(a) * len);
      g.addColorStop(0, '#fff8db');
      g.addColorStop(0.5, '#f7e28b');
      g.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = ray % 2 === 0 ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 20);
      ctx.lineTo(cx + Math.cos(a) * len, cy - 20 + Math.sin(a) * len);
      ctx.stroke();
    }
  } else if (spec.theme === 'gifts') {
    // Opulent emerald & gold wrapped gift box with silk bow
    const bx = cx - 75;
    const by = cy - 45;
    ctx.fillStyle = '#064e3b';
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.fillRect(bx, by, 150, 130);
    ctx.strokeRect(bx, by, 150, 130);

    // Gold silk ribbon cross
    ctx.fillStyle = '#e6c667';
    ctx.fillRect(cx - 14, by, 28, 130);
    ctx.fillRect(bx, by + 50, 150, 26);

    // Bow loops
    ctx.strokeStyle = '#f7e28b';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(cx - 28, by - 14, 28, 16, -0.3, 0, Math.PI * 2);
    ctx.ellipse(cx + 28, by - 14, 28, 16, 0.3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (spec.theme === 'balloons') {
    // Cluster of champagne gold & emerald satin balloons
    const balloons = [
      { dx: -52, dy: -28, r: 44, c1: '#fff1b8', c2: '#b8860b' },
      { dx: 54, dy: -14, r: 40, c1: '#15805d', c2: '#042f24' },
      { dx: 4, dy: -66, r: 48, c1: '#f7e28b', c2: '#c59624' },
    ];
    for (const b of balloons) {
      ctx.strokeStyle = 'rgba(247, 226, 139, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + b.dx, cy + b.dy + b.r);
      ctx.quadraticCurveTo(cx + b.dx * 0.5, cy + 95, cx, cy + 150);
      ctx.stroke();

      const bg = ctx.createRadialGradient(
        cx + b.dx - b.r * 0.3,
        cy + b.dy - b.r * 0.3,
        4,
        cx + b.dx,
        cy + b.dy,
        b.r
      );
      bg.addColorStop(0, b.c1);
      bg.addColorStop(1, b.c2);
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(cx + b.dx, cy + b.dy, b.r * 0.88, b.r * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Multi-tiered chocolate & gold birthday cake with red candle flames
    const tiers = [
      { w: 204, h: 52, y: cy + 45 },
      { w: 148, h: 46, y: cy - 3 },
      { w: 96, h: 40, y: cy - 45 },
    ];
    for (const t of tiers) {
      ctx.fillStyle = '#4b2615';
      ctx.strokeStyle = '#f7e28b';
      ctx.lineWidth = 3;
      ctx.fillRect(cx - t.w / 2, t.y, t.w, t.h);
      ctx.strokeRect(cx - t.w / 2, t.y, t.w, t.h);

      // Caramel frosting trim
      ctx.fillStyle = '#f2d0a4';
      for (let dx = -t.w / 2 + 12; dx <= t.w / 2 - 12; dx += 18) {
        ctx.beginPath();
        ctx.arc(cx + dx, t.y + 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Trio of celebratory candles with red flames
    [-22, 0, 22].forEach((dx, idx) => {
      const h = idx === 1 ? 42 : 34;
      const topY = cy - 45 - h;
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(cx + dx - 4, topY, 8, h);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(cx + dx, topY - 11, 5.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.ellipse(cx + dx, topY - 9, 2.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}

/**
 * Generates a subtle radial contact shadow texture for grounding the cake pedestal.
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a tileable grayscale brushed-gold micro-relief bump texture.
 */
export function createBrushedGoldBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = 112 + Math.floor(Math.sin(y * 0.7) * 14 + (Math.random() - 0.5) * 28);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an archival cream Polaroid cardstock reverse side with gilded foil crest.
 */
export function createPolaroidBackTexture(): THREE.CanvasTexture {
  const width = 256;
  const height = 310;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#f8f1df');
  grad.addColorStop(1, '#e8dac0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(184, 134, 11, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  // Central emerald & gold crest medallion
  const cx = width / 2;
  const cy = height / 2;
  ctx.fillStyle = '#042f24';
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f7e28b';
  ctx.font = '600 18px "Cinzel", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GALA', cx, cy - 8);
  ctx.font = 'italic 500 14px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('2026', cx, cy + 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates diagonal candy-striped wax texture for birthday taper candles matching the reference image.
 */
export function createStripedCandleTexture(stripeColor: string): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = stripeColor;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#fffaf2';
  ctx.lineWidth = 14;
  for (let offset = -size; offset <= size * 2; offset += 32) {
    ctx.beginPath();
    ctx.moveTo(offset, 0);
    ctx.lineTo(offset + size, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
