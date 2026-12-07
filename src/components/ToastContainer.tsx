


// import React, { useEffect, useRef, useState } from 'react';
// import {
//   Bell,
//   Check,
//   Info,
//   Radio,
//   TriangleAlert,
//   X,
// } from 'lucide-react';
// import { ToastMessage } from '../types';

// interface ToastContainerProps {
//   toasts: ToastMessage[];
//   onDismiss: (id: string) => void;
// }

// const EXIT_MS = 180;

// const FOCUS =
//   'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#23262C]';

// const TONE = {
//   live: {
//     icon: 'text-[#86D4AC]',
//     iconBackground: 'bg-[#7FC8A0]/10',
//     line: 'bg-[#7FC8A0]',
//   },
//   success: {
//     icon: 'text-[#86D4AC]',
//     iconBackground: 'bg-[#7FC8A0]/10',
//     line: 'bg-[#7FC8A0]',
//   },
//   warning: {
//     icon: 'text-[#E6B77A]',
//     iconBackground: 'bg-[#E6B77A]/10',
//     line: 'bg-[#E6B77A]',
//   },
//   info: {
//     icon: 'text-white/65',
//     iconBackground: 'bg-white/[0.06]',
//     line: 'bg-white/40',
//   },
// } as const;

// type ToneName = keyof typeof TONE;

// const ToneIcon: React.FC<{ tone: ToneName }> = ({ tone }) => {
//   const className = 'h-[18px] w-[18px]';

//   switch (tone) {
//     case 'live':
//       return <Radio className={className} />;
//     case 'success':
//       return <Check className={className} strokeWidth={2.5} />;
//     case 'warning':
//       return <TriangleAlert className={className} />;
//     default:
//       return <Info className={className} />;
//   }
// };

// const ToastCard: React.FC<{
//   toast: ToastMessage;
//   onDismiss: (id: string) => void;
// }> = ({ toast, onDismiss }) => {
//   const [entered, setEntered] = useState(false);
//   const closingRef = useRef(false);
//   const closeTimerRef = useRef<number | null>(null);

//   const tone: ToneName =
//     toast.tone === 'live' ||
//       toast.tone === 'success' ||
//       toast.tone === 'warning'
//       ? toast.tone
//       : 'info';

//   const style = TONE[tone];

//   useEffect(() => {
//     const frame = requestAnimationFrame(() => setEntered(true));

//     return () => {
//       cancelAnimationFrame(frame);

//       if (closeTimerRef.current !== null) {
//         window.clearTimeout(closeTimerRef.current);
//       }
//     };
//   }, []);

//   const handleClose = () => {
//     if (closingRef.current) return;

//     closingRef.current = true;
//     setEntered(false);

//     closeTimerRef.current = window.setTimeout(() => {
//       onDismiss(toast.id);
//     }, EXIT_MS);
//   };

//   const handleAction = () => {
//     toast.onAction?.();
//     handleClose();
//   };

//   const urgent = tone === 'warning';

//   return (
//     <div
//       role={urgent ? 'alert' : 'status'}
//       aria-live={urgent ? 'assertive' : 'polite'}
//       aria-atomic="true"
//       className={`pointer-events-auto relative overflow-hidden rounded-xl border border-white/[0.10] bg-[#23262C] shadow-[0_16px_42px_-18px_rgba(0,0,0,0.78)] transition-[opacity,transform] duration-200 ease-out ${entered
//           ? 'translate-y-0 opacity-100'
//           : 'translate-y-2 opacity-0'
//         }`}
//     >
//       {/* Tone indicator */}
//       <span
//         aria-hidden="true"
//         className={`absolute inset-y-0 left-0 w-[3px] ${style.line}`}
//       />

//       <div className="flex items-start gap-3 py-3 pl-4 pr-2.5 sm:py-3.5">
//         {/* Status icon */}
//         <span
//           aria-hidden="true"
//           className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${style.iconBackground} ${style.icon}`}
//         >
//           <ToneIcon tone={tone} />
//         </span>

