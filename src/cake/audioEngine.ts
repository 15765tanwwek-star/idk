import {
  COUNTDOWN_AUDIO_CUES,
  CountdownAudioCueSpec,
  detectAdaptiveMicrophoneBlow,
} from './gestureAndAudioLogic';
import {
  generateFireworkExplosionWav,
  generateFireworkLaunchWav,
  WAV_SAMPLE_RATE,
} from './wavSynth';

export const CAKE_BIRTHDAY_SONG_URL =
  '/assets/aistudio/HAPPY_BIRTHDAY_loud.mp3';
export const CAKE_SONG_VOLUME = 1.0;

export const SFX_AUDIO_URLS = {
  sparkle: '/assets/aistudio/gift_sparkle.mp3',
  3: '/assets/aistudio/countdown_3.mp3',
  2: '/assets/aistudio/countdown_2.mp3',
  1: '/assets/aistudio/countdown_1.mp3',
  happy: '/assets/aistudio/happy_birthday_word.mp3',
  fwHdMaster: '/assets/aistudio/Firework_-_Sound_Effect__HD__114ca74c.mp3',
  fwBoom: [
    '/assets/aistudio/firework_boom_0.mp3',
    '/assets/aistudio/firework_boom_1.mp3',
    '/assets/aistudio/firework_boom_2.mp3',
  ],
} as const;

// Strictly single-explosion clips from Firework_-_Sound_Effect__HD__114ca74c.mp3 (<=0.78s each, 1 burst per solo character)
const SOLO_HD_FIREWORK_SLICES: ReadonlyArray<{ offsetSec: number; durationSec: number }> = [
  { offsetSec: 0.17, durationSec: 0.78 },
  { offsetSec: 7.67, durationSec: 0.68 },
  { offsetSec: 14.97, durationSec: 0.58 },
];

const HD_FIREWORK_BURST_SLICES: ReadonlyArray<{ offsetSec: number; durationSec: number }> = [
  { offsetSec: 0.14, durationSec: 2.25 },
  { offsetSec: 7.62, durationSec: 1.3 },
  { offsetSec: 8.95, durationSec: 1.55 },
  { offsetSec: 11.45, durationSec: 1.2 },
  { offsetSec: 14.95, durationSec: 1.35 },
];

export interface CustomAudioStatus {
  muted: boolean;
  customSongName: string | null;
  customFireworkName: string | null;
}

interface SfxAudioSlot {
  el: HTMLAudioElement;
  primed: boolean;
  playToken: number;
}

class BirthdayAudioEngine {
  private ctx: AudioContext | null = null;
  private micCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  private cakeSongAudio: HTMLAudioElement | null = null;
  private cakeSongPrimed = false;
  private cakeSongPrimeToken = 0;

  // Decoded Web Audio buffer for reliable post-fireworks & post-mic music playback
  private rawAudioBytes = new Map<string, ArrayBuffer>();
  private rawFetchInFlight = new Map<string, Promise<ArrayBuffer | null>>();
  private songBuffers = new Map<string, AudioBuffer>();
  private songDecodeInFlight = new Map<string, Promise<AudioBuffer | null>>();
  private activeSongBufferSource: AudioBufferSourceNode | null = null;
  private isSongBufferPlaying = false;

  // Decoded Web Audio buffers for glitch-free polyphonic SFX (fireworks, countdown, sparkle)
  private sfxBuffers = new Map<string, AudioBuffer>();
  private sfxDecodeInFlight = new Map<string, Promise<AudioBuffer | null>>();
  private activeCueBufferSources = new Set<AudioBufferSourceNode>();
  private activeFireworkBufferSources = new Set<AudioBufferSourceNode>();
  private activeSoloLaunchSources = new Set<AudioBufferSourceNode>();
  private activeSoloBurstSources = new Set<AudioBufferSourceNode>();
  private soloLaunchBuffers: AudioBuffer[] = [];
  private soloExplosionBuffers: AudioBuffer[] = [];

  // Optional user-uploaded local audio files
  private customSongUrl: string | null = null;
  private customSongName: string | null = null;
  private customSongBuffer: AudioBuffer | null = null;
  private customFireworkUrl: string | null = null;
  private customFireworkName: string | null = null;
  private customFireworkBuffer: AudioBuffer | null = null;
  private customFireworkSlot: SfxAudioSlot | null = null;

  private sfxInitialized = false;
  private cueSlots: Partial<Record<'sparkle' | '3' | '2' | '1' | 'happy', SfxAudioSlot>> = {};
  private fwBoomPool: SfxAudioSlot[] = [];
  private fwBoomCursor = 0;
  private musicGestureCleanup: (() => void) | null = null;
  private musicWatchdogId: number | null = null;
  private musicStateListeners = new Set<(actuallyPlaying: boolean) => void>();
  private audioStateListeners = new Set<(state: string) => void>();
  private customStatusListeners = new Set<(status: CustomAudioStatus) => void>();
  private sfxPlayCount = 0;
  private sfxPlayListeners = new Set<(count: number) => void>();
  private speechTimerId: number | null = null;
  private cueTimers: number[] = [];
  private activeUtterance: SpeechSynthesisUtterance | null = null;
  private isPlaying = false;
  private intentionalPause = false;
  private pausedForExternalTrack = false;
  private isMuted = false;
  private fireworkTimers: number[] = [];
  private lastLaunchMs = 0;
  private lastExplosionMs = 0;

  private getActiveSongUrl(): string {
    return this.customSongUrl ?? CAKE_BIRTHDAY_SONG_URL;
  }

  private getActiveSongBuffer(): AudioBuffer | null {
    if (this.customSongUrl) {
      return this.customSongBuffer;
    }
    return this.songBuffers.get(CAKE_BIRTHDAY_SONG_URL) ?? null;
  }

  public getCustomAudioStatus(): CustomAudioStatus {
    return {
      muted: this.isMuted,
      customSongName: this.customSongName,
      customFireworkName: this.customFireworkName,
    };
  }

  public subscribeCustomAudioStatus(listener: (status: CustomAudioStatus) => void): () => void {
    this.customStatusListeners.add(listener);
    listener(this.getCustomAudioStatus());
    return () => {
      this.customStatusListeners.delete(listener);
    };
  }

  private notifyCustomStatus(): void {
    const status = this.getCustomAudioStatus();
    this.customStatusListeners.forEach((cb) => cb(status));
  }

  private notifyMusicState(): void {
    const active = this.isMusicElementPlaying();
    this.musicStateListeners.forEach((cb) => cb(active));
  }

  private notifyAudioState(): void {
    const state = this.getAudioState();
    this.audioStateListeners.forEach((cb) => cb(state));
  }

  public isMusicElementPlaying(): boolean {
    if (!this.isPlaying || this.intentionalPause) return false;
    const bufferPlaying = this.isSongBufferPlaying && (!this.ctx || this.ctx.state === 'running');
    const htmlPlaying = Boolean(
      this.cakeSongAudio && !this.cakeSongAudio.paused && !this.cakeSongAudio.ended
    );
    return bufferPlaying || htmlPlaying;
  }

  public subscribeMusicState(listener: (actuallyPlaying: boolean) => void): () => void {
    this.musicStateListeners.add(listener);
    listener(this.isMusicElementPlaying());
    return () => {
      this.musicStateListeners.delete(listener);
    };
  }

  public subscribeAudioState(listener: (state: string) => void): () => void {
    this.audioStateListeners.add(listener);
    listener(this.getAudioState());
    return () => {
      this.audioStateListeners.delete(listener);
    };
  }

  public subscribeSfxPlayCount(listener: (count: number) => void): () => void {
    this.sfxPlayListeners.add(listener);
    listener(this.sfxPlayCount);
    return () => {
      this.sfxPlayListeners.delete(listener);
    };
  }

  private recordSfxPlay(): void {
    this.sfxPlayCount++;
    this.sfxPlayListeners.forEach((cb) => cb(this.sfxPlayCount));
  }

  private createAudioSlot(url: string): SfxAudioSlot | null {
    if (typeof Audio === 'undefined') return null;
    const el = new Audio(url);
    el.preload = 'auto';
    el.setAttribute('playsinline', 'true');
    el.volume = this.isMuted ? 0 : 1.0;
    el.muted = this.isMuted;
    el.load();
    return { el, primed: false, playToken: 0 };
  }

