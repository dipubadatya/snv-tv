import React from 'react';
import { BellRing, CheckCircle2, Info, Radio, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-3 right-3 sm:left-auto sm:right-4 z-[60] flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto glass-panel rounded-2xl p-3.5 flex items-start gap-3 transition-opacity duration-200"
        >
          <div className="shrink-0 mt-0.5">
            {t.tone === 'live' ? (
              <Radio className="w-4 h-4 text-emerald-400" />
            ) : t.tone === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : t.tone === 'warning' ? (
              <BellRing className="w-4 h-4 text-white/80" />
            ) : (
              <Info className="w-4 h-4 text-white/70" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-white">{t.title}</p>
            {t.subtitle && <p className="text-[11px] text-white/55 mt-0.5">{t.subtitle}</p>}
            {t.actionLabel && t.onAction && (
              <button
                onClick={() => {
                  t.onAction?.();
                  onDismiss(t.id);
                }}
                className="mt-2 px-3 py-1 rounded-full bg-white text-[#080A0F] hover:bg-white/90 text-[11px] font-semibold transition-colors"
              >
                {t.actionLabel}
              </button>
            )}
          </div>
          <button
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss"
            className="p-1 rounded-full text-white/45 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
