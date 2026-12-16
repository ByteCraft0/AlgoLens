import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  Code2,
  Database,
  ExternalLink,
  HardDrive,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { getPrivacyContact } from '../auth/authConfig.js';
import { AnimatedLogo } from '../components/ui/MotionPrimitives.jsx';

const PROVIDER_PRIVACY_LINKS = [
  {
    name: 'Supabase (Authentication, Database, Storage & Edge Functions)',
    url: 'https://supabase.com/privacy',
  },
  {
    name: 'Cloudflare (Cloudflare Pages Hosting & Security)',
    url: 'https://www.cloudflare.com/privacypolicy/',
  },
  {
    name: 'Cloudflare Turnstile Privacy Addendum (Bot Protection)',
    url: 'https://www.cloudflare.com/trust-hub/turnstile-privacy-addendum/',
  },
  {
    name: 'Google Privacy Policy (Gmail Custom SMTP Email Delivery)',
    url: 'https://policies.google.com/privacy',
  },
  {
    name: 'jsDelivr (Default Runtime Package CDN when not self-hosted)',
    url: 'https://www.jsdelivr.com/terms/privacy-policy',
  },
];

/**
 * Public Privacy, Security Architecture & Support page accessible without authentication.
 */
export function PrivacyPage() {
  const privacyContact = getPrivacyContact();

  return (
    <div className="min-h-dvh min-h-screen bg-[#0D1117] light:bg-[#F3F5F8] text-[#E6EDF3] light:text-slate-900 px-4 sm:px-6 py-8">
      <main className="max-w-3xl mx-auto space-y-6">
        <nav
          aria-label="Policy page navigation"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 light:text-cyan-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Back to Sign in</span>
            </Link>
            <Link
              to="/terms"
              className="text-xs font-medium text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded"
            >
              Terms of Use (Draft)
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <AnimatedLogo size="sm" animate={false} />
            <span className="font-bold text-sm">AlgoLens</span>
          </div>
        </nav>

        <header className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 sm:p-6 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-cyan-400 light:text-cyan-700">
              AlgoLens v5.0.1 · Data Flow &amp; Privacy Notice
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-300 light:text-amber-800 border border-amber-500/30">
              Pending Owner Eligibility &amp; Policy Approval
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
            Privacy, Security &amp; Support
          </h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 leading-relaxed">
            AlgoLens is an educational data structures and algorithms platform. It stores learning records locally in your browser under account-scoped keys and synchronizes supported account records with Supabase when cloud synchronization is enabled. AlgoLens is built without third-party behavioral advertising trackers.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section
            aria-labelledby="privacy-auth"
            className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
          >
            <h2
              id="privacy-auth"
              className="flex items-center gap-2 text-xs font-semibold text-cyan-400 light:text-cyan-700"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Authentication &amp; Session Data</span>
            </h2>
            <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              AlgoLens supports email-only authentication with email confirmation enabled (password or 6-digit email OTP; public registration, phone/SMS, and anonymous sign-in are disabled). Email addresses, salted one-way password hashes, and session records (<code className="font-mono">auth.sessions</code>) are managed exclusively by Supabase Auth—passwords and OTPs are never stored in AlgoLens application tables. Browser session tokens are stored in <code className="font-mono">sessionStorage</code> by default (or <code className="font-mono">localStorage</code> when &ldquo;Stay signed in&rdquo; is enabled) rather than HttpOnly cookies.
            </p>
          </section>

          <section
            aria-labelledby="privacy-account-data"
            className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
          >
            <h2
              id="privacy-account-data"
              className="flex items-center gap-2 text-xs font-semibold text-emerald-400 light:text-emerald-700"
            >
              <Database className="w-4 h-4" aria-hidden="true" />
              <span>Profile, Progress &amp; Cloud Sync</span>
            </h2>
            <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              When signed in, you may optionally set a display name (max 80 characters; no legal name required) and upload a private avatar image (PNG, JPEG, or WebP up to 2 MB; SVG/HTML blocked; EXIF/camera metadata stripped client-side when supported and served via signed URLs). Algorithm progress, saved bookmarks, activity timestamps, and UI preferences are isolated per user in Supabase PostgreSQL with Row Level Security (<code className="font-mono">auth.uid()</code>) and sync only when optional cloud synchronization is enabled. Merging prior guest browser progress requires explicit user consent. Supabase Assistant third-party AI data-sharing opt-in is disabled.
            </p>
          </section>

          <section
            aria-labelledby="privacy-policy-records"
            className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2 md:col-span-2"
          >
            <h2
              id="privacy-policy-records"
              className="flex items-center gap-2 text-xs font-semibold text-cyan-400 light:text-cyan-700"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Eligibility Confirmation &amp; Versioned Policy Acceptance Records</span>
            </h2>
            <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              When public registration or policy acknowledgment is completed, AlgoLens stores minimal versioned acceptance records in <code className="font-mono">public.user_policy_acceptances</code> containing your user identifier (<code className="font-mono">user_id</code>), policy type (<code className="font-mono">terms</code>, <code className="font-mono">privacy</code>, and <code className="font-mono">eligibility_18_plus</code>), policy version, server-generated acceptance timestamp (<code className="font-mono">accepted_at</code>), and source (<code className="font-mono">signup</code>, <code className="font-mono">policy_update</code>, or <code className="font-mono">existing_account_acknowledgment</code>). These records exist strictly to maintain an authoritative record of accepted policy versions and 18+ eligibility self-attestation (not verified proof of age; full dates of birth and identity documents are not collected) and to prompt renewed acceptance when material policy updates occur. Optional cloud synchronization consent is stored separately and never alters your policy acceptance records.
            </p>
          </section>

          <section
            aria-labelledby="privacy-local-storage"
            className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
          >
            <h2
              id="privacy-local-storage"
              className="flex items-center gap-2 text-xs font-semibold text-sky-400 light:text-sky-700"
            >
              <HardDrive className="w-4 h-4" aria-hidden="true" />
              <span>Local Browser Storage &amp; IndexedDB</span>
            </h2>
            <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              Account-scoped <code className="font-mono">localStorage</code> holds your synced cache as well as local-only items: Developer Studio multi-file projects, Code Studio drafts, coding analytics, benchmark/experiment histories, recent workspaces, and UI layout preferences. <code className="font-mono">IndexedDB</code> (<code className="font-mono">algolens-runtime-cache</code>) caches downloaded WebAssembly compiler/runtime packages separately from user data. The Service Worker (<code className="font-mono">algolens-shell-v5.0.1</code>) caches static same-origin app shell files only and never caches <code className="font-mono">/auth/</code>, <code className="font-mono">/rest/</code>, <code className="font-mono">/functions/</code>, or authorized API responses.
            </p>
          </section>

          <section
            aria-labelledby="privacy-turnstile"
            className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
          >
            <h2
              id="privacy-turnstile"
              className="flex items-center gap-2 text-xs font-semibold text-indigo-400 light:text-indigo-700"
            >
              <Bot className="w-4 h-4" aria-hidden="true" />
              <span>Bot Protection (Cloudflare Turnstile)</span>
            </h2>
            <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              Cloudflare Web Analytics is disabled and Cloudflare Pages Functions metrics show no recorded data for the inspected range; however, disabled Web Analytics does not prevent infrastructure or security metadata processing. When bot protection is enabled, Cloudflare Turnstile loads lazily only on authentication and re-verification screens—never inside learning workspaces or code sandboxes. Turnstile evaluates browser, TLS, IP, and challenge signals to verify human requests and issue single-use verification tokens that help protect sign-in, OTP, password recovery, and registration endpoints against automated abuse.
            </p>
          </section>
        </div>

        <section
          aria-labelledby="privacy-execution"
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
        >
          <h2
            id="privacy-execution"
            className="flex items-center gap-2 text-xs font-semibold text-amber-400 light:text-amber-700"
          >
            <Code2 className="w-4 h-4" aria-hidden="true" />
            <span>Browser-Side Code Execution &amp; Runtime Downloads</span>
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Code Studio and algorithm playgrounds execute JavaScript, C99, C++17, Python, and Educational Java locally inside isolated browser Web Workers and sandboxed frames (Python runs inside an opaque-origin <code className="font-mono">sandbox=&quot;allow-scripts&quot;</code> iframe with <code className="font-mono">connect-src &apos;none&apos;</code>; full TeaVM Java remains restricted to local development). Installing an optional C/C++ (YoWASP Clang/LLVM WASI) or Python (Pyodide) runtime downloads SHA-256 verified packages on demand from the configured runtime host (by default <code className="font-mono">cdn.jsdelivr.net</code> unless overridden via <code className="font-mono">VITE_RUNTIME_ASSETS_BASE_URL</code>), which receives ordinary HTTP request metadata such as IP address and User-Agent. Do not enter passwords, API keys, or personal data into sample programs.
          </p>
        </section>

        <section
          aria-labelledby="privacy-emails-deletion"
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2.5"
        >
          <h2
            id="privacy-emails-deletion"
            className="flex items-center gap-2 text-xs font-semibold text-amber-400 light:text-amber-700"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>Transactional Emails, Data Export &amp; Account Deletion</span>
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Signup verification codes, confirmation links, OTP login codes, email-change confirmations, and password recovery emails are sent via the project&apos;s configured Gmail custom SMTP sender. Recipient email addresses and delivery/bounce metadata pass through Google/Gmail mail systems and sender Sent/bounce logs.
          </p>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Signed-in users can export sanitized learning records as JSON in{' '}
            <Link to="/account/settings" className="text-cyan-400 light:text-cyan-700 hover:underline">
              Account Settings
            </Link>{' '}
            (excluding passwords, OTPs, and session secrets) and can permanently delete their hosted account in{' '}
            <Link to="/account/security" className="text-cyan-400 light:text-cyan-700 hover:underline">
              Security &amp; Sessions
            </Link>
            . Account deletion requires an active session, recent authentication within 15 minutes, typing <code className="font-mono">DELETE_MY_ACCOUNT</code>, and a short-lived single-use server challenge token; it deletes your Auth user (cascading to your profile, preferences, progress, saved algorithms, activity, and policy acceptance tables) and removes stored files in your <code className="font-mono">avatars</code> folder, then clears this browser&apos;s account cache and session.
          </p>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            <strong className="text-[#E6EDF3] light:text-slate-900">Control, Backup &amp; Retention Limitations:</strong>{' '}
            AlgoLens runs on free-tier infrastructure and controls application database rows, private avatar objects, and account-scoped storage in the active browser. The current Supabase Free plan does not include user-accessible scheduled database backups, and Point-in-Time Recovery (PITR) is unavailable, so AlgoLens provides no managed recovery guarantees for deleted or corrupted hosted records. Supabase Dashboard log access is limited to the last 24 hours (longer preset ranges are locked), which is distinct from provider-internal retention periods: third-party infrastructure providers (Cloudflare, Supabase, Google/Gmail, and jsDelivr) independently control their own internal edge/security logs, mail Sent/Archive/bounce records, and infrastructure retention under unverified internal lifecycles. Deleting your hosted account is irreversible once executed and does not remotely erase local browser storage on other devices you previously signed into.
          </p>
        </section>

        <section
          aria-labelledby="privacy-providers"
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2.5"
        >
          <h2
            id="privacy-providers"
            className="flex items-center gap-2 text-xs font-semibold text-[#E6EDF3] light:text-slate-900"
          >
            <ExternalLink className="w-4 h-4 text-cyan-400 light:text-cyan-700" aria-hidden="true" />
            <span>Infrastructure &amp; Service Provider Privacy Policies</span>
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Cloudflare Pages (static asset hosting), Supabase (authentication, PostgreSQL, storage, and edge functions), Cloudflare Turnstile (bot protection), Gmail SMTP (transactional email), and jsDelivr (default runtime CDN) process ordinary network, security, or service metadata under their own policies—even with Cloudflare Web Analytics disabled and Supabase Assistant third-party AI data-sharing opt-in turned off:
          </p>
          <ul className="space-y-1.5 text-xs">
            {PROVIDER_PRIVACY_LINKS.map((provider) => (
              <li key={provider.url}>
                <a
                  href={provider.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-cyan-400 light:text-cyan-700 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded"
                >
                  <span>{provider.name}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="support"
          aria-labelledby="privacy-contact"
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2.5"
        >
          <h2
            id="privacy-contact"
            className="flex items-center gap-2 text-xs font-semibold text-[#E6EDF3] light:text-slate-900"
          >
            <Lock className="w-4 h-4 text-indigo-400 light:text-indigo-700" aria-hidden="true" />
            <span>Eligibility, Terms &amp; Privacy Contact</span>
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Public registration remains closed until the project owner and appropriate trusted adult or advisor complete review of age eligibility, provider terms, retention documentation, live acceptance testing, and final approval of the{' '}
            <Link to="/terms" className="text-cyan-400 light:text-cyan-700 hover:underline">
              Draft Terms of Use
            </Link>
            .
          </p>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            {privacyContact ? (
              <>
                For privacy questions, data access or correction requests, JSON data export assistance, account deletion support, or security concerns, contact{' '}
                <a
                  href={`mailto:${privacyContact}`}
                  className="font-mono text-cyan-400 light:text-cyan-700 hover:underline break-all"
                >
                  {privacyContact}
                </a>
                . Privacy mailbox access and monitoring have been confirmed by the project owner, while formal retention schedules, eligibility/consent reviews, and final policy approval remain pending before opening public registration.
              </>
            ) : (
              'A privacy contact has not been configured for this deployment.'
            )}
          </p>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#8B949E] light:text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/terms" className="text-cyan-400 light:text-cyan-700 hover:underline">
              Terms of Use (Draft)
            </Link>
            <Link to="/login" className="text-cyan-400 light:text-cyan-700 hover:underline">
              Sign in
            </Link>
            <Link to="/signup" className="text-cyan-400 light:text-cyan-700 hover:underline">
              Registration status
            </Link>
          </div>
          <span>AlgoLens v5.0.1</span>
        </footer>
      </main>
    </div>
  );
}
