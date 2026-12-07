import { useCallback, useEffect, useRef } from 'react';

export const LANY_ANYTHING_4U_VIDEO_ID = 'bTUHUimr-5E';

interface BearSongPlayerProps {
  open: boolean;
  triggerKey: number;
}

function postYtCommand(iframe: HTMLIFrameElement | null, func: string, args: unknown[] = []): void {
  const target = iframe?.contentWindow;
  if (!target) return;
  try {
    target.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  } catch {
    // Ignore cross-origin postMessage errors
  }
}

export function BearSongPlayer({ open, triggerKey }: BearSongPlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const sendPlayCommands = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe?.contentWindow) return;
    try {
      iframe.contentWindow.postMessage(JSON.stringify({ event: 'listening' }), '*');
    } catch {
      // Ignore
    }
    postYtCommand(iframe, 'unMute');
    postYtCommand(iframe, 'setVolume', [100]);
    postYtCommand(iframe, 'playVideo');
  }, []);

  useEffect(() => {
    if (!open) return;
    const t1 = window.setTimeout(sendPlayCommands, 350);
    const t2 = window.setTimeout(sendPlayCommands, 950);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [open, triggerKey, sendPlayCommands]);

  if (!open) return null;

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : '';
  const embedSrc = `https://www.youtube.com/embed/${LANY_ANYTHING_4U_VIDEO_ID}?autoplay=1&playsinline=1&enablejsapi=1&rel=0${origin}`;

  return (
    <div
      aria-hidden="true"
      data-testid="bear-song-player"
      className="pointer-events-none fixed bottom-0 left-0 z-0 h-[1px] w-[1px] overflow-hidden opacity-[0.005]"
    >
      <iframe
        key={triggerKey}
        ref={iframeRef}
        onLoad={sendPlayCommands}
        src={embedSrc}
        title="LANY - anything 4 u"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        className="h-full w-full border-0"
      />
    </div>
  );
}
