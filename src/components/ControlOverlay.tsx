import { useState } from 'react';
import {
  Mic,
  X,
  Gift,
  Lock,
  Clock,
  Flame,
  Hand,
} from 'lucide-react';
import { PolaroidMemorySpec } from '@/src/cake/cakeLogic';
import { IntroPhase } from '@/src/cake/introSequence';
import {
  formatUnlockTargetLabel,
  getDec12MidnightDate,
  GiftCountdownState,
  toDatetimeLocalValue,
} from '@/src/cake/giftSchedule';

interface ControlOverlayProps {
  introPhase: IntroPhase;
  giftCountdown: GiftCountdownState;
  giftTargetMs: number;
  onUpdateGiftUnlock: (targetMs: number, targetLabel: string) => void;
  giftOpening: boolean;
  onOpenGift: () => void;
  candlesLit: boolean;
  micActive: boolean;
  onBlowCandlesFallback: () => void;
  selectedMemory: { spec: PolaroidMemorySpec; previewUrl: string } | null;
  onCloseMemory: () => void;
}

function padTwo(n: number): string {
  return String(Math.max(0, n)).padStart(2, '0');
}

export function ControlOverlay({
  introPhase,
  giftCountdown,
  giftTargetMs,
  onUpdateGiftUnlock,
  giftOpening,
  onOpenGift,
  candlesLit,
  micActive,
  onBlowCandlesFallback,
  selectedMemory,
  onCloseMemory,
}: ControlOverlayProps) {
  const [wishNoteDismissed, setWishNoteDismissed] = useState(false);
  const [gestureNoteDismissed, setGestureNoteDismissed] = useState(false);
  const [timerEditorOpen, setTimerEditorOpen] = useState(false);
  const [customDateTime, setCustomDateTime] = useState<string>(() =>
    toDatetimeLocalValue(
      giftTargetMs > Date.now() ? new Date(giftTargetMs) : getDec12MidnightDate()
    )
  );

  const handleUnlockNow = () => {
    onUpdateGiftUnlock(Date.now() - 1000, 'Unlocked Now');
    setTimerEditorOpen(false);
  };

  const handleSetDec12 = () => {
    const dec12 = getDec12MidnightDate();
    setCustomDateTime(toDatetimeLocalValue(dec12));
    onUpdateGiftUnlock(dec12.getTime(), 'Dec 12 · 12:00 AM');
    setTimerEditorOpen(false);
  };

  const handleApplyCustom = () => {
    const parsed = new Date(customDateTime);
    if (!Number.isNaN(parsed.getTime())) {
      onUpdateGiftUnlock(parsed.getTime(), formatUnlockTargetLabel(parsed));
      setTimerEditorOpen(false);
    }
  };

  return (
    <>
      {/* Top-Right Gift Timer Controls (hidden once gift sequence begins) */}
      {introPhase === 'GIFT' && (
        <div className="fixed right-4 top-4 z-30 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => setTimerEditorOpen((prev) => !prev)}
            aria-expanded={timerEditorOpen}
            aria-label="Timer settings"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#d4af37]/35 bg-[#031d15]/90 px-3 py-1.5 text-xs font-medium text-[#e9d8ac] shadow-lg backdrop-blur-md transition-colors hover:border-[#f7e28b] hover:text-[#fff5d6]"
          >
            <Clock className="h-3.5 w-3.5 text-[#f7e28b]" />
            <span>Set Timer</span>
          </button>

          {timerEditorOpen && (
          <div
            role="dialog"
            aria-label="Gift unlock timer settings"
            className="w-64 rounded-xl border border-[#d4af37]/45 bg-[#02120d]/95 p-3.5 text-[#fff5d6] shadow-2xl backdrop-blur-md"
          >
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#f7e28b]">
                Gift Unlock Timer
              </span>
              <button
                type="button"
                onClick={() => setTimerEditorOpen(false)}
                aria-label="Close timer settings"
                className="rounded p-1 text-[#d8cbb0]/80 hover:bg-[#d4af37]/15 hover:text-[#fff5d6]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={handleUnlockNow}
                className="w-full rounded-lg border border-[#d4af37]/35 bg-[#05291e] px-3 py-1.5 text-left text-xs font-medium text-[#f7e28b] transition-colors hover:border-[#f7e28b] hover:bg-[#083b2c]"
              >
                Unlock Now (Skip Wait)
              </button>
              <button
                type="button"
                onClick={handleSetDec12}
                className="w-full rounded-lg border border-[#d4af37]/35 bg-[#05291e] px-3 py-1.5 text-left text-xs font-medium text-[#e9d8ac] transition-colors hover:border-[#f7e28b] hover:bg-[#083b2c]"
              >
                Lock to Dec 12 · 12:00 AM
              </button>
            </div>

            <div className="mt-3 border-t border-[#d4af37]/25 pt-2.5">
              <label
                htmlFor="gift-custom-datetime"
                className="mb-1 block text-[10px] uppercase tracking-wider text-[#d4af37]/85"
              >
                Custom Date &amp; Time
              </label>
              <input
                id="gift-custom-datetime"
                type="datetime-local"
                value={customDateTime}
                onChange={(e) => setCustomDateTime(e.target.value)}
                className="mb-2 w-full rounded-lg border border-[#d4af37]/35 bg-[#031d15] px-2.5 py-1.5 text-xs text-[#fff5d6] [color-scheme:dark] focus:border-[#f7e28b] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleApplyCustom}
                className="w-full rounded-lg bg-gradient-to-b from-[#f7e28b] to-[#c99e2c] px-3 py-1.5 text-xs font-semibold text-[#02120d] transition-opacity hover:opacity-95"
              >
                Apply Custom Timer
              </button>
            </div>
          </div>
          )}
        </div>
      )}

      {/* Initial Gift Reveal Screen: Gift Box, Countdown when locked, and Open Gift button */}
      {introPhase === 'GIFT' && (
        <div className="fixed bottom-10 left-1/2 z-20 flex w-full max-w-md -translate-x-1/2 flex-col items-center gap-3.5 px-4 sm:bottom-14">
          {giftCountdown.locked && (
            <div
              role="timer"
              aria-live="polite"
              aria-label="Gift unlock countdown"
              className="flex flex-col items-center gap-2 rounded-2xl border border-[#d4af37]/40 bg-[#02120d]/90 px-5 py-3 shadow-2xl backdrop-blur-md"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-[#f7e28b]/90">
                <Lock className="h-3 w-3 text-[#d4af37]" />
                <span>Opens {giftCountdown.targetLabel}</span>
              </div>

              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {[
                  { label: 'Days', value: padTwo(giftCountdown.days) },
                  { label: 'Hrs', value: padTwo(giftCountdown.hours) },
                  { label: 'Min', value: padTwo(giftCountdown.minutes) },
                  { label: 'Sec', value: padTwo(giftCountdown.seconds) },
                ].map((slot) => (
                  <div
                    key={slot.label}
                    className="flex min-w-[54px] flex-col items-center rounded-lg border border-[#d4af37]/30 bg-[#05291e]/90 px-2.5 py-1.5 sm:min-w-[62px]"
                  >
                    <span className="font-mono text-lg font-bold tabular-nums leading-none text-[#fff5d6] sm:text-xl">
                      {slot.value}
                    </span>
                    <span className="mt-1 text-[10px] uppercase tracking-widest text-[#d4af37]/85">
                      {slot.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={giftCountdown.locked || giftOpening}
            onClick={onOpenGift}
            aria-disabled={giftCountdown.locked}
            className={
              giftCountdown.locked
                ? 'inline-flex min-h-[48px] cursor-not-allowed items-center gap-2.5 rounded-xl border border-[#d4af37]/40 bg-[#031d15]/90 px-7 py-3 text-sm font-semibold tracking-wider text-[#e9d8ac]/80 shadow-xl whitespace-nowrap'
                : 'inline-flex min-h-[48px] items-center gap-2.5 rounded-xl border border-[#f7e28b] bg-gradient-to-b from-[#f7e28b] to-[#c99e2c] px-8 py-3 text-sm font-semibold tracking-wider text-[#02120d] shadow-2xl transition-transform hover:scale-[1.03] active:scale-[0.98] disabled:opacity-75 whitespace-nowrap'
            }
          >
            {giftCountdown.locked ? <Lock className="h-4 w-4 text-[#d4af37]" /> : <Gift className="h-4 w-4" />}
            <span>
              {giftCountdown.locked
                ? `Unlocks ${giftCountdown.targetLabel}`
                : giftOpening
                ? 'Opening...'
                : 'Open Gift'}
            </span>
          </button>
        </div>
      )}

      {/* Pop-Out Sticky Note #1: Small & tucked in bottom-left away from cake and candles */}
      {introPhase === 'CAKE' && candlesLit && !wishNoteDismissed && (
        <aside
          role="note"
          aria-label="Birthday Wish Reminder"
          className="fixed bottom-4 left-4 z-20 w-44 -rotate-2 rounded-lg border border-[#d4af37]/70 bg-[#fef3c7] p-2.5 pt-3 text-[#2c1810] shadow-xl sm:w-52 sm:p-3 sm:pt-3.5"
        >
          {/* Decorative gold pushpin */}
          <div className="absolute -top-1.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border border-[#78350f] bg-gradient-to-br from-[#fde68a] to-[#b45309] shadow-md" />

          <button
            type="button"
            onClick={() => setWishNoteDismissed(true)}
            aria-label="Dismiss wish sticky note"
            className="absolute right-1.5 top-1.5 rounded p-0.5 text-[#78350f]/75 transition-colors hover:bg-[#fde68a] hover:text-[#2c1810]"
          >
            <X className="h-3 w-3" />
          </button>

          <div className="mb-1 flex items-center gap-1">
            <Flame className="h-3.5 w-3.5 text-[#dc2626]" />
            <h2 className="font-display text-xs font-bold tracking-wide text-[#78350f]">
              Make a Wish!
            </h2>
          </div>

          <p className="font-serif-editorial text-xs leading-snug text-[#3b2010]">
            Make a birthday wish and blow into your mic to blow out the candles.
          </p>

          <button
            type="button"
            onClick={onBlowCandlesFallback}
            className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded border border-[#b45309]/40 bg-[#fde68a] px-2 py-1 text-[11px] font-semibold text-[#451a03] transition-colors hover:bg-[#fcd34d]"
          >
            <Mic className="h-3 w-3 text-[#b45309]" />
            <span>{micActive ? 'Tap to blow candles' : 'Blow out candles'}</span>
          </button>
        </aside>
      )}

      {/* Pop-Out Sticky Note #2: Compact hand & pinch guide after candles are blown out */}
      {introPhase === 'CAKE' && !candlesLit && !gestureNoteDismissed && (
        <aside
          role="note"
          aria-label="Hand Gesture Guide"
          className="fixed bottom-4 left-4 z-20 w-48 -rotate-1 rounded-lg border border-[#d4af37]/70 bg-[#fef3c7] p-2.5 pt-3 text-[#2c1810] shadow-xl sm:w-56 sm:p-3 sm:pt-3.5"
        >
          {/* Decorative gold pushpin */}
          <div className="absolute -top-1.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border border-[#78350f] bg-gradient-to-br from-[#fde68a] to-[#b45309] shadow-md" />

          <button
            type="button"
            onClick={() => setGestureNoteDismissed(true)}
            aria-label="Dismiss hand guide sticky note"
            className="absolute right-1.5 top-1.5 rounded p-0.5 text-[#78350f]/75 transition-colors hover:bg-[#fde68a] hover:text-[#2c1810]"
          >
            <X className="h-3 w-3" />
          </button>

          <div className="mb-1 flex items-center gap-1">
            <Hand className="h-3.5 w-3.5 text-[#b45309]" />
            <h2 className="font-display text-xs font-bold tracking-wide text-[#78350f]">
              Hand Magic!
            </h2>
          </div>

          <ul className="space-y-1 font-serif-editorial text-xs leading-snug text-[#3b2010]">
            <li>
              <strong className="font-semibold text-[#78350f]">Open &amp; close palm</strong> to
              expand &amp; merge the cake.
            </li>
            <li>
              <strong className="font-semibold text-[#78350f]">Pinch fingers</strong> to zoom in on
              any picture.
            </li>
          </ul>
        </aside>
      )}


      {/* Zoomed Polaroid Image Dialog (triggered by pointing finger or clicking a Polaroid) */}
      {selectedMemory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Polaroid Memory: ${selectedMemory.spec.title}`}
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4"
          onClick={onCloseMemory}
        >
          <div
            className="relative w-full max-w-sm rounded-xl border border-[#d4af37]/50 bg-[#031d15] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-end">
              <button
                type="button"
                onClick={onCloseMemory}
                aria-label="Close Polaroid Viewer"
                className="rounded-md p-1.5 text-[#d8cbb0] transition-colors hover:bg-[#d4af37]/15 hover:text-[#fff5d6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <img
              src={selectedMemory.previewUrl}
              alt={`${selectedMemory.spec.title} — ${selectedMemory.spec.subtitle}`}
              className="w-full rounded-md border border-[#d4af37]/30 object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}
