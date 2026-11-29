import { useState } from 'react';
import { X, RotateCcw, Moon, Sun, Monitor } from 'lucide-react';
import { useSettings } from '../../context/SettingsContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { ALLOWED_SPEEDS } from '../../engine/VisualizationEngine.js';

export function SettingsModal({ isOpen, onClose }) {
  const { settings, updateSettings, resetSettings } = useSettings();
  const { theme, setTheme } = useTheme();
  const [resetConfirm, setResetConfirm] = useState(false);

  if (!isOpen) return null;

  const handleReset = () => {
    resetSettings();
    setTheme('dark');
    setResetConfirm(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Application Settings"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
    >
      <div
        role="presentation"
        className="fixed inset-0"
        onClick={onClose}
      />

      <div className="relative w-full max-w-lg bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl shadow-2xl overflow-hidden z-10 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <h2 className="text-sm font-semibold text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
            <span>AlgoLens Settings</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1 rounded-md text-[#8B949E] hover:text-[#E6EDF3] dark:hover:text-[#E6EDF3] light:hover:text-[#1F2328] hover:bg-[#1C2128] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body Settings Form */}
        <div className="p-5 overflow-y-auto space-y-6 text-xs">
          {/* Theme Preference */}
          <div>
            <label className="block text-xs font-medium text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] mb-2">
              Appearance Theme
            </label>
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
                        ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400 font-semibold'
                        : 'border-[#30363D] text-[#8B949E] hover:border-[#8B949E] hover:text-[#E6EDF3]'
                    }`}
                  >
                    <Icon className="w-4 h-4 mb-1.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Default Playback Speed */}
          <div>
            <label className="block text-xs font-medium text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] mb-1.5">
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
                    className={`py-1.5 rounded-md text-xs font-mono font-medium border text-center transition-colors ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400 font-bold'
                        : 'border-[#30363D] text-[#8B949E] hover:border-[#8B949E]'
                    }`}
                  >
                    {speed}x
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preferred Source Code Language */}
          <div>
            <label className="block text-xs font-medium text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] mb-1.5">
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
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400 font-semibold'
                        : 'border-[#30363D] text-[#8B949E] hover:border-[#8B949E]'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editor Font Size */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                Code Editor Font Size
              </label>
              <span className="font-mono text-indigo-400">{settings.codeFontSize || 14}px</span>
            </div>
            <div className="flex items-center space-x-2">
              {[12, 14, 16, 18].map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => updateSettings({ codeFontSize: size })}
                  className={`flex-1 py-1 rounded-md text-xs font-mono border text-center transition-colors ${
                    (settings.codeFontSize || 14) === size
                      ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400 font-bold'
                      : 'border-[#30363D] text-[#8B949E] hover:border-[#8B949E]'
                  }`}
                >
                  {size}px
                </button>
              ))}
            </div>
          </div>

          {/* Visual Display Toggles */}
          <div className="border-t border-[#30363D] pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                  Reduced Motion
                </div>
                <div className="text-[11px] text-[#8B949E]">
                  Minimizes transitions for accessibility
                </div>
              </div>
              <input
                type="checkbox"
                checked={!!settings.reducedMotion}
                onChange={(e) => updateSettings({ reducedMotion: e.target.checked })}
                className="w-4 h-4 rounded border-[#30363D] text-indigo-500 focus:ring-indigo-400 accent-indigo-500"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                  Show Numeric Value Labels
                </div>
                <div className="text-[11px] text-[#8B949E]">
                  Display numeric values directly on visualization bars/nodes
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.showLabels !== false}
                onChange={(e) => updateSettings({ showLabels: e.target.checked })}
                className="w-4 h-4 rounded border-[#30363D] text-indigo-500 focus:ring-indigo-400 accent-indigo-500"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]">
                  Show Element Indices
                </div>
                <div className="text-[11px] text-[#8B949E]">
                  Display zero-based index labels below elements
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.showIndices !== false}
                onChange={(e) => updateSettings({ showIndices: e.target.checked })}
                className="w-4 h-4 rounded border-[#30363D] text-indigo-500 focus:ring-indigo-400 accent-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] flex items-center justify-between">
          {resetConfirm ? (
            <div className="flex items-center space-x-2">
              <span className="text-[11px] text-amber-400">Reset all settings?</span>
              <button
                type="button"
                onClick={handleReset}
                className="px-2 py-1 text-xs bg-red-500/20 text-red-400 border border-red-500/40 rounded hover:bg-red-500/30 font-medium"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setResetConfirm(false)}
                className="px-2 py-1 text-xs text-[#8B949E] hover:text-[#E6EDF3]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setResetConfirm(true)}
              className="flex items-center space-x-1.5 text-xs text-[#8B949E] hover:text-[#E6EDF3]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset to Defaults</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
