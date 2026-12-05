"use client";

import { useEffect, useRef } from "react";

/** How long after the last wheel event the pull counts as released, in ms. */
const RELEASE_DELAY = 160;

/**
 * The oversized "skilldeck" wordmark under the footer. It stays hidden (0 height) and is revealed
 * only by over-scrolling: keep scrolling (wheel / trackpad) or pull up (touch) once the page is at
 * its bottom, and the wordmark stretches into view with rubber-band resistance, then springs back
 * on release. Decorative only, so it is hidden from assistive tech.
 */
export default function FooterStretchMark() {
    const wrapRef = useRef<HTMLDivElement>(null);
    const textRef = useRef<HTMLParagraphElement>(null);

    useEffect(() => {
        const wrap = wrapRef.current;
        const text = textRef.current;
        if (!wrap || !text) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        let raw = 0; // accumulated over-scroll distance, in px
        let releaseTimer: ReturnType<typeof setTimeout> | undefined;
        let touchStartY: number | null = null;
        let frame = 0;

        const maxHeight = () => window.innerWidth * 0.17 + 24;
        const atBottom = () =>
            window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;

        // Rubber-band curve: moves freely at first, then resists towards the max
        const eased = (distance: number) => {
            const max = maxHeight();
            return max * (1 - 1 / (distance / (max * 1.6) + 1));
        };

        const render = (animate: boolean) => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const max = maxHeight();
                const height = eased(raw);
                const progress = Math.min(height / max, 1);
                const transition = animate
                    ? "height 600ms cubic-bezier(0.22, 1.4, 0.36, 1), transform 600ms cubic-bezier(0.22, 1.4, 0.36, 1), opacity 400ms ease-out"
                    : "none";
                wrap.style.transition = transition;
                text.style.transition = transition;
                wrap.style.height = `${height}px`;
                // Stretch vertically while pulling, settle to 1 at full reveal
                text.style.transform = `scaleY(${1 + (1 - progress) * 0.6 * Math.min(progress * 4, 1)})`;
                text.style.opacity = String(progress);
                // Keep the bottom of the page pinned while the footer grows
                if (!animate) window.scrollTo(0, document.documentElement.scrollHeight);
            });
        };

        const release = () => {
            raw = 0;
            render(true);
        };

        const scheduleRelease = () => {
            clearTimeout(releaseTimer);
            releaseTimer = setTimeout(release, RELEASE_DELAY);
        };

        const onWheel = (event: WheelEvent) => {
            if (raw === 0 && (event.deltaY <= 0 || !atBottom())) return;
            raw = Math.max(0, raw + event.deltaY);
            render(false);
            scheduleRelease();
        };

        const onTouchStart = (event: TouchEvent) => {
            touchStartY = atBottom() ? event.touches[0].clientY : null;
        };

        const onTouchMove = (event: TouchEvent) => {
            if (touchStartY === null) return;
            raw = Math.max(0, touchStartY - event.touches[0].clientY);
            render(false);
        };

        const onTouchEnd = () => {
            if (touchStartY === null) return;
            touchStartY = null;
            release();
        };

        window.addEventListener("wheel", onWheel, { passive: true });
        window.addEventListener("touchstart", onTouchStart, { passive: true });
        window.addEventListener("touchmove", onTouchMove, { passive: true });
        window.addEventListener("touchend", onTouchEnd);
        window.addEventListener("touchcancel", onTouchEnd);

        return () => {
            clearTimeout(releaseTimer);
            cancelAnimationFrame(frame);
            window.removeEventListener("wheel", onWheel);
            window.removeEventListener("touchstart", onTouchStart);
            window.removeEventListener("touchmove", onTouchMove);
            window.removeEventListener("touchend", onTouchEnd);
            window.removeEventListener("touchcancel", onTouchEnd);
        };
    }, []);

    return (
        <div ref={wrapRef} aria-hidden="true" className="pointer-events-none h-0 select-none overflow-hidden">
            <p
                ref={textRef}
                className="origin-top text-center text-[19vw] font-black leading-[0.8] tracking-tighter text-transparent opacity-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.12),rgba(255,255,255,0)_85%)] bg-clip-text"
            >
                skilldeck
            </p>
        </div>
    );
}
