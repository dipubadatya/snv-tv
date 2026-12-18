import { useEffect, useRef } from 'react';

export type NavDirection = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type NormalizedRemoteAction =
  | { type: 'DIR'; dir: NavDirection }
  | { type: 'OK' }
  | { type: 'BACK' }
  | { type: 'BACKSPACE' }
  | { type: 'DIGIT'; digit: string }
  | { type: 'CH_UP' }
  | { type: 'CH_DOWN' }
  | { type: 'MEDIA_PLAY_PAUSE' }
  | { type: 'HOTKEY_FULLSCREEN' }
  | { type: 'HOTKEY_MUTE' }
  | { type: 'HOTKEY_PLAY_SPACE' }
  | { type: 'HOTKEY_GUIDE' };

const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[role="button"]:not([aria-disabled="true"])',
  '[role="tab"]:not([aria-disabled="true"])',
  '[data-nav-focusable="true"]',
].join(', ');

export function isTextInputElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea' || tag === 'select') return true;
  if (tag === 'input') {
    const type = ((el as HTMLInputElement).type || 'text').toLowerCase();
    return !['range', 'checkbox', 'radio', 'button', 'submit', 'reset'].includes(type);
  }
  return (el as HTMLElement).isContentEditable === true;
}

export function isRangeInputElement(el: Element | null): boolean {
  return (
    Boolean(el) &&
    el!.tagName.toLowerCase() === 'input' &&
    ((el as HTMLInputElement).type || '').toLowerCase() === 'range'
  );
}

export function isBackRemoteKey(e: KeyboardEvent): boolean {
  const code = e.keyCode || e.which;
  const key = e.key;
  if (key === 'Escape' || code === 27) return true;
  if (key === 'XF86Back' || key === 'GoBack' || key === 'BrowserBack') return true;
  // Samsung Tizen (10009), LG webOS (461), Android / Fire TV (4)
  if (code === 10009 || code === 461 || code === 4) return true;
  // Backspace acts as Back only when not typing in an input
  if ((key === 'Backspace' || code === 8) && !isTextInputElement(document.activeElement)) {
    return true;
  }
  return false;
}

export function extractRemoteDigit(e: KeyboardEvent): string | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  const code = e.keyCode || e.which;
  const codeStr = e.code || '';

  // Top number row (Digit0-Digit9 / 48-57)
  if (/^Digit([0-9])$/.test(codeStr) && !e.shiftKey) {
    return codeStr.slice(5);
  }
  // Numpad (Numpad0-Numpad9 / 96-105)
  if (/^Numpad([0-9])$/.test(codeStr)) {
    return codeStr.slice(6);
  }
  if (/^[0-9]$/.test(e.key)) {
    return e.key;
  }
  if (code >= 48 && code <= 57 && !e.shiftKey) {
    return String(code - 48);
  }
  if (code >= 96 && code <= 105) {
    return String(code - 96);
  }
  return null;
}

export function normalizeRemoteKey(e: KeyboardEvent): NormalizedRemoteAction | null {
  const code = e.keyCode || e.which;
  const key = e.key;
  const typing = isTextInputElement(document.activeElement);

  if (key === 'ArrowUp' || code === 38) return { type: 'DIR', dir: 'UP' };
  if (key === 'ArrowDown' || code === 40) return { type: 'DIR', dir: 'DOWN' };
  if (key === 'ArrowLeft' || code === 37) return { type: 'DIR', dir: 'LEFT' };
  if (key === 'ArrowRight' || code === 39) return { type: 'DIR', dir: 'RIGHT' };

  if (key === 'Enter' || code === 13) return { type: 'OK' };

  if (!typing && (key === 'Backspace' || code === 8)) {
    return { type: 'BACKSPACE' };
  }

  if (isBackRemoteKey(e)) return { type: 'BACK' };

  // Never intercept typing / hotkeys inside text inputs
  if (typing) return null;

  const digit = extractRemoteDigit(e);
  if (digit !== null) return { type: 'DIGIT', digit };

  if (key === 'PageUp' || key === 'ChannelUp' || code === 33 || code === 427) {
    return { type: 'CH_UP' };
  }
  if (key === 'PageDown' || key === 'ChannelDown' || code === 34 || code === 428) {
    return { type: 'CH_DOWN' };
  }

  if (
    key === 'MediaPlayPause' ||
    key === 'MediaPlay' ||
    key === 'MediaPause' ||
    code === 179 ||
    code === 415 ||
    code === 19 ||
    code === 10252
  ) {
    return { type: 'MEDIA_PLAY_PAUSE' };
  }

  if (e.ctrlKey || e.metaKey || e.altKey) return null;

  if (e.code === 'KeyF' || key === 'f' || key === 'F') return { type: 'HOTKEY_FULLSCREEN' };
  if (e.code === 'KeyM' || key === 'm' || key === 'M') return { type: 'HOTKEY_MUTE' };
  if (e.code === 'KeyG' || key === 'g' || key === 'G') return { type: 'HOTKEY_GUIDE' };
  if (e.code === 'Space' || key === ' ') return { type: 'HOTKEY_PLAY_SPACE' };

  return null;
}

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.closest('[aria-hidden="true"]')) return false;
  if (el.tabIndex < 0 && !el.hasAttribute('data-nav-focusable')) return false;

  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden') return false;
  if (parseFloat(style.opacity || '1') === 0) return false;

  // Skip controls hidden behind closed HUD containers
  const pointerBlockedAncestor = el.closest('[data-nav-hidden="true"]');
  if (pointerBlockedAncestor) return false;

  const rect = el.getBoundingClientRect();
  return rect.width > 1 && rect.height > 1;
}

