import { createSeededRng, Vec3Tuple } from './cakeLogic';

export type SpongeBobCharacterId =
  | 'spongebob'
  | 'patrick'
  | 'squidward'
  | 'mr_krabs'
  | 'sandy'
  | 'mrs_puff'
  | 'gary'
  | 'plankton'
  | 'pearl'
  | 'nemo'
  | 'dory'
  | 'clawhauser'
  | 'judy_hopps'
  | 'minion'
  | 'pooh'
  | 'snow_white'
  | 'elsa'
  | 'donald'
  | 'minnie'
  | 'nick_wilde'
  | 'hoppers'
  | 'mickey';

export interface SpongeBobCharacterSpec {
  id: SpongeBobCharacterId;
  label: string;
  soloLaunchSec: number;
  soloCenter: Vec3Tuple;
  soloScale: number;
  groupCenter: Vec3Tuple;
  groupScale: number;
  primaryColor: string;
  secondaryColor: string;
}

/**
 * 22 waving animated characters arranged in 3 staggered rows:
 * Front Row: 9 SpongeBob SquarePants cast (Gary..Pearl)
 * Middle Row: Plankton, Nemo, Dory, Clawhauser, Judy Hopps, Minion, Winnie the Pooh
 * Back Row: Snow White, Elsa, Donald Duck, Mickey Mouse (center hero), Minnie Mouse, Nick Wilde, Hoppers
 */
export const SPONGEBOB_CHARACTERS: SpongeBobCharacterSpec[] = [
  {
    id: 'spongebob',
    label: 'SpongeBob',
    soloLaunchSec: 0.2,
    soloCenter: { x: 0.0, y: 1.55, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: -0.8, y: -1.98, z: 0.2 },
    groupScale: 2.5,
    primaryColor: '#fde047',
    secondaryColor: '#ef4444',
  },
  {
    id: 'patrick',
    label: 'Patrick',
    soloLaunchSec: 1.5,
    soloCenter: { x: 0.5, y: 1.6, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: 1.35, y: -1.85, z: 0.15 },
    groupScale: 2.5,
    primaryColor: '#fb7185',
    secondaryColor: '#a3e635',
  },
  {
    id: 'squidward',
    label: 'Squidward',
    soloLaunchSec: 2.8,
    soloCenter: { x: -0.5, y: 1.7, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: 3.45, y: -1.78, z: 0.1 },
    groupScale: 2.5,
    primaryColor: '#5eead4',
    secondaryColor: '#ca8a04',
  },
  {
    id: 'mr_krabs',
    label: 'Mr. Krabs',
    soloLaunchSec: 4.1,
    soloCenter: { x: 0.4, y: 1.6, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: -5.1, y: -1.92, z: 0.15 },
    groupScale: 2.35,
    primaryColor: '#ef4444',
    secondaryColor: '#7dd3fc',
  },
  {
    id: 'sandy',
    label: 'Sandy',
    soloLaunchSec: 5.4,
    soloCenter: { x: -0.4, y: 1.6, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: -2.95, y: -1.88, z: 0.2 },
    groupScale: 2.35,
    primaryColor: '#f8fafc',
    secondaryColor: '#bae6fd',
  },
  {
    id: 'mrs_puff',
    label: 'Mrs. Puff',
    soloLaunchSec: 6.7,
    soloCenter: { x: 0.4, y: 1.6, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: 5.5, y: -1.88, z: 0.15 },
    groupScale: 2.35,
    primaryColor: '#fde68a',
    secondaryColor: '#dc2626',
  },
  {
    id: 'gary',
    label: 'Gary',
    soloLaunchSec: 8.0,
    soloCenter: { x: -0.35, y: 1.45, z: 0.0 },
    soloScale: 6.0,
    groupCenter: { x: -7.2, y: -2.1, z: 0.15 },
    groupScale: 2.0,
    primaryColor: '#f9a8d4',
    secondaryColor: '#7dd3fc',
  },
  {
    id: 'plankton',
    label: 'Plankton',
    soloLaunchSec: 9.3,
    soloCenter: { x: 0.25, y: 1.6, z: 0.0 },
    soloScale: 6.0,
    groupCenter: { x: -6.35, y: -0.2, z: 0.0 },
    groupScale: 1.9,
    primaryColor: '#2dd4bf',
    secondaryColor: '#fef08a',
  },
  {
    id: 'pearl',
    label: 'Pearl',
    soloLaunchSec: 10.6,
    soloCenter: { x: 0.0, y: 1.75, z: 0.0 },
    soloScale: 6.6,
    groupCenter: { x: 7.75, y: -1.78, z: 0.1 },
    groupScale: 2.5,
    primaryColor: '#e2e8f0',
    secondaryColor: '#f472b6',
  },
  {
    id: 'nemo',
    label: 'Nemo',
    soloLaunchSec: 11.9,
    soloCenter: { x: -0.3, y: 1.6, z: 0.0 },
    soloScale: 6.0,
    groupCenter: { x: -4.2, y: -0.2, z: 0.0 },
    groupScale: 2.2,
    primaryColor: '#fb923c',
    secondaryColor: '#ffffff',
  },
  {
    id: 'dory',
    label: 'Dory',
    soloLaunchSec: 13.2,
    soloCenter: { x: 0.35, y: 1.65, z: 0.0 },
    soloScale: 6.0,
    groupCenter: { x: -2.05, y: -0.15, z: 0.0 },
    groupScale: 2.15,
    primaryColor: '#2563eb',
    secondaryColor: '#facc15',
  },
  {
    id: 'clawhauser',
    label: 'Clawhauser',
    soloLaunchSec: 14.5,
    soloCenter: { x: -0.2, y: 1.6, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: 0.15, y: -0.1, z: -0.05 },
    groupScale: 2.4,
    primaryColor: '#f59e0b',
    secondaryColor: '#3b82f6',
  },
  {
    id: 'judy_hopps',
    label: 'Judy Hopps',
    soloLaunchSec: 15.8,
    soloCenter: { x: 0.2, y: 1.7, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: 2.35, y: -0.05, z: 0.0 },
    groupScale: 2.4,
    primaryColor: '#cbd5e1',
    secondaryColor: '#2563eb',
  },
  {
    id: 'minion',
    label: 'Minion',
    soloLaunchSec: 17.1,
    soloCenter: { x: 0.0, y: 1.6, z: 0.0 },
    soloScale: 6.0,
    groupCenter: { x: 4.5, y: -0.15, z: 0.0 },
    groupScale: 2.2,
    primaryColor: '#fde047',
    secondaryColor: '#2563eb',
  },
  {
    id: 'pooh',
    label: 'Winnie the Pooh',
    soloLaunchSec: 18.4,
    soloCenter: { x: -0.2, y: 1.6, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: 6.55, y: -0.15, z: 0.0 },
    groupScale: 2.3,
    primaryColor: '#f59e0b',
    secondaryColor: '#ef4444',
  },
  {
    id: 'snow_white',
    label: 'Snow White',
    soloLaunchSec: 19.7,
    soloCenter: { x: 0.2, y: 1.65, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: -6.5, y: 1.68, z: -0.15 },
    groupScale: 2.35,
    primaryColor: '#fde047',
    secondaryColor: '#2563eb',
  },
  {
    id: 'elsa',
    label: 'Elsa',
    soloLaunchSec: 21.0,
    soloCenter: { x: -0.2, y: 1.65, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: -4.35, y: 1.70, z: -0.15 },
    groupScale: 2.35,
    primaryColor: '#7dd3fc',
    secondaryColor: '#fef3c7',
  },
  {
    id: 'donald',
    label: 'Donald Duck',
    soloLaunchSec: 22.3,
    soloCenter: { x: 0.25, y: 1.6, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: -2.2, y: 1.70, z: -0.15 },
    groupScale: 2.3,
    primaryColor: '#ffffff',
    secondaryColor: '#2563eb',
  },
  {
    id: 'minnie',
    label: 'Minnie Mouse',
    soloLaunchSec: 23.6,
    soloCenter: { x: -0.2, y: 1.65, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: 2.2, y: 1.72, z: -0.15 },
    groupScale: 2.35,
    primaryColor: '#ec4899',
    secondaryColor: '#fed7aa',
  },
  {
    id: 'nick_wilde',
    label: 'Nick Wilde',
    soloLaunchSec: 24.9,
    soloCenter: { x: 0.2, y: 1.65, z: 0.0 },
    soloScale: 6.2,
    groupCenter: { x: 4.35, y: 1.74, z: -0.15 },
    groupScale: 2.4,
    primaryColor: '#ea580c',
    secondaryColor: '#f9a8d4',
  },
  {
    id: 'hoppers',
    label: 'Hoppers',
    soloLaunchSec: 26.2,
    soloCenter: { x: -0.2, y: 1.6, z: 0.0 },
    soloScale: 6.0,
    groupCenter: { x: 6.65, y: 1.66, z: -0.15 },
    groupScale: 2.2,
    primaryColor: '#d97706',
    secondaryColor: '#fde68a',
  },
  {
    id: 'mickey',
    label: 'Mickey Mouse',
    soloLaunchSec: 27.5,
    soloCenter: { x: 0.0, y: 1.65, z: 0.0 },
    soloScale: 6.4,
    groupCenter: { x: 0.0, y: 1.76, z: -0.12 },
    groupScale: 2.4,
    primaryColor: '#ef4444',
    secondaryColor: '#facc15',
  },
];