  private ensureSfxPools(): void {
    if (this.sfxInitialized || typeof Audio === 'undefined') return;
    this.sfxInitialized = true;

    const sparkle = this.createAudioSlot(SFX_AUDIO_URLS.sparkle);
    const c3 = this.createAudioSlot(SFX_AUDIO_URLS[3]);
    const c2 = this.createAudioSlot(SFX_AUDIO_URLS[2]);
    const c1 = this.createAudioSlot(SFX_AUDIO_URLS[1]);
    const happy = this.createAudioSlot(SFX_AUDIO_URLS.happy);

    if (sparkle) this.cueSlots.sparkle = sparkle;
    if (c3) this.cueSlots['3'] = c3;
    if (c2) this.cueSlots['2'] = c2;
    if (c1) this.cueSlots['1'] = c1;
    if (happy) this.cueSlots.happy = happy;

    for (let i = 0; i < 6; i++) {
      const url = SFX_AUDIO_URLS.fwBoom[i % SFX_AUDIO_URLS.fwBoom.length];
      const slot = this.createAudioSlot(url);
      if (slot) this.fwBoomPool.push(slot);
    }
  }

  private async fetchRawAudioBytes(url: string): Promise<ArrayBuffer | null> {
    const cached = this.rawAudioBytes.get(url);
    if (cached) return cached;

    const inFlight = this.rawFetchInFlight.get(url);
    if (inFlight) return inFlight;

    if (typeof fetch === 'undefined') return null;
    const task = (async (): Promise<ArrayBuffer | null> => {
      try {
        const res = await fetch(url);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        this.rawAudioBytes.set(url, arr);
        return arr;
      } catch {
        return null;
      } finally {
        this.rawFetchInFlight.delete(url);
      }
    })();

    this.rawFetchInFlight.set(url, task);
    return task;
  }

