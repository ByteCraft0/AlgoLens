import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Settings,
  Cloud,
  Download,
  Mail,
  Smartphone,
  Shield,
  Moon,
  Sun,
  Monitor,
  RefreshCw,
} from 'lucide-react';
import { useOptionalAuth } from '../hooks/useAuth.js';
import { useAccountSync } from '../hooks/useAccountSync.js';
import { useTheme } from '../context/ThemeContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { BentoCard } from '../components/ui/SurfacePrimitives.jsx';
import { AuthFeedback } from '../components/auth/AuthFeedback.jsx';
import { PhoneInputField } from '../components/auth/PhoneInputField.jsx';
import { updateAccountEmail, updateAccountPhone } from '../auth/authService.js';
import { buildAccountExportPayload, mergeGuestDataIntoAccount } from '../services/cloudSyncService.js';
import { validateEmail } from '../auth/authValidation.js';
import { maskEmail, maskPhoneNumber, normalizeToE164 } from '../auth/phoneUtils.js';
import { getPrivacyContact } from '../auth/authConfig.js';
import { hasGuestLearningData } from '../services/storageService.js';

export function AccountSettingsPage() {
  const { configured, methodConfig, isAuthenticated, user, profile } = useOptionalAuth();
  const {
    syncEnabled,
    syncStatus,
    syncError,
    lastSyncedAt,
    toggleCloudSync,
    triggerSync,
  } = useAccountSync();
  const { theme, setTheme } = useTheme();
  const { settings, updateSettings } = useSettings();

  const [newEmail, setNewEmail] = useState('');
  const [countryIso, setCountryIso] = useState('IN');
  const [newPhone, setNewPhone] = useState('');
  const [busyAction, setBusyAction] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const handleEmailChange = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || busyAction) return;
    const check = validateEmail(newEmail);
    if (!check.valid) {
      setFeedback({ type: 'error', message: check.error });
      return;
    }
    setBusyAction('email');
    setFeedback(null);
    try {
      await updateAccountEmail({ newEmail: check.email });
      setNewEmail('');
      setFeedback({
        type: 'success',
        message: 'Verification sent to your new email address. Your account email updates only after verification.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to update email address.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handlePhoneChange = async (e) => {
    e.preventDefault();
    if (!isAuthenticated || !methodConfig.phoneEnabled || busyAction) return;
    const check = normalizeToE164(countryIso, newPhone);
    if (!check.valid) {
      setFeedback({ type: 'error', message: check.error });
      return;
    }
    setBusyAction('phone');
    setFeedback(null);
    try {
      await updateAccountPhone({ newPhone: check.e164 });
      setNewPhone('');
      setFeedback({
        type: 'success',
        message: 'Verification SMS requested for your new mobile number.',
      });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Unable to update mobile number.' });
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportJson = () => {
    const payload = buildAccountExportPayload({ user, profile });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `algolens-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setFeedback({ type: 'success', message: 'Sanitized learning records exported as JSON.' });
  };

  const handleImportGuestData = async () => {
    if (!user?.id) return;
    setBusyAction('import');
    try {
      mergeGuestDataIntoAccount(user.id);
      await triggerSync();
      setFeedback({
        type: 'success',
        message: 'Device guest progress and bookmarks merged into your account.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#2B313A] light:border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 light:text-cyan-700 mb-1">
            <Settings className="w-4 h-4" />
            <span>Account &amp; Sync Preferences</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#E6EDF3] light:text-slate-900">
            Account Settings
          </h1>
        </div>
        <div className="flex gap-2 text-xs">
          <Link
            to="/profile"
            className="px-3 py-1.5 rounded-lg border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-800"
          >
            Profile
          </Link>
          <Link
            to="/account/security"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-800"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Security &amp; Deletion</span>
          </Link>
        </div>
      </div>

      {feedback && <AuthFeedback type={feedback.type} message={feedback.message} />}

      {!isAuthenticated && (
        <AuthFeedback
          type="info"
          message="You are browsing as a guest. Preferences below apply locally to this browser; sign in to synchronize across devices or manage cloud contacts."
          action={
            configured ? (
              <Link to="/login?returnTo=/account/settings" className="text-cyan-400 light:text-cyan-700 font-semibold hover:underline">
                Sign in →
              </Link>
            ) : null
          }
        />
      )}

      {/* 1. Preferences (Unified with ThemeContext & SettingsContext) */}
      <BentoCard className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
            Workspace &amp; Accessibility Preferences
          </h2>
          <span className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
            {isAuthenticated && syncEnabled ? 'Synced with account' : 'Device local'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'dark', label: 'Developer Dark', icon: Moon },
            { id: 'light', label: 'Clean Light', icon: Sun },
            { id: 'system', label: 'System', icon: Monitor },
          ].map((item) => {
            const Icon = item.icon;
            const active = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTheme(item.id)}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg border text-xs font-medium transition-colors ${
                  active
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 light:bg-cyan-50'
                    : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          {[
            { id: 'reduced', label: 'Reduced Motion' },
            { id: 'standard', label: 'Standard Motion' },
            { id: 'expressive', label: 'Expressive Motion' },
          ].map((tier) => {
            const current = settings.reducedMotion ? 'reduced' : settings.motionIntensity || 'standard';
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
                className={`py-2 px-3 rounded-lg border text-xs font-medium transition-colors ${
                  current === tier.id
                    ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300 light:text-cyan-800 light:bg-cyan-50'
                    : 'border-[#30363D] light:border-slate-200 text-[#8B949E] light:text-slate-600'
                }`}
              >
                {tier.label}
              </button>
            );
          })}
        </div>
      </BentoCard>

      {/* 2. Cloud Synchronization */}
      {isAuthenticated && (
        <BentoCard className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-cyan-400 light:text-cyan-700" />
              <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
                Cloud Synchronization
              </h2>
            </div>
            <span className="text-[11px] font-mono text-[#8B949E] light:text-slate-600">
              Status: {syncStatus}
              {lastSyncedAt ? ` · ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}
            </span>
          </div>

          <label className="flex items-start justify-between gap-3 cursor-pointer text-xs">
            <div>
              <div className="font-medium text-[#E6EDF3] light:text-slate-900">
                Synchronize learning progress, bookmarks, and preferences
              </div>
              <p className="text-[11px] text-[#8B949E] light:text-slate-600 mt-0.5">
                Passwords, OTPs, and session tokens are never stored in sync tables.
              </p>
            </div>
            <input
              type="checkbox"
              checked={syncEnabled}
              onChange={(e) => toggleCloudSync(e.target.checked)}
              className="mt-1 w-4 h-4 rounded border-[#30363D] text-cyan-500 accent-cyan-500"
            />
          </label>

          {syncError && <AuthFeedback type="error" message={syncError} />}

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              disabled={!syncEnabled || syncStatus === 'syncing'}
              onClick={() => triggerSync()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#10151B] light:bg-slate-50 text-[#E6EDF3] light:text-slate-800 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
              <span>Sync now</span>
            </button>

            {hasGuestLearningData() && (
              <button
                type="button"
                disabled={busyAction === 'import'}
                onClick={handleImportGuestData}
                className="px-3 py-1.5 rounded-lg border border-cyan-500/40 text-cyan-300 light:text-cyan-800 hover:bg-cyan-500/10"
              >
                Import guest progress from this browser
              </button>
            )}
          </div>
        </BentoCard>
      )}

      {/* 3. Contact Changes (Provider-controlled verification) */}
      {isAuthenticated && (
        <BentoCard className="p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
            Verified Contact Methods
          </h2>

          <form onSubmit={handleEmailChange} className="space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="settings-new-email" className="font-medium text-[#E6EDF3] light:text-slate-800 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
                <span>Update email address</span>
              </label>
              <span className="font-mono text-[11px] text-[#8B949E] light:text-slate-600">
                Current: {user?.email ? maskEmail(user.email) : 'None'}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                id="settings-new-email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="new-email@example.com"
                disabled={!configured || busyAction === 'email'}
                className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-[#0D1117] light:bg-slate-50 border border-[#2B313A] light:border-slate-300 text-[#E6EDF3] light:text-slate-900"
              />
              <button
                type="submit"
                disabled={!configured || busyAction === 'email'}
                className="px-3.5 py-1.5 rounded-lg bg-cyan-500 text-[#0D1117] font-bold shrink-0 disabled:opacity-50"
              >
                {busyAction === 'email' ? 'Sending...' : 'Verify new email'}
              </button>
            </div>
          </form>

          <div className="pt-3 border-t border-[#2B313A] light:border-slate-200 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#E6EDF3] light:text-slate-800 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
                <span>Update mobile number</span>
              </span>
              <span className="font-mono text-[11px] text-[#8B949E] light:text-slate-600">
                Current: {user?.phone ? maskPhoneNumber(user.phone) : 'None'}
              </span>
            </div>

            {methodConfig.phoneEnabled ? (
              <form onSubmit={handlePhoneChange} className="space-y-2">
                <PhoneInputField
                  id="settings-new-phone"
                  label="New mobile number"
                  countryIso={countryIso}
                  onCountryChange={setCountryIso}
                  value={newPhone}
                  onChange={setNewPhone}
                  disabled={busyAction === 'phone'}
                />
                <button
                  type="submit"
                  disabled={busyAction === 'phone'}
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-500 text-[#0D1117] font-bold disabled:opacity-50"
                >
                  {busyAction === 'phone' ? 'Sending...' : 'Verify new number'}
                </button>
              </form>
            ) : (
              <p className="text-[11px] text-[#8B949E] light:text-slate-600">
                SMS delivery is not enabled on this deployment, so mobile number updates are unavailable.
              </p>
            )}
          </div>
        </BentoCard>
      )}

      {/* 4. Privacy & Data Export */}
      <BentoCard className="p-5 space-y-3 text-xs">
        <h2 className="text-sm font-semibold text-[#E6EDF3] light:text-slate-900">
          Privacy &amp; Data Export
        </h2>
        <p className="text-[#8B949E] light:text-slate-600 leading-relaxed">
          AlgoLens stores only minimal profile metadata, learning progress, saved algorithms, activity timestamps, and preferences. No advertising trackers or behavioral telemetry are used. Privacy contact placeholder:{' '}
          <code className="font-mono">{getPrivacyContact()}</code>.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#30363D] light:border-slate-300 bg-[#10151B] light:bg-slate-50 text-[#E6EDF3] light:text-slate-800 hover:border-cyan-500/50 font-medium"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400 light:text-cyan-700" />
            <span>Export my data (JSON)</span>
          </button>
          {isAuthenticated && (
            <Link
              to="/account/security"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-500/30 text-red-400 light:text-red-700 hover:bg-red-500/10 font-medium"
            >
              <span>Account deletion &amp; sessions →</span>
            </Link>
          )}
        </div>
      </BentoCard>
    </div>
  );
}
