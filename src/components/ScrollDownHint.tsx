import React, { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';

interface ScrollDownHintProps {
  visibleOnStart: boolean;
  progress: number;
  reducedMotion: boolean;
  onStartScroll: () => void;
}

export const ScrollDownHint: React.FC<ScrollDownHintProps> = ({
  visibleOnStart,
  progress,
  reducedMotion,
  onStartScroll,
}) => {
  const [dismissedByTime, setDismissedByTime] = useState(false);
  const [dismissedByScroll, setDismissedByScroll] = useState(false);

  useEffect(() => {
    if (!visibleOnStart) return;
    const timer = window.setTimeout(() => {
      setDismissedByTime(true);
    }, 7500);
    return () => window.clearTimeout(timer);
  }, [visibleOnStart]);

  useEffect(() => {
    if (progress > 0.012) {
      setDismissedByScroll(true);
    }
  }, [progress]);

  if (!visibleOnStart) return null;

  const isVisible = !dismissedByTime && !dismissedByScroll && progress <= 0.012;

  return (
    <div
      className={`fixed bottom-8 left-1/2 z-20 -translate-x-1/2 transition-opacity duration-500 ${
        isVisible ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      <button
        type="button"
        data-testid="scroll-down-hint"
        onClick={onStartScroll}
        aria-label="Scroll down to start solar sequence"
        className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-xl px-4 py-2 text-[#e6f0ff] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
      >
        <span className="text-[13px] font-semibold tracking-[0.22em] uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
          Scroll down
        </span>
        <span
          className={`flex h-6 w-px bg-gradient-to-b from-sky-300/90 to-transparent ${
            reducedMotion ? '' : 'animate-pulse'
          }`}
          aria-hidden="true"
        />
        <ChevronDown
          className={`h-4 w-4 text-sky-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] ${
            reducedMotion ? '' : 'animate-bounce'
          }`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
};