  private async decodeAudioFromUrl(
    url: string,
    targetMap: Map<string, AudioBuffer>,
    inFlightMap: Map<string, Promise<AudioBuffer | null>>
  ): Promise<AudioBuffer | null> {
    const existing = targetMap.get(url);
    if (existing) return existing;

    const pending = inFlightMap.get(url);
    if (pending) return pending;

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const task = (async (): Promise<AudioBuffer | null> => {
      try {
        const arr = await this.fetchRawAudioBytes(url);
        if (!arr) return null;
        const decoded = await ctx.decodeAudioData(arr.slice(0));
        targetMap.set(url, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        inFlightMap.delete(url);
      }
    })();

    inFlightMap.set(url, task);
    return task;
  }

  private preloadDecodedBuffers(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    void this.decodeAudioFromUrl(
      CAKE_BIRTHDAY_SONG_URL,
      this.songBuffers,
      this.songDecodeInFlight
    ).then((buf) => {
      if (buf && this.isPlaying && !this.intentionalPause && !this.isSongBufferPlaying) {
        this.startSongBufferPlayback();
      }
    });

    const sfxUrls: string[] = [
      SFX_AUDIO_URLS.sparkle,
      SFX_AUDIO_URLS[3],
      SFX_AUDIO_URLS[2],
      SFX_AUDIO_URLS[1],
      SFX_AUDIO_URLS.happy,
      SFX_AUDIO_URLS.fwHdMaster,
      ...SFX_AUDIO_URLS.fwBoom,
    ];
    for (const url of sfxUrls) {
      void this.decodeAudioFromUrl(url, this.sfxBuffers, this.sfxDecodeInFlight);
    }
  }

  public preloadAll(): void {
    this.ensureSfxPools();
    const cakeAudio = this.ensureCakeSongAudio();
    if (cakeAudio && !this.isPlaying && cakeAudio.readyState === 0) {
      cakeAudio.load();
    }
    // Pre-fetch raw audio bytes quietly without creating an AudioContext before user gesture
    const allUrls: string[] = [
      CAKE_BIRTHDAY_SONG_URL,
      SFX_AUDIO_URLS.sparkle,
      SFX_AUDIO_URLS[3],
      SFX_AUDIO_URLS[2],
      SFX_AUDIO_URLS[1],
      SFX_AUDIO_URLS.happy,
      SFX_AUDIO_URLS.fwHdMaster,
      ...SFX_AUDIO_URLS.fwBoom,
    ];
    for (const url of allUrls) {
      void this.fetchRawAudioBytes(url);
    }
  }

  private getAllSfxSlots(): SfxAudioSlot[] {
    const slots: SfxAudioSlot[] = [];
    Object.values(this.cueSlots).forEach((s) => {
      if (s) slots.push(s);
    });
    slots.push(...this.fwBoomPool);
    if (this.customFireworkSlot) slots.push(this.customFireworkSlot);
    return slots;
  }

  private primeSlot(slot: SfxAudioSlot): void {
    if (slot.primed || slot.playToken > 0) return;
    const token = slot.playToken;
    slot.el.muted = true;
    slot.el.volume = 0;
    try {
      const p = slot.el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          slot.primed = true;
          if (slot.playToken === token) {
            slot.el.pause();
            try {
              slot.el.currentTime = 0;
            } catch {
              // Ignore seek errors
            }
            slot.el.muted = this.isMuted;
            slot.el.volume = this.isMuted ? 0 : 1.0;
          }
        }).catch(() => {
          if (slot.playToken === token) {
            slot.el.muted = this.isMuted;
            slot.el.volume = this.isMuted ? 0 : 1.0;
          }
        });
      }
    } catch {
      slot.el.muted = this.isMuted;
      slot.el.volume = this.isMuted ? 0 : 1.0;
    }
  }

  private playDecodedSfxBuffer(
    buffer: AudioBuffer | undefined | null,
    volume: number,
    tracker?: Set<AudioBufferSourceNode>,
    slice?: { offsetSec: number; durationSec: number }
  ): boolean {
    if (this.isMuted || !buffer) return false;
    const ctx = this.ensureContext();
    const dest = this.masterGain;
    if (!ctx || !dest || ctx.state !== 'running') return false;

    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      const targetVol = Math.max(0, Math.min(1.25, volume));
      const now = ctx.currentTime;

      if (slice && buffer.duration > slice.offsetSec + 0.15) {
        const playDur = Math.min(slice.durationSec, buffer.duration - slice.offsetSec);
        const fadeDur = Math.min(0.18, playDur * 0.25);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(targetVol, now + 0.008);
        gain.gain.setValueAtTime(targetVol, now + Math.max(0.01, playDur - fadeDur));
        gain.gain.linearRampToValueAtTime(0.001, now + playDur);
        src.connect(gain);
        gain.connect(dest);
        if (tracker) {
          tracker.add(src);
          src.onended = () => {
            tracker.delete(src);
          };
        }
        src.start(0, slice.offsetSec, playDur);
      } else {
        gain.gain.setValueAtTime(targetVol, now);
        src.connect(gain);
        gain.connect(dest);
        if (tracker) {
          tracker.add(src);
          src.onended = () => {
            tracker.delete(src);
          };
        }
        src.start(0);
      }

      this.recordSfxPlay();
      return true;
    } catch {
      return false;
    }
  }

  private playSlot(slot: SfxAudioSlot | undefined, volume: number, webAudioFallback: () => void): void {
    if (this.isMuted) return;
    if (!slot) {
      webAudioFallback();
      return;
    }

    slot.playToken++;
    slot.el.muted = false;
    slot.el.volume = Math.max(0, Math.min(1, volume));
    try {
      slot.el.currentTime = 0;
    } catch {
      // Ignore seek errors before metadata ready
    }

    try {
      const p = slot.el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          slot.primed = true;
          this.recordSfxPlay();
        }).catch(() => {
          webAudioFallback();
        });
      } else {
        this.recordSfxPlay();
      }
    } catch {
      webAudioFallback();
    }
  }

  private stopCueSlots(): void {
    for (const src of this.activeCueBufferSources) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    }
    this.activeCueBufferSources.clear();

    Object.values(this.cueSlots).forEach((slot) => {
      if (!slot) return;
      slot.playToken++;
      slot.el.pause();
      try {
        slot.el.currentTime = 0;
      } catch {
        // Ignore seek errors
      }
    });
  }

  private attachMusicGestureResume(): void {
    if (this.musicGestureCleanup || typeof window === 'undefined') return;
    const onGesture = () => {
      this.musicGestureCleanup?.();
      this.musicGestureCleanup = null;
      if (!this.isPlaying || this.intentionalPause) return;

      this.unlock();
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx
          .resume()
          .then(() => {
            this.notifyAudioState();
            if (this.isPlaying && !this.intentionalPause) {
              this.ensureMusicContinuing();
            }
          })
          .catch(() => {
            if (this.isPlaying && !this.intentionalPause) {
              this.ensureMusicContinuing();
            }
          });
      } else {
        this.ensureMusicContinuing();
      }
    };
    window.addEventListener('pointerdown', onGesture, { once: true });
    window.addEventListener('touchstart', onGesture, { once: true });
    window.addEventListener('keydown', onGesture, { once: true });
    this.musicGestureCleanup = () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('touchstart', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
  }

  private stopSongBufferPlayback(): void {
    if (this.activeSongBufferSource) {
      const src = this.activeSongBufferSource;
      this.activeSongBufferSource = null;
      src.onended = null;
      try {
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    }
    this.isSongBufferPlaying = false;
  }

  private startSongBufferPlayback(): boolean {
    if (!this.isPlaying || this.intentionalPause) return false;
    const buffer = this.getActiveSongBuffer();
    const ctx = this.ensureContext();
    const musicDest = this.musicGain;
    if (!buffer || !ctx || !musicDest) return false;

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          this.notifyAudioState();
          if (this.isPlaying && !this.intentionalPause && !this.isSongBufferPlaying) {
            this.startSongBufferPlayback();
          }
        })
        .catch(() => {
          this.attachMusicGestureResume();
        });
      return false;
    }

    if (this.isSongBufferPlaying && this.activeSongBufferSource) {
      if (this.cakeSongAudio && !this.cakeSongAudio.paused) {
        this.cakeSongAudio.pause();
      }
      this.notifyMusicState();
      return true;
    }

    // Preserve seamless song position if HTMLAudio fallback already started playing
    let resumeOffsetSec = 0;
    if (this.cakeSongAudio && !this.cakeSongAudio.paused) {
      const currentPos = this.cakeSongAudio.currentTime;
      if (Number.isFinite(currentPos) && currentPos > 0.05 && buffer.duration > 0.5) {
        resumeOffsetSec = currentPos % buffer.duration;
      }
      this.cakeSongAudio.pause();
    }

    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(musicDest);
      src.onended = () => {
        if (this.activeSongBufferSource === src) {
          this.activeSongBufferSource = null;
          this.isSongBufferPlaying = false;
          this.notifyMusicState();
        }
      };
      this.activeSongBufferSource = src;
      this.isSongBufferPlaying = true;
      src.start(0, resumeOffsetSec);
      this.notifyMusicState();
      return true;
    } catch {
      this.isSongBufferPlaying = false;
      this.activeSongBufferSource = null;
      return false;
    }
  }

  private startMusicWatchdog(): void {
    if (typeof window === 'undefined' || this.musicWatchdogId !== null) return;
    this.musicWatchdogId = window.setInterval(() => {
      if (!this.isPlaying || this.intentionalPause) return;
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().then(() => this.notifyAudioState()).catch(() => {});
      }

      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(this.isMuted ? 0 : CAKE_SONG_VOLUME, this.ctx.currentTime, 0.02);
      }

      // Prefer Web Audio buffer playback when decoded & running (immune to delayed autoplay stalls)
      if (this.getActiveSongBuffer() && this.ctx?.state === 'running') {
        if (!this.isSongBufferPlaying) {
          this.startSongBufferPlayback();
        }
        this.notifyMusicState();
        return;
      }

      const audio = this.cakeSongAudio;
      if (!audio) {
        this.notifyMusicState();
        return;
      }
      audio.loop = true;
      audio.muted = this.isMuted;
      audio.volume = this.isMuted ? 0 : CAKE_SONG_VOLUME;
      if (audio.ended || (Number.isFinite(audio.duration) && audio.duration > 0 && audio.currentTime >= audio.duration - 0.05)) {
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore seek errors
        }
      }
      const bufferActuallyAudible = this.isSongBufferPlaying && this.ctx?.state === 'running';
      if (audio.paused && !bufferActuallyAudible) {
        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            this.attachMusicGestureResume();
          });
        }
      }
      this.notifyMusicState();
    }, 450);
  }

  private stopMusicWatchdog(): void {
    if (this.musicWatchdogId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicWatchdogId);
      this.musicWatchdogId = null;
    }
  }

  private ensureCakeSongAudio(): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    if (!this.cakeSongAudio) {
      const audio = new Audio(this.getActiveSongUrl());
      audio.loop = true;
      audio.preload = 'auto';
      audio.setAttribute('playsinline', 'true');
      audio.volume = this.isMuted ? 0 : CAKE_SONG_VOLUME;
      audio.muted = this.isMuted;

      audio.addEventListener('play', () => this.notifyMusicState());
      audio.addEventListener('playing', () => this.notifyMusicState());
      audio.addEventListener('canplay', () => {
        if (this.isPlaying && !this.intentionalPause && !this.isSongBufferPlaying && audio.paused) {
          void audio.play().catch(() => {});
        }
      });

      // Recover automatically if browser/OS pauses <audio> during mic init/stop or camera start
      audio.addEventListener('pause', () => {
        this.notifyMusicState();
        if (!this.isPlaying || this.intentionalPause || this.isSongBufferPlaying) return;
        window.setTimeout(() => {
          if (this.isPlaying && !this.intentionalPause && !this.isSongBufferPlaying && audio.paused) {
            void audio.play().catch(() => {
              this.attachMusicGestureResume();
            });
          }
        }, 90);
      });

      audio.addEventListener('ended', () => {
        this.notifyMusicState();
        if (!this.isPlaying || this.intentionalPause || this.isSongBufferPlaying) return;
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore seek errors
        }
        void audio.play().catch(() => {
          this.attachMusicGestureResume();
        });
      });

      this.cakeSongAudio = audio;
    }
    return this.cakeSongAudio;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.96;
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.isMuted ? 0 : CAKE_SONG_VOLUME;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(14, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(3.2, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.16, this.ctx.currentTime);

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
      // Route cake music directly to destination so SFX compression never ducks or pumps the song
      this.musicGain.connect(this.ctx.destination);
      this.ctx.addEventListener('statechange', () => this.notifyAudioState());
      this.notifyAudioState();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => this.notifyAudioState()).catch(() => {});
    }
    return this.ctx;
  }

  private withRunningAudio(fn: (ctx: AudioContext, dest: AudioNode) => void): void {
    const ctx = this.ensureContext();
    const dest = this.masterGain;
    if (!ctx || !dest || this.isMuted) return;

    if (ctx.state === 'running') {
      fn(ctx, dest);
    } else {
      void ctx
        .resume()
        .then(() => {
          if (!this.isMuted && this.ctx && this.masterGain && this.ctx.state === 'running') {
            fn(this.ctx, this.masterGain);
          }
        })
        .catch(() => {});
    }
  }

  public getAudioState(): string {
    return this.ctx?.state ?? 'uninitialized';
  }

  public getSharedContext(): AudioContext | null {
    return this.ensureContext();
  }

  public getOrCreateMicContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.micCtx || this.micCtx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.micCtx = new AudioCtx();
    }
    if (this.micCtx.state === 'suspended') {
      void this.micCtx.resume().catch(() => {});
    }
    return this.micCtx;
  }

  private wavBytesToAudioBuffer(ctx: AudioContext, wavBytes: Uint8Array): AudioBuffer {
    const sampleCount = Math.max(1, Math.floor((wavBytes.byteLength - 44) / 2));
    const buf = ctx.createBuffer(1, sampleCount, WAV_SAMPLE_RATE);
    const channel = buf.getChannelData(0);
    const view = new DataView(wavBytes.buffer, wavBytes.byteOffset, wavBytes.byteLength);
    for (let i = 0; i < sampleCount; i++) {
      channel[i] = view.getInt16(44 + i * 2, true) / 32768;
    }
    return buf;
  }

  private ensureSynthFireworkBuffers(ctx: AudioContext): void {
    if (this.soloLaunchBuffers.length === 0) {
      this.soloLaunchBuffers = [
        this.wavBytesToAudioBuffer(ctx, generateFireworkLaunchWav(0)),
        this.wavBytesToAudioBuffer(ctx, generateFireworkLaunchWav(1)),
      ];
    }
    if (this.soloExplosionBuffers.length === 0) {
      this.soloExplosionBuffers = [
        this.wavBytesToAudioBuffer(ctx, generateFireworkExplosionWav(0)),
        this.wavBytesToAudioBuffer(ctx, generateFireworkExplosionWav(1)),
      ];
    }
  }

  public unlock(): void {
    // Enable iOS 17+ Web Audio playback channel so Web Audio also bypasses the mute switch
    if (typeof navigator !== 'undefined') {
      const navWithSession = navigator as Navigator & {
        audioSession?: { type: string };
      };
      try {
        if (navWithSession.audioSession) {
          navWithSession.audioSession.type = 'playback';
        }
      } catch {
        // Ignore unsupported audioSession
      }
    }

    const ctx = this.ensureContext();
    if (ctx) {
      this.ensureSynthFireworkBuffers(ctx);
      // Play a 1-sample silent buffer inside the user gesture so AudioContext unlocks reliably
      try {
        const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        if (ctx.state === 'suspended') {
          void ctx.resume().then(() => this.notifyAudioState());
        }
      } catch {
        // Ignore if AudioContext is restricted
      }
    }

    // Pre-create & unlock isolated mic AudioContext inside the user gesture so mic blow works immediately in CAKE phase
    const micCtx = this.getOrCreateMicContext();
    if (micCtx) {
      try {
        const mbuf = micCtx.createBuffer(1, 1, micCtx.sampleRate);
        const msrc = micCtx.createBufferSource();
        msrc.buffer = mbuf;
        msrc.connect(micCtx.destination);
        msrc.start(0);
        if (micCtx.state === 'suspended') {
          void micCtx.resume().catch(() => {});
        }
      } catch {
        // Ignore
      }
    }

    // Build and silently unlock all countdown, fanfare & firework <audio> elements inside the user gesture
    this.ensureSfxPools();
    for (const slot of this.getAllSfxSlots()) {
      this.primeSlot(slot);
    }

    // Preload & decode AudioBuffers right away so 52s+ transitions and overlapping bursts never drop
    this.preloadDecodedBuffers();

    // Preload and unlock Happy Birthday MP3 fallback inside gesture too
    const cakeAudio = this.ensureCakeSongAudio();
    if (cakeAudio) {
      if (!this.isPlaying && cakeAudio.readyState === 0) {
        cakeAudio.load();
      }
      if (!this.isPlaying && !this.cakeSongPrimed) {
        const token = ++this.cakeSongPrimeToken;
        cakeAudio.muted = true;
        cakeAudio.volume = 0;
        try {
          const p = cakeAudio.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              this.cakeSongPrimed = true;
              if (!this.isPlaying && this.cakeSongPrimeToken === token) {
                cakeAudio.pause();
                try {
                  cakeAudio.currentTime = 0;
                } catch {
                  // Ignore seek errors
                }
                cakeAudio.muted = this.isMuted;
                cakeAudio.volume = this.isMuted ? 0 : CAKE_SONG_VOLUME;
              }
            }).catch(() => {
              if (!this.isPlaying && this.cakeSongPrimeToken === token) {
                cakeAudio.muted = this.isMuted;
                cakeAudio.volume = this.isMuted ? 0 : CAKE_SONG_VOLUME;
              }
            });
          }
        } catch {
          cakeAudio.muted = this.isMuted;
          cakeAudio.volume = this.isMuted ? 0 : CAKE_SONG_VOLUME;
        }
      } else if (this.isPlaying && !this.intentionalPause && !this.isSongBufferPlaying && cakeAudio.paused) {
        void cakeAudio.play().catch(() => {});
      }
    }

    // Warm up Web Speech voices without speaking a blank utterance
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.resume();
      } catch {
        // Ignore restricted speech synthesis
      }
    }
  }

  /**
   * Lets the user attach a custom local .mp3/.wav/.m4a file as the ending birthday cake song.
   */
  public async setCustomBirthdaySong(file: File): Promise<string> {
    if (this.customSongUrl && typeof URL !== 'undefined') {
      URL.revokeObjectURL(this.customSongUrl);
    }
    const url = URL.createObjectURL(file);
    this.customSongUrl = url;
    this.customSongName = file.name;
    this.customSongBuffer = null;

    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const arr = await file.arrayBuffer();
        this.customSongBuffer = await ctx.decodeAudioData(arr.slice(0));
      } catch {
        this.customSongBuffer = null;
      }
    }

    if (this.cakeSongAudio) {
      this.cakeSongAudio.pause();
      this.cakeSongAudio.src = url;
      this.cakeSongAudio.load();
    }

    if (this.isPlaying && !this.intentionalPause) {
      this.stopSongBufferPlayback();
      this.isPlaying = false;
      this.startMusic();
    }

    this.notifyCustomStatus();
    return file.name;
  }

  public clearCustomBirthdaySong(): void {
    if (this.customSongUrl && typeof URL !== 'undefined') {
      URL.revokeObjectURL(this.customSongUrl);
    }
    this.customSongUrl = null;
    this.customSongName = null;
    this.customSongBuffer = null;

    if (this.cakeSongAudio) {
      this.cakeSongAudio.pause();
      this.cakeSongAudio.src = CAKE_BIRTHDAY_SONG_URL;
      this.cakeSongAudio.load();
    }

    if (this.isPlaying && !this.intentionalPause) {
      this.stopSongBufferPlayback();
      this.isPlaying = false;
      this.startMusic();
    }

    this.notifyCustomStatus();
  }

  /**
   * Lets the user attach a custom local firework sound (.mp3/.wav/.m4a) for the fireworks show.
   */
  public async setCustomFireworkSound(file: File): Promise<string> {
    if (this.customFireworkUrl && typeof URL !== 'undefined') {
      URL.revokeObjectURL(this.customFireworkUrl);
    }
    const url = URL.createObjectURL(file);
    this.customFireworkUrl = url;
    this.customFireworkName = file.name;
    this.customFireworkBuffer = null;
    this.customFireworkSlot = this.createAudioSlot(url);

    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const arr = await file.arrayBuffer();
        this.customFireworkBuffer = await ctx.decodeAudioData(arr.slice(0));
      } catch {
        this.customFireworkBuffer = null;
      }
    }

    this.notifyCustomStatus();
    return file.name;
  }

  public clearCustomFireworkSound(): void {
    if (this.customFireworkUrl && typeof URL !== 'undefined') {
      URL.revokeObjectURL(this.customFireworkUrl);
    }
    this.customFireworkUrl = null;
    this.customFireworkName = null;
    this.customFireworkBuffer = null;
    this.customFireworkSlot = null;
    this.notifyCustomStatus();
  }

  public playGiftOpenSparkle(): void {
    this.ensureSfxPools();
    if (this.playDecodedSfxBuffer(this.sfxBuffers.get(SFX_AUDIO_URLS.sparkle), 0.9, this.activeCueBufferSources)) {
      return;
    }
    this.playSlot(this.cueSlots.sparkle, 0.9, () => {
      this.withRunningAudio((ctx, dest) => {
        this.triggerCountdownPulse(ctx, dest, 261.63, 0.28);
        this.triggerCountdownBell(ctx, dest, 783.99, 0.42, 0.65);
        this.triggerCountdownBell(ctx, dest, 1046.5, 0.48, 0.52);
        this.recordSfxPlay();
      });
    });
  }

  private speakPhrase(cue: CountdownAudioCueSpec): void {
    if (this.isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const triggerSpeak = () => {
      if (this.isMuted) return;
      try {
        const synth = window.speechSynthesis;
        synth.resume();
        const utter = new SpeechSynthesisUtterance(cue.spokenText);
        utter.lang = 'en-US';
        const voices = synth.getVoices();
        const enVoice =
          voices.find((v) => v.lang === 'en-US' && v.localService) ||
          voices.find((v) => v.lang.startsWith('en'));
        if (enVoice) utter.voice = enVoice;
        utter.rate = cue.speechRate;
        utter.pitch = cue.speechPitch;
        utter.volume = 1.0;
        this.activeUtterance = utter;
        synth.speak(utter);
      } catch {
        // Ignore if speech synthesis is unavailable
      }
    };

    if (this.speechTimerId !== null) {
      window.clearTimeout(this.speechTimerId);
      this.speechTimerId = null;
    }

    try {
      const synth = window.speechSynthesis;
      if (synth.speaking || synth.pending) {
        synth.cancel();
        this.speechTimerId = window.setTimeout(() => {
          this.speechTimerId = null;
          triggerSpeak();
        }, 30);
      } else {
        triggerSpeak();
      }
    } catch {
      // Ignore
    }
  }

  private clearCueTimers(): void {
    for (const id of this.cueTimers) {
      window.clearTimeout(id);
    }
    this.cueTimers = [];
  }

  public playCountdownCue(count: 3 | 2 | 1): void {
    if (this.isMuted) return;
    this.clearCueTimers();
    this.stopCueSlots();
    this.ensureSfxPools();
    const cue = COUNTDOWN_AUDIO_CUES[count];
    const slotKey = String(count) as '3' | '2' | '1';
    const url = SFX_AUDIO_URLS[count];

    if (this.playDecodedSfxBuffer(this.sfxBuffers.get(url), 0.84, this.activeCueBufferSources)) {
      return;
    }

    this.playSlot(this.cueSlots[slotKey], 0.84, () => {
      this.withRunningAudio((ctx, dest) => {
        this.triggerCountdownPulse(ctx, dest, cue.pulseFreqHz * 2, 0.52);
        cue.chimeFreqsHz.forEach((freq, idx) => {
          const delayMs = idx * 110;
          if (delayMs === 0) {
            this.triggerCountdownBell(ctx, dest, freq, 0.92, 0.56);
          } else {
            const id = window.setTimeout(() => {
              this.withRunningAudio((c, d) => {
                this.triggerCountdownBell(c, d, freq, 0.84, 0.48);
              });
            }, delayMs);
            this.cueTimers.push(id);
          }
        });
        this.recordSfxPlay();
      });
      this.speakPhrase(cue);
    });
  }

  public playHappyBirthdayCue(): void {
    if (this.isMuted) return;
    this.clearCueTimers();
    this.stopCueSlots();
    this.ensureSfxPools();
    const cue = COUNTDOWN_AUDIO_CUES.HAPPY_BIRTHDAY;

    if (this.playDecodedSfxBuffer(this.sfxBuffers.get(SFX_AUDIO_URLS.happy), 1.0, this.activeCueBufferSources)) {
      return;
    }

    this.playSlot(this.cueSlots.happy, 1.0, () => {
      const fanfareNotes: Array<{ delayMs: number; freq: number; dur: number; gain: number; bass?: number }> = [
        { delayMs: 0, freq: 523.25, dur: 0.36, gain: 0.78, bass: 261.63 },
        { delayMs: 240, freq: 523.25, dur: 0.24, gain: 0.74 },
        { delayMs: 440, freq: 587.33, dur: 0.46, gain: 0.86, bass: 293.66 },
        { delayMs: 840, freq: 523.25, dur: 0.46, gain: 0.86 },
        { delayMs: 1240, freq: 698.46, dur: 0.52, gain: 0.92, bass: 349.23 },
        { delayMs: 1680, freq: 659.25, dur: 0.95, gain: 0.95, bass: 329.63 },
        { delayMs: 1680, freq: 1046.5, dur: 0.95, gain: 0.62 },
        { delayMs: 1740, freq: 783.99, dur: 0.85, gain: 0.55 },
      ];

      for (const note of fanfareNotes) {
        const trigger = () => {
          this.withRunningAudio((ctx, dest) => {
            if (note.bass) {
              this.triggerCountdownPulse(ctx, dest, note.bass, 0.48);
            }
            this.triggerCountdownBell(ctx, dest, note.freq, note.dur, note.gain);
          });
        };
        if (note.delayMs === 0) {
          trigger();
          this.recordSfxPlay();
        } else {
          this.cueTimers.push(window.setTimeout(trigger, note.delayMs));
        }
      }
      this.speakPhrase(cue);
    });
  }

  public stopSpeech(): void {
    this.clearCueTimers();
    this.stopCueSlots();
    if (this.speechTimerId !== null) {
      window.clearTimeout(this.speechTimerId);
      this.speechTimerId = null;
    }
    this.activeUtterance = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  public startMusic(): void {
    const wasPlaying = this.isPlaying;
    this.isPlaying = true;
    this.pausedForExternalTrack = false;
    this.cakeSongPrimeToken++;
    this.cakeSongPrimed = true;
    this.intentionalPause = false;
    this.ensureContext();
    this.preloadDecodedBuffers();
    this.startMusicWatchdog();

    // Primary playback path: decoded AudioBuffer on already-unlocked AudioContext
    // (Immune to 52s delayed-autoplay blocks and getUserMedia mic hardware transitions)
    if (this.startSongBufferPlayback()) {
      return;
    }

    const audio = this.ensureCakeSongAudio();
    if (!audio) return;

    audio.loop = true;
    audio.muted = this.isMuted;
    audio.volume = this.isMuted ? 0 : CAKE_SONG_VOLUME;
    if (!wasPlaying) {
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore if metadata not loaded yet
      }
    } else if (!audio.paused) {
      this.notifyMusicState();
      return;
    }

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise
        .then(() => {
          this.notifyMusicState();
        })
        .catch(() => {
          this.attachMusicGestureResume();
        });
    }
  }

  public ensureMusicContinuing(): void {
    if (this.pausedForExternalTrack) return;
    if (!this.isPlaying) {
      this.startMusic();
      return;
    }
    this.intentionalPause = false;
    this.ensureContext();
    this.startMusicWatchdog();

    if (this.startSongBufferPlayback()) {
      return;
    }

    const audio = this.ensureCakeSongAudio();
    if (!audio) return;
    audio.loop = true;
    audio.muted = this.isMuted;
    audio.volume = this.isMuted ? 0 : CAKE_SONG_VOLUME;
    if (audio.ended || (Number.isFinite(audio.duration) && audio.duration > 0 && audio.currentTime >= audio.duration - 0.05)) {
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek errors
      }
    }
    if (audio.paused && !this.isSongBufferPlaying) {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            this.notifyMusicState();
          })
          .catch(() => {
            this.attachMusicGestureResume();
          });
      }
    } else {
      this.notifyMusicState();
    }
  }

  public pauseMusicForExternalTrack(): void {
    this.pausedForExternalTrack = true;
    this.intentionalPause = true;
    this.stopMusicWatchdog();
    this.stopSongBufferPlayback();
    if (this.cakeSongAudio && !this.cakeSongAudio.paused) {
      this.cakeSongAudio.pause();
    }
    this.notifyMusicState();
  }

  public resumeMusicFromExternalTrack(): void {
    if (!this.pausedForExternalTrack) return;
    this.pausedForExternalTrack = false;
    this.intentionalPause = false;
    if (this.isPlaying) {
      this.ensureMusicContinuing();
    }
  }

  public stopMusic(): void {
    this.isPlaying = false;
    this.pausedForExternalTrack = false;
    this.intentionalPause = true;
    this.stopMusicWatchdog();
    this.stopSongBufferPlayback();
    if (this.musicGestureCleanup) {
      this.musicGestureCleanup();
      this.musicGestureCleanup = null;
    }
    if (this.cakeSongAudio) {
      this.cakeSongAudio.pause();
      try {
        this.cakeSongAudio.currentTime = 0;
      } catch {
        // Ignore seek errors
      }
    }
    this.notifyMusicState();
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public toggleMute(): boolean {
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (muted) {
      this.stopSpeech();
    }
    if (this.cakeSongAudio) {
      this.cakeSongAudio.muted = muted;
      this.cakeSongAudio.volume = muted ? 0 : CAKE_SONG_VOLUME;
    }
    for (const slot of this.getAllSfxSlots()) {
      slot.el.muted = muted;
      slot.el.volume = muted ? 0 : 1.0;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.96, this.ctx.currentTime, 0.04);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(muted ? 0 : CAKE_SONG_VOLUME, this.ctx.currentTime, 0.04);
    }
    this.notifyCustomStatus();
    this.notifyMusicState();
  }

  public playBlowOutWhoosh(): void {
    this.withRunningAudio((ctx, dest) => {
      const now = ctx.currentTime;
      const bufferSize = Math.floor(ctx.sampleRate * 0.45);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      filter.frequency.exponentialRampToValueAtTime(180, now + 0.42);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(now);
      noise.stop(now + 0.45);
    });
  }

  private stopSourceSet(set: Set<AudioBufferSourceNode>): void {
    for (const src of set) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    }
    set.clear();
  }

  public scheduleFireworkShow(
    rockets: Array<{ launchTimeSec: number; ascendDurationSec: number; soundMode?: 'single' | 'launch-and-burst' }>
  ): void {
    this.stopFireworkShow();
    this.ensureContext();
    this.ensureSfxPools();
    this.preloadDecodedBuffers();

    // Note: solo character fireworks (soundMode === 'single') are triggered frame-accurately inside IntroParticleStage useFrame
    // so launch and burst sounds align to the exact visual rocket ascent and explosion frame with zero timer drift.
    for (const rocket of rockets) {
      if (rocket.soundMode === 'single') continue;

      const launchTimer = window.setTimeout(() => {
        this.triggerFireworkLaunch(false);
      }, Math.max(0, rocket.launchTimeSec * 1000));

      const explodeTimer = window.setTimeout(() => {
        this.triggerFireworkExplosion(false);
      }, Math.max(0, (rocket.launchTimeSec + rocket.ascendDurationSec) * 1000));

      this.fireworkTimers.push(launchTimer, explodeTimer);
    }
  }

  public stopFireworkShow(): void {
    for (const id of this.fireworkTimers) {
      window.clearTimeout(id);
    }
    this.fireworkTimers = [];
    this.stopSourceSet(this.activeFireworkBufferSources);
    this.stopSourceSet(this.activeSoloLaunchSources);
    this.stopSourceSet(this.activeSoloBurstSources);

    const allFw = [...this.fwBoomPool];
    if (this.customFireworkSlot) allFw.push(this.customFireworkSlot);
    for (const slot of allFw) {
      slot.playToken++;
      slot.el.pause();
      try {
        slot.el.currentTime = 0;
      } catch {
        // Ignore seek errors
      }
    }
  }

  public triggerSoloFireworkShoot(variant = 0): void {
    if (this.isMuted || this.customFireworkUrl) return;
    this.stopSourceSet(this.activeSoloLaunchSources);

    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureSynthFireworkBuffers(ctx);

    const launchBuf = this.soloLaunchBuffers[Math.abs(variant) % this.soloLaunchBuffers.length];
    if (this.playDecodedSfxBuffer(launchBuf, 0.94, this.activeSoloLaunchSources)) {
      return;
    }

    this.withRunningAudio((c) => {
      this.ensureSynthFireworkBuffers(c);
      const buf = this.soloLaunchBuffers[Math.abs(variant) % this.soloLaunchBuffers.length];
      this.playDecodedSfxBuffer(buf, 0.94, this.activeSoloLaunchSources);
    });
  }

  public triggerSoloFireworkBurst(variant = 0): void {
    if (this.isMuted) return;
    // As the rocket reaches apex, stop its shoot-up tail and play strictly ONE clean single boom
    this.stopSourceSet(this.activeSoloLaunchSources);
    this.stopSourceSet(this.activeSoloBurstSources);
    for (const slot of this.fwBoomPool) {
      slot.playToken++;
      slot.el.pause();
      try {
        slot.el.currentTime = 0;
      } catch {
        // Ignore seek errors
      }
    }

    if (this.customFireworkUrl) {
      if (this.playDecodedSfxBuffer(this.customFireworkBuffer, 0.98, this.activeSoloBurstSources)) {
        return;
      }
      if (this.customFireworkSlot) {
        this.playSlot(this.customFireworkSlot, 0.98, () => {});
        return;
      }
    }

    const idx = Math.abs(variant);
    const hdMasterBuf = this.sfxBuffers.get(SFX_AUDIO_URLS.fwHdMaster);
    const slice = SOLO_HD_FIREWORK_SLICES[idx % SOLO_HD_FIREWORK_SLICES.length];
    if (this.playDecodedSfxBuffer(hdMasterBuf, 1.08, this.activeSoloBurstSources, slice)) {
      return;
    }

    const ctx = this.ensureContext();
    if (ctx) {
      this.ensureSynthFireworkBuffers(ctx);
      const synthBuf = this.soloExplosionBuffers[idx % this.soloExplosionBuffers.length];
      if (
        this.playDecodedSfxBuffer(synthBuf, 1.02, this.activeSoloBurstSources, {
          offsetSec: 0,
          durationSec: 0.82,
        })
      ) {
        return;
      }
    }

    const url = SFX_AUDIO_URLS.fwBoom[idx % SFX_AUDIO_URLS.fwBoom.length];
    if (
      this.playDecodedSfxBuffer(this.sfxBuffers.get(url), 1.02, this.activeSoloBurstSources, {
        offsetSec: 0,
        durationSec: 0.8,
      })
    ) {
      return;
    }

    this.ensureSfxPools();
    const slot =
      this.fwBoomPool.length > 0 ? this.fwBoomPool[idx % this.fwBoomPool.length] : undefined;
    this.playSlot(slot, 0.98, () => {
      this.withRunningAudio((c) => {
        this.ensureSynthFireworkBuffers(c);
        const synthBuf = this.soloExplosionBuffers[idx % this.soloExplosionBuffers.length];
        this.playDecodedSfxBuffer(synthBuf, 1.02, this.activeSoloBurstSources, {
          offsetSec: 0,
          durationSec: 0.82,
        });
      });
    });
  }

  public triggerFireworkLaunch(singleMode = false): void {
    if (singleMode) {
      this.triggerSoloFireworkShoot(this.fwBoomCursor);
      return;
    }
    if (this.isMuted) return;

    const perfNow = performance.now();
    if (perfNow - this.lastLaunchMs < 85) return;
    this.lastLaunchMs = perfNow;

    if (this.customFireworkUrl) return;

    if (this.activeFireworkBufferSources.size >= 4) {
      const oldest = this.activeFireworkBufferSources.values().next().value;
      if (oldest) {
        try {
          oldest.stop();
        } catch {
          // Ignore
        }
        this.activeFireworkBufferSources.delete(oldest);
      }
    }

    const ctx = this.ensureContext();
    if (!ctx) return;
    this.ensureSynthFireworkBuffers(ctx);
    const buf = this.soloLaunchBuffers[this.fwBoomCursor % this.soloLaunchBuffers.length];
    if (this.playDecodedSfxBuffer(buf, 0.88, this.activeFireworkBufferSources)) {
      return;
    }

    this.withRunningAudio((c) => {
      this.ensureSynthFireworkBuffers(c);
      const b = this.soloLaunchBuffers[this.fwBoomCursor % this.soloLaunchBuffers.length];
      this.playDecodedSfxBuffer(b, 0.88, this.activeFireworkBufferSources);
    });
  }

  public triggerFireworkExplosion(singleMode = false): void {
    if (singleMode) {
      this.triggerSoloFireworkBurst(this.fwBoomCursor++);
      return;
    }
    if (this.isMuted) return;

    const perfNow = performance.now();
    const minSpacing = this.customFireworkUrl ? 380 : 120;
    if (perfNow - this.lastExplosionMs < minSpacing) return;
    this.lastExplosionMs = perfNow;

    if (this.customFireworkUrl) {
      if (this.activeFireworkBufferSources.size >= 3) {
        const oldest = this.activeFireworkBufferSources.values().next().value;
        if (oldest) {
          try {
            oldest.stop();
          } catch {
            // Ignore
          }
          this.activeFireworkBufferSources.delete(oldest);
        }
      }
      if (this.playDecodedSfxBuffer(this.customFireworkBuffer, 0.98, this.activeFireworkBufferSources)) {
        return;
      }
      if (this.customFireworkSlot) {
        this.playSlot(this.customFireworkSlot, 0.98, () => {});
        return;
      }
    }

    this.ensureSfxPools();
    if (this.activeFireworkBufferSources.size >= 4) {
      const oldest = this.activeFireworkBufferSources.values().next().value;
      if (oldest) {
        try {
          oldest.stop();
        } catch {
          // Ignore
        }
        this.activeFireworkBufferSources.delete(oldest);
      }
    }
    const idx = this.fwBoomCursor++;
    const hdMasterBuf = this.sfxBuffers.get(SFX_AUDIO_URLS.fwHdMaster);
    const slice = HD_FIREWORK_BURST_SLICES[idx % HD_FIREWORK_BURST_SLICES.length];
    if (this.playDecodedSfxBuffer(hdMasterBuf, 1.08, this.activeFireworkBufferSources, slice)) {
      return;
    }

    const url = SFX_AUDIO_URLS.fwBoom[idx % SFX_AUDIO_URLS.fwBoom.length];
    if (this.playDecodedSfxBuffer(this.sfxBuffers.get(url), 1.05, this.activeFireworkBufferSources)) {
      return;
    }

    const slot =
      this.fwBoomPool.length > 0 ? this.fwBoomPool[idx % this.fwBoomPool.length] : undefined;

    this.playSlot(slot, 0.98, () => {
      this.withRunningAudio((c) => {
        this.ensureSynthFireworkBuffers(c);
        const synthBuf = this.soloExplosionBuffers[idx % this.soloExplosionBuffers.length];
        this.playDecodedSfxBuffer(synthBuf, 0.98, this.activeFireworkBufferSources);
      });
    });
  }

  private triggerCountdownBell(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    durationSec: number,
    peakGain = 0.7
  ): void {
    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();

    g1.gain.setValueAtTime(0.001, now);
    g1.gain.linearRampToValueAtTime(peakGain, now + 0.014);
    g1.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    g2.gain.setValueAtTime(0.001, now);
    g2.gain.linearRampToValueAtTime(peakGain * 0.32, now + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.001, now + durationSec * 0.65);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(dest);
    g2.connect(dest);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.04);
    osc2.stop(now + durationSec * 0.7 + 0.04);
  }

  private triggerCountdownPulse(
    ctx: AudioContext,
    dest: AudioNode,
    startFreq: number,
    durationSec: number
  ): void {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(48, startFreq * 0.5), now + durationSec * 0.85);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.55, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + durationSec + 0.04);
  }
}

