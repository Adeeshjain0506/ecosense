import { AlertCircle, Loader2 } from 'lucide-react';

export function KpiCard({ title, value, subtitle, icon: Icon, accent = 'emerald' }) {
  const accents = {
    emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    amber: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    rose: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    teal: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
    slate: 'text-slate-300 bg-slate-500/10 border-slate-500/20',
  };
  return (
    <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-sm p-4 hover:border-slate-700/80 transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{title}</p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-100 font-mono">
            {value}
          </p>
          {subtitle && <p className="mt-1 text-xs text-slate-400">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`p-2.5 rounded-lg border ${accents[accent] || accents.emerald}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
    </div>
  );
}

export function SectionCard({ title, subtitle, action, children, className = '' }) {
  return (
    <div className={`rounded-xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-sm p-5 ${className}`}>
      {(title || action) && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            {title && <h3 className="text-base font-semibold text-slate-100">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-400 mt-0.5">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    Active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    Sleeping: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    Dead: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    Delivered: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    Failed: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    High: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    Warning: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
        styles[status] || 'bg-slate-500/15 text-slate-300 border-slate-500/30'
      }`}
    >
      {status}
    </span>
  );
}

export function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
      <div className="flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
        <span>{message}</span>
      </div>
      {onDismiss && (
        <button onClick={onDismiss} className="text-xs text-rose-300 hover:text-white">
          Dismiss
        </button>
      )}
    </div>
  );
}

export function LoadingState({ label = 'Running simulation...' }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-12 text-slate-400 text-sm">
      <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 border border-dashed border-slate-800 rounded-xl bg-slate-950/30">
      <p className="text-sm font-medium text-slate-200">{title}</p>
      {description && <p className="mt-1 text-xs text-slate-400 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
