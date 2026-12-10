import React from 'react';
import { StoryStage } from '../utils/spaceWeatherTimeline';

interface ScrollProgressRailProps {
  progress: number;
  stage: StoryStage;
  onJumpToStage: (stage: StoryStage) => void;
}

const STAGES: { id: StoryStage; label: string }[] = [
  { id: 1, label: 'Space Scene' },
  { id: 2, label: 'Solar Flare' },
  { id: 3, label: 'Impact' },
  { id: 4, label: 'Solar Activity' },
  { id: 5, label: 'Dashboard' },
];

export const ScrollProgressRail: React.FC<ScrollProgressRailProps> = ({
  progress,
  stage,
  onJumpToStage,
}) => {
  // Strictly hidden during Stages 1-3 so the space sequence remains unobstructed
  if (stage < 4) return null;

  return (
    <aside
      aria-label="Story stage navigation"
      className="fixed right-3 top-1/2 z-20 hidden -translate-y-1/2 flex-col items-end gap-2 sm:flex"
    >
      <div className="sw-glass-card flex flex-col gap-1.5 rounded-xl border border-[#2a62b8]/35 p-1.5">
        {STAGES.map((item) => {
          const active = stage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onJumpToStage(item.id)}
              title={item.label}
              className={`group flex items-center gap-2 rounded-lg px-2 py-1 text-[11px] font-medium transition-all ${
                active
                  ? 'bg-sky-500/25 text-white'
                  : 'text-[#8ea9d2] hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="hidden opacity-0 transition-opacity group-hover:inline group-hover:opacity-100">
                {item.label}
              </span>
              <span
                className={`h-2 w-2 rounded-full transition-all ${
                  active
                    ? 'scale-125 bg-sky-400 shadow-[0_0_8px_#38bdf8]'
                    : 'bg-[#3e649c]'
                }`}
              />
            </button>
          );
        })}
      </div>
    </aside>
  );
};