export const birthdayAudio = new BirthdayAudioEngine();

export interface MicBlowController {
  stop: () => void;
}

let initialMediaAttemptPromise: Promise<boolean> | null = null;
let initialMediaGranted = false;
let initialMediaAttemptedWithGesture = false;
let initialAudioGranted = false;
let initialVideoGranted = false;
let preAcquiredAudioTracks: MediaStreamTrack[] = [];
let preAcquiredVideoTracks: MediaStreamTrack[] = [];

function stashPreAcquiredTracks(stream: MediaStream | null): void {
  if (!stream) return;
  const audioTracks =
    typeof stream.getAudioTracks === 'function' ? stream.getAudioTracks() : [];
  const videoTracks =
    typeof stream.getVideoTracks === 'function' ? stream.getVideoTracks() : [];

  if (audioTracks.length > 0) {
    preAcquiredAudioTracks.forEach((t) => t.stop());
    preAcquiredAudioTracks = audioTracks.map((t) => {
      t.enabled = false;
      return t;
    });
    initialAudioGranted = true;
  }
  if (videoTracks.length > 0) {
    preAcquiredVideoTracks.forEach((t) => t.stop());
    preAcquiredVideoTracks = videoTracks.map((t) => {
      t.enabled = false;
      return t;
    });
    initialVideoGranted = true;
  }
  if (audioTracks.length === 0 && videoTracks.length === 0 && typeof stream.getTracks === 'function') {
    stream.getTracks().forEach((t) => t.stop());
  }
}