//         {/* Message */}
//         <div className="min-w-0 flex-1 py-0.5">
//           <p className="text-[14.5px] font-semibold leading-snug tracking-[-0.01em] text-white sm:text-[15px]">
//             {toast.title}
//           </p>

//           {toast.subtitle && (
//             <p className="mt-1 text-[13px] leading-[1.45] text-white/55">
//               {toast.subtitle}
//             </p>
//           )}

//           {toast.actionLabel && toast.onAction && (
//             <button
//               type="button"
//               onClick={handleAction}
//               className={`mt-3 inline-flex min-h-9 items-center justify-center rounded-lg bg-white px-3.5 text-[13px] font-semibold text-[#202329] transition-colors duration-150 hover:bg-white/90 active:bg-white/80 ${FOCUS}`}
//             >
//               {toast.actionLabel}
//             </button>
//           )}
//         </div>

//         {/* Dismiss */}
//         <button
//           type="button"
//           onClick={handleClose}
//           aria-label={`Dismiss ${toast.title}`}
//           title="Dismiss"
//           className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/45 transition-colors duration-150 hover:bg-white/[0.07] hover:text-white active:bg-white/[0.11] ${FOCUS}`}
//         >
//           <X className="h-[17px] w-[17px]" />
//         </button>
//       </div>
//     </div>
//   );
// };

// export const ToastContainer: React.FC<ToastContainerProps> = ({
//   toasts,
//   onDismiss,
// }) => {
//   if (toasts.length === 0) return null;

//   return (
//     <div
//       aria-label="Notifications"
//       className="pointer-events-none fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-3 right-3 z-[60] flex flex-col gap-2 sm:bottom-5 sm:left-auto sm:right-5 sm:w-[380px] lg:right-7 lg:w-[400px]"
//     >
//       {toasts.map((toast) => (
//         <ToastCard
//           key={toast.id}
//           toast={toast}
//           onDismiss={onDismiss}
//         />
//       ))}
//     </div>
//   );
// };
import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Check,
  Info,
  Radio,
  TriangleAlert,
  X,
} from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const EXIT_MS = 180;

const FOCUS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#1D2025]';

const TONE = {
  live: {
    icon: 'text-[#86D4AC]',
    iconBg: 'bg-[#7FC8A0]/[0.12]',
    line: 'bg-[#7FC8A0]',
    label: 'Live',
  },
  success: {
    icon: 'text-[#86D4AC]',
    iconBg: 'bg-[#7FC8A0]/[0.12]',
    line: 'bg-[#7FC8A0]',
    label: 'Done',
  },
  warning: {
    icon: 'text-[#E6B77A]',
    iconBg: 'bg-[#E6B77A]/[0.12]',
    line: 'bg-[#E6B77A]',
    label: 'Notice',
  },
  info: {
    icon: 'text-white/70',
    iconBg: 'bg-white/[0.07]',
    line: 'bg-white/45',
    label: 'Info',
  },
} as const;

type ToneName = keyof typeof TONE;

const ToastStyles: React.FC = () => (
  <style>{`
@keyframes snvToastIn {
  from { opacity: 0; transform: translateY(10px) scale(.985); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.snv-toast {
  background: rgba(29, 32, 37, 0.97);
}

@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .snv-toast {
    background: rgba(29, 32, 37, 0.84);
    backdrop-filter: blur(20px) saturate(118%);
    -webkit-backdrop-filter: blur(20px) saturate(118%);
  }
}

.snv-toast-enter {
  animation: snvToastIn .18s ease-out both;
}

@media (prefers-reduced-motion: reduce) {
  .snv-toast-enter {
    animation: none !important;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .snv-toast {
    background: rgba(29, 32, 37, 0.98) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
}
`}</style>
);

