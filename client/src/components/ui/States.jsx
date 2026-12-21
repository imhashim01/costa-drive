import { AlertTriangle, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function Spinner({ label = 'Cargando…', className = '' }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 py-10 text-muted ${className}`}>
      <Loader2 className="size-5 animate-spin" aria-hidden="true" />
      <span className="text-[15px]">{label}</span>
    </div>
  );
}

export function ErrorState({ message, onRetry, retryLabel = 'Reintentar', className = '' }) {
  return (
    <div role="alert" className={`flex flex-col items-center gap-3 rounded-2xl bg-red-50 px-6 py-8 text-center ${className}`}>
      <AlertTriangle className="size-6 text-red-600" aria-hidden="true" />
      <p className="text-[15px] font-semibold text-navy">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-navy ring-1 ring-line hover:ring-navy">
          <RefreshCw className="size-4" aria-hidden="true" /> {retryLabel}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ message, children, className = '' }) {
  return (
    <div className={`flex flex-col items-center gap-3 rounded-2xl border border-dashed border-line px-6 py-10 text-center ${className}`}>
      <Inbox className="size-6 text-muted" aria-hidden="true" />
      <p className="text-[15px] text-muted">{message}</p>
      {children}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-2xl bg-line/60 ${className}`} aria-hidden="true" />;
}
