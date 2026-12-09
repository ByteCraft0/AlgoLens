import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  User,
  Upload,
  Trash2,
  CheckCircle2,
  Bookmark,
  Settings,
  Shield,
  Loader2,
  LogIn,
} from 'lucide-react';
import { useOptionalAuth } from '../hooks/useAuth.js';
import { UserAvatar } from '../components/profile/UserAvatar.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { BentoCard } from '../components/ui/SurfacePrimitives.jsx';
import { ActivityHeatmap } from '../components/ui/ActivityHeatmap.jsx';
import {
  removeProfileAvatar,
  updateOwnProfile,
  uploadProfileAvatar,
  validateAvatarFile,
} from '../services/profileService.js';
import {
  getDailyActivityMap,
  getStoredActivity,
  getStoredProgress,
} from '../services/storageService.js';
import { getSavedAlgorithmEntries } from '../services/bookmarkService.js';
import { getCurriculumSummary } from '../data/curriculumMeta.js';
import { MAX_DISPLAY_NAME_LENGTH, validateDisplayName } from '../auth/authValidation.js';
import { maskEmail, maskPhoneNumber } from '../auth/phoneUtils.js';

export function ProfilePage() {
  const {
    configured,
    isAuthenticated,
    user,
    profile,
    displayName,
    avatarUrl,
    setProfile,
    setAvatarUrl,
  } = useOptionalAuth();

  const [nameInput, setNameInput] = useState(displayName);
  const [savingName, setSavingName] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);

  const [progress, setProgress] = useState(getStoredProgress);
  const [activity, setActivity] = useState(getStoredActivity);
  const [dailyMap, setDailyMap] = useState(getDailyActivityMap);
  const [savedAlgorithms, setSavedAlgorithms] = useState(getSavedAlgorithmEntries);
  const summary = useMemo(() => getCurriculumSummary(), []);

  useEffect(() => {
    setNameInput(displayName);
  }, [displayName]);

  useEffect(() => {
    const syncLocalViews = () => {
      setProgress(getStoredProgress());
      setActivity(getStoredActivity());
      setDailyMap(getDailyActivityMap());
      setSavedAlgorithms(getSavedAlgorithmEntries());
    };
    syncLocalViews();
    window.addEventListener('algolens:storage-updated', syncLocalViews);
    return () => window.removeEventListener('algolens:storage-updated', syncLocalViews);
  }, [user?.id]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-5">
        <BentoCard className="p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 light:text-cyan-700">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#E6EDF3] light:text-slate-900">
                Guest Workspace
              </h1>
              <p className="text-xs text-[#8B949E] light:text-slate-600">
                Sign in optionally to personalize your dashboard, save a display name, and sync learning records.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {configured && (
              <>
                <Link
                  to="/login?returnTo=/profile"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-500 text-[#0D1117] font-bold"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign in</span>
                </Link>
                <Link
                  to="/signup?returnTo=/profile"
                  className="px-4 py-2 rounded-lg border border-[#30363D] light:border-slate-300 text-[#E6EDF3] light:text-slate-800 font-medium"
                >
                  Create account
                </Link>
              </>
            )}
            <Link
              to="/progress"
              className="px-4 py-2 rounded-lg border border-[#2B313A] light:border-slate-200 text-[#8B949E] light:text-slate-700"
            >
              View local progress
            </Link>
            <Link
              to="/saved"
              className="px-4 py-2 rounded-lg border border-[#2B313A] light:border-slate-200 text-[#8B949E] light:text-slate-700"
            >
              Saved algorithms ({savedAlgorithms.length})
            </Link>
          </div>
        </BentoCard>
      </div>
    );
  }

  const completedCount = Object.values(progress.topics || {}).filter(
    (t) => t.status === 'completed'
  ).length;
  const inProgressCount = Object.values(progress.topics || {}).filter(
    (t) => t.status === 'in_progress'
  ).length;

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (savingName) return;
    const check = validateDisplayName(nameInput, { required: false });
    if (!check.valid) {
      setFeedback({ type: 'error', message: check.error });
      return;
    }
    setSavingName(true);
    setFeedback(null);
    try {
      const updated = await updateOwnProfile(user.id, { display_name: check.name });
      setProfile(updated);
      setFeedback({ type: 'success', message: 'Display name updated.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to save display name.' });
    } finally {
      setSavingName(false);
    }
  };

  const handleAvatarSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || avatarBusy) return;

    const validation = validateAvatarFile(file);
    if (!validation.valid) {
      setFeedback({ type: 'error', message: validation.error });
      return;
    }

    setAvatarBusy(true);
    setFeedback(null);
    try {
      const res = await uploadProfileAvatar(user.id, file, profile?.avatar_path || null);
      setProfile(res.profile);
      setAvatarUrl(res.signedUrl);
      setFeedback({ type: 'success', message: 'Profile image updated.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to upload image.' });
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (avatarBusy || !profile?.avatar_path) return;
    setAvatarBusy(true);
    setFeedback(null);
    try {
      const updated = await removeProfileAvatar(user.id, profile.avatar_path);
      setProfile(updated);
      setAvatarUrl(null);
      setFeedback({ type: 'success', message: 'Profile image removed.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to remove profile image.' });
    } finally {
      setAvatarBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2B313A] light:border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
            My Profile
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 mt-1">
            Private learner identity, genuine progress summary, and saved curriculum bookmarks.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <Link
            to="/account/settings"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#141920] light:bg-white text-[#E6EDF3] light:text-slate-800 hover:border-cyan-500/50"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Account Settings</span>
          </Link>
          <Link
            to="/account/security"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2B313A] light:border-slate-300 bg-[#141920] light:bg-white text-[#E6EDF3] light:text-slate-800 hover:border-cyan-500/50"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Security &amp; Sessions</span>
          </Link>
        </div>
      </div>

      {feedback && <AuthFeedback type={feedback.type} message={feedback.message} />}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Profile Identity & Account Metadata */}
        <div className="lg:col-span-5 space-y-4">
          <BentoCard className="p-5 space-y-4">
            <div className="flex items-center gap-4">
              <UserAvatar
                displayName={displayName}
                avatarUrl={avatarUrl}
                seed={user?.id}
                size="lg"
              />
              <div className="space-y-1.5 min-w-0">
                <div className="text-sm font-bold text-[#E6EDF3] light:text-slate-900 truncate">
                  {displayName || 'Preferred name not set'}
                </div>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleAvatarSelected}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={avatarBusy || !configured}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#30363D] light:border-slate-300 bg-[#10151B] light:bg-slate-50 text-[#E6EDF3] light:text-slate-800 hover:border-cyan-500/50 disabled:opacity-50"
                  >
                    {avatarBusy ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Upload className="w-3 h-3" />
                    )}
                    <span>{profile?.avatar_path ? 'Change photo' : 'Upload photo'}</span>
                  </button>
                  {profile?.avatar_path && (
                    <button
                      type="button"
                      disabled={avatarBusy}
                      onClick={handleRemoveAvatar}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-red-500/30 text-red-400 light:text-red-700 hover:bg-red-500/10"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#8B949E] light:text-slate-600">
                  PNG, JPEG, or WebP up to 2 MB. Private to your account.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveName} className="space-y-2.5 pt-3 border-t border-[#2B313A] light:border-slate-200">
              <label
                htmlFor="profile-display-name"
                className="block text-xs font-medium text-[#E6EDF3] light:text-slate-800"
              >
                Preferred display name
              </label>
              <div className="flex gap-2">
                <input
                  id="profile-display-name"
                  type="text"
                  maxLength={MAX_DISPLAY_NAME_LENGTH}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Your preferred greeting name"
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-lg text-xs bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  disabled={savingName || !configured}
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-[#0D1117] text-xs font-bold shrink-0"
                >
                  {savingName ? 'Saving...' : 'Save'}
                </button>
              </div>
              <p className="text-[11px] text-[#8B949E] light:text-slate-600">
                Profiles remain private by default. Supports Unicode names and accents.
              </p>
            </form>
          </BentoCard>

          <BentoCard className="p-5 space-y-3 text-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
              Account Information
            </h2>
            <dl className="space-y-2">
              {user?.email && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#8B949E] light:text-slate-600">Email</dt>
                  <dd className="font-mono text-[#E6EDF3] light:text-slate-900">
                    {maskEmail(user.email)}{' '}
                    <span className="text-[10px] text-emerald-400 light:text-emerald-700">
                      ({user.email_confirmed_at ? 'Verified' : 'Unverified'})
                    </span>
                  </dd>
                </div>
              )}
              {user?.phone && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#8B949E] light:text-slate-600">Mobile</dt>
                  <dd className="font-mono text-[#E6EDF3] light:text-slate-900">
                    {maskPhoneNumber(user.phone)}{' '}
                    <span className="text-[10px] text-emerald-400 light:text-emerald-700">
                      ({user.phone_confirmed_at ? 'Verified' : 'Unverified'})
                    </span>
                  </dd>
                </div>
              )}
              {user?.created_at && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#8B949E] light:text-slate-600">Account created</dt>
                  <dd className="font-mono text-[#E6EDF3] light:text-slate-900">
                    {new Date(user.created_at).toLocaleDateString()}
                  </dd>
                </div>
              )}
            </dl>
          </BentoCard>
        </div>

        {/* Right: Genuine Learning Summary */}
        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <BentoCard className="p-4">
              <div className="flex items-center gap-1.5 text-[11px] text-[#8B949E] light:text-slate-600">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 light:text-emerald-700" />
                <span>Completed</span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#E6EDF3] light:text-slate-900 mt-1">
                {completedCount}
                <span className="text-xs font-normal text-[#8B949E]">/{summary.totalCurriculumEntries}</span>
              </div>
            </BentoCard>
            <BentoCard className="p-4">
              <div className="text-[11px] text-[#8B949E] light:text-slate-600">In Progress</div>
              <div className="text-xl font-bold font-mono tabular-nums text-cyan-400 light:text-cyan-700 mt-1">
                {inProgressCount}
              </div>
            </BentoCard>
            <BentoCard className="p-4">
              <div className="flex items-center gap-1.5 text-[11px] text-[#8B949E] light:text-slate-600">
                <Bookmark className="w-3.5 h-3.5 text-amber-400 light:text-amber-700" />
                <span>Saved</span>
              </div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#E6EDF3] light:text-slate-900 mt-1">
                {savedAlgorithms.length}
              </div>
            </BentoCard>
          </div>

          <BentoCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
                Learning Activity
              </h2>
              <Link to="/progress" className="text-xs text-cyan-400 light:text-cyan-700 hover:underline">
                Full progress →
              </Link>
            </div>
            <ActivityHeatmap dailyMap={dailyMap} />
          </BentoCard>

          <BentoCard className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
                Saved Algorithms ({savedAlgorithms.length})
              </h2>
              <Link to="/saved" className="text-xs text-cyan-400 light:text-cyan-700 hover:underline">
                Manage saved →
              </Link>
            </div>
            {savedAlgorithms.length === 0 ? (
              <p className="text-xs text-[#8B949E] light:text-slate-600">
                No algorithms saved yet. Bookmark any topic from the Library or a workspace header.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {savedAlgorithms.slice(0, 4).map((item) => (
                  <Link
                    key={item.id}
                    to={item.path}
                    className="px-3 py-2 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-200 hover:border-cyan-500/50 text-xs"
                  >
                    <div className="font-semibold text-[#E6EDF3] light:text-slate-900 truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-[#8B949E] light:text-slate-600 truncate">
                      {item.familyLabel}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </BentoCard>

          {activity.length > 0 && (
            <BentoCard className="p-5 space-y-2.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] light:text-slate-600">
                Recently Studied ({activity.length})
              </h2>
              <div className="space-y-1.5 text-xs">
                {activity.slice(0, 5).map((act) => (
                  <div
                    key={`${act.id}-${act.timestamp}`}
                    className="flex items-center justify-between py-1 border-b last:border-b-0 border-[#2B313A]/60 light:border-slate-200"
                  >
                    <span className="font-medium text-[#E6EDF3] light:text-slate-900 truncate">
                      {act.title}
                    </span>
                    <span className="text-[11px] font-mono text-[#8B949E] light:text-slate-600 shrink-0 ml-2">
                      {new Date(act.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            </BentoCard>
          )}
        </div>
      </div>
    </div>
  );
}
