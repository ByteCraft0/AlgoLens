import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  User,
  CheckCircle2,
  Bookmark,
  Settings,
  Shield,
  LogOut,
  LogIn,
  ChevronDown,
} from 'lucide-react';
import { useOptionalAuth } from '../../hooks/useAuth.js';
import { UserAvatar } from '../profile/UserAvatar.jsx';
import { maskEmail, maskPhoneNumber } from '../../auth/authValidation.js';

/**
 * Header account menu (upper-right).
 * - Guest state: compact "Sign in" link preserving current workspace return destination.
 * - Authenticated state: avatar + preferred display name + accessible animated popover.
 */
export function AccountMenu() {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    isAuthenticated,
    isInitializing,
    user,
    displayName,
    avatarUrl,
    signOut,
  } = useOptionalAuth();

  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const mountedRef = useRef(true);
  const focusRafRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (focusRafRef.current !== null) {
        cancelAnimationFrame(focusRafRef.current);
        focusRafRef.current = null;
      }
    };
  }, []);

  const returnTo =
    location.pathname && !location.pathname.startsWith('/login') && !location.pathname.startsWith('/signup')
      ? `?returnTo=${encodeURIComponent(location.pathname)}`
      : '';

  // Close on route change
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // Escape & outside-click dismissal with focus restoration
  useEffect(() => {
    if (!open) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        if (focusRafRef.current !== null) {
          cancelAnimationFrame(focusRafRef.current);
        }
        focusRafRef.current = requestAnimationFrame(() => {
          focusRafRef.current = null;
          triggerRef.current?.focus();
        });
      }
    };

    const handlePointerDown = (e) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  if (isInitializing) {
    return (
      <div
        aria-label="Loading account status"
        className="w-8 h-8 rounded-full bg-[#1C2128] light:bg-slate-200 animate-pulse"
      />
    );
  }

  if (!isAuthenticated) {
    return (
      <Link
        to={`/login${returnTo}`}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#141920] light:bg-slate-100 border border-[#2B313A] light:border-slate-300 hover:border-cyan-500/50 text-xs font-medium text-[#E6EDF3] light:text-slate-900 transition-colors algolens-press"
      >
        <LogIn className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
        <span className="hidden sm:inline">Sign in</span>
      </Link>
    );
  }

  const maskedContact = user?.email
    ? maskEmail(user.email)
    : user?.phone
      ? maskPhoneNumber(user.phone)
      : 'Authenticated account';

  const isVerified = Boolean(user?.email_confirmed_at || user?.phone_confirmed_at);

  const handleSignOut = async () => {
    setOpen(false);
    await signOut({ scope: 'local' });
    if (mountedRef.current) {
      navigate('/', { replace: false });
    }
  };

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className="inline-flex items-center gap-2 pl-1.5 pr-2 py-1 rounded-lg bg-[#141920] light:bg-slate-100 border border-[#2B313A] light:border-slate-300 hover:border-cyan-500/50 text-xs text-[#E6EDF3] light:text-slate-900 transition-colors algolens-press"
      >
        <UserAvatar
          displayName={displayName}
          avatarUrl={avatarUrl}
          seed={user?.id}
          size="xs"
        />
        <span className="hidden md:inline max-w-[110px] truncate font-medium">
          {displayName || 'Account'}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#8B949E] light:text-slate-600 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Account navigation"
          style={{ transformOrigin: 'top right' }}
          className="absolute right-0 mt-2 w-64 rounded-xl bg-[#161B22] light:bg-white border border-[#30363D] light:border-slate-300 shadow-2xl overflow-hidden z-50 algolens-panel-in"
        >
          <div className="px-3.5 py-3 border-b border-[#2B313A] light:border-slate-200 flex items-center gap-2.5">
            <UserAvatar
              displayName={displayName}
              avatarUrl={avatarUrl}
              seed={user?.id}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#E6EDF3] light:text-slate-900 truncate">
                {displayName || 'AlgoLens Learner'}
              </div>
              <div className="text-[11px] font-mono text-[#8B949E] light:text-slate-600 truncate">
                {maskedContact}
              </div>
              <div className="text-[10px] font-mono text-emerald-400 light:text-emerald-700 mt-0.5">
                {isVerified ? 'Verified contact' : 'Pending verification'}
              </div>
            </div>
          </div>

          <div className="p-1.5 space-y-0.5 text-xs">
            {[
              { to: '/profile', label: 'My Profile', icon: User },
              { to: '/progress', label: 'My Learning Progress', icon: CheckCircle2 },
              { to: '/saved', label: 'Saved Algorithms', icon: Bookmark },
              { to: '/account/settings', label: 'Account Settings', icon: Settings },
              { to: '/account/security', label: 'Security & Sessions', icon: Shield },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[#E6EDF3] light:text-slate-800 hover:bg-[#1C2128] light:hover:bg-slate-100 transition-colors"
                >
                  <Icon className="w-3.5 h-3.5 text-[#8B949E] light:text-slate-600" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="p-1.5 border-t border-[#2B313A] light:border-slate-200">
            <button
              type="button"
              role="menuitem"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-red-400 light:text-red-700 hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
