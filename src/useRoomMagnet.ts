import { isSectionNavigating } from './SectionNavigator';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

type Mode = 'approaching' | 'aligning' | 'engaged' | 'released';
export function useRoomMagnet(root: RefObject<HTMLElement | null>) {
  const [mode, setMode] = useState<Mode>('approaching');
  const state = useRef<Mode>('approaching');
  const frame = useRef(0);
  const change = useCallback((next: Mode) => { state.current = next; setMode(next); }, []);
  const align = useCallback(() => {
    cancelAnimationFrame(frame.current);
    if (!root.current) return;
    change('aligning');
    const from = scrollY, start = performance.now();
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700;
    const tick = (now: number) => {
      if (!root.current) return;
      const destination = root.current.getBoundingClientRect().top + scrollY;
      const t = duration ? Math.min(1, (now - start) / duration) : 1;
      const ease = t < .5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2;
      window.scrollTo({ top: from + (destination - from) * ease, behavior: 'instant' });
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else change('engaged');
    };
    frame.current = requestAnimationFrame(tick);
  }, [root, change]);
  const release = useCallback((direction?: -1 | 1) => {
    cancelAnimationFrame(frame.current);
    change('released');
    if (direction && root.current) {
      const r = root.current.getBoundingClientRect();
      window.scrollTo({ top: scrollY + r.top + direction * r.height, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }, [root, change]);
  useEffect(() => {
    let measuredWidth = innerWidth, measuredHeight = window.visualViewport?.height ?? innerHeight;
    let resizingUntil = 0, resizeFrame = 0, captureTimer = 0;
    let navigationUntil = 0;
    const measure = () => {
      if (!root.current) return;
      const height = window.visualViewport?.height ?? innerHeight;
      // Browser pinch zoom is left to the browser.
      if (window.visualViewport && window.visualViewport.scale !== 1) return;
      measuredWidth = innerWidth; measuredHeight = height;
      resizingUntil = performance.now() + 250;
      root.current.style.setProperty('--room-height', `${height}px`);
      if (state.current === 'engaged') {
        window.scrollTo({ top: root.current.getBoundingClientRect().top + scrollY, behavior: 'instant' });
        cancelAnimationFrame(resizeFrame);
        const settle = () => {
          if (state.current !== 'engaged' || !root.current) return;
          const top = root.current.getBoundingClientRect().top;
          if (Math.abs(top) > 1) window.scrollTo({ top: top + scrollY, behavior: 'instant' });
          if (performance.now() < resizingUntil) resizeFrame = requestAnimationFrame(settle);
        };
        resizeFrame = requestAnimationFrame(settle);
      }
    };
    const scroll = () => {
      window.clearTimeout(captureTimer);
      if (isSectionNavigating() || !root.current || state.current === 'aligning' || performance.now() < navigationUntil) return;
      const r = root.current.getBoundingClientRect();
      const height = window.visualViewport?.height ?? innerHeight;
      if (measuredWidth !== innerWidth || measuredHeight !== height) { measure(); return; }
      if (state.current === 'engaged' && performance.now() < resizingUntil) {
        if (Math.abs(r.top) > 1) window.scrollTo({ top: r.top + scrollY, behavior: 'instant' });
        return;
      }
      const ratio = Math.max(0, Math.min(r.bottom, height) - Math.max(r.top, 0)) / height;
      if (state.current === 'released') { if (ratio < .65) change('approaching'); return; }
      if (state.current === 'engaged' && Math.abs(r.top) > 3) { change('released'); return; }
      // Let the current wheel/touch burst settle before taking over the scroll.
      if (state.current === 'approaching' && ratio >= .75) captureTimer = window.setTimeout(() => {
        if (state.current === 'approaching') align();
      }, 100);
    };
    const key = (e: KeyboardEvent) => {
      window.clearTimeout(captureTimer);
      if (e.key === 'Escape' && root.current?.dataset.active === 'overview') release();
      if (['PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) release();
    };
    const link = (e: MouseEvent) => {
      const anchor = (e.target as Element).closest('a[href^="#"]');
      if (anchor && anchor.getAttribute('href') !== '#desk') { window.clearTimeout(captureTimer); navigationUntil = performance.now() + 1500; release(); }
    };
    const interrupt = () => { window.clearTimeout(captureTimer); if (state.current === 'aligning') release(); };
    const navigation = () => { window.clearTimeout(captureTimer); navigationUntil = 0; release(); change('approaching'); };
    window.addEventListener('sectionnavigation', navigation);
    measure();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', measure);
    window.visualViewport?.addEventListener('resize', measure);
    window.addEventListener('keydown', key);
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('pointerdown', interrupt);
    document.addEventListener('click', link);
    return () => {
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(resizeFrame);
      window.clearTimeout(captureTimer);
      window.removeEventListener('sectionnavigation', navigation);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', measure);
      window.visualViewport?.removeEventListener('resize', measure);
      window.removeEventListener('keydown', key);
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('pointerdown', interrupt);
      document.removeEventListener('click', link);
    };
  }, [root, align, change, release]);
  return { mode, align, release };
}
