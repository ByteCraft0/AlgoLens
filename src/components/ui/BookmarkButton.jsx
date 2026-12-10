import { memo, useEffect, useRef, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { isAlgorithmSaved, toggleBookmark } from '../../services/bookmarkService.js';
import { useOptionalAuth } from '../../hooks/useAuth.js';

/**
 * Account-aware Save / Bookmark toggle for any verified curriculum algorithm ID.
 * Works locally for Guests and triggers deferred cloud sync when authenticated.
 */
export const BookmarkButton = memo(function BookmarkButton({
  algorithmId,
  algorithmName = '',
  compact = false,
}) {
  const { user, isAuthenticated, triggerSync } = useOptionalAuth();
  const [saved, setSaved] = useState(() => isAlgorithmSaved(algorithmId));
  const [pulse, setPulse] = useState(false);
  const pulseTimerRef = useRef(null);

  useEffect(() => {
    setSaved(isAlgorithmSaved(algorithmId));
    const handleUpdate = (e) => {
      const area = e?.detail?.area;
      if (area && area !== 'bookmarks' && area !== 'scope') return;
      const next = isAlgorithmSaved(algorithmId);
      setSaved((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('algolens:storage-updated', handleUpdate);
    return () => {
      window.removeEventListener('algolens:storage-updated', handleUpdate);
    };
  }, [algorithmId, user?.id]);

  useEffect(() => {
    return () => {
      if (pulseTimerRef.current) {
        clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
    };
  }, []);

  if (!algorithmId) return null;

  const handleToggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleBookmark(algorithmId);
    if (!res.valid) return;
    setSaved(res.saved);
    setPulse(true);
    if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    pulseTimerRef.current = setTimeout(() => {
      pulseTimerRef.current = null;
      setPulse(false);
    }, 260);
    if (isAuthenticated) {
      triggerSync();
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={saved}
      aria-label={
        saved
          ? `Remove ${algorithmName || algorithmId} from saved algorithms`
          : `Save ${algorithmName || algorithmId}`
      }
      title={saved ? 'Saved to bookmarks' : 'Save algorithm'}
      className={`inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors algolens-press ${
        compact ? 'p-1.5' : 'px-2.5 py-1.5'
      } ${
        saved
          ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 light:bg-cyan-50 light:border-cyan-300'
          : 'border-[#2B313A] light:border-slate-300 bg-[#10151B] light:bg-white text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:border-slate-500'
      }`}
    >
      <Bookmark
        className={`w-3.5 h-3.5 transition-transform duration-150 ${
          saved ? 'fill-current' : ''
        } ${pulse ? 'scale-110' : ''}`}
      />
      {!compact && <span>{saved ? 'Saved' : 'Save'}</span>}
    </button>
  );
});
