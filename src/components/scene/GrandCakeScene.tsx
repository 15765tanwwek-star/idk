import { memo, type MutableRefObject, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CameraOffsetAngles, PolaroidMemorySpec } from '@/src/cake/cakeLogic';
import { IntroPhase, isCakeRevealed } from '@/src/cake/introSequence';
import { detectSoftwareWebGL } from '@/src/cake/glDetection';
import { CakeParticles } from './CakeParticles';
import { CakeCoreStructure } from './CakeCoreStructure';
import { InstancedOrnaments } from './InstancedOrnaments';
import { PolaroidOrnaments } from './PolaroidOrnaments';
import { IntroGiftBox } from './IntroGiftBox';
import { IntroParticleStage } from './IntroParticleStage';
import { GalaxyAuroraBackdrop } from './GalaxyAuroraBackdrop';
import { CakeEdgeSparklers } from './CakeEdgeSparklers';
import { CakeBalloons } from './CakeBalloons';
import { SkyWavingBear } from './SkyWavingBear';

interface GrandCakeSceneProps {
  introPhase: IntroPhase;
  giftLocked: boolean;
  giftOpening: boolean;
  onOpenGift: () => void;
  targetProgress: number;
  candlesLit: boolean;
  musicActive: boolean;
  autoRotate: boolean;
  handCameraOffsetRef: MutableRefObject<CameraOffsetAngles | null>;
  memories: PolaroidMemorySpec[];
  customImages: Record<number, HTMLImageElement>;
  onSelectMemory: (memory: PolaroidMemorySpec, previewUrl: string) => void;
  onPreviewMapReady: (map: Record<number, string>) => void;
  onBearClick?: (which: 'left' | 'right') => void;
  onCakeClick?: () => void;
}

const INTRO_CAMERA_POS = new THREE.Vector3(0, 4, 20);
const CAKE_ZOOM_START_POS = new THREE.Vector3(0, 4.6, 23.0);
const CAKE_ZOOM_END_POS = new THREE.Vector3(0, 4.15, 19.6);
const TARGET_LOOK_AT = new THREE.Vector3(0, 1.55, 0);
const BASE_POLAR = Math.acos((CAKE_ZOOM_END_POS.y - TARGET_LOOK_AT.y) / CAKE_ZOOM_END_POS.distanceTo(TARGET_LOOK_AT));

function CakeArrivalStage({ children }: { children: React.ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);
  const startPerfRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);

  useEffect(() => {
    startPerfRef.current = performance.now();
    if (groupRef.current) {
      groupRef.current.position.set(0, 1.0, -8);
      groupRef.current.scale.setScalar(0.72);
    }
  }, []);

  useFrame(() => {
    if (!groupRef.current) return;
    const elapsedSec = Math.max(0, (performance.now() - startPerfRef.current) / 1000);
    const rawT = Math.min(1, elapsedSec / 1.15);
    const ease = 1 - Math.pow(1 - rawT, 3);

    groupRef.current.position.z = THREE.MathUtils.lerp(-8, 0, ease);
    groupRef.current.position.y = THREE.MathUtils.lerp(1.0, 0.72, ease);
    groupRef.current.scale.setScalar(THREE.MathUtils.lerp(0.72, 1.0, ease));
  });

  return (
    <group ref={groupRef} position={[0, 1.0, -8]} scale={0.72}>
      {children}
    </group>
  );
}

function SoftwareGlPacer({ enabled }: { enabled: boolean }) {
  const { gl, invalidate } = useThree();

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let timerId = 0;

    const scheduleNext = () => {
      if (!active) return;
      const context = gl.getContext() as WebGL2RenderingContext | null;
      if (context && typeof context.fenceSync === 'function') {
        const sync = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
        context.flush();
        const poll = () => {
          if (!active) {
            if (sync) context.deleteSync(sync);
            return;
          }
          const status = sync ? context.getSyncParameter(sync, context.SYNC_STATUS) : context.SIGNALED;
          if (status === context.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) context.deleteSync(sync);
            timerId = window.setTimeout(() => {
              if (active) {
                invalidate();
                scheduleNext();
              }
            }, 85);
          }
        };
        timerId = window.setTimeout(poll, 5);
      } else {
        timerId = window.setTimeout(() => {
          if (active) {
            invalidate();
            scheduleNext();
          }
        }, 90);
      }
    };

    invalidate();
    scheduleNext();

    return () => {
      active = false;
      window.clearTimeout(timerId);
    };
  }, [enabled, gl, invalidate]);

  return null;
}

