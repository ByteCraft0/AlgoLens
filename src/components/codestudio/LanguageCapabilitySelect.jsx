import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Cpu, Download, Lock } from 'lucide-react';
import { getLanguageCapabilities } from '../../execution/languageCapabilities.js';

/**
 * Accessible, theme-consistent language & runtime capability selector for Developer Studio (P07.6).
 * Replaces OS-dependent native <select> popups with keyboard-navigable listbox semantics.
 */
const EMPTY_RUNTIME_STATES = {};

export function LanguageCapabilitySelect({
  value,
  onChange,
  pythonStatus = 'idle',
  pythonVersion = null,
  runtimeStates = EMPTY_RUNTIME_STATES,
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const buttonRef = useRef(null);
  const listboxId = useId();

  const capabilities = useMemo(
    () =>
      Object.values(
        getLanguageCapabilities({
          pythonStatus,
          pythonVersion,
          runtimeStates,
        })
      ),
    [pythonStatus, pythonVersion, runtimeStates]
  );

  const selected = useMemo(
    () => capabilities.find((c) => c.id === value) || capabilities[0],
    [capabilities, value]
  );

  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, capabilities.findIndex((c) => c.id === value))
  );

  const selectedIndex = Math.max(
    0,
    capabilities.findIndex(c => c.id === value)
  );

  useEffect(() => {
    setActiveIndex(selectedIndex);
  }, [selectedIndex, value]);

  function openListbox() {
    setActiveIndex(selectedIndex);
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onDocKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onDocKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onDocKey);
    };
  }, [open]);

  const selectByIndex = (idx) => {
    const item = capabilities[idx];
    if (!item) return;

    setOpen(false);
    buttonRef.current?.focus();
    onChange?.(item.id);
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openListbox();
      }
      return;
    }

    if (e.key === 'Tab') {
      setOpen(false);
      return;
    }

    if (capabilities.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % capabilities.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + capabilities.length) % capabilities.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(capabilities.length - 1);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectByIndex(activeIndex);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      e.stopPropagation();
      buttonRef.current?.focus();
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative"
      onBlur={event => {
        if (
          !containerRef.current?.contains(
            event.relatedTarget
          )
        ) {
          setOpen(false);
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-label="Execution Language Mode"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={
          open && capabilities[activeIndex]
            ? `${listboxId}-${capabilities[activeIndex].id}`
            : undefined
        }
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            openListbox();
          }
        }}
        onKeyDown={handleKeyDown}
        className="inline-flex items-center justify-between gap-2 rounded border border-[#30363D] light:border-slate-300 bg-[#0D1117] light:bg-slate-50 hover:bg-[#161B22] light:hover:bg-slate-100 text-[#E6EDF3] light:text-slate-900 px-2.5 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 min-w-[210px]"
      >
        <span className="truncate flex items-center gap-1.5">
          {selected.executable ? (
            <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
          ) : selected.requiresInstall ? (
            <Download className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          ) : (
            <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
          )}
          <span className="truncate">{selected.shortLabel}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#8B949E] shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Available languages and execution runtimes"
          className="absolute left-0 mt-1.5 w-80 max-w-[90vw] rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white shadow-2xl py-1.5 z-50 text-xs"
        >
          {capabilities.map((cap, idx) => {
            const isSelected = cap.id === selected.id;
            const isActive = idx === activeIndex;
            return (
              <li
                key={cap.id}
                id={`${listboxId}-${cap.id}`}
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseDown={event => event.preventDefault()}
                onClick={() => selectByIndex(idx)}
                className={`px-3 py-2 cursor-pointer flex items-start justify-between gap-2 transition-colors ${
                  isActive
                    ? 'bg-[#212830] light:bg-slate-100 text-[#E6EDF3] light:text-slate-900'
                    : 'text-[#E6EDF3] light:text-slate-800'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <span>{cap.name}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-medium ${
                        cap.executable
                          ? 'bg-cyan-500/15 text-cyan-300 light:text-cyan-800'
                          : cap.requiresInstall
                            ? 'bg-amber-500/15 text-amber-300 light:text-amber-800'
                            : 'bg-rose-500/15 text-rose-300 light:text-rose-800'
                      }`}
                    >
                      {cap.executable
                        ? 'Local'
                        : cap.requiresInstall
                          ? 'Install required'
                          : 'Unsupported'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8B949E] light:text-slate-600 truncate">
                    {cap.executable
                      ? `${cap.runtimeName}${cap.supportsTimeTravel ? ' • Time-travel' : ''}`
                      : cap.unavailableReason}
                  </p>
                </div>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
