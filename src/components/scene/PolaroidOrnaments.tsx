import { useMemo, useRef, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { PolaroidMemorySpec, stepWeightedProgress } from '@/src/cake/cakeLogic';
import { USER_PORTRAIT_URL } from '@/src/cake/portraitParticles';
import {
  createPolaroidBackTexture,
  createPolaroidTexture,
  type PolaroidHatType,
} from '@/src/cake/textures';

const PORTRAIT_HAT_ORDER: readonly PolaroidHatType[] = [
  'birthday',
  'chef',
  'bakery',
  'engineer',
  'birthday',
  'bakery',
  'chef',
  'engineer',
];

interface PolaroidOrnamentsProps {
  memories: PolaroidMemorySpec[];
  customImages: Record<number, HTMLImageElement>;
  targetProgress: number;
  onSelectMemory: (memory: PolaroidMemorySpec, previewUrl: string) => void;
  onPreviewMapReady?: (map: Record<number, string>) => void;
}

const _pTarget = new THREE.Vector3();
const _pChaos = new THREE.Vector3();

export function PolaroidOrnaments({
  memories,
  customImages,
  targetProgress,
  onSelectMemory,
  onPreviewMapReady,
}: PolaroidOrnamentsProps) {
  const { gl } = useThree();
  const groupRefs = useRef<Array<THREE.Group | null>>([]);
  const progressRef = useRef(targetProgress);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [realPortraitImg, setRealPortraitImg] = useState<HTMLImageElement | null>(null);

  const maxAniso = useMemo(() => gl.capabilities.getMaxAnisotropy(), [gl]);
  const backTexture = useMemo(() => createPolaroidBackTexture(), []);

  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (alive) setRealPortraitImg(img);
    };
    img.src = USER_PORTRAIT_URL;
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      backTexture.dispose();
    };
  }, [backTexture]);

  // Keep the real portrait untouched and overlay Birthday, Chef, Bakery, or Engineer hats
  const sharedVariantAssets = useMemo(() => {
    const templateSpec = memories[0] ?? {
      id: 0,
      title: 'Happy Birthday',
      subtitle: 'Make a wish',
      dateLabel: '',
      theme: 'cake' as const,
      chaosPos: { x: 0, y: 0, z: 0 },
      targetPos: { x: 0, y: 0, z: 0 },
      chaosRot: { x: 0, y: 0, z: 0 },
      targetRot: { x: 0, y: 0, z: 0 },
    };
    return {
      none: createPolaroidTexture(templateSpec, maxAniso, realPortraitImg, undefined, 'none'),
      birthday: createPolaroidTexture(templateSpec, maxAniso, realPortraitImg, undefined, 'birthday'),
      chef: createPolaroidTexture(templateSpec, maxAniso, realPortraitImg, undefined, 'chef'),
      bakery: createPolaroidTexture(templateSpec, maxAniso, realPortraitImg, undefined, 'bakery'),
      engineer: createPolaroidTexture(templateSpec, maxAniso, realPortraitImg, undefined, 'engineer'),
    };
  }, [memories, maxAniso, realPortraitImg]);

  const polaroidAssets = useMemo(() => {
    return memories.map((m, idx) => {
      const customImg = customImages[m.id] ?? null;
      if (customImg) return createPolaroidTexture(m, maxAniso, customImg);
      const hatType = PORTRAIT_HAT_ORDER[idx % PORTRAIT_HAT_ORDER.length];
      return sharedVariantAssets[hatType];
    });
  }, [memories, customImages, maxAniso, sharedVariantAssets]);

  useEffect(() => {
    if (onPreviewMapReady) {
      const map: Record<number, string> = {};
      memories.forEach((m, i) => {
        map[m.id] = polaroidAssets[i].dataUrl;
      });
      onPreviewMapReady(map);
    }
    return () => {
      const disposed = new Set<THREE.CanvasTexture>();
      polaroidAssets.forEach((a) => {
        if (!disposed.has(a.texture)) {
          disposed.add(a.texture);
          a.texture.dispose();
        }
      });
    };
  }, [polaroidAssets, memories, onPreviewMapReady]);

  useEffect(() => {
    document.body.style.cursor = hoveredId !== null ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hoveredId]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    progressRef.current = stepWeightedProgress(progressRef.current, targetProgress, 'light', delta);
    const p = progressRef.current;
    const easeP = p * p * (3 - 2 * p);

    for (let i = 0; i < memories.length; i++) {
      const grp = groupRefs.current[i];
      if (!grp) continue;
      const spec = memories[i];

      _pTarget.set(spec.targetPos.x, spec.targetPos.y, spec.targetPos.z);
      _pChaos.set(spec.chaosPos.x, spec.chaosPos.y, spec.chaosPos.z);
      grp.position.lerpVectors(_pTarget, _pChaos, easeP);

      // Gentle buoyant sway around the cake
      grp.position.y += Math.sin(t * 1.3 + i * 0.7) * (0.05 + easeP * 0.22);

      grp.rotation.set(
        THREE.MathUtils.lerp(spec.targetRot.x, spec.chaosRot.x + Math.sin(t * 0.6 + i) * 0.2, easeP),
        THREE.MathUtils.lerp(spec.targetRot.y, spec.chaosRot.y + t * 0.14 * easeP, easeP),
        THREE.MathUtils.lerp(spec.targetRot.z, spec.chaosRot.z, easeP)
      );

      const targetScale = hoveredId === spec.id ? 1.16 : 1.0;
      const curScale = grp.scale.x;
      const nextScale = THREE.MathUtils.damp(curScale, targetScale, 10, delta);
      grp.scale.setScalar(nextScale);
    }
  });

  return (
    <group>
      {memories.map((spec, idx) => (
        <group
          key={spec.id}
          ref={(el) => {
            groupRefs.current[idx] = el;
          }}
          position={[spec.targetPos.x, spec.targetPos.y, spec.targetPos.z]}
          rotation={[spec.targetRot.x, spec.targetRot.y, spec.targetRot.z]}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHoveredId(spec.id);
          }}
          onPointerOut={(e) => {
            e.stopPropagation();
            setHoveredId((prev) => (prev === spec.id ? null : prev));
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelectMemory(spec, polaroidAssets[idx].dataUrl);
          }}
        >
          {/* Crisp beveled Polaroid card body */}
          <mesh>
            <boxGeometry args={[0.98, 1.18, 0.035]} />
            <meshStandardMaterial color="#f8f1e0" roughness={0.6} metalness={0.05} />
          </mesh>

          {/* Front Polaroid photo & caption print */}
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[0.94, 1.14]} />
            <meshStandardMaterial
              map={polaroidAssets[idx].texture}
              roughness={0.35}
              metalness={0.05}
            />
          </mesh>

          {/* Back archival cardstock with gold foil crest */}
          <mesh position={[0, 0, -0.02]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.94, 1.14]} />
            <meshStandardMaterial map={backTexture} roughness={0.55} metalness={0.08} />
          </mesh>

          {/* Top gilded brass clip clasp */}
          <mesh position={[0, 0.61, 0]}>
            <boxGeometry args={[0.24, 0.1, 0.07]} />
            <meshStandardMaterial color="#e6c667" roughness={0.18} metalness={0.94} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