export function shouldSkipLaterMediaRequest(kind: 'audio' | 'video'): boolean {
  if (!initialMediaAttemptedWithGesture) return false;
  return kind === 'audio' ? !initialAudioGranted : !initialVideoGranted;
}

export function consumePreAcquiredVideoStream(): MediaStream | null {
  const live = preAcquiredVideoTracks.filter((t) => t.readyState === 'live');
  preAcquiredVideoTracks = [];
  if (live.length === 0 || typeof MediaStream !== 'function') return null;
  live.forEach((t) => {
    t.enabled = true;
  });
  return new MediaStream(live);
}

function consumePreAcquiredAudioStream(): MediaStream | null {
  const live = preAcquiredAudioTracks.filter((t) => t.readyState === 'live');
  preAcquiredAudioTracks = [];
  if (live.length === 0 || typeof MediaStream !== 'function') return null;
  live.forEach((t) => {
    t.enabled = true;
  });
  return new MediaStream(live);
}

/**
 * Requests access to both microphone and camera up front (when opening the gift) and retains
 * the disabled tracks for seamless reuse later without showing a second permission prompt.
 */
export function requestInitialMicrophoneAndCameraAccess(fromUserGesture = false): Promise<boolean> {
  if (initialMediaGranted) return Promise.resolve(true);
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    return Promise.resolve(false);
  }
  if (initialMediaAttemptPromise) return initialMediaAttemptPromise;
  if (initialMediaAttemptedWithGesture) return Promise.resolve(false);

  if (fromUserGesture) {
    initialMediaAttemptedWithGesture = true;
  }

  const attempt = (async () => {
    const attemptStartPerf = typeof performance !== 'undefined' ? performance.now() : 0;
    let granted = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: true,
        },
        video: { width: 320, height: 240, facingMode: 'user' },
      });
      stashPreAcquiredTracks(stream);
      granted = true;
    } catch (err) {
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'OverconstrainedError' || errName === 'NotFoundError') {
        try {
          const simpleStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: true,
          });
          stashPreAcquiredTracks(simpleStream);
          granted = true;
        } catch (err2) {
          const err2Name = err2 instanceof Error ? err2.name : '';
          if (err2Name === 'OverconstrainedError' || err2Name === 'NotFoundError') {
            try {
              const aStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
              stashPreAcquiredTracks(aStream);
              granted = true;
            } catch {
              // Ignore missing mic
            }
            try {
              const vStream = await navigator.mediaDevices.getUserMedia({
                audio: false,
                video: { width: 320, height: 240, facingMode: 'user' },
              });
              stashPreAcquiredTracks(vStream);
              granted = true;
            } catch {
              // Ignore missing camera
            }
          }
        }
      }
    }

    const elapsedMs = typeof performance !== 'undefined' ? performance.now() - attemptStartPerf : 0;
    if (granted) {
      initialMediaGranted = true;
    } else if (!fromUserGesture && elapsedMs <= 250) {
      // Browser silently rejected pre-gesture getUserMedia; allow retry once on the very first user tap
      initialMediaAttemptPromise = null;
    } else {
      // User already saw the permission dialog and declined; never prompt again later
      initialMediaAttemptedWithGesture = true;
    }

    try {
      const navWithSession = navigator as Navigator & { audioSession?: { type: string } };
      if (navWithSession.audioSession) {
        navWithSession.audioSession.type = 'playback';
      }
    } catch {
      // Ignore unsupported audioSession
    }

    return granted;
  })();

  initialMediaAttemptPromise = attempt;
  return attempt;
}

