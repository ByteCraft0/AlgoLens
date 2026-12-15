import { useEffect, useRef, useState } from 'react';
import { X, RotateCcw, Moon, Sun, Monitor, Sparkles, Sliders, Cpu } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { ALLOWED_SPEEDS } from '../../engine/constants.js';
import { CompanionSettingsSection } from '../settings/CompanionSettingsSection.jsx';

export function SettingsModal({ isOpen, onClose }) {
  const { settings, osReducedMotion, updateSettings, resetSettings } = useSettings();
  const { theme, setTheme } = useTheme();
  const [resetConfirm, setResetConfirm] = useState(false);
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      previousFocusRef.current = document.activeElement;
      wasOpenRef.current = true;
      closeBtnRef.current?.focus();
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && typeof prev.focus === 'function' && prev.isConnected) {
        prev.focus();
      }
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleReset = () => {
    resetSettings();
    setTheme('dark');
    setResetConfirm(false);
  };

  const motionIntensity = settings.reducedMotion
    ? 'reduced'
    : settings.motionIntensity || 'standard';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Application Settings"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs algolens-overlay-in"
    >
      <div
        role="presentation"
        className="fixed inset-0"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg bg-[#161B22] dark:bg-[#161B22] light:bg-white border border-[#30363D] dark:border-[#30363D] light:border-slate-300 rounded-xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh] algolens-panel-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#30363D] light:border-slate-200">
          <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900 flex items-center space-x-2">
            <Sliders className="w-4 h-4 text-cyan-400 light:text-cyan-700" />
            <span>AlgoLens Settings</span>
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1 rounded-md text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:bg-[#1C2128] light:hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Settings Form */}
        <div className="p-5 overflow-y-auto space-y-6 text-xs">
          {/* 1. Appearance */}
          <section className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-500">
              Appearance
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'dark', label: 'Developer Dark', icon: Moon },
                { id: 'light', label: 'Clean Light', icon: Sun },
                { id: 'system', label: 'System Default', icon: Monitor },
              ].map((item) => {
                const Icon = item.icon;
                const isSelected = theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTheme(item.id)}
                    className={`flex flex-col items-center justify-center p-3 rounded-lg border text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-500/12 text-cyan-300 light:text-cyan-800 light:bg-cyan-50 font-semibold'
                        : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600 hover:border-slate-400 hover:text-[#E6EDF3] light:hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-1.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Playback */}
          <section className="space-y-2">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-500">
              Playback
            </div>
            <label className="block text-xs font-medium text-[#E6EDF3] light:text-slate-800 mb-1.5">
              Default Playback Speed
            </label>
            <div className="grid grid-cols-6 gap-1.5">
              {ALLOWED_SPEEDS.map((speed) => {
                const isSelected = settings.playbackSpeed === speed;
                return (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => updateSettings({ playbackSpeed: speed })}
                    className={`py-1.5 rounded-md text-xs font-mono tabular-nums font-medium border text-center transition-colors ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 light:bg-cyan-50 font-bold'
                        : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {speed}x
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Code Editor */}
          <section className="space-y-3">
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-500">
              Code Editor
            </div>
            <div>
              <label className="block text-xs font-medium text-[#E6EDF3] light:text-slate-800 mb-1.5">
                Default Programming Language
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {[
                  { id: 'javascript', label: 'JavaScript' },
                  { id: 'python', label: 'Python' },
                  { id: 'cpp', label: 'C++' },
                  { id: 'c', label: 'C' },
                  { id: 'java', label: 'Java' },
                ].map((lang) => {
                  const isSelected = settings.preferredLanguage === lang.id;
                  return (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => updateSettings({ preferredLanguage: lang.id })}
                      className={`py-1.5 rounded-md text-xs font-medium border text-center transition-colors ${
                        isSelected
                          ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 light:bg-cyan-50 font-semibold'
                          : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600 hover:border-slate-400'
                      }`}
                    >
                      {lang.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-[#E6EDF3] light:text-slate-800">
                  Code Editor Font Size
                </label>
                <span className="font-mono tabular-nums text-cyan-400 light:text-cyan-700">
                  {settings.codeFontSize || 14}px
                </span>
              </div>
              <div className="flex items-center space-x-2">
                {[12, 14, 16, 18].map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => updateSettings({ codeFontSize: size })}
                    className={`flex-1 py-1 rounded-md text-xs font-mono tabular-nums border text-center transition-colors ${
                      (settings.codeFontSize || 14) === size
                        ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 light:bg-cyan-50 font-bold'
                        : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {size}px
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 4. Motion & Accessibility */}
          <section className="border-t border-[#30363D] light:border-slate-200 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-500">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Motion &amp; Accessibility</span>
              </div>
              {osReducedMotion && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 light:text-amber-700 border border-amber-500/30">
                  OS Reduced Motion Active
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'reduced', label: 'Reduced', desc: 'Instant state swaps' },
                { id: 'standard', label: 'Standard', desc: 'Balanced transitions' },
                { id: 'expressive', label: 'Expressive', desc: 'Full domain motion' },
              ].map((tier) => {
                const isSelected = motionIntensity === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() =>
                      updateSettings({
                        motionIntensity: tier.id,
                        reducedMotion: tier.id === 'reduced',
                      })
                    }
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-500/12 text-cyan-300 light:text-cyan-800 light:bg-cyan-50'
                        : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    <div className="font-semibold text-xs">{tier.label}</div>
                    <div className="text-[10px] opacity-80">{tier.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <div>
                <div className="font-medium text-[#E6EDF3] light:text-slate-800">
                  Reduced Motion
                </div>
                <div className="text-[11px] text-[#8B949E] light:text-slate-600">
                  Minimizes spatial transitions while keeping state indicators clear
                </div>
              </div>
              <input
                type="checkbox"
                aria-label="Reduced Motion"
                checked={!!settings.reducedMotion}
                onChange={(e) =>
                  updateSettings({
                    reducedMotion: e.target.checked,
                    motionIntensity: e.target.checked ? 'reduced' : 'standard',
                  })
                }
                className="w-4 h-4 rounded border-[#30363D] text-cyan-500 accent-cyan-500"
              />
            </div>

            {/* 5. Visualization Display */}
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-[#E6EDF3] light:text-slate-800">
                  Show Numeric Value Labels
                </div>
                <div className="text-[11px] text-[#8B949E] light:text-slate-600">
                  Display numeric values directly on visualization bars/nodes
                </div>
              </div>
              <input
                type="checkbox"
                aria-label="Show Numeric Value Labels"
                checked={settings.showLabels !== false}
                onChange={(e) => updateSettings({ showLabels: e.target.checked })}
                className="w-4 h-4 rounded border-[#30363D] text-cyan-500 accent-cyan-500"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-[#E6EDF3] light:text-slate-800">
                  Show Element Indices
                </div>
                <div className="text-[11px] text-[#8B949E] light:text-slate-600">
                  Display zero-based index labels below elements
                </div>
              </div>
              <input
                type="checkbox"
                aria-label="Show Element Indices"
                checked={settings.showIndices !== false}
                onChange={(e) => updateSettings({ showIndices: e.target.checked })}
                className="w-4 h-4 rounded border-[#30363D] text-cyan-500 accent-cyan-500"
              />
            </div>
          </section>

          {/* 6. Execution Preferences */}
          <section className="border-t border-[#30363D] light:border-slate-200 pt-4 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#8B949E] light:text-slate-500">
              <Cpu className="w-3.5 h-3.5" />
              <span>Execution Backend Preference</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'auto', label: 'Auto (WASM Pilot + JS)' },
                { id: 'javascript', label: 'JavaScript Only' },
                { id: 'wasm', label: 'Prefer WASM Pilot' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => updateSettings({ executionMode: mode.id })}
                  className={`py-1.5 px-2 rounded-md text-[11px] font-medium border text-center transition-colors ${
                    (settings.executionMode || 'auto') === mode.id
                      ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 light:bg-cyan-50 font-semibold'
                      : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600 hover:border-slate-400'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </section>

          {/* 7. Companion, Delight & WebByte (Testing) */}
          <section className="border-t border-[#30363D] light:border-slate-200 pt-4">
            <CompanionSettingsSection />
          </section>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-[#30363D] light:border-slate-200 bg-[#0D1117] light:bg-slate-50 flex items-center justify-between">
          {resetConfirm ? (
            <div className="flex items-center space-x-2">
              <span className="text-[11px] text-amber-400 light:text-amber-700">
                Reset preferences only? (Keeps learning progress)
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-500 font-medium"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setResetConfirm(false)}
                className="px-2 py-1 text-xs text-[#8B949E] hover:text-[#E6EDF3] light:hover:text-slate-900"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setResetConfirm(true)}
              className="flex items-center space-x-1.5 text-xs text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Defaults</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-[#0D1117] text-xs font-semibold transition-colors algolens-press"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
