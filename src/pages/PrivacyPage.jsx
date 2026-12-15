import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Lock, Database } from 'lucide-react';
import { getPrivacyContact } from '../auth/authConfig.js';
import { AnimatedLogo } from '../components/ui/MotionPrimitives.jsx';

/**
 * Public Privacy, Security Architecture & Support page accessible without authentication.
 */
export function PrivacyPage() {
  const privacyContact = getPrivacyContact();

  return (
    <div className="min-h-dvh min-h-screen bg-[#0D1117] light:bg-[#F3F5F8] text-[#E6EDF3] light:text-slate-900 px-4 sm:px-6 py-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 light:text-cyan-700 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign in</span>
          </Link>
          <div className="flex items-center gap-2">
            <AnimatedLogo size="sm" animate={false} />
            <span className="font-bold text-sm">AlgoLens</span>
          </div>
        </div>

        <header className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-6 space-y-2">
          <h1 className="text-xl font-bold tracking-tight">Privacy, Security &amp; Support</h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 leading-relaxed">
            AlgoLens is an educational data structures and algorithms platform that stores learning data in your browser and synchronizes supported account records with Supabase when cloud sync is active.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-400 light:text-cyan-700">
              <ShieldCheck className="w-4 h-4" />
              <span>Authentication &amp; Authorization</span>
            </div>
            <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              Passwords and sessions are managed exclusively by Supabase Auth. Client-side route guards control access to the application interface, while private user records in PostgreSQL and Storage remain enforced server-side by Row Level Security (RLS).
            </p>
          </section>

          <section className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 light:text-emerald-700">
              <Database className="w-4 h-4" />
              <span>Account-Scoped Data &amp; Telemetry</span>
            </div>
            <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              Learning progress, bookmarks, and preferences are stored under account-scoped browser keys and synchronized only when enabled. AlgoLens is designed without third-party behavioral advertising trackers. Hosting, authentication and runtime providers may process ordinary request metadata.
            </p>
          </section>
        </div>

        <section className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 light:text-amber-700">
            <ShieldCheck className="w-4 h-4" />
            <span>Developer Studio &amp; Browser-Native Code Execution</span>
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Developer Studio stores projects on this device. The local JavaScript, C99, C++17 and Python runtimes process source and input in your browser. Java workspaces remain available for editing, with execution restricted to controlled local development. Installing a compiler or interpreter downloads integrity-checked assets from the configured runtime host and caches them in IndexedDB. The host receives the network request. Removing a runtime keeps your projects. Local browser data can persist until cleared; deleting hosted account data does not necessarily remove local copies or backups.
          </p>
        </section>

        <section className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#E6EDF3] light:text-slate-900">
            <Lock className="w-4 h-4 text-indigo-400 light:text-indigo-700" />
            <span>Support &amp; Privacy Contact</span>
          </div>
          <p className="text-xs text-[#8B949E] light:text-slate-600">
            {privacyContact ? (
              <>
                For account support, data export inquiries, or privacy questions, contact{' '}
                <span className="font-mono text-[#E6EDF3] light:text-slate-900">{privacyContact}</span>.
              </>
            ) : (
              'A privacy contact has not been configured for this deployment.'
            )}
          </p>
        </section>
      </div>
    </div>
  );
}
