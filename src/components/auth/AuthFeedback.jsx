import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export function AuthFeedback({ type = 'error', message, action = null }) {
  if (!message) return null;

  const styles = {
    error: {
      container: 'bg-red-500/10 border-red-500/30 text-red-300 light:text-red-800',
      icon: AlertCircle,
      role: 'alert',
    },
    success: {
      container: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 light:text-emerald-800',
      icon: CheckCircle2,
      role: 'status',
    },
    info: {
      container: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-200 light:text-cyan-900',
      icon: Info,
      role: 'status',
    },
  };

  const cfg = styles[type] || styles.info;
  const Icon = cfg.icon;

  return (
    <div
      role={cfg.role}
      aria-live={cfg.role === 'alert' ? 'assertive' : 'polite'}
      className={`flex items-start gap-2.5 p-3 rounded-lg border text-xs ${cfg.container}`}
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" />
      <div className="flex-1 space-y-1">
        <p className="leading-relaxed">{message}</p>
        {action}
      </div>
    </div>
  );
}
