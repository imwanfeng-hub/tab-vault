import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  text: string;
  type?: 'success' | 'error' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const styles =
    toast.type === 'error'
      ? 'border-rose-500/40 bg-rose-950/90 text-rose-100'
      : toast.type === 'info'
        ? 'border-cyan-500/40 bg-zinc-900/95 text-cyan-100'
        : 'border-emerald-500/40 bg-zinc-900/95 text-emerald-100';

  const Icon =
    toast.type === 'error'
      ? AlertCircle
      : toast.type === 'info'
        ? Info
        : CheckCircle2;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm animate-in fade-in slide-in-from-bottom-2">
      <div
        className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-2xl backdrop-blur-md ${styles}`}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="leading-snug">{toast.text}</span>
        <button
          onClick={onDismiss}
          className="ml-1 rounded p-0.5 opacity-70 transition hover:opacity-100"
          aria-label="Dismiss"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