/**
 * Starts listening to the user's microphone for sustained blowing air turbulence
 * to extinguish the birthday candles.
 */
export async function startMicrophoneBlowMonitor(
  onBlowDetected: () => void,
  onStatusChange?: (active: boolean) => void
): Promise<MicBlowController> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    onStatusChange?.(false);
    return { stop: () => {} };
  }

  if (initialMediaAttemptPromise) {
    await initialMediaAttemptPromise.catch(() => false);
  }

  let stream: MediaStream | null = consumePreAcquiredAudioStream();
  if (!stream && shouldSkipLaterMediaRequest('audio')) {
    onStatusChange?.(false);
    return { stop: () => {} };
  }

  let audioCtx: AudioContext | null = null;
  let ownsAudioCtx = false;
  let source: MediaStreamAudioSourceNode | null = null;
  let analyser: AnalyserNode | null = null;
  let silentSink: GainNode | null = null;
  let timerId = 0;
  let consecutiveBlowFrames = 0;
  let disposed = false;

  const navWithSession = navigator as Navigator & {
    audioSession?: { type: string };
  };

  const resumeIfSuspended = () => {
    if (audioCtx && audioCtx.state !== 'running') {
      void audioCtx.resume().catch(() => {});
    }
  };

  try {
    // On iOS 17+, switch audioSession away from playback-only BEFORE mic capture so mic hardware opens unmuted
    try {
      if (navWithSession.audioSession) {
        navWithSession.audioSession.type = 'play-and-record';
      }
    } catch {
      // Ignore unsupported audioSession
    }

    const usedStashedAudio = Boolean(stream);
    if (!stream) {
      try {
        // Keep AGC enabled so iPhone bottom speaker/mic stays sensitive while disabling noise suppression for airflow
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: true,
          },
          video: false,
        });
      } catch {
        // Fallback for browsers/devices rejecting custom audio constraints
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      }
    }

    if (disposed) {
      stream.getTracks().forEach((t) => t.stop());
      return { stop: () => {} };
    }

    // Prefer already-running shared AudioContext (critical on iOS Safari where dual AudioContexts can stall),
    // falling back to pre-unlocked micCtx or a fresh AudioContext if needed
    const sharedCtx = birthdayAudio.getSharedContext();
    const fallbackMicCtx = birthdayAudio.getOrCreateMicContext();
    audioCtx =
      sharedCtx && sharedCtx.state === 'running'
        ? sharedCtx
        : fallbackMicCtx ?? sharedCtx;

    if (!audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        stream.getTracks().forEach((t) => t.stop());
        onStatusChange?.(false);
        return { stop: () => {} };
      }
      audioCtx = new AudioCtx();
      ownsAudioCtx = true;
    }

    if (audioCtx.state !== 'running') {
      await audioCtx.resume().catch(() => {});
    }

    try {
      source = audioCtx.createMediaStreamSource(stream);
    } catch {
      // Sample-rate mismatch guard: fall back to dedicated micCtx
      const dedicatedCtx = birthdayAudio.getOrCreateMicContext();
      if (!dedicatedCtx) throw new Error('Unable to create MediaStreamAudioSourceNode');
      audioCtx = dedicatedCtx;
      if (audioCtx.state !== 'running') {
        await audioCtx.resume().catch(() => {});
      }
      source = audioCtx.createMediaStreamSource(stream);
    }

    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 1024;
    // Sensitive dB window (-95..-28 dBFS) so air blown across iPhone speaker/mic registers cleanly
    analyser.minDecibels = -95;
    analyser.maxDecibels = -28;
    analyser.smoothingTimeConstant = 0.28;

    // Connect AnalyserNode via tiny inaudible non-zero gain so WebKit/iOS Safari never optimizes away live mic pulls
    silentSink = audioCtx.createGain();
    silentSink.gain.value = 0.0001;
    source.connect(analyser);
    analyser.connect(silentSink);
    silentSink.connect(audioCtx.destination);

    window.addEventListener('pointerdown', resumeIfSuspended, { capture: true, passive: true });
    window.addEventListener('pointerup', resumeIfSuspended, { capture: true, passive: true });
    window.addEventListener('touchend', resumeIfSuspended, { capture: true, passive: true });
    window.addEventListener('click', resumeIfSuspended, { capture: true, passive: true });
    window.addEventListener('keydown', resumeIfSuspended, { capture: true, passive: true });

    const bins = new Uint8Array(analyser.frequencyBinCount);
    const timeBins = new Uint8Array(analyser.fftSize);
    let ambientBroadBaseline = 16;
    let ambientWindBaseline = 20;
    let ambientAirBaseline = 14;
    let ambientTimeRms = 0.006;
    let ambientSamples = 0;
    let zeroTickCount = 0;
    let reacquiredAfterZero = false;
    onStatusChange?.(true);

    // Ensure background birthday music keeps playing seamlessly after browser mic stream acquisition
    birthdayAudio.ensureMusicContinuing();
    const resumeTimer1 = window.setTimeout(() => {
      if (!disposed) birthdayAudio.ensureMusicContinuing();
    }, 120);
    const resumeTimer2 = window.setTimeout(() => {
      if (!disposed) birthdayAudio.ensureMusicContinuing();
    }, 450);

    let warmupTicks = 0;

    timerId = window.setInterval(() => {
      if (!analyser || !audioCtx) return;
      if (audioCtx.state !== 'running') {
        void audioCtx.resume().catch(() => {});
        return;
      }
      analyser.getByteFrequencyData(bins);
      analyser.getByteTimeDomainData(timeBins);

      // Guard against iOS Safari muting a stashed track across audioSession route changes
      if (usedStashedAudio && !reacquiredAfterZero) {
        let peakBin = 0;
        for (let i = 0; i < bins.length; i += 4) {
          if (bins[i] > peakBin) peakBin = bins[i];
        }
        if (peakBin === 0) {
          zeroTickCount++;
          if (zeroTickCount >= 8) {
            reacquiredAfterZero = true;
            void navigator.mediaDevices
              .getUserMedia({
                audio: {
                  echoCancellation: false,
                  noiseSuppression: false,
                  autoGainControl: true,
                },
                video: false,
              })
              .then((freshStream) => {
                if (disposed || !audioCtx || !analyser) {
                  freshStream.getTracks().forEach((t) => t.stop());
                  return;
                }
                try {
                  source?.disconnect();
                } catch {
                  // Ignore
                }
                stream?.getTracks().forEach((t) => t.stop());
                stream = freshStream;
                source = audioCtx.createMediaStreamSource(freshStream);
                source.connect(analyser);
              })
              .catch(() => {});
          }
        } else {
          zeroTickCount = 0;
        }
      }

      if (warmupTicks < 3) {
        warmupTicks++;
        return;
      }
      const { isBlow, avgBroad, avgWind, avgAir, timeRms, isStrong } = detectAdaptiveMicrophoneBlow(
        bins,
        timeBins,
        audioCtx.sampleRate || 48000,
        ambientBroadBaseline,
        ambientWindBaseline,
        ambientTimeRms,
        ambientAirBaseline
      );

      if (isBlow) {
        consecutiveBlowFrames += isStrong ? 2 : 1;
        if (consecutiveBlowFrames >= 2) {
          consecutiveBlowFrames = 0;
          onBlowDetected();
        }
      } else {
        consecutiveBlowFrames = Math.max(0, consecutiveBlowFrames - 1);
        const clampedBroad = Math.min(avgBroad, 32);
        const clampedWind = Math.min(avgWind, 36);
        const clampedAir = Math.min(avgAir, 28);
        const clampedRms = Math.min(timeRms, 0.025);
        if (ambientSamples < 8) {
          ambientSamples++;
          if (ambientSamples === 1) {
            ambientBroadBaseline = clampedBroad;
            ambientWindBaseline = clampedWind;
            ambientAirBaseline = clampedAir;
            ambientTimeRms = clampedRms;
          } else {
            ambientBroadBaseline = ambientBroadBaseline * 0.72 + clampedBroad * 0.28;
            ambientWindBaseline = ambientWindBaseline * 0.72 + clampedWind * 0.28;
            ambientAirBaseline = ambientAirBaseline * 0.72 + clampedAir * 0.28;
            ambientTimeRms = ambientTimeRms * 0.72 + clampedRms * 0.28;
          }
        } else {
          ambientBroadBaseline = ambientBroadBaseline * 0.92 + clampedBroad * 0.08;
          ambientWindBaseline = ambientWindBaseline * 0.92 + clampedWind * 0.08;
          ambientAirBaseline = ambientAirBaseline * 0.92 + clampedAir * 0.08;
          ambientTimeRms = ambientTimeRms * 0.92 + clampedRms * 0.08;
        }
      }
    }, 60);

    return {
      stop: () => {
        disposed = true;
        window.clearTimeout(resumeTimer1);
        window.clearTimeout(resumeTimer2);
        window.clearInterval(timerId);
        window.removeEventListener('pointerdown', resumeIfSuspended, { capture: true });
        window.removeEventListener('pointerup', resumeIfSuspended, { capture: true });
        window.removeEventListener('touchend', resumeIfSuspended, { capture: true });
        window.removeEventListener('click', resumeIfSuspended, { capture: true });
        window.removeEventListener('keydown', resumeIfSuspended, { capture: true });
        try {
          source?.disconnect();
          analyser?.disconnect();
          silentSink?.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        stream?.getTracks().forEach((t) => t.stop());
        if (ownsAudioCtx && audioCtx && audioCtx.state !== 'closed') {
          void audioCtx.close();
        }
        try {
          if (navWithSession.audioSession) {
            navWithSession.audioSession.type = 'playback';
          }
        } catch {
          // Ignore unsupported audioSession
        }
        onStatusChange?.(false);
        birthdayAudio.ensureMusicContinuing();
      },
    };
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    onStatusChange?.(false);
    return { stop: () => {} };
  }
}
