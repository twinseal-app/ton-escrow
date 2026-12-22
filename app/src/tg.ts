// Telegram Mini App helpers. Every call is optional: outside Telegram (a normal
// browser) they do nothing, and the app's own buttons still work.
import { useEffect } from 'react';

const tg = () => (window as any).Telegram?.WebApp;

export function haptic(kind: 'success' | 'error' | 'warning' | 'light') {
    try {
        const h = tg()?.HapticFeedback;
        if (!h) return;
        if (kind === 'light') h.impactOccurred('light'); else h.notificationOccurred(kind);
    } catch { /* not in Telegram */ }
}

/** Show Telegram's own Back button while `onBack` is set. */
export function useTgBack(onBack: (() => void) | null) {
    useEffect(() => {
        const b = tg()?.BackButton;
        if (!b || !onBack) return;
        b.onClick(onBack); b.show();
        return () => { try { b.offClick(onBack); b.hide(); } catch { /* ignore */ } };
    }, [onBack]);
}

/** Opens a t.me link inside Telegram, or in a new tab outside it. */
export function openTelegram(url: string) {
    try { const w = tg(); if (w?.openTelegramLink && w.initData) { w.openTelegramLink(url); return; } } catch { /* not in Telegram */ }
    window.open(url, '_blank', 'noopener');
}

export const inTelegram = () => !!tg()?.initData;
