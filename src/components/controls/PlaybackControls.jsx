import { memo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  SkipForward,
  CheckCircle2,
  AlertTriangle,
  CircleDot,
} from 'lucide-react';
import { ALLOWED_SPEEDS } from '../../engine/constants.js';
import { AnimatedIcon } from '../ui/MotionPrimitives.jsx';

function resolveStatusBadge({ status, isPlaying, isCompleted, currentStep, totalSteps }) {
  if (status === 'invalid') {
    return {
      label: 'Invalid Input',
      className: 'text-rose-400 light:text-rose-700 bg-rose-500/10 border-rose-500/25',
      icon: AlertTriangle,
    };
  }
  if (status === 'error' || status === 'uninitialized') {
    return {
      label: status === 'error' ? 'Unavailable' : 'Uninitialized',
      className: 'text-[#8B949E] light:text-slate-600 bg-[#1C2128] light:bg-slate-100 border-[#2B313A] light:border-slate-200',
      icon: CircleDot,
    };
  }
  if (isPlaying) {
    return {
      label: 'Playing',
      className: 'text-cyan-300 light:text-cyan-700 bg-cyan-500/10 border-cyan-500/25',
      icon: CircleDot,
    };
  }
  // Never falsely mark a single-frame initialized state as Completed
  if ((isCompleted || status === 'completed') && totalSteps > 1) {
    return {
      label: 'Completed',
      className: 'text-emerald-400 light:text-emerald-700 bg-emerald-500/10 border-emerald-500/25',
      icon: CheckCircle2,
    };
  }
  if (currentStep > 0 && totalSteps > 1) {
    return {
      label: 'Paused',
      className: 'text-amber-300 light:text-amber-700 bg-amber-500/10 border-amber-500/25',
      icon: CircleDot,
    };
  }
  return {
    label: 'Ready',
    className: 'text-[#8B949E] light:text-slate-600 bg-[#1C2128] light:bg-slate-100 border-[#2B313A] light:border-slate-200',
    icon: CircleDot,
  };
}

export const PlaybackControls = memo(function PlaybackControls({
  isPlaying,
  isCompleted,
  status = null,
  currentStep,
  totalSteps,
  speed,
  onTogglePlay,
  onRestart,
  onPrevStep,
  onNextStep,
  onGoToStep,
  onSpeedChange,
  disabled = false,
}) {
  const [restartTick, setRestartTick] = useState(0);
  const safeTotal = Math.max(1, totalSteps);
  const safeCurrent = Math.min(Math.max(0, currentStep), safeTotal - 1);
  const progressPercent = totalSteps > 1 ? (safeCurrent / (totalSteps - 1)) * 100 : 0;

  const badge = resolveStatusBadge({
    status,
    isPlaying,
    isCompleted,
    currentStep: safeCurrent,
    totalSteps: safeTotal,
  });
  const BadgeIcon = badge.icon;

  const handleRestartClick = () => {
    setRestartTick((c) => c + 1);
    onRestart?.();
  };

  return (
    <div className="bg-[#141920] dark:bg-[#141920] light:bg-white border border-[#2B313A] dark:border-[#2B313A] light:border-slate-200 rounded-xl p-3 sm:p-4 shadow-sm space-y-3">
      {/* Timeline Scrubber */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[#8B949E] light:text-slate-600">
          <span className="font-mono tabular-nums text-[#E6EDF3] light:text-slate-900">
            {`Step ${safeCurrent + 1} / ${safeTotal}`}
          </span>
          <div className="flex items-center space-x-2">
            <span
              className={`inline-flex items-center space-x-1 font-mono text-[11px] px-2 py-0.5 rounded border ${badge.className}`}
            >
              <BadgeIcon className="w-3 h-3" />
              <span>{badge.label}</span>
            </span>
            <span className="font-mono tabular-nums text-[11px] w-9 text-right">
              {Math.round(progressPercent)}%
            </span>
          </div>
        </div>

        <div className="relative flex items-center">
          <input
            type="range"
            min="0"
            max={Math.max(0, safeTotal - 1)}
            value={safeCurrent}
            onChange={(e) => onGoToStep?.(Number(e.target.value))}
            disabled={disabled || safeTotal <= 1}
            aria-label="Visualization Step Timeline"
            className="w-full h-1.5 bg-[#2B313A] light:bg-slate-200 rounded-lg appearance-none cursor-pointer accent-cyan-500 disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>
      </div>

      {/* Control Buttons & Speed */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#2B313A]/60 light:border-slate-200">
        {/* Left: Step navigation & Play/Pause */}
        <div className="flex items-center space-x-1 sm:space-x-1.5">
          {/* Restart / Jump to Beginning */}
          <button
            type="button"
            onClick={handleRestartClick}
            disabled={disabled || safeCurrent === 0}
            title="Restart from beginning (R)"
            aria-label="Restart"
            className="p-2 rounded-lg text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed algolens-press"
          >
            <AnimatedIcon variant="restart" triggerKey={restartTick} className="w-4 h-4" />
          </button>

          {/* Previous Step */}
          <button
            type="button"
            onClick={onPrevStep}
            disabled={disabled || safeCurrent <= 0}
            title="Previous step"
            aria-label="Previous step"
            className="p-2 rounded-lg text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed algolens-press"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Play / Pause Primary Button */}
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={disabled || safeTotal <= 1}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
            aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] font-semibold text-xs flex items-center space-x-2 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed algolens-press"
          >
            <AnimatedIcon variant="play-pause" active={isPlaying} className="w-4 h-4" />
            <span className="hidden sm:inline">
              {isPlaying ? 'Pause' : badge.label === 'Completed' ? 'Replay' : 'Play'}
            </span>
          </button>

          {/* Next Step */}
          <button
            type="button"
            onClick={onNextStep}
            disabled={disabled || safeCurrent >= safeTotal - 1}
            title="Next step"
            aria-label="Next step"
            className="p-2 rounded-lg text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed algolens-press"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Jump to End */}
          <button
            type="button"
            onClick={() => onGoToStep?.(safeTotal - 1)}
            disabled={disabled || safeTotal <= 1 || safeCurrent >= safeTotal - 1}
            title="Jump to end"
            aria-label="Jump to end"
            className="p-2 rounded-lg text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed algolens-press"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Playback Speed Selector */}
        <div className="flex items-center space-x-1 text-xs">
          <span className="text-[#8B949E] light:text-slate-600 text-[11px] mr-1 hidden sm:inline">
            Speed:
          </span>
          <div className="flex items-center rounded-lg border border-[#2B313A] light:border-slate-200 bg-[#0D1117] light:bg-slate-100 p-0.5">
            {ALLOWED_SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSpeedChange?.(s)}
                disabled={disabled}
                className={`px-2 py-0.5 rounded text-[11px] font-mono tabular-nums transition-colors ${
                  speed === s
                    ? 'bg-cyan-500/20 text-cyan-300 light:text-cyan-800 border border-cyan-500/35 font-semibold'
                    : 'text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
});
