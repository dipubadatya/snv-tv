
import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Info, Radio, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const ToastCard: React.FC<{
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}> = ({ toast, onDismiss }) => {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const handleClose = () => {
    setEntered(false);
    window.setTimeout(() => onDismiss(toast.id), 220);
  };

  const renderToneBadge = () => {
    switch (toast.tone) {
      case 'live':
        return (
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-400/15 text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            <span
              aria-hidden="true"
              className="absolute inset-0 animate-ping rounded-full bg-emerald-400/20"
            />
            <Radio className="relative h-3.5 w-3.5" />
          </span>
        );
      case 'success':
        return (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-emerald-400/25 bg-emerald-400/15 text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
          </span>
        );
      case 'warning':
        return (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-amber-300/25 bg-amber-400/15 text-amber-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            <BellRing className="h-3.5 w-3.5" />
          </span>
        );
      default:
        return (
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/[0.16] bg-white/[0.09] text-white/85 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
            <Info className="h-3.5 w-3.5" />
          </span>
        );
    }
  };

  const ambientGlow =
    toast.tone === 'live' || toast.tone === 'success'
      ? 'bg-emerald-400/[0.12]'
      : toast.tone === 'warning'
      ? 'bg-amber-300/[0.14]'
      : 'bg-sky-300/[0.1]';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-auto relative overflow-hidden rounded-[22px] border border-white/[0.2] bg-[#1C222D]/78 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_20px_50px_-12px_rgba(0,0,0,0.75)] backdrop-blur-3xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        entered
          ? 'translate-y-0 scale-100 opacity-100'
          : 'translate-y-3 scale-[0.96] opacity-0'
      }`}
    >
      {/* Subtle Tone-Matched Ambient Glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -left-8 -top-8 h-24 w-24 rounded-full blur-2xl ${ambientGlow}`}
      />

      <div className="relative z-10 flex items-start gap-3">
        {renderToneBadge()}

        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[13px] font-semibold tracking-[-0.01em] text-white/95 leading-snug">
            {toast.title}
          </p>
          {toast.subtitle && (
            <p className="mt-0.5 text-[11.5px] text-white/55 leading-relaxed">
              {toast.subtitle}
            </p>
          )}
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                handleClose();
              }}
              className="mt-2.5 inline-flex items-center justify-center rounded-full bg-white px-3.5 py-1 text-[11px] font-semibold tracking-[-0.01em] text-[#0E131B] shadow-[0_4px_14px_rgba(255,255,255,0.22)] transition-all duration-150 hover:bg-white/90 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Dismiss notification"
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-white/[0.06] text-white/55 transition-all duration-150 hover:bg-white/[0.15] hover:text-white active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-3.5 right-3.5 sm:left-auto sm:right-5 z-[60] flex flex-col gap-2.5 sm:w-full sm:max-w-[360px] pointer-events-none">
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
};