const ToneIcon: React.FC<{ tone: ToneName }> = ({ tone }) => {
  const className = 'h-[18px] w-[18px]';

  switch (tone) {
    case 'live':
      return <Radio className={className} />;
    case 'success':
      return <Check className={className} strokeWidth={2.6} />;
    case 'warning':
      return <TriangleAlert className={className} />;
    default:
      return <Info className={className} />;
  }
};

const ToastCard: React.FC<{
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}> = ({ toast, onDismiss }) => {
  const [entered, setEntered] = useState(false);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);

  const tone: ToneName =
    toast.tone === 'live' || toast.tone === 'success' || toast.tone === 'warning'
      ? toast.tone
      : 'info';

  const style = TONE[tone];
  const urgent = tone === 'warning';

  useEffect(() => {
    const frame = requestAnimationFrame(() => setEntered(true));

    return () => {
      cancelAnimationFrame(frame);

      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const handleClose = () => {
    if (closingRef.current) return;

    closingRef.current = true;
    setEntered(false);

    closeTimerRef.current = window.setTimeout(() => {
      onDismiss(toast.id);
    }, EXIT_MS);
  };

  const handleAction = () => {
    toast.onAction?.();
    handleClose();
  };

  return (
    <div
      role={urgent ? 'alert' : 'status'}
      aria-live={urgent ? 'assertive' : 'polite'}
      aria-atomic="true"
      className={`snv-toast pointer-events-auto relative overflow-hidden rounded-2xl border border-white/[0.11] shadow-[0_18px_56px_-28px_rgba(0,0,0,0.9)] transition-[opacity,transform] duration-200 ease-out ${entered ? 'snv-toast-enter translate-y-0 opacity-100' : 'translate-y-2 opacity-0'
        }`}
    >
      {/* Tone line */}
      <span
        aria-hidden="true"
        className={`absolute inset-y-3 left-0 w-[3px] rounded-r-full ${style.line}`}
      />

      <div className="flex items-start gap-3 py-3 pl-4 pr-2.5 sm:py-3.5">
        {/* Icon */}
        <span
          aria-hidden="true"
          className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.iconBg} ${style.icon}`}
        >
          <ToneIcon tone={tone} />
        </span>

        {/* Text */}
        <div className="min-w-0 flex-1 py-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <p className="min-w-0 truncate text-[15px] font-semibold leading-snug tracking-[-0.01em] text-white">
              {toast.title}
            </p>

            {tone === 'live' && (
              <span className="hidden shrink-0 rounded-full bg-[#7FC8A0]/[0.12] px-2 py-0.5 text-[11px] font-semibold text-[#86D4AC] sm:inline-flex">
                Live
              </span>
            )}
          </div>

          {toast.subtitle && (
            <p className="mt-1 line-clamp-2 text-[13px] leading-[1.45] text-white/58">
              {toast.subtitle}
            </p>
          )}

          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={handleAction}
              className={`mt-3 inline-flex min-h-9 items-center justify-center rounded-full bg-white px-4 text-[13px] font-semibold text-[#1D2025] transition-opacity duration-150 hover:opacity-90 active:opacity-80 ${FOCUS}`}
            >
              {toast.actionLabel}
            </button>
          )}
        </div>

        {/* Close */}
        <button
          type="button"
          onClick={handleClose}
          aria-label={`Dismiss ${toast.title}`}
          title="Dismiss"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white/48 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white active:bg-white/[0.12] ${FOCUS}`}
        >
          <X className="h-[17px] w-[17px]" />
        </button>
      </div>
    </div>
  );
};

export const ToastContainer: React.FC<ToastContainerProps> = ({
  toasts,
  onDismiss,
}) => {
  if (toasts.length === 0) return null;

  return (
    <>
      <ToastStyles />

      <div
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] left-3 right-3 z-[60] flex flex-col gap-2 sm:bottom-5 sm:left-auto sm:right-5 sm:w-[390px] lg:right-7 lg:w-[410px]"
      >
        {toasts.map((toast) => (
          <ToastCard
            key={toast.id}
            toast={toast}
            onDismiss={onDismiss}
          />
        ))}
      </div>
    </>
  );
};