function CameraRig({
  cakeVisible,
  autoRotate,
  handCameraOffsetRef,
  isSoftwareGl,
}: {
  cakeVisible: boolean;
  autoRotate: boolean;
  handCameraOffsetRef: MutableRefObject<CameraOffsetAngles | null>;
  isSoftwareGl: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const userDraggingRef = useRef(false);
  const zoomInActiveRef = useRef(false);
  const prevCakeVisibleRef = useRef(cakeVisible);
  const smoothAzimuthRef = useRef(0);
  const smoothPolarRef = useRef(BASE_POLAR);

  // Trigger slow cinematic zoom-in when cake first reveals after countdown & fireworks
  useEffect(() => {
    if (!prevCakeVisibleRef.current && cakeVisible) {
      camera.position.copy(CAKE_ZOOM_START_POS);
      zoomInActiveRef.current = true;
      controlsRef.current?.update();
    } else if (!cakeVisible) {
      camera.position.copy(INTRO_CAMERA_POS);
      zoomInActiveRef.current = false;
      controlsRef.current?.update();
    }
    prevCakeVisibleRef.current = cakeVisible;
  }, [cakeVisible, camera]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const handCameraOffset = cakeVisible ? handCameraOffsetRef.current : null;
    controls.autoRotate = cakeVisible && autoRotate && !handCameraOffset && !isSoftwareGl;

    if (cakeVisible && zoomInActiveRef.current && !userDraggingRef.current && !handCameraOffset) {
      const k = 1 - Math.exp(-0.78 * Math.min(delta, 0.1));
      camera.position.lerp(CAKE_ZOOM_END_POS, k);
      controls.update();
      if (camera.position.distanceTo(CAKE_ZOOM_END_POS) < 0.18) {
        zoomInActiveRef.current = false;
      }
      return;
    }

    if (cakeVisible && handCameraOffset && !userDraggingRef.current) {
      zoomInActiveRef.current = false;
      const targetAzimuth = handCameraOffset.azimuthOffset;
      const targetPolar = THREE.MathUtils.clamp(
        BASE_POLAR + handCameraOffset.polarOffset,
        0.55,
        Math.PI * 0.56
      );

      smoothAzimuthRef.current = THREE.MathUtils.damp(
        smoothAzimuthRef.current,
        targetAzimuth,
        7.5,
        delta
      );
      smoothPolarRef.current = THREE.MathUtils.damp(smoothPolarRef.current, targetPolar, 7.5, delta);

      const currentDist = camera.position.distanceTo(TARGET_LOOK_AT);
      const r = THREE.MathUtils.clamp(currentDist, 10, 32);
      const sinP = Math.sin(smoothPolarRef.current);

      camera.position.set(
        TARGET_LOOK_AT.x + r * sinP * Math.sin(smoothAzimuthRef.current),
        TARGET_LOOK_AT.y + r * Math.cos(smoothPolarRef.current),
        TARGET_LOOK_AT.z + r * sinP * Math.cos(smoothAzimuthRef.current)
      );
      controls.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      target={[0, 1.55, 0]}
      enablePan={false}
      enableRotate={cakeVisible}
      enableZoom={cakeVisible}
      minDistance={10}
      maxDistance={32}
      minPolarAngle={0.45}
      maxPolarAngle={Math.PI * 0.57}
      enableDamping={!isSoftwareGl}
      dampingFactor={0.06}
      autoRotate={cakeVisible && autoRotate && !isSoftwareGl}
      autoRotateSpeed={0.55}
      onStart={() => {
        userDraggingRef.current = true;
        zoomInActiveRef.current = false;
      }}
      onEnd={() => {
        userDraggingRef.current = false;
      }}
    />
  );
}

/**
 * Procedural Lobby HDRI Environment using Lightformers (zero external network URLs / zero 404s)
 * replicating warm grand-hotel chandelier + tall architectural gilded window reflections.
 */
function ProceduralLobbyEnvironment() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.95}>
      <color attach="background" args={['#041a13']} />
      {/* Grand overhead lobby crystal chandelier ring */}
      <Lightformer
        form="ring"
        intensity={4.2}
        color="#ffe8a3"
        position={[0, 11, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[10, 10, 1]}
      />
      {/* Tall golden lobby window columns (left & right) */}
      <Lightformer
        form="rect"
        intensity={3.0}
        color="#ffd97d"
        position={[-12, 4, 4]}
        rotation={[0, Math.PI / 2.4, 0]}
        scale={[5, 14, 1]}
      />
      <Lightformer
        form="rect"
        intensity={2.6}
        color="#fff0c9"
        position={[12, 4, 3]}
        rotation={[0, -Math.PI / 2.4, 0]}
        scale={[5, 14, 1]}
      />
      {/* Warm marble lobby floor bounce */}
      <Lightformer
        form="circle"
        intensity={1.3}
        color="#b8860b"
        position={[0, -9, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[18, 18, 1]}
      />
      {/* Cool evening skylight rim from rear */}
      <Lightformer
        form="rect"
        intensity={1.8}
        color="#7ec8b0"
        position={[0, 5, -14]}
        scale={[16, 8, 1]}
      />
    </Environment>
  );
}

export const GrandCakeScene = memo(function GrandCakeScene({
  introPhase,
  giftLocked,
  giftOpening,
  onOpenGift,
  targetProgress,
  candlesLit,
  musicActive,
  autoRotate,
  handCameraOffsetRef,
  memories,
  customImages,
  onSelectMemory,
  onPreviewMapReady,
  onBearClick,
  onCakeClick,
}: GrandCakeSceneProps) {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const cakeVisible = isCakeRevealed(introPhase);

  return (
    <div className="relative w-full h-full" data-testid="cake-canvas-container">
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        frameloop={isSoftwareGl ? 'demand' : 'always'}
        camera={{ position: [0, 4, 20], fov: 44, near: 0.1, far: 240 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <color attach="background" args={[cakeVisible ? (!candlesLit ? '#0e0704' : '#020714') : '#010103']} />
        <fogExp2 attach="fog" args={[cakeVisible ? (!candlesLit ? '#120905' : '#020b14') : '#010103', cakeVisible ? 0.008 : 0.004]} />

        <SoftwareGlPacer enabled={isSoftwareGl} />
        <ProceduralLobbyEnvironment />

        {/* Balanced 3-point warm/cool luxury lighting rig */}
        <hemisphereLight args={['#ffdcb8', '#1c0f08', 0.65]} />
        <directionalLight
          position={[9, 14, 11]}
          intensity={2.2}
          color="#fff1cc"
          castShadow={!isSoftwareGl}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-9}
          shadow-camera-right={9}
          shadow-camera-top={9}
          shadow-camera-bottom={-9}
          shadow-bias={-0.0005}
          shadow-normalBias={0.02}
        />
        <pointLight position={[-9, 6, -8]} intensity={18} color="#d4af37" distance={30} decay={2} />
        <pointLight
          position={[0, 6.2, 0]}
          intensity={candlesLit ? 12 : 3}
          color="#ffcf70"
          distance={18}
          decay={2}
        />

        {/* Intro Sequence: Clickable Gift Box -> 3-2-1 -> Happy Birthday -> 3s Fireworks */}
        <IntroGiftBox
          visible={introPhase === 'GIFT'}
          locked={giftLocked}
          opening={giftOpening}
          onOpenClick={onOpenGift}
        />
        <IntroParticleStage phase={introPhase} isSoftwareGl={isSoftwareGl} />

        {/* Core 3D Birthday Cake Systems + Galaxy & Northern Lights Backdrop (arrives from far away after 3s fireworks) */}
        {cakeVisible && (
          <>
            <GalaxyAuroraBackdrop meteorShowerActive={!candlesLit} isSoftwareGl={isSoftwareGl} />
            <SkyWavingBear visible={!candlesLit} onBearClick={onBearClick} />
            <CakeArrivalStage>
              <CakeCoreStructure
                targetProgress={targetProgress}
                candlesLit={candlesLit}
                isSoftwareGl={isSoftwareGl}
                onCakeClick={onCakeClick}
              />
              <CakeEdgeSparklers
                active={musicActive && targetProgress < 0.35}
                isSoftwareGl={isSoftwareGl}
              />
              <CakeParticles targetProgress={targetProgress} isSoftwareGl={isSoftwareGl} />
              <InstancedOrnaments targetProgress={targetProgress} />
              <CakeBalloons targetProgress={targetProgress} />
              <PolaroidOrnaments
                memories={memories}
                customImages={customImages}
                targetProgress={targetProgress}
                onSelectMemory={onSelectMemory}
                onPreviewMapReady={onPreviewMapReady}
              />
            </CakeArrivalStage>
          </>
        )}

        <CameraRig
          cakeVisible={cakeVisible}
          autoRotate={cakeVisible ? autoRotate : false}
          handCameraOffsetRef={handCameraOffsetRef}
          isSoftwareGl={isSoftwareGl}
        />

        {/* Cinematic Golden Bloom (threshold 0.8, intensity 1.2) on hardware GPUs */}
        {!isSoftwareGl && (
          <EffectComposer multisampling={0}>
            <Bloom
              mipmapBlur
              luminanceThreshold={0.8}
              luminanceSmoothing={0.22}
              intensity={1.2}
            />
            <Vignette eskil={false} offset={0.2} darkness={0.58} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
});