/**
 * Computes responsive scale and horizontal recentering offset so the entire 22-character
 * finale fits comfortably inside any viewport width and height without clipping.
 */
export function computeSpongeBobGroupFit(
  visibleWorldWidth: number,
  visibleWorldHeight: number
): { fitScale: number; xShift: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const spec of SPONGEBOB_CHARACTERS) {
    const half = spec.groupScale * 0.5;
    minX = Math.min(minX, spec.groupCenter.x - half);
    maxX = Math.max(maxX, spec.groupCenter.x + half);
    minY = Math.min(minY, spec.groupCenter.y - half);
    maxY = Math.max(maxY, spec.groupCenter.y + half);
  }

  const totalWidth = Math.max(1, maxX - minX);
  const totalHeight = Math.max(1, maxY - minY);
  const fitX = (visibleWorldWidth * 0.86) / totalWidth;
  const fitY = (visibleWorldHeight * 0.78) / totalHeight;
  const fitScale = Math.min(1, Math.max(0.28, Math.min(fitX, fitY)));
  const xShift = -((minX + maxX) * 0.5);

  return { fitScale, xShift };
}

export interface LimbPivot {
  x: number;
  y: number;
}

export interface CharacterKinematicsSpec {
  leftPivot: LimbPivot;
  rightPivot: LimbPivot;
  waveAmp: number;
  waveSpeed: number;
  hopAmp: number;
  swayAmp: number;
}

export function getCharacterKinematics(id: SpongeBobCharacterId): CharacterKinematicsSpec {
  const toNorm = (px: number, py: number): LimbPivot => ({
    x: px / 160 - 0.5,
    y: 0.5 - py / 160,
  });

  switch (id) {
    case 'spongebob':
      return {
        leftPivot: toNorm(42, 86),
        rightPivot: toNorm(118, 86),
        waveAmp: 0.52,
        waveSpeed: 7.4,
        hopAmp: 0.068,
        swayAmp: 0.048,
      };
    case 'patrick':
      return {
        leftPivot: toNorm(54, 78),
        rightPivot: toNorm(106, 78),
        waveAmp: 0.48,
        waveSpeed: 6.8,
        hopAmp: 0.062,
        swayAmp: 0.05,
      };
    case 'squidward':
      return {
        leftPivot: toNorm(62, 84),
        rightPivot: toNorm(98, 84),
        waveAmp: 0.46,
        waveSpeed: 6.4,
        hopAmp: 0.052,
        swayAmp: 0.045,
      };
    case 'mr_krabs':
      return {
        leftPivot: toNorm(52, 78),
        rightPivot: toNorm(108, 78),
        waveAmp: 0.46,
        waveSpeed: 7.8,
        hopAmp: 0.06,
        swayAmp: 0.045,
      };
    case 'sandy':
      return {
        leftPivot: toNorm(58, 82),
        rightPivot: toNorm(102, 82),
        waveAmp: 0.5,
        waveSpeed: 7.6,
        hopAmp: 0.07,
        swayAmp: 0.048,
      };
    case 'mrs_puff':
      return {
        leftPivot: toNorm(40, 80),
        rightPivot: toNorm(120, 80),
        waveAmp: 0.5,
        waveSpeed: 7.0,
        hopAmp: 0.055,
        swayAmp: 0.042,
      };
    case 'gary':
      return {
        leftPivot: toNorm(106, 108),
        rightPivot: toNorm(118, 108),
        waveAmp: 0.34,
        waveSpeed: 6.2,
        hopAmp: 0.05,
        swayAmp: 0.055,
      };
    case 'plankton':
      return {
        leftPivot: toNorm(62, 84),
        rightPivot: toNorm(98, 84),
        waveAmp: 0.52,
        waveSpeed: 8.2,
        hopAmp: 0.072,
        swayAmp: 0.05,
      };
    case 'pearl':
      return {
        leftPivot: toNorm(50, 102),
        rightPivot: toNorm(88, 102),
        waveAmp: 0.52,
        waveSpeed: 7.2,
        hopAmp: 0.064,
        swayAmp: 0.046,
      };
    case 'nemo':
      return {
        leftPivot: toNorm(40, 86),
        rightPivot: toNorm(102, 92),
        waveAmp: 0.48,
        waveSpeed: 8.0,
        hopAmp: 0.068,
        swayAmp: 0.05,
      };
    case 'dory':
      return {
        leftPivot: toNorm(52, 90),
        rightPivot: toNorm(108, 90),
        waveAmp: 0.50,
        waveSpeed: 7.6,
        hopAmp: 0.064,
        swayAmp: 0.048,
      };
    case 'clawhauser':
      return {
        leftPivot: toNorm(46, 92),
        rightPivot: toNorm(114, 92),
        waveAmp: 0.48,
        waveSpeed: 7.0,
        hopAmp: 0.058,
        swayAmp: 0.046,
      };
    case 'judy_hopps':
      return {
        leftPivot: toNorm(56, 94),
        rightPivot: toNorm(104, 94),
        waveAmp: 0.52,
        waveSpeed: 7.8,
        hopAmp: 0.072,
        swayAmp: 0.046,
      };
    case 'minion':
      return {
        leftPivot: toNorm(48, 92),
        rightPivot: toNorm(112, 92),
        waveAmp: 0.54,
        waveSpeed: 7.6,
        hopAmp: 0.066,
        swayAmp: 0.048,
      };
    case 'pooh':
      return {
        leftPivot: toNorm(52, 84),
        rightPivot: toNorm(108, 84),
        waveAmp: 0.50,
        waveSpeed: 7.0,
        hopAmp: 0.060,
        swayAmp: 0.048,
      };
    case 'snow_white':
      return {
        leftPivot: toNorm(58, 72),
        rightPivot: toNorm(102, 72),
        waveAmp: 0.52,
        waveSpeed: 7.4,
        hopAmp: 0.056,
        swayAmp: 0.042,
      };
    case 'elsa':
      return {
        leftPivot: toNorm(58, 80),
        rightPivot: toNorm(102, 80),
        waveAmp: 0.48,
        waveSpeed: 6.6,
        hopAmp: 0.052,
        swayAmp: 0.042,
      };
    case 'donald':
      return {
        leftPivot: toNorm(54, 86),
        rightPivot: toNorm(106, 86),
        waveAmp: 0.54,
        waveSpeed: 8.0,
        hopAmp: 0.068,
        swayAmp: 0.050,
      };
    case 'minnie':
      return {
        leftPivot: toNorm(56, 86),
        rightPivot: toNorm(104, 86),
        waveAmp: 0.50,
        waveSpeed: 7.4,
        hopAmp: 0.062,
        swayAmp: 0.046,
      };
    case 'nick_wilde':
      return {
        leftPivot: toNorm(56, 88),
        rightPivot: toNorm(104, 88),
        waveAmp: 0.48,
        waveSpeed: 7.2,
        hopAmp: 0.058,
        swayAmp: 0.044,
      };
    case 'hoppers':
      return {
        leftPivot: toNorm(48, 88),
        rightPivot: toNorm(112, 88),
        waveAmp: 0.52,
        waveSpeed: 7.8,
        hopAmp: 0.066,
        swayAmp: 0.048,
      };
    case 'mickey':
      return {
        leftPivot: toNorm(54, 86),
        rightPivot: toNorm(106, 86),
        waveAmp: 0.54,
        waveSpeed: 7.8,
        hopAmp: 0.068,
        swayAmp: 0.048,
      };
  }
}

