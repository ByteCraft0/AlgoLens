import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Code2,
  FileText,
  Mail,
  Scale,
  Server,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { getPrivacyContact } from '../auth/authConfig.js';
import { AnimatedLogo } from '../components/ui/MotionPrimitives.jsx';

/**
 * Public Draft Terms of Use page accessible without authentication.
 * Requires owner and appropriate trusted-adult/advisor approval before enabling public registration.
 */
export function TermsPage() {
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
              to="/privacy"
              className="text-xs font-medium text-[#8B949E] light:text-slate-600 hover:text-[#E6EDF3] light:hover:text-slate-900 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded"
            >
              Privacy &amp; Support
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <AnimatedLogo size="sm" animate={false} />
            <span className="font-bold text-sm">AlgoLens</span>
          </div>
        </nav>

        <header className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-cyan-400 light:text-cyan-700">
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>AlgoLens v5.0.1 · Hosted Service Terms</span>
            </div>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/15 text-amber-300 light:text-amber-800 border border-amber-500/30">
              Draft — Pending Owner &amp; Advisor Approval
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Terms of Use (Draft)</h1>
          <p className="text-xs sm:text-sm text-[#8B949E] light:text-slate-600 leading-relaxed">
            These draft Terms of Use govern access to and use of the hosted AlgoLens educational platform. They require review and approval by the project owner and an appropriate trusted adult or advisor before public account registration is opened.
          </p>
        </header>

        <section
          aria-labelledby="terms-eligibility"
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
        >
          <h2
            id="terms-eligibility"
            className="flex items-center gap-2 text-sm font-semibold text-[#E6EDF3] light:text-slate-900"
          >
            <UserCheck className="w-4 h-4 text-cyan-400 light:text-cyan-700" aria-hidden="true" />
            <span>1. Registration Eligibility, Free Educational Access &amp; Verification</span>
          </h2>
          <ul className="list-disc pl-4 space-y-1.5 text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            <li>
              <strong className="text-[#E6EDF3] light:text-slate-900">18+ Registration Eligibility:</strong>{' '}
              AlgoLens registration is currently available to individuals aged 18 years or older.
            </li>
            <li>
              <strong className="text-[#E6EDF3] light:text-slate-900">Self-Attestation Notice:</strong>{' '}
              The registration eligibility checkbox is a user self-attestation, not independently verified age identification, government ID verification, or parental/guardian consent. Do not misrepresent your eligibility when registering.
            </li>
            <li>
              <strong className="text-[#E6EDF3] light:text-slate-900">Free Educational Access:</strong>{' '}
              AlgoLens is offered free of charge for educational use with no advertisements, subscriptions, or payments.
            </li>
            <li>
              <strong className="text-[#E6EDF3] light:text-slate-900">Email Verification:</strong>{' '}
              Account creation is email-only and requires completing mandatory email verification before full account activation.
            </li>
          </ul>
        </section>

        <section
          aria-labelledby="terms-purpose"
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
        >
          <h2
            id="terms-purpose"
            className="flex items-center gap-2 text-sm font-semibold text-[#E6EDF3] light:text-slate-900"
          >
            <BookOpen className="w-4 h-4 text-cyan-400 light:text-cyan-700" aria-hidden="true" />
            <span>2. Educational Purpose</span>
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            AlgoLens is an interactive computer science education platform designed to help learners visualize algorithms and data structures, inspect multi-language reference implementations, complete practice challenges, and experiment in browser-based laboratories and Developer Studio.
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section
            aria-labelledby="terms-accounts"
            className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
          >
            <h2
              id="terms-accounts"
              className="flex items-center gap-2 text-sm font-semibold text-[#E6EDF3] light:text-slate-900"
            >
              <UserCheck className="w-4 h-4 text-emerald-400 light:text-emerald-700" aria-hidden="true" />
              <span>3. Account Responsibilities</span>
            </h2>
            <ul className="list-disc pl-4 space-y-1.5 text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              <li>Use an email address that you own or are authorized to access for verification and recovery.</li>
              <li>Keep your password, one-time verification codes (OTPs), and signed-in sessions confidential.</li>
              <li>Do not share accounts or access another person&apos;s account without authorization.</li>
              <li>Notify the support contact promptly if you suspect unauthorized access to your account.</li>
            </ul>
          </section>

          <section
            aria-labelledby="terms-auth-abuse"
            className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
          >
            <h2
              id="terms-auth-abuse"
              className="flex items-center gap-2 text-sm font-semibold text-[#E6EDF3] light:text-slate-900"
            >
              <ShieldAlert className="w-4 h-4 text-amber-400 light:text-amber-700" aria-hidden="true" />
              <span>4. Appropriate Use of Auth, Email &amp; Platform</span>
            </h2>
            <ul className="list-disc pl-4 space-y-1.5 text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              <li>Use sign-in, OTP, verification resend, and password recovery features only for genuine access to your own account.</li>
              <li>Do not send automated traffic, spam, credential-stuffing requests, or repeated verification emails to third-party addresses.</li>
              <li>Do not attempt to bypass Cloudflare Turnstile bot checks, rate limits, Row Level Security (RLS), or authentication controls.</li>
              <li>Do not probe, scrape, disrupt, or interfere with the hosted service or other learners&apos; accounts.</li>
            </ul>
          </section>
        </div>

        <section
          aria-labelledby="terms-execution"
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
        >
          <h2
            id="terms-execution"
            className="flex items-center gap-2 text-sm font-semibold text-[#E6EDF3] light:text-slate-900"
          >
            <Code2 className="w-4 h-4 text-cyan-400 light:text-cyan-700" aria-hidden="true" />
            <span>5. Acceptable Use of Browser-Based Code Execution</span>
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Code Studio and algorithm sandboxes execute supported code locally in your browser using isolated Web Workers and sandboxed frames subject to instruction, memory, and timeout limits. You agree to use these execution tools only for legitimate educational exercises, never to attempt sandbox escapes or intentional browser/resource exhaustion attacks, and never to enter passwords, API keys, or sensitive personal data into sample code or program inputs.
          </p>
        </section>

        <section
          aria-labelledby="terms-licensing"
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2.5"
        >
          <h2
            id="terms-licensing"
            className="flex items-center gap-2 text-sm font-semibold text-[#E6EDF3] light:text-slate-900"
          >
            <Scale className="w-4 h-4 text-indigo-400 light:text-indigo-700" aria-hidden="true" />
            <span>6. Open-Source License, Third-Party Software &amp; Hosted Service Distinction</span>
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            The AlgoLens source code repository is distributed under the <strong className="text-[#E6EDF3] light:text-slate-900">MIT License</strong>. Permissions granted by the MIT License apply to copying, modifying, and running the software code in accordance with that license, but do <strong className="text-[#E6EDF3] light:text-slate-900">not</strong> grant unrestricted rights to use the hosted deployment, its backend databases, email-sending quotas, or other users&apos; accounts.
          </p>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            AlgoLens incorporates or downloads third-party open-source software under their respective licenses, including React, Vite, Supabase JS, Monaco Editor (MIT), Pyodide (MPL-2.0) and CPython (PSF-2.0), YoWASP Clang/LLVM WASI (ISC, Apache-2.0 WITH LLVM-exception, MIT, and BSD), and TeaVM/OpenJDK components where enabled in local development (Apache-2.0 and GPL-2.0-with-classpath-exception).
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section
            aria-labelledby="terms-availability"
            className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
          >
            <h2
              id="terms-availability"
              className="flex items-center gap-2 text-sm font-semibold text-[#E6EDF3] light:text-slate-900"
            >
              <Server className="w-4 h-4 text-sky-400 light:text-sky-700" aria-hidden="true" />
              <span>7. Service Availability &amp; Free-Tier Limits</span>
            </h2>
            <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              The hosted AlgoLens service operates on free-tier infrastructure (Cloudflare Pages, Supabase Free, and Gmail SMTP) with provider-enforced email, bandwidth, database, and storage quotas. The service is provided on an educational, best-effort basis without an uptime guarantee or managed data recovery guarantees (the current Supabase Free plan does not include user-accessible scheduled database backups or Point-in-Time Recovery); features, registration availability, or request limits may be adjusted or paused if infrastructure limits or security concerns arise.
            </p>
          </section>

          <section
            aria-labelledby="terms-suspension"
            className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
          >
            <h2
              id="terms-suspension"
              className="flex items-center gap-2 text-sm font-semibold text-[#E6EDF3] light:text-slate-900"
            >
              <ShieldCheck className="w-4 h-4 text-rose-400 light:text-rose-700" aria-hidden="true" />
              <span>8. Account Moderation, Abuse Prevention &amp; Termination</span>
            </h2>
            <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
              To protect learners and shared infrastructure, accounts used for automated abuse, spam, unauthorized access attempts, or other material violations of these Terms may be suspended, restricted, or terminated subject to owner-approved moderation and incident-response procedures.
            </p>
          </section>
        </div>

        <section
          aria-labelledby="terms-export-deletion"
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
        >
          <h2
            id="terms-export-deletion"
            className="flex items-center gap-2 text-sm font-semibold text-[#E6EDF3] light:text-slate-900"
          >
            <Trash2 className="w-4 h-4 text-emerald-400 light:text-emerald-700" aria-hidden="true" />
            <span>9. Data Export, Account Deletion &amp; Policy Changes</span>
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            Signed-in users may export sanitized learning records as JSON in Account Settings and may permanently delete their hosted account records in Security &amp; Sessions (subject to recent authentication within 15 minutes and single-use challenge verification). See the{' '}
            <Link to="/privacy" className="text-cyan-400 light:text-cyan-700 hover:underline">
              Privacy &amp; Support Notice
            </Link>{' '}
            for details on data flows, policy acceptance records, absence of managed backups/recovery guarantees, and local browser storage limits. The project owner may revise these draft Terms, the Privacy Notice, or the hosted service as AlgoLens evolves; for material policy changes, the project owner will provide appropriate advance notice (such as an in-app notice and/or email notice to registered accounts where feasible) and obtain renewed acceptance where required before those material changes take effect (with the option to export your data and delete your account beforehand).
          </p>
        </section>

        <section
          aria-labelledby="terms-contact"
          className="rounded-xl border border-[#30363D] light:border-slate-200 bg-[#161B22] light:bg-white p-5 space-y-2"
        >
          <h2
            id="terms-contact"
            className="flex items-center gap-2 text-sm font-semibold text-[#E6EDF3] light:text-slate-900"
          >
            <Mail className="w-4 h-4 text-cyan-400 light:text-cyan-700" aria-hidden="true" />
            <span>10. Support &amp; Privacy Contact</span>
          </h2>
          <p className="text-xs text-[#8B949E] light:text-slate-600 leading-relaxed">
            {privacyContact ? (
              <>
                For account support, privacy questions, data export or deletion assistance, or security and abuse concerns, contact{' '}
                <a
                  href={`mailto:${privacyContact}`}
                  className="font-mono text-cyan-400 light:text-cyan-700 hover:underline break-all"
                >
                  {privacyContact}
                </a>
                . Privacy mailbox access and monitoring have been confirmed by the project owner, while final policy approval and response expectations remain pending before opening public registration.
              </>
            ) : (
              'A support and privacy contact email has not been configured for this deployment.'
            )}
          </p>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#8B949E] light:text-slate-600">
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy" className="text-cyan-400 light:text-cyan-700 hover:underline">
              Privacy Policy
            </Link>
            <Link to="/support" className="text-cyan-400 light:text-cyan-700 hover:underline">
              Support Information
            </Link>
            <Link to="/login" className="text-cyan-400 light:text-cyan-700 hover:underline">
              Sign in
            </Link>
          </div>
          <span>AlgoLens v5.0.1</span>
        </footer>
      </main>
    </div>
  );
}
