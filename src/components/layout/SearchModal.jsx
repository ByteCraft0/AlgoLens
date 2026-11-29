import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight, Layers } from 'lucide-react';
import { searchRegistry } from '../../algorithms/registry.js';

export function SearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const results = useMemo(
    () => (query.trim() ? searchRegistry(query) : []),
    [query]
  );

  const handleSelect = useCallback(
    (item) => {
      navigate(item.path);
      onClose();
    },
    [navigate, onClose]
  );

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Global keyboard listeners for Esc, Up, Down, Enter
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, selectedIndex, handleSelect, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Search Palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/70 backdrop-blur-xs"
    >
      <div
        role="presentation"
        className="fixed inset-0"
        onClick={onClose}
      />

      <div className="relative w-full max-w-xl bg-[#161B22] dark:bg-[#161B22] light:bg-[#FFFFFF] border border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] rounded-xl shadow-2xl overflow-hidden z-10">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE]">
          <Search className="w-5 h-5 text-[#8B949E] mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search algorithms, data structures, complexity..."
            className="w-full bg-transparent text-sm text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] placeholder-[#8B949E] focus:outline-hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 text-[#8B949E] hover:text-[#E6EDF3] mr-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#1C2128] dark:bg-[#1C2128] light:bg-[#F0F2F5] text-[#8B949E] border border-[#30363D]">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2">
          {query.trim() === '' ? (
            <div className="p-6 text-center text-xs text-[#8B949E]">
              Type a topic, such as <span className="text-indigo-400 font-mono">Arrays</span>,{' '}
              <span className="text-cyan-400 font-mono">Sorting</span>, or{' '}
              <span className="text-amber-400 font-mono">Big O</span> to jump directly.
            </div>
          ) : results.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#8B949E]">
              No matching topics or algorithms found for &quot;{query}&quot;.
            </div>
          ) : (
            <div className="space-y-1">
              {results.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <button
                    key={`${item.id}-${idx}`}
                    type="button"
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between transition-colors ${
                      isSelected
                        ? 'bg-indigo-500/15 border border-indigo-500/30 text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328]'
                        : 'text-[#8B949E] hover:bg-[#1C2128] dark:hover:bg-[#1C2128] light:hover:bg-[#F0F2F5]'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="p-1.5 rounded-md bg-[#1C2128] text-indigo-400">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-medium text-[#E6EDF3] dark:text-[#E6EDF3] light:text-[#1F2328] flex items-center space-x-2">
                          <span>{item.name}</span>
                          <span className="text-[10px] text-[#8B949E] font-normal">
                            • {item.categoryName}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#8B949E] line-clamp-1">
                          {item.description}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#8B949E]" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 border-t border-[#30363D] dark:border-[#30363D] light:border-[#D0D7DE] bg-[#0D1117] dark:bg-[#0D1117] light:bg-[#F6F8FA] flex items-center justify-between text-[11px] text-[#8B949E]">
          <span className="flex items-center space-x-2">
            <span>Use</span>
            <kbd className="px-1 py-0.5 rounded bg-[#1C2128] border border-[#30363D]">↑</kbd>
            <kbd className="px-1 py-0.5 rounded bg-[#1C2128] border border-[#30363D]">↓</kbd>
            <span>to navigate</span>
            <kbd className="px-1 py-0.5 rounded bg-[#1C2128] border border-[#30363D]">↵</kbd>
            <span>to select</span>
          </span>
          <span>{results.length} result(s)</span>
        </div>
      </div>
    </div>
  );
}