function getActiveTrapRoot(): HTMLElement | null {
  const traps = Array.from(document.querySelectorAll<HTMLElement>('[data-nav-trap="true"]'));
  for (let i = traps.length - 1; i >= 0; i--) {
    const trap = traps[i];
    const rect = trap.getBoundingClientRect();
    const style = window.getComputedStyle(trap);
    if (style.display !== 'none' && style.visibility !== 'hidden' && rect.width > 0 && rect.height > 0) {
      return trap;
    }
  }
  return null;
}

function getFocusableCandidates(root: ParentNode): HTMLElement[] {
  const all = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  return all.filter(isElementVisible);
}

function getZone(el: HTMLElement | null): string {
  return el?.closest<HTMLElement>('[data-nav-zone]')?.dataset.navZone || '';
}

function findNextSpatialTarget(
  current: HTMLElement | null,
  dir: NavDirection,
  trapRoot: HTMLElement | null
): HTMLElement | null {
  const scope: ParentNode = trapRoot || document.body;
  const candidates = getFocusableCandidates(scope);
  if (candidates.length === 0) return null;

  if (!current || !current.isConnected || (trapRoot && !trapRoot.contains(current))) {
    const activeInScope =
      candidates.find((c) => c.classList.contains('currently-playing')) ||
      candidates.find((c) => c.getAttribute('aria-current') === 'true') ||
      candidates.find((c) => c.hasAttribute('data-row')) ||
      candidates[0];
    return activeInScope || null;
  }

  // Fast deterministic row-item transitions inside Channel List (row <-> star)
  if (current.hasAttribute('data-row') && dir === 'RIGHT') {
    const fav = current.closest('[data-item]')?.querySelector<HTMLElement>('[data-fav]');
    if (fav && isElementVisible(fav)) return fav;
  }
  if (current.hasAttribute('data-fav') && dir === 'LEFT') {
    const row = current.closest('[data-item]')?.querySelector<HTMLElement>('[data-row]');
    if (row && isElementVisible(row)) return row;
  }

  const curRect = current.getBoundingClientRect();
  const curCx = curRect.left + curRect.width / 2;
  const curCy = curRect.top + curRect.height / 2;
  const curZone = getZone(current);

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const cand of candidates) {
    if (cand === current) continue;
    const r = cand.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dx = cx - curCx;
    const dy = cy - curCy;

    let primary = 0;
    let secondary = 0;
    let overlapsCross = false;

    if (dir === 'DOWN') {
      if (dy <= 4 && r.top <= curRect.top + 4) continue;
      primary = Math.max(1, r.top - curRect.bottom >= -4 ? r.top - curRect.bottom + 8 : dy);
      secondary = Math.abs(dx);
      overlapsCross = r.right > curRect.left && r.left < curRect.right;
    } else if (dir === 'UP') {
      if (dy >= -4 && r.bottom >= curRect.bottom - 4) continue;
      primary = Math.max(1, curRect.top - r.bottom >= -4 ? curRect.top - r.bottom + 8 : -dy);
      secondary = Math.abs(dx);
      overlapsCross = r.right > curRect.left && r.left < curRect.right;
    } else if (dir === 'RIGHT') {
      if (dx <= 4 && r.left <= curRect.left + 4) continue;
      primary = Math.max(1, r.left - curRect.right >= -4 ? r.left - curRect.right + 8 : dx);
      secondary = Math.abs(dy);
      overlapsCross = r.bottom > curRect.top && r.top < curRect.bottom;
    } else {
      if (dx >= -4 && r.right >= curRect.right - 4) continue;
      primary = Math.max(1, curRect.left - r.right >= -4 ? curRect.left - r.right + 8 : -dx);
      secondary = Math.abs(dy);
      overlapsCross = r.bottom > curRect.top && r.top < curRect.bottom;
    }

    const candZone = getZone(cand);
    const crossPenalty = overlapsCross ? secondary * 0.45 : secondary * 2.4;
    let score = primary + crossPenalty;

    // Slight affinity for staying inside the same zone when navigating cleanly
    if (curZone && candZone === curZone) {
      score *= 0.88;
    }

    // Channel list rows take priority over favorite stars when moving UP/DOWN
    if ((dir === 'UP' || dir === 'DOWN') && curZone === 'channels' && cand.hasAttribute('data-fav')) {
      score += 500;
    }

    if (score < bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return best;
}

export interface TVNavigationOptions {
  enabled?: boolean;
  onBack: () => void;
  onChannelSurf: (delta: number) => void;
  onToggleGuide?: () => void;
  onDigitInput?: (digit: string) => void;
  isNumericDialActive?: () => boolean;
  onConfirmNumericDial?: () => void;
  onCancelNumericDial?: (mode: 'backspace' | 'cancel') => void;
}

export function useTVNavigation({
  enabled = true,
  onBack,
  onChannelSurf,
  onToggleGuide,
  onDigitInput,
  isNumericDialActive,
  onConfirmNumericDial,
  onCancelNumericDial,
}: TVNavigationOptions) {
  const remoteFocusedElRef = useRef<HTMLElement | null>(null);
  const lastCursorElRef = useRef<HTMLElement | null>(null);
  const applyingFocusRef = useRef(false);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const onChannelSurfRef = useRef(onChannelSurf);
  onChannelSurfRef.current = onChannelSurf;
  const onToggleGuideRef = useRef(onToggleGuide);
  onToggleGuideRef.current = onToggleGuide;
  const onDigitInputRef = useRef(onDigitInput);
  onDigitInputRef.current = onDigitInput;
  const isNumericDialActiveRef = useRef(isNumericDialActive);
  isNumericDialActiveRef.current = isNumericDialActive;
  const onConfirmNumericDialRef = useRef(onConfirmNumericDial);
  onConfirmNumericDialRef.current = onConfirmNumericDial;
  const onCancelNumericDialRef = useRef(onCancelNumericDial);
  onCancelNumericDialRef.current = onCancelNumericDial;

  useEffect(() => {
    const clearRemoteHighlight = () => {
      if (remoteFocusedElRef.current) {
        remoteFocusedElRef.current.classList.remove('remote-focused');
        remoteFocusedElRef.current = null;
      }
      document.querySelectorAll('.remote-focused').forEach((el) => {
        el.classList.remove('remote-focused');
      });
    };

    const applyRemoteFocus = (el: HTMLElement, scroll = true) => {
      clearRemoteHighlight();
      el.classList.add('remote-focused');
      remoteFocusedElRef.current = el;
      lastCursorElRef.current = el;
      applyingFocusRef.current = true;
      try {
        el.focus({ preventScroll: true });
      } finally {
        applyingFocusRef.current = false;
      }

      if (scroll) {
        try {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
        } catch {
          el.scrollIntoView();
        }
      }

      if (getZone(el) === 'player') {
        window.dispatchEvent(new CustomEvent('snv-tv-wake-osd'));
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      if (applyingFocusRef.current) return;
      const target = e.target as HTMLElement | null;
      if (!target || target === document.body || target === document.documentElement) return;
      if (remoteFocusedElRef.current && remoteFocusedElRef.current !== target) {
        clearRemoteHighlight();
      }
      lastCursorElRef.current = target;
    };

    // Mouse / Touch harmony: clicking updates cursor position without breaking arrow continuity
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest<HTMLElement>(FOCUSABLE_SELECTOR) || null;
      clearRemoteHighlight();
      if (interactive) {
        lastCursorElRef.current = interactive;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      // Allow component-local handlers to explicitly mark handled if needed
      if (e.defaultPrevented) return;

      const activeEl = document.activeElement as HTMLElement | null;
      const typing = isTextInputElement(activeEl);
      const trapRoot = getActiveTrapRoot();
      if (!enabledRef.current && !trapRoot) return;

      // Special input exit rules: ArrowDown or Escape inside Search leaves input cleanly
      if (typing && activeEl) {
        if (e.key === 'ArrowDown' || (e.keyCode || e.which) === 40) {
          e.preventDefault();
          activeEl.blur();
          const next =
            findNextSpatialTarget(activeEl, 'DOWN', trapRoot) ||
            document.querySelector<HTMLElement>('[data-nav-zone="channels"] [data-row]');
          if (next) applyRemoteFocus(next);
          return;
        }
        if (e.key === 'Escape' || (e.keyCode || e.which) === 27) {
          e.preventDefault();
          activeEl.blur();
          clearRemoteHighlight();
          const fallback =
            findNextSpatialTarget(activeEl, 'DOWN', trapRoot) ||
            lastCursorElRef.current ||
            document.querySelector<HTMLElement>('[data-nav-zone="channels"] [data-row]');
          if (fallback && isElementVisible(fallback)) {
            applyRemoteFocus(fallback, false);
          }
          return;
        }
        return;
      }

      const action = normalizeRemoteKey(e);
      if (!action) return;

      if (action.type === 'DIR') {
        // Range sliders (Volume / Sound Boost) keep native Left/Right adjustment
        if (isRangeInputElement(activeEl) && (action.dir === 'LEFT' || action.dir === 'RIGHT')) {
          return;
        }

        // If cursor is on player container or video while OSD is hidden, wake OSD on Arrow keys
        if (!trapRoot && getZone(activeEl) === 'player') {
          window.dispatchEvent(new CustomEvent('snv-tv-wake-osd'));
        }

        e.preventDefault();

        const currentAnchor =
          (activeEl && activeEl !== document.body && activeEl !== document.documentElement
            ? activeEl
            : null) ||
          (remoteFocusedElRef.current?.isConnected ? remoteFocusedElRef.current : null) ||
          (lastCursorElRef.current?.isConnected ? lastCursorElRef.current : null);

        const next = findNextSpatialTarget(currentAnchor, action.dir, trapRoot);
        if (next) {
          applyRemoteFocus(next);
        }
        return;
      }

      if (action.type === 'DIGIT') {
        if (!trapRoot) {
          e.preventDefault();
          onDigitInputRef.current?.(action.digit);
        }
        return;
      }

      if (action.type === 'OK') {
        if (isNumericDialActiveRef.current?.()) {
          e.preventDefault();
          onConfirmNumericDialRef.current?.();
          return;
        }
        const target =
          (remoteFocusedElRef.current?.isConnected ? remoteFocusedElRef.current : null) ||
          (activeEl && activeEl !== document.body && activeEl !== document.documentElement
            ? activeEl
            : null);

        if (target && (!trapRoot || trapRoot.contains(target))) {
          e.preventDefault();
          target.click();
        }
        return;
      }

      if (action.type === 'BACKSPACE') {
        if (isNumericDialActiveRef.current?.()) {
          e.preventDefault();
          onCancelNumericDialRef.current?.('backspace');
          return;
        }
        e.preventDefault();
        clearRemoteHighlight();
        onBackRef.current();
        return;
      }

      if (action.type === 'BACK') {
        if (isNumericDialActiveRef.current?.()) {
          e.preventDefault();
          onCancelNumericDialRef.current?.('cancel');
          return;
        }
        e.preventDefault();
        clearRemoteHighlight();
        onBackRef.current();
        return;
      }

      if (action.type === 'CH_UP') {
        e.preventDefault();
        onChannelSurfRef.current(1);
        return;
      }

      if (action.type === 'CH_DOWN') {
        e.preventDefault();
        onChannelSurfRef.current(-1);
        return;
      }

      if (action.type === 'MEDIA_PLAY_PAUSE') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('snv-tv-playpause'));
        return;
      }

      if (action.type === 'HOTKEY_FULLSCREEN') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('snv-tv-fullscreen'));
        return;
      }

      if (action.type === 'HOTKEY_MUTE') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('snv-tv-mute'));
        return;
      }

      if (action.type === 'HOTKEY_GUIDE') {
        e.preventDefault();
        onToggleGuideRef.current?.();
        return;
      }

      if (action.type === 'HOTKEY_PLAY_SPACE') {
        const focusedInPlayerOrBody =
          !activeEl ||
          activeEl === document.body ||
          activeEl === document.documentElement ||
          activeEl.tagName.toLowerCase() === 'video' ||
          activeEl.hasAttribute('data-player-surface');
        if (focusedInPlayerOrBody) {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('snv-tv-playpause'));
        }
      }
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('focusin', onFocusIn, true);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      clearRemoteHighlight();
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('focusin', onFocusIn, true);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, []);
}

