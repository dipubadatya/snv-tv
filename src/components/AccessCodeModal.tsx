import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, Eye, EyeOff, Lock, X } from "lucide-react";

interface AccessCodeModalProps {
  open: boolean;
  onClose: () => void;
  onSubmitCode: (code: string) => Promise<boolean> | boolean;
}

const EXIT_MS = 200;

/** How long the success message stays on screen before it closes itself. */
const CELEBRATE_MS = 2600;

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/80";

const GlassStyles: React.FC = () => (
  <style>{`
@keyframes snvModalIn {
  from { transform: translateY(14px) scale(0.98); opacity: 0; }
  to { transform: translateY(0) scale(1); opacity: 1; }
}

@keyframes snvModalFade {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes snvModalShake {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-5px); }
  40%, 80% { transform: translateX(5px); }
}

@keyframes snvUnlockPop {
  0% { transform: scale(0.72); opacity: 0; }
  65% { transform: scale(1.06); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}

@keyframes snvUnlockRipple {
  0% { transform: scale(0.9); opacity: 0.5; }
  100% { transform: scale(1.8); opacity: 0; }
}

@keyframes snvUnlockRise {
  from { transform: translateY(8px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

@keyframes snvUnlockProgress {
  from { transform: scaleX(1); }
  to { transform: scaleX(0); }
}

.snv-access-panel {
  background: rgba(21, 24, 28, 0.96);
  animation: snvModalIn .2s ease-out both;
}

.snv-access-scrim {
  animation: snvModalFade .18s ease-out both;
}

.snv-rise { animation: snvUnlockRise .32s cubic-bezier(0.22, 1, 0.36, 1) both; }

@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .snv-access-panel {
    background: rgba(21, 24, 28, 0.78);
    backdrop-filter: blur(24px) saturate(120%);
    -webkit-backdrop-filter: blur(24px) saturate(120%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .snv-access-panel,
  .snv-access-scrim,
  .snv-rise {
    animation: none !important;
  }
}

@media (prefers-reduced-transparency: reduce) {
  .snv-access-panel {
    background: rgba(21, 24, 28, 0.98) !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
}
`}</style>
);