function drawCharacterLimb(
  ctx: CanvasRenderingContext2D,
  id: SpongeBobCharacterId,
  size: number,
  side: 'left' | 'right'
): void {
  const s = size / 160;
  ctx.save();
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (id) {
    case 'spongebob': {
      ctx.strokeStyle = '#fde047';
      ctx.fillStyle = '#fde047';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(42, 86);
        ctx.lineTo(18, 54);
      } else {
        ctx.moveTo(118, 86);
        ctx.lineTo(142, 54);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(side === 'left' ? 16 : 144, 51, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'patrick': {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(56, 76);
        ctx.lineTo(18, 52);
        ctx.quadraticCurveTo(14, 66, 26, 76);
        ctx.lineTo(54, 92);
      } else {
        ctx.moveTo(104, 76);
        ctx.lineTo(142, 52);
        ctx.quadraticCurveTo(146, 66, 134, 76);
        ctx.lineTo(106, 92);
      }
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'squidward': {
      ctx.strokeStyle = '#5eead4';
      ctx.fillStyle = '#5eead4';
      ctx.lineWidth = 6;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(62, 84);
        ctx.lineTo(30, 56);
      } else {
        ctx.moveTo(98, 84);
        ctx.lineTo(130, 56);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(side === 'left' ? 28 : 132, 54, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'mr_krabs': {
      ctx.strokeStyle = '#ef4444';
      ctx.fillStyle = '#ef4444';
      ctx.lineWidth = 6;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(52, 78);
        ctx.lineTo(28, 50);
      } else {
        ctx.moveTo(108, 78);
        ctx.lineTo(132, 50);
      }
      ctx.stroke();
      ctx.beginPath();
      if (side === 'left') {
        ctx.arc(24, 42, 16, 0.45, Math.PI * 1.9);
      } else {
        ctx.arc(136, 42, 16, -Math.PI * 0.9, Math.PI * 0.55);
      }
      ctx.fill();
      break;
    }

    case 'sandy': {
      // Crisp white puffy astronaut sleeves with red & blue bands + large white mittens
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 11;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(58, 82);
        ctx.lineTo(28, 60);
      } else {
        ctx.moveTo(102, 82);
        ctx.lineTo(132, 56);
      }
      ctx.stroke();

      // Thin red & blue ring stripes along the suit sleeve (per reference image)
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(47, 79);
        ctx.lineTo(52, 71);
      } else {
        ctx.moveTo(111, 70);
        ctx.lineTo(116, 78);
      }
      ctx.stroke();

      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(39, 73);
        ctx.lineTo(44, 65);
      } else {
        ctx.moveTo(119, 63);
        ctx.lineTo(124, 71);
      }
      ctx.stroke();

      // Big rounded white astronaut mitten
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(side === 'left' ? 25 : 135, side === 'left' ? 58 : 54, 8, 6.5, side === 'left' ? -0.4 : 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'mrs_puff': {
      ctx.fillStyle = '#fde68a';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (side === 'left') {
        ctx.ellipse(26, 66, 15, 8, 0.55, 0, Math.PI * 2);
      } else {
        ctx.ellipse(134, 66, 15, 8, -0.55, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'gary': {
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 6;
      const ex = side === 'left' ? 102 : 122;
      const bx = side === 'left' ? 106 : 118;
      ctx.beginPath();
      ctx.moveTo(bx, 110);
      ctx.lineTo(ex, 62);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ex, 58, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(ex, 58, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'plankton': {
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 5;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(60, 86);
        ctx.lineTo(32, 58);
        ctx.moveTo(70, 52);
        ctx.lineTo(54, 18);
      } else {
        ctx.moveTo(100, 86);
        ctx.lineTo(128, 58);
        ctx.moveTo(90, 52);
        ctx.lineTo(106, 18);
      }
      ctx.stroke();
      break;
    }

    case 'pearl': {
      // Pink spherical shoulder puff + slender upward-curving whale flipper arm (aligned under left jaw column)
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (side === 'left') {
        ctx.arc(50, 102, 7.5, 0, Math.PI * 2);
      } else {
        ctx.arc(88, 102, 7.5, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#b8c6d0';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(46, 100);
        ctx.quadraticCurveTo(28, 92, 24, 74);
        ctx.quadraticCurveTo(32, 76, 48, 96);
      } else {
        ctx.moveTo(92, 100);
        ctx.quadraticCurveTo(110, 92, 114, 74);
        ctx.quadraticCurveTo(106, 76, 90, 96);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'nemo': {
      // Bright orange waving clownfish pectoral fins with dark trim
      ctx.fillStyle = '#fb923c';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (side === 'left') {
        // Lucky small left pectoral fin waving cheerfully
        ctx.ellipse(29, 80, 11, 7.5, -0.55, 0, Math.PI * 2);
      } else {
        // Larger waving side fin sweeping up-right
        ctx.ellipse(106, 98, 15, 9, -0.5, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'dory': {
      // Royal-blue pectoral fins tipped in bright yellow-lemon waving on both sides
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(54, 92);
        ctx.quadraticCurveTo(28, 70, 18, 78);
        ctx.quadraticCurveTo(22, 98, 52, 102);
      } else {
        ctx.moveTo(106, 92);
        ctx.quadraticCurveTo(132, 70, 142, 78);
        ctx.quadraticCurveTo(138, 98, 108, 102);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      if (side === 'left') {
        ctx.ellipse(24, 83, 6.5, 11, -0.3, 0, Math.PI * 2);
      } else {
        ctx.ellipse(136, 83, 6.5, 11, 0.3, 0, Math.PI * 2);
      }
      ctx.fill();
      break;
    }

    case 'clawhauser': {
      // Officer Clawhauser blue uniform sleeve + plump spotted cheetah paw waving high
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 14;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(46, 92);
        ctx.lineTo(24, 62);
      } else {
        ctx.moveTo(114, 92);
        ctx.lineTo(136, 62);
      }
      ctx.stroke();

      const px = side === 'left' ? 21 : 139;
      const py = 54;
      ctx.fillStyle = '#fcd34d';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cute pink/brown paw pad & spots
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.arc(px - 3, py - 2, 2.2, 0, Math.PI * 2);
      ctx.arc(px + 3, py - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(px, py + 2.5, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'judy_hopps': {
      // Officer Judy Hopps ZPD navy sleeve + soft grey bunny paw waving
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 9.5;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(56, 94);
        ctx.lineTo(28, 66);
      } else {
        ctx.moveTo(104, 94);
        ctx.lineTo(132, 66);
      }
      ctx.stroke();

      const hx = side === 'left' ? 26 : 134;
      const hy = 62;
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(hx, hy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'minion': {
      // Yellow Minion arm + iconic black gloved hand waving happily
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(48, 92);
        ctx.lineTo(22, 62);
      } else {
        ctx.moveTo(112, 92);
        ctx.lineTo(138, 62);
      }
      ctx.stroke();

      const gx = side === 'left' ? 20 : 140;
      const gy = 58;
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(gx, gy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'pooh': {
      // Short red t-shirt sleeve + plump golden-amber Winnie the Pooh bear arm waving
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 13;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(52, 84);
        ctx.lineTo(24, 62);
      } else {
        ctx.moveTo(108, 84);
        ctx.lineTo(136, 62);
      }
      ctx.stroke();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 14;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(52, 84);
        ctx.lineTo(40, 75);
      } else {
        ctx.moveTo(108, 84);
        ctx.lineTo(120, 75);
      }
      ctx.stroke();

      const px = side === 'left' ? 21 : 139;
      const py = 59;
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(px, py, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'snow_white': {
      // Blue puffed sleeve with red teardrops + graceful fair arm waving
      ctx.strokeStyle = '#fed7aa';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(56, 74);
        ctx.lineTo(26, 54);
      } else {
        ctx.moveTo(104, 74);
        ctx.lineTo(134, 54);
      }
      ctx.stroke();

      // Puffed royal-blue sleeve shoulder cap + red stripe
      const sx = side === 'left' ? 53 : 107;
      ctx.fillStyle = '#1d4ed8';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(sx, 72, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(sx, 72, 3, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(side === 'left' ? 24 : 136, 52, 5.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'elsa': {
      // Sparkling ice-blue sleeve + waving hand with magic ice snowflake orb on left palm
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(58, 80);
        ctx.lineTo(26, 58);
      } else {
        ctx.moveTo(102, 80);
        ctx.lineTo(134, 58);
      }
      ctx.stroke();

      const hx = side === 'left' ? 24 : 136;
      const hy = 56;
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      ctx.fill();

      if (side === 'left') {
        // Luminous ice snowflake sparkle
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(hx - Math.cos(ang) * 9, hy - 14 - Math.sin(ang) * 9);
          ctx.lineTo(hx + Math.cos(ang) * 9, hy - 14 + Math.sin(ang) * 9);
          ctx.stroke();
        }
      }
      break;
    }

    case 'donald': {
      // Blue sailor sleeve with gold cuff band + fluffy white duck hand waving
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 10;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(54, 86);
        ctx.lineTo(28, 60);
      } else {
        ctx.moveTo(106, 86);
        ctx.lineTo(132, 60);
      }
      ctx.stroke();

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(30, 68);
        ctx.lineTo(38, 60);
      } else {
        ctx.moveTo(130, 68);
        ctx.lineTo(122, 60);
      }
      ctx.stroke();

      const dx = side === 'left' ? 24 : 136;
      const dy = 56;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(dx, dy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'minnie': {
      // Pink puffed sleeve + dark arm + crisp white gloved Mickey-style waving hand
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(56, 86);
        ctx.lineTo(26, 58);
      } else {
        ctx.moveTo(104, 86);
        ctx.lineTo(134, 58);
      }
      ctx.stroke();

      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(side === 'left' ? 54 : 106, 84, 8, 0, Math.PI * 2);
      ctx.fill();

      const gx = side === 'left' ? 23 : 137;
      const gy = 55;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(gx, gy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'nick_wilde': {
      // Hawaiian shirt sleeve + reddish-orange fox arm waving
      ctx.strokeStyle = '#ea580c';
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(56, 88);
        ctx.lineTo(26, 62);
      } else {
        ctx.moveTo(104, 88);
        ctx.lineTo(134, 62);
      }
      ctx.stroke();

      ctx.strokeStyle = '#f9a8d4';
      ctx.lineWidth = 11;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(56, 88);
        ctx.lineTo(44, 78);
      } else {
        ctx.moveTo(104, 88);
        ctx.lineTo(116, 78);
      }
      ctx.stroke();

      const nx = side === 'left' ? 23 : 137;
      const ny = 59;
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(nx, ny, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'hoppers': {
      // Plump golden-caramel beaver paws waving cheerfully
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 11;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(48, 88);
        ctx.lineTo(24, 64);
      } else {
        ctx.moveTo(112, 88);
        ctx.lineTo(136, 64);
      }
      ctx.stroke();

      ctx.fillStyle = '#92400e';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(side === 'left' ? 22 : 138, 61, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'mickey': {
      // Classic black arm + crisp oversized white Mickey glove waving cheerfully
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 7;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(54, 86);
        ctx.lineTo(24, 56);
      } else {
        ctx.moveTo(106, 86);
        ctx.lineTo(136, 56);
      }
      ctx.stroke();

      const mx = side === 'left' ? 21 : 139;
      const my = 52;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function drawCharacterBody(ctx: CanvasRenderingContext2D, id: SpongeBobCharacterId, size: number): void {
  const s = size / 160;
  ctx.save();
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (id) {
    case 'spongebob': {
      // Yellow wavy sponge torso
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(42, 22, 76, 74, 10);
      ctx.fill();
      ctx.stroke();

      // Sponge pores
      ctx.fillStyle = '#a3a322';
      for (const [px, py, r] of [
        [52, 34, 4],
        [106, 36, 4.5],
        [50, 74, 3.5],
        [109, 70, 4],
        [98, 86, 3],
      ]) {
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Big eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(67, 50, 13, 0, Math.PI * 2);
      ctx.arc(93, 50, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(69, 50, 6.5, 0, Math.PI * 2);
      ctx.arc(91, 50, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(69, 50, 3, 0, Math.PI * 2);
      ctx.arc(91, 50, 3, 0, Math.PI * 2);
      ctx.fill();

      // Smile & buck teeth with crisp dark cutout gap
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(80, 62, 20, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(72, 79, 7, 9);
      ctx.fillRect(81, 79, 7, 9);

      // White shirt & brown pants separated by a crisp dark belt line
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(43, 96, 74, 13);
      ctx.fillStyle = '#09090b';
      ctx.fillRect(43, 108, 74, 3);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(43, 111, 74, 17);

      // Bright red tie
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(80, 96);
      ctx.lineTo(86, 108);
      ctx.lineTo(80, 122);
      ctx.lineTo(74, 108);
      ctx.closePath();
      ctx.fill();

      // Legs
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(64, 128);
      ctx.lineTo(54, 146);
      ctx.moveTo(96, 128);
      ctx.lineTo(106, 146);
      ctx.stroke();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(52, 148, 6, 0, Math.PI * 2);
      ctx.arc(108, 148, 6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'patrick': {
      // Coral pink pointy starfish torso
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.moveTo(80, 12);
      ctx.quadraticCurveTo(104, 52, 108, 122);
      ctx.lineTo(52, 122);
      ctx.quadraticCurveTo(56, 52, 80, 12);
      ctx.closePath();
      ctx.fill();

      // Eyes & cheerful laugh
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(71, 48, 7, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(89, 48, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(72, 49, 3.5, 0, Math.PI * 2);
      ctx.arc(88, 49, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#881337';
      ctx.beginPath();
      ctx.arc(80, 68, 14, 0, Math.PI);
      ctx.fill();

      // Lime green shorts with purple flowers
      ctx.fillStyle = '#a3e635';
      ctx.fillRect(51, 106, 58, 26);
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(64, 118, 5, 0, Math.PI * 2);
      ctx.arc(95, 115, 5, 0, Math.PI * 2);
      ctx.fill();

      // Pink legs
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(58, 132, 14, 18);
      ctx.fillRect(88, 132, 14, 18);
      break;
    }

    case 'squidward': {
      // Bulbous teal dome head
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.ellipse(80, 38, 28, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(67, 46, 26, 28);

      // Big eyes with crisp dark pupils
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(71, 46, 8, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(89, 46, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.fillRect(69, 44, 4, 6);
      ctx.fillRect(87, 44, 4, 6);

      // Drooping Squidward nose with dark outline
      ctx.fillStyle = '#2dd4bf';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(80, 60, 8, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden brown shirt
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.roundRect(62, 74, 36, 36, 6);
      ctx.fill();

      // 4 tentacles
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(70, 110);
      ctx.lineTo(66, 148);
      ctx.moveTo(77, 110);
      ctx.lineTo(77, 150);
      ctx.moveTo(85, 110);
      ctx.lineTo(86, 150);
      ctx.moveTo(92, 110);
      ctx.lineTo(96, 148);
      ctx.stroke();
      break;
    }

    case 'mr_krabs': {
      // Tall eye stalks
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(70, 48);
      ctx.lineTo(66, 20);
      ctx.moveTo(90, 48);
      ctx.lineTo(94, 20);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(66, 22, 6, 0, Math.PI * 2);
      ctx.arc(94, 22, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(66, 22, 2.5, 0, Math.PI * 2);
      ctx.arc(94, 22, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Wide red crab head/chest
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(80, 66, 32, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // Big white grin
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(60, 60, 40, 14, 5);
      ctx.fill();
      ctx.stroke();

      // Light blue shirt, dark blue pants & gold belt buckle
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(54, 86, 52, 20);
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(54, 106, 52, 22);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(72, 105, 16, 10);

      // Crab legs
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(64, 128);
      ctx.lineTo(62, 146);
      ctx.moveTo(96, 128);
      ctx.lineTo(98, 146);
      ctx.stroke();
      break;
    }

    case 'sandy': {
      // Fluffy bushy squirrel tail curling behind her left hip (matching reference image)
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(56, 110);
      ctx.bezierCurveTo(28, 116, 20, 92, 34, 78);
      ctx.bezierCurveTo(44, 72, 54, 84, 58, 98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Translucent ice-blue glass diving helmet dome
      ctx.fillStyle = 'rgba(147, 210, 252, 0.62)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(80, 44, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rounded squirrel ears on head inside helmet
      ctx.fillStyle = '#b45309';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(65, 31, 5.5, 0, Math.PI * 2);
      ctx.arc(95, 31, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Squirrel brown head & warm tan smiling cheeks
      ctx.beginPath();
      ctx.arc(80, 44, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(80, 52, 16.5, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Big expressive white cartoon eyes + pupils + cute pink nose + buck tooth
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(74, 41, 6, 0, Math.PI * 2);
      ctx.arc(86, 41, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(75, 41, 2.3, 0, Math.PI * 2);
      ctx.arc(85, 41, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.ellipse(80, 48, 3.2, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(80, 50, 9.5, 0.25, Math.PI - 0.25);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(77.5, 57, 5, 4.5);

      // Five-petal pink flower with yellow center on upper-left of helmet
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2 - 0.3;
        ctx.beginPath();
        ctx.arc(54 + Math.cos(ang) * 6.5, 22 + Math.sin(ang) * 6.5, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(54, 22, 4, 0, Math.PI * 2);
      ctx.fill();

      // White silver-rimmed astronaut suit neck collar + clean boxy white torso
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(56, 72, 48, 46, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.ellipse(80, 72, 24, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Suit vertical zipper & gold-yellow acorn badge on right chest
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(80, 78);
      ctx.lineTo(80, 114);
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6;
      ctx.fillRect(88, 84, 12, 13);
      ctx.strokeRect(88, 84, 12, 13);
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.arc(94, 91, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // White legs into clunky grey rounded space boots with red circle accent
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(62, 118, 12, 8);
      ctx.fillRect(86, 118, 12, 8);

      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(54, 124, 26, 22, 7);
      ctx.roundRect(82, 124, 26, 22, 7);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(62, 136, 3.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'mrs_puff': {
      // Fluffy tan pufferfish round body
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(80, 74, 44, 42, 0, 0, Math.PI * 2);
      ctx.fill();

      // Brown puffer spots
      ctx.fillStyle = '#b45309';
      for (const [sx, sy] of [
        [52, 62],
        [108, 62],
        [58, 88],
        [102, 88],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Blonde curls & blue sailor hat
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.ellipse(80, 34, 28, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(68, 20, 24, 12);

      // Eyes & pursed lips
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(69, 58, 8, 0, Math.PI * 2);
      ctx.arc(91, 58, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(70, 58, 3, 0, Math.PI * 2);
      ctx.arc(90, 58, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.arc(80, 72, 6, 0, Math.PI * 2);
      ctx.fill();

      // Blue sailor collar & bright red skirt
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(42, 88, 76, 16);
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(36, 104);
      ctx.lineTo(124, 104);
      ctx.lineTo(114, 130);
      ctx.lineTo(46, 130);
      ctx.closePath();
      ctx.fill();

      // Red shoes
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(62, 130, 8, 18);
      ctx.fillRect(90, 130, 8, 18);
      break;
    }

    case 'gary': {
      // Sky blue snail body
      ctx.fillStyle = '#7dd3fc';
      ctx.beginPath();
      ctx.roundRect(36, 108, 92, 24, 12);
      ctx.fill();

      // Pink snail shell with crimson spiral
      ctx.fillStyle = '#f9a8d4';
      ctx.beginPath();
      ctx.arc(68, 86, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#be123c';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(68, 86, 18, 0, Math.PI * 1.6);
      ctx.stroke();
      break;
    }

    case 'plankton': {
      // Teal oval body
      ctx.fillStyle = '#2dd4bf';
      ctx.beginPath();
      ctx.ellipse(80, 88, 22, 40, 0, 0, Math.PI * 2);
      ctx.fill();

      // Single giant yellow eye + red pupil
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(80, 74, 13, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(80, 74, 6, 0, Math.PI * 2);
      ctx.fill();

      // Evil-happy wide toothy grin
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(80, 96, 13, 0, Math.PI);
      ctx.fill();

      // Legs
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(70, 126);
      ctx.lineTo(66, 148);
      ctx.moveTo(90, 126);
      ctx.lineTo(94, 148);
      ctx.stroke();
      break;
    }

    case 'pearl': {
      // Swooping golden-blonde ponytail hanging far out to the upper-left behind her temple
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(41, 32);
      ctx.bezierCurveTo(22, 22, 14, 34, 24, 48);
      ctx.bezierCurveTo(28, 54, 38, 52, 42, 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Iconic asymmetrical cantilevered sperm-whale silhouette:
      // Huge rectangular whale head projecting way out to the right while the slender neck/body stays left!
      ctx.fillStyle = '#b8c6d0';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(37, 34);
      ctx.quadraticCurveTo(78, 11, 131, 11); // Towering high crown sloping up-right
      ctx.quadraticCurveTo(141, 13, 140, 34);
      ctx.lineTo(138, 52); // Blunt squared right whale forehead
      ctx.quadraticCurveTo(134, 60, 88, 62); // Horizontal flat jaw underside returning left!
      ctx.lineTo(82, 100); // Slender tapered chin/throat down to left-aligned waist
      ctx.lineTo(54, 100);
      ctx.lineTo(37, 34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Subtle blowhole cap + vertical whale snout seam
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(110, 10, 8, 3, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(86, 15);
      ctx.quadraticCurveTo(84, 38, 92, 60);
      ctx.stroke();

      // Bright red heart ❤️ on lower-right corner of the giant snout block
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(120, 49);
      ctx.bezierCurveTo(114, 43, 108, 49, 120, 58);
      ctx.bezierCurveTo(132, 49, 126, 43, 120, 49);
      ctx.closePath();
      ctx.fill();

      // Expressive blue eye on upper-left temple
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(51, 39, 5.5, 7.5, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.ellipse(51.5, 39, 2.8, 4.2, -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Cheerful open laughing whale mouth curving down inside the left column
      ctx.fillStyle = '#7f1d1d';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(46, 52);
      ctx.quadraticCurveTo(64, 62, 83, 60);
      ctx.quadraticCurveTo(79, 80, 64, 79);
      ctx.quadraticCurveTo(50, 78, 46, 52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute pink tongue inside mouth + light belly/throat pleats below
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(65, 73, 8.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      for (const px of [60, 66, 72, 78]) {
        ctx.beginPath();
        ctx.moveTo(px, 84);
        ctx.lineTo(px, 95);
        ctx.stroke();
      }

      // Pink 'P' cheerleader top aligned directly under left column (x: 54..84)
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(54, 100);
      ctx.lineTo(84, 100);
      ctx.lineTo(82, 120);
      ctx.lineTo(56, 120);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#be185d';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P', 69, 111);

      // Wavy ruffled magenta cheer skirt
      ctx.fillStyle = '#db2777';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(54, 119);
      ctx.lineTo(84, 119);
      ctx.lineTo(94, 130);
      ctx.quadraticCurveTo(84, 136, 75, 130);
      ctx.quadraticCurveTo(69, 137, 63, 130);
      ctx.quadraticCurveTo(54, 136, 44, 130);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Thin whale-grey legs + cute white heeled go-go boots (shifted under left column)
      ctx.strokeStyle = '#b8c6d0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(63, 132);
      ctx.lineTo(63, 143);
      ctx.moveTo(75, 132);
      ctx.lineTo(75, 143);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      // Left boot + pointed toe
      ctx.beginPath();
      ctx.roundRect(57, 141, 10, 10, 2);
      ctx.lineTo(72, 148);
      ctx.lineTo(72, 152);
      ctx.lineTo(57, 152);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Right boot + pointed toe
      ctx.beginPath();
      ctx.roundRect(70, 141, 10, 10, 2);
      ctx.lineTo(86, 148);
      ctx.lineTo(86, 152);
      ctx.lineTo(70, 152);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'nemo': {
      // Tail fin + dorsal top crest on the right
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(112, 68);
      ctx.quadraticCurveTo(144, 48, 146, 82);
      ctx.quadraticCurveTo(144, 114, 112, 96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top rounded dorsal fins
      ctx.beginPath();
      ctx.ellipse(82, 42, 16, 12, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Main bright coral-orange clownfish body
      ctx.fillStyle = '#ff721c';
      ctx.beginPath();
      ctx.ellipse(72, 82, 42, 33, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Iconic white clownfish stripes with crisp dark outlines
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.5;
      // Head band behind cheeks
      ctx.beginPath();
      ctx.ellipse(82, 82, 8.5, 32, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Narrow peduncle white band near tail
      ctx.beginPath();
      ctx.ellipse(110, 82, 5, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Re-draw coral head mask over front of stripe so face stays open & bright
      ctx.fillStyle = '#ff721c';
      ctx.beginPath();
      ctx.ellipse(58, 82, 26, 28, -0.05, 0, Math.PI * 2);
      ctx.fill();

      // Expressive round cartoon eyes + warm amber irises
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(46, 74, 9, 0, Math.PI * 2);
      ctx.arc(67, 77, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(46, 74, 4.8, 0, Math.PI * 2);
      ctx.arc(66, 77, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(46, 74, 2.4, 0, Math.PI * 2);
      ctx.arc(66, 77, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Bright cheerful clownfish smile
      ctx.fillStyle = '#7c2d12';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(54, 92, 10, 0.15, Math.PI - 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(48, 93, 12, 3);
      break;
    }

    case 'dory': {
      // Bright yellow-gold tail edge peeking behind bottom-right
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(104, 122, 10, 14, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Vibrant royal-blue oval tang body
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(80, 82, 34, 52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Classic black tang palette crown & side sweep (dark charcoal-navy >=0.14 on render)
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(80, 44, 22, 14, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(54, 72, 7, 26, -0.15, 0, Math.PI * 2);
      ctx.ellipse(106, 72, 7, 26, 0.15, 0, Math.PI * 2);
      ctx.fill();

      // Lighter blue forehead bridge
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.ellipse(80, 82, 16, 28, 0, 0, Math.PI * 2);
      ctx.fill();

      // Huge round Dory eyes with vibrant magenta-pink irises
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(65, 68, 12.5, 0, Math.PI * 2);
      ctx.arc(95, 68, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(66, 68, 6.8, 0, Math.PI * 2);
      ctx.arc(94, 68, 6.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(66, 68, 3.4, 0, Math.PI * 2);
      ctx.arc(94, 68, 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Cute freckles & friendly Dory grin
      ctx.fillStyle = '#1d4ed8';
      for (const [fx, fy] of [
        [75, 82],
        [85, 82],
        [80, 86],
      ]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(80, 94, 12, 0.25, Math.PI - 0.25);
      ctx.stroke();
      break;
    }

    case 'clawhauser': {
      // Plump ZPD royal-blue uniform torso
      ctx.fillStyle = '#3b82f6';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(38, 76, 84, 66, 22);
      ctx.fill();
      ctx.stroke();

      // Dark navy tie + gold tie bar + gold ZPD badge
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(80, 78);
      ctx.lineTo(87, 94);
      ctx.lineTo(84, 134);
      ctx.lineTo(80, 140);
      ctx.lineTo(76, 134);
      ctx.lineTo(73, 94);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#facc15';
      ctx.fillRect(73, 110, 14, 4);
      // Police badge
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(100, 96, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rounded cheetah ears
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(54, 30, 8.5, 0, Math.PI * 2);
      ctx.arc(106, 30, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Big round fluffy cheetah head & warm cream chubby cheeks
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.ellipse(80, 56, 33, 27, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.ellipse(80, 64, 27, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      // Signature cheetah spots on crown & cheeks
      ctx.fillStyle = '#92400e';
      for (const [sx, sy, sr] of [
        [60, 38, 2.8],
        [72, 34, 2.5],
        [88, 34, 2.5],
        [100, 38, 2.8],
        [54, 58, 2.6],
        [106, 58, 2.6],
      ]) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expressive happy eyes
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(69, 49, 6.5, 0, Math.PI * 2);
      ctx.arc(91, 49, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(70, 49, 3, 0, Math.PI * 2);
      ctx.arc(90, 49, 3, 0, Math.PI * 2);
      ctx.fill();

      // Triangle nose & beaming toothy grin
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(74, 57);
      ctx.lineTo(86, 57);
      ctx.lineTo(80, 63);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(80, 65, 13, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'judy_hopps': {
      // Tall iconic upright grey bunny ears with pink inner lining & dark tips
      for (const [ex, rot] of [
        [66, -0.18],
        [94, 0.18],
      ] as const) {
        ctx.save();
        ctx.translate(ex, 30);
        ctx.rotate(rot);
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 8.5, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f9a8d4';
        ctx.beginPath();
        ctx.ellipse(0, 3, 4.5, 16, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.ellipse(0, -19, 5.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Bunny head & soft white cheeks
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(80, 64, 22, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.ellipse(80, 71, 18, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Signature large purple bunny eyes
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(71, 61, 6.8, 0, Math.PI * 2);
      ctx.arc(89, 61, 6.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9333ea';
      ctx.beginPath();
      ctx.arc(71.5, 61, 3.8, 0, Math.PI * 2);
      ctx.arc(88.5, 61, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(71.5, 61, 1.9, 0, Math.PI * 2);
      ctx.arc(88.5, 61, 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Cute pink nose & cheerful smile
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(80, 69, 3, 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(80, 73, 7, 0.2, Math.PI - 0.2);
      ctx.stroke();

      // Fluffy grey bunny tail peeking at side
      ctx.fillStyle = '#f1f5f9';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(104, 122, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Fitted ZPD royal-blue police vest over sky-blue shirt + utility belt & gold badge
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(60, 84, 40, 32);
      ctx.fillStyle = '#1d4ed8';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(57, 84, 46, 30, 6);
      ctx.fill();
      ctx.stroke();

      // Police belt & gold badge buckle
      ctx.fillStyle = '#334155';
      ctx.fillRect(57, 113, 46, 7);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(75, 112, 10, 9);

      // Police pants & grey bunny paws
      ctx.fillStyle = '#334155';
      ctx.fillRect(62, 120, 14, 20);
      ctx.fillRect(84, 120, 14, 20);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(67, 143, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(93, 143, 8, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'minion': {
      // Spiky dark hair tufts on crown
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.4;
      for (const [hx1, hy1, hx2, hy2] of [
        [68, 29, 60, 18],
        [75, 27, 72, 15],
        [85, 27, 88, 15],
        [92, 29, 100, 18],
      ]) {
        ctx.beginPath();
        ctx.moveTo(hx1, hy1);
        ctx.lineTo(hx2, hy2);
        ctx.stroke();
      }

      // Smooth bright yellow capsule Minion body
      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.roundRect(48, 27, 64, 101, 31);
      ctx.fill();
      ctx.stroke();

      // Black goggle band across temples
      ctx.fillStyle = '#334155';
      ctx.fillRect(48, 52, 64, 10);

      // Iconic double silver metallic goggles
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(67, 57, 14, 0, Math.PI * 2);
      ctx.arc(93, 57, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Big white sclera, warm brown irises, and charcoal pupils
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(67, 57, 9.5, 0, Math.PI * 2);
      ctx.arc(93, 57, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.arc(68, 57, 5, 0, Math.PI * 2);
      ctx.arc(92, 57, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(68, 57, 2.4, 0, Math.PI * 2);
      ctx.arc(92, 57, 2.4, 0, Math.PI * 2);
      ctx.fill();

      // Cheerful Minion grin
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(80, 75, 11, 0.25, Math.PI - 0.25);
      ctx.stroke();

      // Blue denim overalls + straps + front pocket
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(58, 92, 44, 34, 10);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(80, 114, 32, 16, 0, 0, Math.PI);
      ctx.fill();
      ctx.stroke();

      // Diagonal overall straps
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = '#2563eb';
      ctx.beginPath();
      ctx.moveTo(49, 86);
      ctx.lineTo(64, 96);
      ctx.moveTo(111, 86);
      ctx.lineTo(96, 96);
      ctx.stroke();

      // Pocket emblem
      ctx.fillStyle = '#1d4ed8';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(72, 102, 16, 13, 3);
      ctx.fill();
      ctx.stroke();

      // Stubby denim legs & dark Minion boots
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(64, 127, 11, 11);
      ctx.fillRect(85, 127, 11, 11);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(59, 137, 17, 8, 3);
      ctx.roundRect(84, 137, 17, 8, 3);
      ctx.fill();
      break;
    }

    case 'pooh': {
      // Round golden bear ears
      ctx.fillStyle = '#f59e0b';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(58, 32, 9.5, 0, Math.PI * 2);
      ctx.arc(102, 32, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Plump golden-honey bear head & chubby lower body
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.ellipse(80, 108, 34, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(80, 56, 28, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Iconic bright red Pooh t-shirt hugging chest
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(48, 76, 64, 30, 12);
      ctx.fill();
      ctx.stroke();

      // Friendly bear eyes, dark nose & warm grin
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(69, 50, 3.2, 0, Math.PI * 2);
      ctx.arc(91, 50, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(80, 57, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(80, 60, 12, 0.25, Math.PI - 0.25);
      ctx.stroke();

      // Bear feet
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(63, 140, 10, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(97, 140, 10, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'snow_white': {
      // Tall white stand-up Snow White collar framing neck
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(54, 62);
      ctx.quadraticCurveTo(44, 42, 60, 48);
      ctx.lineTo(100, 48);
      ctx.quadraticCurveTo(116, 42, 106, 62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Raven-black wavy bob hair + red headband & cute bow
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(80, 40, 26, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(80, 42, 21, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.ellipse(88, 22, 6.5, 4, -0.3, 0, Math.PI * 2);
      ctx.ellipse(96, 25, 6.5, 4, 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Fair smiling princess face
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(80, 46, 17, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(73, 44, 2.6, 0, Math.PI * 2);
      ctx.arc(87, 44, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(80, 52, 5.5, 0.1, Math.PI - 0.1);
      ctx.fill();

      // Royal-blue princess bodice + flowing golden butter-yellow gown
      ctx.fillStyle = '#1d4ed8';
      ctx.beginPath();
      ctx.moveTo(60, 64);
      ctx.lineTo(100, 64);
      ctx.lineTo(94, 92);
      ctx.lineTo(66, 92);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(66, 92);
      ctx.lineTo(94, 92);
      ctx.quadraticCurveTo(116, 124, 122, 146);
      ctx.lineTo(38, 146);
      ctx.quadraticCurveTo(44, 124, 66, 92);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'elsa': {
      // Swept platinum-blonde crown + iconic long braid over shoulder
      ctx.fillStyle = '#fef3c7';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(80, 38, 22, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Fair face + bright ice-blue eyes + pink smile
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(80, 48, 16, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(73, 46, 3.2, 0, Math.PI * 2);
      ctx.arc(87, 46, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(73, 46, 1.5, 0, Math.PI * 2);
      ctx.arc(87, 46, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(80, 55, 5, 0.1, Math.PI - 0.1);
      ctx.fill();

      // Sparkling ice-blue Elsa bodice & frosted flowing gown
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(62, 68);
      ctx.lineTo(98, 68);
      ctx.lineTo(94, 96);
      ctx.lineTo(66, 96);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#7dd3fc';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(66, 96);
      ctx.lineTo(94, 96);
      ctx.lineTo(114, 146);
      ctx.lineTo(46, 146);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Thick braided blonde ponytail draped down her chest
      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1.6;
      for (const [bx, by, r] of [
        [95, 56, 6.5],
        [97, 68, 6],
        [95, 79, 5.5],
        [93, 89, 5],
        [91, 99, 4.5],
      ]) {
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }

    case 'donald': {
      // Blue sailor cap + trailing black ribbon
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#1e3a8a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(80, 26, 21, 9, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(96, 26);
      ctx.lineTo(112, 34);
      ctx.lineTo(106, 40);
      ctx.closePath();
      ctx.fill();

      // White feathery round duck head
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(80, 50, 24, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Big expressive blue eyes + wide bright orange duck beak
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.ellipse(72, 44, 4.5, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(88, 44, 4.5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(72, 45, 2.2, 0, Math.PI * 2);
      ctx.arc(88, 45, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fb923c';
      ctx.strokeStyle = '#c2410c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(80, 61, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Blue sailor shirt with gold trim & iconic bright red bow tie
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.roundRect(54, 72, 52, 36, 12);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.fillRect(58, 102, 44, 4);

      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(80, 82);
      ctx.lineTo(66, 74);
      ctx.lineTo(66, 90);
      ctx.closePath();
      ctx.moveTo(80, 82);
      ctx.lineTo(94, 74);
      ctx.lineTo(94, 90);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(80, 82, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // White fluffy duck bottom & bright orange webbed feet
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(80, 118, 25, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.ellipse(66, 140, 12, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(94, 140, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'minnie': {
      // Classic round black mouse ears
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(54, 30, 16, 0, Math.PI * 2);
      ctx.arc(106, 30, 16, 0, Math.PI * 2);
      ctx.fill();

      // Big iconic pink polka-dot Minnie bow between ears
      ctx.fillStyle = '#f472b6';
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(68, 28, 12, 8, -0.25, 0, Math.PI * 2);
      ctx.ellipse(92, 28, 12, 8, 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(80, 29, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (const [dx, dy] of [
        [66, 27],
        [94, 27],
        [80, 29],
      ]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dark head + warm peach heart-mask face
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(80, 54, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(73, 52, 8.5, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(87, 52, 8.5, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(80, 64, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Expressive mouse eyes, black nose & warm smile
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(74, 50, 4, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(86, 50, 4, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(74, 51, 2.2, 0, Math.PI * 2);
      ctx.arc(86, 51, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(80, 58, 5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(80, 62, 10, 0.2, Math.PI - 0.2);
      ctx.stroke();

      // Flared pink polka-dot Minnie dress & cute pink shoes
      ctx.fillStyle = '#ec4899';
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(64, 76);
      ctx.lineTo(96, 76);
      ctx.lineTo(112, 122);
      ctx.lineTo(48, 122);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      for (const [px, py] of [
        [70, 96],
        [88, 94],
        [63, 112],
        [80, 110],
        [97, 113],
      ]) {
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(71, 122);
      ctx.lineTo(71, 138);
      ctx.moveTo(89, 122);
      ctx.lineTo(89, 138);
      ctx.stroke();

      ctx.fillStyle = '#f472b6';
      ctx.beginPath();
      ctx.ellipse(67, 142, 9, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(93, 142, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'nick_wilde': {
      // Fluffy bushy reddish-orange & cream-tipped fox tail peeking behind hip
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(96, 118);
      ctx.bezierCurveTo(132, 124, 142, 94, 122, 80);
      ctx.bezierCurveTo(110, 74, 100, 94, 96, 108);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(124, 84, 7, 0, Math.PI * 2);
      ctx.fill();

      // Tall pointed fox ears
      for (const [ex, rot] of [
        [62, -0.25],
        [98, 0.25],
      ] as const) {
        ctx.save();
        ctx.translate(ex, 30);
        ctx.rotate(rot);
        ctx.fillStyle = '#ea580c';
        ctx.strokeStyle = '#7c2d12';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, 14);
        ctx.lineTo(0, -18);
        ctx.lineTo(10, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.moveTo(-5, 10);
        ctx.lineTo(0, -10);
        ctx.lineTo(5, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Sly friendly orange fox head + cream cheek tufts
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.ellipse(80, 56, 24, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.ellipse(80, 64, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      // Iconic green Nick Wilde eyes + dark fox snout nose & smirk
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(71, 52, 5.5, 0, Math.PI * 2);
      ctx.arc(89, 52, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#16a34a';
      ctx.beginPath();
      ctx.arc(71.5, 52, 3.2, 0, Math.PI * 2);
      ctx.arc(88.5, 52, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(80, 60, 4.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(80, 63, 9, 0.25, Math.PI - 0.25);
      ctx.stroke();

      // Relaxed rose-pink Aloha Hawaiian shirt + tropical leaf tie & khaki slacks
      ctx.fillStyle = '#f9a8d4';
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(57, 76, 46, 42, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.moveTo(80, 78);
      ctx.lineTo(85, 96);
      ctx.lineTo(80, 114);
      ctx.lineTo(75, 96);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(62, 118, 15, 24);
      ctx.fillRect(83, 118, 15, 24);
      break;
    }

    case 'hoppers': {
      // Flat cross-hatched dark brown beaver tail peeking cleanly at side
      ctx.fillStyle = '#78350f';
      ctx.strokeStyle = '#451a03';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(116, 112, 18, 10, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Small rounded beaver ears
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(54, 42, 8, 0, Math.PI * 2);
      ctx.arc(106, 42, 8, 0, Math.PI * 2);
      ctx.fill();

      // Plump chubby caramel-gold Hoppers beaver body
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(80, 88, 38, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Warm cream belly & cheerful cheeks
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.ellipse(80, 102, 24, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(80, 74, 24, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Big joyful round eyes
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(68, 56, 9, 0, Math.PI * 2);
      ctx.arc(92, 56, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(69, 56, 4, 0, Math.PI * 2);
      ctx.arc(91, 56, 4, 0, Math.PI * 2);
      ctx.fill();

      // Cute brown nose + iconic happy open smile with two big white buck teeth
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.ellipse(80, 67, 6.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.arc(80, 72, 12, 0.1, Math.PI - 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(74, 72, 5.5, 7);
      ctx.fillRect(80.5, 72, 5.5, 7);

      // Stubby beaver feet
      ctx.fillStyle = '#92400e';
      ctx.beginPath();
      ctx.ellipse(63, 134, 11, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(97, 134, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'mickey': {
      // Iconic big round black Mickey Mouse ears
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(50, 30, 18, 0, Math.PI * 2);
      ctx.arc(110, 30, 18, 0, Math.PI * 2);
      ctx.fill();

      // Dark head + classic warm peach Mickey face mask
      ctx.beginPath();
      ctx.arc(80, 56, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.ellipse(72, 53, 9, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(88, 53, 9, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(80, 67, 20, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Vertical oval eyes, black button nose & beaming smile with red tongue
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(73, 52, 4.5, 8.5, 0, 0, Math.PI * 2);
      ctx.ellipse(87, 52, 4.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.ellipse(73.5, 54, 2.4, 4.2, 0, 0, Math.PI * 2);
      ctx.ellipse(86.5, 54, 2.4, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.ellipse(80, 62, 6.2, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.arc(80, 67, 11, 0.15, Math.PI - 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(80, 74, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dark torso + bright red shorts with two crisp white oval buttons
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(62, 78, 36, 22, 8);
      ctx.fill();

      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#991b1b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(57, 94, 46, 28, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(71, 106, 4.5, 7.5, 0, 0, Math.PI * 2);
      ctx.ellipse(89, 106, 4.5, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Legs + iconic chunky golden-yellow Mickey shoes
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(68, 122);
      ctx.lineTo(66, 136);
      ctx.moveTo(92, 122);
      ctx.lineTo(94, 136);
      ctx.stroke();

      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#ca8a04';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(61, 141, 12, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(99, 141, 12, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export interface CharacterParticleBuffer {
  positions: Float32Array;
  colors: Float32Array;
  /** Per-particle limb tag: -1 = left waving limb, 0 = body, +1 = right waving limb */
  limbSides: Int8Array;
}

export interface CharacterFrameMotion {
  swayX: number;
  hopY: number;
  tiltCos: number;
  tiltSin: number;
  leftWaveCos: number;
  leftWaveSin: number;
  rightWaveCos: number;
  rightWaveSin: number;
  leftPivotX: number;
  leftPivotY: number;
  rightPivotX: number;
  rightPivotY: number;
}

/**
 * Precomputes per-character dance bounce, body sway tilt, and left/right arm waving rotation
 * once per frame so updating thousands of particles stays fast and lock-free.
 */
export function computeCharacterFrameMotion(
  id: SpongeBobCharacterId,
  charIndex: number,
  timeSec: number
): CharacterFrameMotion {
  const kin = getCharacterKinematics(id);
  const phase = charIndex * 0.85;

  const hopY = Math.abs(Math.sin(timeSec * 3.8 + phase)) * kin.hopAmp;
  const swayX = Math.sin(timeSec * 2.3 + phase * 1.15) * kin.swayAmp;
  const tiltAngle = Math.sin(timeSec * 2.6 + phase) * 0.085;

  const leftWaveAngle = Math.sin(timeSec * kin.waveSpeed + phase) * kin.waveAmp;
  const rightWaveAngle = -Math.sin(timeSec * kin.waveSpeed + phase + 0.45) * kin.waveAmp;

  return {
    swayX,
    hopY,
    tiltCos: Math.cos(tiltAngle),
    tiltSin: Math.sin(tiltAngle),
    leftWaveCos: Math.cos(leftWaveAngle),
    leftWaveSin: Math.sin(leftWaveAngle),
    rightWaveCos: Math.cos(rightWaveAngle),
    rightWaveSin: Math.sin(rightWaveAngle),
    leftPivotX: kin.leftPivot.x,
    leftPivotY: kin.leftPivot.y,
    rightPivotX: kin.rightPivot.x,
    rightPivotY: kin.rightPivot.y,
  };
}

/**
 * Applies waving limb pivot rotation and whole-character dance sway/hop to a normalized character point.
 */
export function applyCharacterFrameMotion(
  localX: number,
  localY: number,
  limbSide: number,
  m: CharacterFrameMotion
): { x: number; y: number } {
  let x = localX;
  let y = localY;

  if (limbSide < 0) {
    const dx = x - m.leftPivotX;
    const dy = y - m.leftPivotY;
    x = m.leftPivotX + dx * m.leftWaveCos - dy * m.leftWaveSin;
    y = m.leftPivotY + dx * m.leftWaveSin + dy * m.leftWaveCos;
  } else if (limbSide > 0) {
    const dx = x - m.rightPivotX;
    const dy = y - m.rightPivotY;
    x = m.rightPivotX + dx * m.rightWaveCos - dy * m.rightWaveSin;
    y = m.rightPivotY + dx * m.rightWaveSin + dy * m.rightWaveCos;
  }

  // Cheerful whole-body sway & hop
  const rx = x * m.tiltCos - y * m.tiltSin + m.swayX;
  const ry = x * m.tiltSin + y * m.tiltCos + m.hopY;
  return { x: rx, y: ry };
}

/**
 * Renders a SpongeBob character silhouette + waving limbs onto offscreen canvases and extracts
 * `particleCount` well-spaced colored particle coordinates normalized to [-0.5..0.5].
 */
export function sampleSpongeBobCharacterParticles(
  spec: SpongeBobCharacterSpec,
  particleCount: number,
  seed = 100
): CharacterParticleBuffer {
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const limbSides = new Int8Array(particleCount);
  const rng = createSeededRng(seed);

  if (typeof document === 'undefined') {
    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const ang = (i / particleCount) * Math.PI * 2;
      const rad = 0.2 + rng() * 0.28;
      positions[i3] = Math.cos(ang) * rad;
      positions[i3 + 1] = Math.sin(ang) * rad;
      positions[i3 + 2] = (rng() - 0.5) * 0.08;
      colors[i3] = 1.2;
      colors[i3 + 1] = 0.95;
      colors[i3 + 2] = 0.4;
      limbSides[i] = i % 5 === 0 ? -1 : i % 5 === 1 ? 1 : 0;
    }
    return { positions, colors, limbSides };
  }

  const size = 180;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { positions, colors, limbSides };

  ctx.clearRect(0, 0, size, size);
  drawCharacterLimb(ctx, spec.id, size, 'left');
  const leftImg = ctx.getImageData(0, 0, size, size).data;

  ctx.clearRect(0, 0, size, size);
  drawCharacterLimb(ctx, spec.id, size, 'right');
  const rightImg = ctx.getImageData(0, 0, size, size).data;

  ctx.clearRect(0, 0, size, size);
  drawCharacterLimb(ctx, spec.id, size, 'left');
  drawCharacterLimb(ctx, spec.id, size, 'right');
  drawCharacterBody(ctx, spec.id, size);
  const fullImg = ctx.getImageData(0, 0, size, size).data;

  const hits: Array<{
    x: number;
    y: number;
    r: number;
    g: number;
    b: number;
    lum: number;
    limbSide: number;
  }> = [];
  const step = 2;

  for (let py = 0; py < size; py += step) {
    for (let px = 0; px < size; px += step) {
      const idx = (py * size + px) * 4;
      const alpha = fullImg[idx + 3];
      if (alpha > 85) {
        const rawR = fullImg[idx] / 255;
        const rawG = fullImg[idx + 1] / 255;
        const rawB = fullImg[idx + 2] / 255;
        const lum = 0.299 * rawR + 0.587 * rawG + 0.114 * rawB;

        // Lift pitch-black strokes/pupils/ears gently to readable charcoal-navy so they never punch dark holes
        const liftR = Math.max(rawR, 0.18);
        const liftG = Math.max(rawG, 0.20);
        const liftB = Math.max(rawB, 0.26);

        let limbSide = 0;
        if (leftImg[idx + 3] > 90) limbSide = -1;
        else if (rightImg[idx + 3] > 90) limbSide = 1;

        const maxCh = Math.max(liftR, liftG, liftB, 0.001);
        const capScale = maxCh > 0.86 ? 0.86 / maxCh : 1.0;
        hits.push({
          x: px / size - 0.5,
          y: 0.5 - py / size,
          r: liftR * capScale,
          g: liftG * capScale,
          b: liftB * capScale,
          lum,
          limbSide,
        });
      }
    }
  }

  if (hits.length === 0) return { positions, colors, limbSides };

  // If hits ever exceed budget, shuffle first so downsampling never leaves periodic stripe holes
  if (hits.length > particleCount) {
    for (let i = hits.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = hits[i];
      hits[i] = hits[j];
      hits[j] = tmp;
    }
  }

  const halfCellOffset = step / size * 0.5;

  // Deterministic uniform coverage: emit 100% of sampled pixels first, then fill diamond interstitial gaps
  for (let i = 0; i < particleCount; i++) {
    const pickIdx =
      hits.length > particleCount
        ? Math.min(hits.length - 1, Math.floor((i * hits.length) / particleCount))
        : i % hits.length;
    const pick = hits[pickIdx];
    const isInterstitialFill = hits.length <= particleCount && i >= hits.length;
    const jitter = isInterstitialFill ? 0.005 : 0.0016;
    const diagNudge = isInterstitialFill ? halfCellOffset : 0;
    const i3 = i * 3;
    positions[i3] = pick.x + diagNudge + (rng() - 0.5) * jitter;
    positions[i3 + 1] = pick.y - diagNudge + (rng() - 0.5) * jitter;
    // Keep bright fill cohesive on the main plane and place dark facial features subtly forward without random z-fighting
    positions[i3 + 2] = pick.lum < 0.25 ? 0.012 : (rng() - 0.5) * 0.008;
    colors[i3] = pick.r;
    colors[i3 + 1] = pick.g;
    colors[i3 + 2] = pick.b;
    limbSides[i] = pick.limbSide;
  }

  return { positions, colors, limbSides };
}
