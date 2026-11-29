import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { ALLOWED_SPEEDS } from '../../engine/VisualizationEngine.js';

export function PlaybackControls({
  isPlaying,
  isCompleted,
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
  const safeTotal = Math.max(1, totalSteps);
  const safeCurrent = Math.min(Math.max(0, currentStep), safeTotal - 1);
  const progressPercent = totalSteps > 1 ? (safeCurrent / (totalSteps - 1)) * 100 : 0;

  return (
    <div className="bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl p-3 sm:p-4 shadow-sm space-y-3">
      {/* Timeline Scrubber */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[#8B949E]">
          <span className="font-mono">
            Step <strong className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">{safeCurrent + 1}</strong> of{' '}
            <strong className="text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">{safeTotal}</strong>
          </span>
          <div className="flex items-center space-x-2">
            {isCompleted && (
              <span className="inline-flex items-center space-x-1 text-emerald-400 font-mono text-[11px] bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Completed</span>
              </span>
            )}
            <span className="font-mono text-[11px]">{Math.round(progressPercent)}%</span>
          </div>
        </div>

        <div className="relative flex items-center">
          <input
            type="range"
            min="0"
            max={Math.max(0, safeTotal - 1)}
            value={safeCurrent}
            onChange={(e) => onGoToStep(Number(e.target.value))}
            disabled={disabled || safeTotal <= 1}
            aria-label="Visualization Step Timeline"
            className="w-full h-1.5 bg-[#30363D] dark:bg-[#30363D] light:bg-[#D0D7DE] rounded-lg appearance-none cursor-pointer accent-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>
      </div>

      {/* Control Buttons & Speed */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#30363D]/40">
        {/* Left: Step navigation & Play/Pause */}
        <div className="flex items-center space-x-1 sm:space-x-2">
          {/* Restart */}
          <button
            type="button"
            onClick={onRestart}
            disabled={disabled || safeCurrent === 0}
            title="Restart from beginning (R)"
            aria-label="Restart"
            className="p-2 rounded-lg text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Previous Step */}
          <button
            type="button"
            onClick={onPrevStep}
            disabled={disabled || safeCurrent <= 0}
            title="Previous step (Arrow Left)"
            aria-label="Previous step"
            className="p-2 rounded-lg text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs flex items-center space-x-2 shadow-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-white" />
                <span className="hidden sm:inline">Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span className="hidden sm:inline">{isCompleted ? 'Replay' : 'Play'}</span>
              </>
            )}
          </button>

          {/* Next Step */}
          <button
            type="button"
            onClick={onNextStep}
            disabled={disabled || safeCurrent >= safeTotal - 1}
            title="Next step (Arrow Right)"
            aria-label="Next step"
            className="p-2 rounded-lg text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Right: Playback Speed Selector */}
        <div className="flex items-center space-x-1 text-xs">
          <span className="text-[#8B949E] text-[11px] mr-1 hidden sm:inline">Speed:</span>
          <div className="flex items-center rounded-lg border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] p-0.5">
            {ALLOWED_SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onSpeedChange(s)}
                disabled={disabled}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                  speed === s
                    ? 'bg-indigo-600 text-white font-bold'
                    : 'text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328]'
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
}