export const AccessCodeModal: React.FC<AccessCodeModalProps> = ({
  open,
  onClose,
  onSubmitCode,
}) => {
  const [rendered, setRendered] = useState(open);
  const [entered, setEntered] = useState(false);
  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const doneBtnRef = useRef<HTMLButtonElement>(null);
  const exitTimer = useRef<number | null>(null);
  const celebrateTimer = useRef<number | null>(null);

  const clearCelebrate = useCallback(() => {
    if (celebrateTimer.current !== null) {
      window.clearTimeout(celebrateTimer.current);
      celebrateTimer.current = null;
    }
  }, []);

  const dismiss = useCallback(() => {
    clearCelebrate();
    onClose();
  }, [clearCelebrate, onClose]);

  useEffect(() => {
    if (open) {
      if (exitTimer.current !== null) {
        window.clearTimeout(exitTimer.current);
        exitTimer.current = null;
      }
      setRendered(true);
      return undefined;
    }

    if (!rendered) return undefined;

    setEntered(false);
    exitTimer.current = window.setTimeout(() => {
      setRendered(false);
      exitTimer.current = null;
      setCode("");
      setShowCode(false);
      setError(false);
      setShake(false);
      setSubmitting(false);
      setUnlocked(false);
    }, EXIT_MS);

    return () => {
      if (exitTimer.current !== null) {
        window.clearTimeout(exitTimer.current);
        exitTimer.current = null;
      }
    };
  }, [open, rendered]);

  useEffect(() => {
    if (!rendered || !open || entered) return undefined;

    const el = panelRef.current;
    if (el) void el.offsetWidth;

    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [rendered, open, entered]);

  useEffect(() => {
    if (!rendered) return undefined;

    const previous = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const t = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 55);

    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.({ preventScroll: true });
    };
  }, [rendered]);

  /* Move focus to the Start Watching button so OK on a remote works right away */
  useEffect(() => {
    if (!unlocked) return undefined;
    const t = window.setTimeout(() => {
      doneBtnRef.current?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(t);
  }, [unlocked]);

  useEffect(() => {
    if (!open) return undefined;

    const onBack = (e: Event) => {
      e.preventDefault();
      dismiss();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === "Escape") {
        e.preventDefault();
        dismiss();
      }
    };

    window.addEventListener("snv-tv-back", onBack);
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("snv-tv-back", onBack);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, dismiss]);

  useEffect(() => () => clearCelebrate(), [clearCelebrate]);

  if (!rendered) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (unlocked || submitting || !code.trim()) return;

    setSubmitting(true);
    let ok = false;
    try {
      ok = await onSubmitCode(code);
    } finally {
      setSubmitting(false);
    }

    if (ok) {
      setError(false);
      setUnlocked(true);
      clearCelebrate();
      celebrateTimer.current = window.setTimeout(() => {
        celebrateTimer.current = null;
        onClose();
      }, CELEBRATE_MS);
    } else {
      setError(true);
      setShake(true);
      window.setTimeout(() => setShake(false), 360);
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
      <GlassStyles />

      {/* Scrim matching CategorySidebar */}
      <div
        aria-hidden="true"
        onClick={dismiss}
        className={`snv-access-scrim absolute inset-0 bg-black/52 backdrop-blur-[1.5px] transition-opacity duration-200 ${
          entered ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Glass Panel matching CategorySidebar */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="unlock-premium-title"
        data-nav-trap="true"
        tabIndex={-1}
        style={
          shake ? { animation: "snvModalShake 0.34s ease-in-out" } : undefined
        }
        className={`snv-access-panel relative w-full max-w-[380px] overflow-hidden rounded-3xl border border-white/[0.12] shadow-[0_28px_70px_-24px_rgba(0,0,0,0.92)] outline-none transition-opacity duration-200 ${
          entered ? "opacity-100" : "opacity-0"
        }`}
      >
        {/* Crisp top hairline */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/20"
        />

        {unlocked ? (
          /* Success view */
          <div
            role="status"
            aria-live="polite"
            className="relative flex flex-col items-center px-6 pb-6 pt-9 text-center"
          >
            {/* Soft glow behind the tick */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-40"
              style={{
                background:
                  "radial-gradient(60% 70% at 50% 18%, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0) 70%)",
              }}
            />

            <div className="relative mb-4 flex items-center justify-center">
              <span
                aria-hidden="true"
                style={{
                  animation:
                    "snvUnlockRipple 1.1s cubic-bezier(0.16, 1, 0.3, 1) forwards",
                }}
                className="absolute h-16 w-16 rounded-full border border-white/50"
              />
              <span
                aria-hidden="true"
                style={{
                  animation:
                    "snvUnlockRipple 1.1s cubic-bezier(0.16, 1, 0.3, 1) 0.2s forwards",
                }}
                className="absolute h-16 w-16 rounded-full border border-white/25"
              />
              <div
                style={{
                  animation:
                    "snvUnlockPop 0.44s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
                }}
                className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#1D2025] shadow-[0_14px_36px_-10px_rgba(255,255,255,0.7)]"
              >
                <Check className="h-8 w-8 stroke-[2.5]" />
              </div>
            </div>

            <span
              className="snv-rise rounded-full border border-white/[0.12] bg-white/[0.07] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/80"
              style={{ animationDelay: "120ms" }}
            >
              Access Active
            </span>

            <h2
              id="unlock-premium-title"
              className="snv-rise mt-3 text-[21px] font-semibold tracking-[-0.02em] text-white"
              style={{ animationDelay: "180ms" }}
            >
              Premium Unlocked
            </h2>

            <p
              className="snv-rise mt-1.5 max-w-[270px] text-[13.5px] leading-relaxed text-white/58"
              style={{ animationDelay: "240ms" }}
            >
              All premium channels are now open on this device. Enjoy watching.
            </p>

            <button
              ref={doneBtnRef}
              type="button"
              onClick={dismiss}
              className={`snv-rise mt-6 flex h-11 w-full items-center justify-center rounded-2xl border border-white bg-white text-[15px] font-semibold tracking-[-0.01em] text-[#1D2025] transition-opacity duration-150 hover:opacity-90 active:opacity-85 ${FOCUS}`}
              style={{ animationDelay: "300ms" }}
            >
              Start Watching
            </button>

            {/* Thin line that drains, so the auto-close never feels sudden */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] overflow-hidden"
            >
              <span
                className="block h-full origin-left bg-white/45"
                style={{
                  animation: `snvUnlockProgress ${CELEBRATE_MS}ms linear forwards`,
                }}
              />
            </span>
          </div>
        ) : (
          /* Entry view */
          <>
            <div className="flex items-start justify-between gap-3 px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
              <div className="flex min-w-0 items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/[0.10] bg-white/[0.06] text-white/80 shadow-inner">
                  <Lock className="h-[18px] w-[18px]" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="unlock-premium-title"
                    className="text-[18px] font-semibold tracking-[-0.02em] text-white sm:text-[19px]"
                  >
                    SNV Prime Access
                  </h2>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-white/55 sm:text-[13px]">
                    Enter access code to unlock SNV Prime
                    servers
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={dismiss}
                aria-label="Close"
                className={`flex h-10 w-10 shrink-0 touch-manipulation items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.07] text-white/70 transition-colors duration-150 hover:bg-white/[0.14] hover:text-white active:scale-95 ${FOCUS}`}
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-3.5 px-4 pb-4 pt-2 sm:px-5 sm:pb-5"
            >
              <div>
                <div className="relative">
                  <input
                    ref={inputRef}
                    type={showCode ? "text" : "password"}
                    value={code}
                    onChange={(e) => {
                      setCode(e.target.value);
                      if (error) setError(false);
                    }}
                    placeholder="Enter access code"
                    inputMode="text"
                    enterKeyHint="go"
                    autoComplete="off"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label="Enter access code"
                    aria-invalid={error}
                    className={`h-12 w-full rounded-2xl border bg-white/[0.04] pl-4 pr-11 text-[16px] text-white outline-none placeholder:text-white/38 transition-all duration-150 sm:text-[15px] ${
                      error
                        ? "border-[#E08A6B]/80 focus:border-[#E08A6B]"
                        : "border-white/[0.12] focus:border-white/55 focus:bg-white/[0.07]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCode((prev) => !prev)}
                    aria-label={
                      showCode ? "Hide access code" : "Show access code"
                    }
                    className={`absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 touch-manipulation items-center justify-center rounded-full text-white/45 transition-colors hover:bg-white/[0.08] hover:text-white active:scale-95 ${FOCUS}`}
                  >
                    {showCode ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="mt-2 px-1 text-[12.5px] font-medium text-[#E08A6B]"
                  >
                    Incorrect access code. Please try again.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={!code.trim() || submitting}
                className={`flex h-12 w-full touch-manipulation items-center justify-center rounded-2xl border border-white bg-white text-[15px] font-semibold tracking-[-0.01em] text-[#1D2025] shadow-[0_10px_30px_-18px_rgba(255,255,255,0.65)] transition-all duration-150 hover:opacity-92 active:scale-[0.99] active:opacity-85 disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
              >
                {submitting ? "Verifying…" : "Unlock Access"}
              </button>
            </form>

            {/* Keycap footer matching CategorySidebar */}
            <div className="hidden items-center justify-between gap-2 border-t border-white/[0.08] bg-black/[0.10] px-5 py-3 text-[12px] text-white/55 sm:flex">
              <span className="flex items-center gap-1.5">
                <kbd className="rounded-md bg-white/[0.10] px-1.5 py-0.5 font-sans text-[11px] font-medium text-white/85">
                  OK
                </kbd>
                Unlock
              </span>

              <span className="flex items-center gap-1.5">
                <kbd className="rounded-md bg-white/[0.10] px-1.5 py-0.5 font-sans text-[11px] font-medium text-white/85">
                  Back
                </kbd>
                Close
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
