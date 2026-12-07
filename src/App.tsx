import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CakeState,
  CameraOffsetAngles,
  generatePolaroidMemories,
  PolaroidMemorySpec,
} from '@/src/cake/cakeLogic';
import {
  generateSpongeBobShowRockets,
  GIFT_OPEN_TRANSITION_MS,
  IntroPhase,
  resolveIntroPhaseAtElapsed,
} from '@/src/cake/introSequence';
import {
  computeGiftCountdown,
  GiftCountdownState,
  resolveGiftUnlockSchedule,
} from '@/src/cake/giftSchedule';
import {
  birthdayAudio,
  requestInitialMicrophoneAndCameraAccess,
  startMicrophoneBlowMonitor,
} from '@/src/cake/audioEngine';
import { GrandCakeScene } from '@/src/components/scene/GrandCakeScene';
import { ControlOverlay } from '@/src/components/ControlOverlay';
import { HandGestureTracker } from '@/src/components/HandGestureTracker';
import { BearSongPlayer } from '@/src/components/BearSongPlayer';

export default function App() {
  const memories = useMemo(() => generatePolaroidMemories(987654), []);

  const initialSchedule = useMemo(() => {
    const now = new Date();
    if (typeof window === 'undefined') {
      const sched = resolveGiftUnlockSchedule(now);
      return {
        autoStart: false,
        targetMs: sched.targetDate.getTime(),
        targetLabel: sched.targetLabel,
      };
    }
    const params = new URLSearchParams(window.location.search);
    const autoStart = params.get('autostart') === '1';
    const unlockOverride = params.get('unlock') ?? params.get('unlockAt');
    const sched = resolveGiftUnlockSchedule(now, autoStart ? 'now' : unlockOverride);
    return {
      autoStart,
      targetMs: sched.targetDate.getTime(),
      targetLabel: sched.targetLabel,
    };
  }, []);

  const [introPhase, setIntroPhase] = useState<IntroPhase>(initialSchedule.autoStart ? 'CAKE' : 'GIFT');
  const [giftOpening, setGiftOpening] = useState<boolean>(false);
  const [giftUnlockConfig, setGiftUnlockConfig] = useState<{ targetMs: number; targetLabel: string }>({
    targetMs: initialSchedule.targetMs,
    targetLabel: initialSchedule.targetLabel,
  });
  const [giftCountdown, setGiftCountdown] = useState<GiftCountdownState>(() =>
    computeGiftCountdown(Date.now(), initialSchedule.targetMs, initialSchedule.targetLabel)
  );

  const [cakeState, setCakeState] = useState<CakeState>('FORMED');
  const [targetProgress, setTargetProgress] = useState<number>(0);
  const [candlesLit, setCandlesLit] = useState<boolean>(true);
  const [micActive, setMicActive] = useState<boolean>(false);
  const [customImages] = useState<Record<number, HTMLImageElement>>({});
  const [selectedMemory, setSelectedMemory] = useState<{
    spec: PolaroidMemorySpec;
    previewUrl: string;
  } | null>(null);

  const handCameraOffsetRef = useRef<CameraOffsetAngles | null>(null);
  const previewMapRef = useRef<Record<number, string>>({});
  const sequenceStartTimeRef = useRef<number | null>(null);
  const giftOpenTimerRef = useRef<number | null>(null);
  const giftOpenInFlightRef = useRef<boolean>(false);
  const lastCuePhaseRef = useRef<IntroPhase | null>(null);
  const fingerZoomActiveRef = useRef(false);

  const [musicPlaying, setMusicPlaying] = useState<boolean>(false);
  const [musicAudioActive, setMusicAudioActive] = useState<boolean>(false);
  const [audioContextState, setAudioContextState] = useState<string>('uninitialized');
  const [sfxPlayCount, setSfxPlayCount] = useState<number>(0);
  const [lastAudioCue, setLastAudioCue] = useState<string>('NONE');
  const [bearSongOpen, setBearSongOpen] = useState<boolean>(false);
  const [bearSongTriggerKey, setBearSongTriggerKey] = useState<number>(0);

  useEffect(() => {
    birthdayAudio.preloadAll();
    void requestInitialMicrophoneAndCameraAccess(false);
    const unsubMusic = birthdayAudio.subscribeMusicState((active) => {
      setMusicAudioActive(active);
    });
    const unsubAudio = birthdayAudio.subscribeAudioState((state) => {
      setAudioContextState(state);
    });
    const unsubSfx = birthdayAudio.subscribeSfxPlayCount((count) => {
      setSfxPlayCount(count);
    });
    return () => {
      unsubMusic();
      unsubAudio();
      unsubSfx();
      if (giftOpenTimerRef.current !== null) {
        window.clearTimeout(giftOpenTimerRef.current);
      }
      giftOpenInFlightRef.current = false;
    };
  }, []);

  useEffect(() => {
    const unlockEarly = () => {
      birthdayAudio.unlock();
      void requestInitialMicrophoneAndCameraAccess(true);
    };
    window.addEventListener('pointerdown', unlockEarly, { capture: true, passive: true });
    window.addEventListener('pointerup', unlockEarly, { capture: true, passive: true });
    window.addEventListener('touchend', unlockEarly, { capture: true, passive: true });
    window.addEventListener('click', unlockEarly, { capture: true, passive: true });
    window.addEventListener('keydown', unlockEarly, { capture: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockEarly, { capture: true });
      window.removeEventListener('pointerup', unlockEarly, { capture: true });
      window.removeEventListener('touchend', unlockEarly, { capture: true });
      window.removeEventListener('click', unlockEarly, { capture: true });
      window.removeEventListener('keydown', unlockEarly, { capture: true });
    };
  }, []);

  const triggerCountdownSoundForPhase = useCallback((phase: IntroPhase) => {
    if (lastCuePhaseRef.current === phase) return;
    if (phase === 'COUNTDOWN_3') {
      lastCuePhaseRef.current = phase;
      setLastAudioCue('3');
      birthdayAudio.playCountdownCue(3);
    } else if (phase === 'COUNTDOWN_2') {
      lastCuePhaseRef.current = phase;
      setLastAudioCue('2');
      birthdayAudio.playCountdownCue(2);
    } else if (phase === 'COUNTDOWN_1') {
      lastCuePhaseRef.current = phase;
      setLastAudioCue('1');
      birthdayAudio.playCountdownCue(1);
    } else if (phase === 'HAPPY_BIRTHDAY') {
      lastCuePhaseRef.current = phase;
      setLastAudioCue('HAPPY_BIRTHDAY');
      birthdayAudio.playHappyBirthdayCue();
    }
  }, []);

  const extinguishCandles = useCallback(() => {
    setCandlesLit((prev) => {
      if (prev) {
        birthdayAudio.playBlowOutWhoosh();
      }
      return false;
    });
    birthdayAudio.ensureMusicContinuing();
    setMusicPlaying(true);
  }, []);

  const handleUpdateGiftUnlock = useCallback((targetMs: number, targetLabel: string) => {
    setGiftUnlockConfig({ targetMs, targetLabel });
    setGiftCountdown(computeGiftCountdown(Date.now(), targetMs, targetLabel));
  }, []);

  // Tick countdown timer every 200ms while on GIFT screen until target timestamp arrives
  useEffect(() => {
    if (introPhase !== 'GIFT') return;
    const sync = () => {
      setGiftCountdown(
        computeGiftCountdown(Date.now(), giftUnlockConfig.targetMs, giftUnlockConfig.targetLabel)
      );
    };
    sync();
    const timerId = window.setInterval(sync, 200);
    return () => window.clearInterval(timerId);
  }, [introPhase, giftUnlockConfig]);

  // Triggered when user clicks "Open Gift" button or clicks the 3D Gift Box (only once unlocked)
  const handleOpenGift = useCallback(() => {
    if (introPhase !== 'GIFT' || giftOpening || giftOpenInFlightRef.current) return;
    if (Date.now() < giftUnlockConfig.targetMs) return;
    giftOpenInFlightRef.current = true;
    lastCuePhaseRef.current = null;

    // Unlock Web Audio + speech synthesis inside user gesture, then request mic/camera before countdown begins
    birthdayAudio.unlock();

    void requestInitialMicrophoneAndCameraAccess(true).finally(() => {
      birthdayAudio.unlock();
      setGiftOpening(true);
      birthdayAudio.playGiftOpenSparkle();

      if (giftOpenTimerRef.current !== null) {
        window.clearTimeout(giftOpenTimerRef.current);
      }
      giftOpenTimerRef.current = window.setTimeout(() => {
        giftOpenTimerRef.current = null;
        giftOpenInFlightRef.current = false;
        setGiftOpening(false);
        sequenceStartTimeRef.current = performance.now();
        triggerCountdownSoundForPhase('COUNTDOWN_3');
        setIntroPhase('COUNTDOWN_3');
      }, GIFT_OPEN_TRANSITION_MS);
    });
  }, [introPhase, giftOpening, giftUnlockConfig.targetMs, triggerCountdownSoundForPhase]);

  // Wall-clock timeline progression: 3 -> 2 -> 1 -> HAPPY BIRTHDAY -> 22s SpongeBob Fireworks -> Cake
  useEffect(() => {
    if (introPhase === 'GIFT' || introPhase === 'CAKE') return;

    const timerId = window.setInterval(() => {
      if (sequenceStartTimeRef.current === null) return;
      const elapsed = performance.now() - sequenceStartTimeRef.current;
      const nextPhase = resolveIntroPhaseAtElapsed(elapsed);
      triggerCountdownSoundForPhase(nextPhase);
      if (nextPhase === 'CAKE') {
        birthdayAudio.stopFireworkShow();
        birthdayAudio.startMusic();
        setMusicPlaying(true);
      }
      setIntroPhase((prev) => (prev === nextPhase ? prev : nextPhase));
    }, 45);

    return () => window.clearInterval(timerId);
  }, [introPhase, triggerCountdownSoundForPhase]);

  // Schedule firework launch & explosion sounds during the 22s SpongeBob FIREWORKS phase
  useEffect(() => {
    if (introPhase !== 'FIREWORKS') {
      birthdayAudio.stopFireworkShow();
      return;
    }
    const rockets = generateSpongeBobShowRockets();
    birthdayAudio.scheduleFireworkShow(rockets);
    return () => {
      birthdayAudio.stopFireworkShow();
    };
  }, [introPhase]);

  // Play Happy Birthday song instantly as soon as the cake appears and keep it playing after candles are blown out
  useEffect(() => {
    if (introPhase !== 'CAKE') return;
    birthdayAudio.ensureMusicContinuing();
    setMusicPlaying(true);

    if (!candlesLit) {
      const t1 = window.setTimeout(() => birthdayAudio.ensureMusicContinuing(), 150);
      const t2 = window.setTimeout(() => birthdayAudio.ensureMusicContinuing(), 550);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [introPhase, candlesLit]);

  // Start microphone blow detector slightly after cake appears so Happy Birthday song locks in uninterrupted
  useEffect(() => {
    if (introPhase !== 'CAKE' || !candlesLit) return;
    let stopped = false;
    let stopMic = () => {};

    const unlockOnGesture = () => {
      birthdayAudio.unlock();
      birthdayAudio.ensureMusicContinuing();
    };
    window.addEventListener('pointerdown', unlockOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', unlockOnGesture, { once: true, passive: true });

    const micDelayId = window.setTimeout(() => {
      if (stopped) return;
      void startMicrophoneBlowMonitor(
        () => {
          if (!stopped) extinguishCandles();
        },
        (active) => {
          if (!stopped) setMicActive(active);
        }
      ).then((ctrl) => {
        if (stopped) ctrl.stop();
        else stopMic = ctrl.stop;
      });
    }, 700);

    return () => {
      stopped = true;
      window.clearTimeout(micDelayId);
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      stopMic();
    };
  }, [introPhase, candlesLit, extinguishCandles]);

  // Clean up music, speech & firework timers on unmount
  useEffect(() => {
    return () => {
      birthdayAudio.stopSpeech();
      birthdayAudio.stopFireworkShow();
      birthdayAudio.stopMusic();
    };
  }, []);

  const handleStateChange = useCallback(
    (next: CakeState) => {
      if (candlesLit) return;
      setCakeState(next);
      setTargetProgress(next === 'CHAOS' ? 1 : 0);
    },
    [candlesLit]
  );

  // Finger pinch/point gesture zooms into a Polaroid photo only after candles are blown out
  const handleFingerZoomChange = useCallback(
    (zooming: boolean, normalizedX: number) => {
      if (candlesLit) return;
      if (!zooming) {
        if (fingerZoomActiveRef.current) {
          fingerZoomActiveRef.current = false;
          setSelectedMemory(null);
        }
        return;
      }

      fingerZoomActiveRef.current = true;
      const idx = Math.min(
        memories.length - 1,
        Math.max(0, Math.floor(normalizedX * memories.length))
      );
      const spec = memories[idx];
      const url = previewMapRef.current[spec.id];
      if (url) {
        setSelectedMemory((prev) =>
          prev?.spec.id === spec.id ? prev : { spec, previewUrl: url }
        );
      }
    },
    [memories, candlesLit]
  );

  // Keyboard shortcuts: Space (Open Gift), Escape (Close Polaroid zoom)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && introPhase === 'GIFT') {
        e.preventDefault();
        handleOpenGift();
      } else if (e.key === 'Escape') {
        setSelectedMemory(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [introPhase, handleOpenGift]);

  const handleSelectMemory = useCallback((spec: PolaroidMemorySpec, previewUrl: string) => {
    setSelectedMemory({ spec, previewUrl });
  }, []);

  const handlePreviewMapReady = useCallback((map: Record<number, string>) => {
    previewMapRef.current = map;
  }, []);

  const handleCloseMemory = useCallback(() => {
    setSelectedMemory(null);
  }, []);

  const handleBearClick = useCallback(() => {
    birthdayAudio.unlock();
    birthdayAudio.pauseMusicForExternalTrack();
    setBearSongOpen(true);
    setBearSongTriggerKey((k) => k + 1);
  }, []);

  const handleCakeClick = useCallback(() => {
    if (!bearSongOpen) return;
    setBearSongOpen(false);
    birthdayAudio.unlock();
    birthdayAudio.resumeMusicFromExternalTrack();
  }, [bearSongOpen]);

  return (
      <main
      className="relative h-screen w-screen overflow-hidden bg-[#020204]"
      data-intro-phase={introPhase}
      data-gift-locked={giftCountdown.locked ? 'true' : 'false'}
      data-cake-state={cakeState}
      data-candles-lit={candlesLit ? 'true' : 'false'}
      data-hand-gesture-enabled={introPhase === 'CAKE' && !candlesLit ? 'true' : 'false'}
      data-meteor-shower-active={introPhase === 'CAKE' && !candlesLit ? 'true' : 'false'}
      data-sky-bear-active={introPhase === 'CAKE' && !candlesLit ? 'true' : 'false'}
      data-cake-balloons-active={introPhase === 'CAKE' ? 'true' : 'false'}
      data-sparklers-active={introPhase === 'CAKE' && musicPlaying ? 'true' : 'false'}
      data-mic-active={micActive ? 'true' : 'false'}
      data-music-playing={musicPlaying ? 'true' : 'false'}
      data-music-audio-active={musicAudioActive ? 'true' : 'false'}
      data-audio-context-state={audioContextState}
      data-sfx-plays={sfxPlayCount}
      data-last-audio-cue={lastAudioCue}
      data-bear-song-active={bearSongOpen ? 'true' : 'false'}
      data-morph-progress={targetProgress.toFixed(2)}
    >
      <GrandCakeScene
        introPhase={introPhase}
        giftLocked={giftCountdown.locked}
        giftOpening={giftOpening}
        onOpenGift={handleOpenGift}
        targetProgress={targetProgress}
        candlesLit={candlesLit}
        musicActive={musicPlaying}
        autoRotate={true}
        handCameraOffsetRef={handCameraOffsetRef}
        memories={memories}
        customImages={customImages}
        onSelectMemory={handleSelectMemory}
        onPreviewMapReady={handlePreviewMapReady}
        onBearClick={handleBearClick}
        onCakeClick={handleCakeClick}
      />

      <ControlOverlay
        introPhase={introPhase}
        giftCountdown={giftCountdown}
        giftTargetMs={giftUnlockConfig.targetMs}
        onUpdateGiftUnlock={handleUpdateGiftUnlock}
        giftOpening={giftOpening}
        onOpenGift={handleOpenGift}
        candlesLit={candlesLit}
        micActive={micActive}
        onBlowCandlesFallback={extinguishCandles}
        selectedMemory={selectedMemory}
        onCloseMemory={handleCloseMemory}
      />

      <BearSongPlayer
        open={introPhase === 'CAKE' && !candlesLit && bearSongOpen}
        triggerKey={bearSongTriggerKey}
      />

      <HandGestureTracker
        active={introPhase === 'CAKE' && !candlesLit}
        cakeState={cakeState}
        onCakeStateChange={handleStateChange}
        handCameraOffsetRef={handCameraOffsetRef}
        onFingerZoomChange={handleFingerZoomChange}
      />
    </main>
  );
}
